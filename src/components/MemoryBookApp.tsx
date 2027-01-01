"use client";

import {
  browserSupportsWebAuthn,
  startRegistration,
} from "@simplewebauthn/browser";
import { AnimatePresence } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { CheckInFlow } from "@/components/checkin/CheckInFlow";
import { BrandLogo } from "@/components/common/BrandLogo";
import { FilterSheet } from "@/components/home/FilterSheet";
import { HomeFeed } from "@/components/home/HomeFeed";
import { SettingsSheet } from "@/components/home/SettingsSheet";
import { BiometricSetupSheet } from "@/components/lock/BiometricSetupSheet";
import { LaunchSplash } from "@/components/lock/LaunchSplash";
import { LockScreen, type UnlockMethod } from "@/components/lock/LockScreen";
import {
  RoomEntryView,
  RoomWritingScreen,
} from "@/components/rooms/RoomSwitchers";
import type { RoomSavePayload } from "@/hooks/useRoomComposer";
import {
  isBiometricSetupDismissed,
  isDeviceBiometricEnrolled,
  markDeviceBiometricEnrolled,
  setAutoBiometricEnabled,
  setBiometricSetupDismissed,
  useAutoBiometricEnabled,
} from "@/lib/biometric-prefs";
import { createClientUuid } from "@/lib/client-id";
import { getTodayIstString } from "@/lib/date-utils";
import {
  db,
  discardRecordingSession,
  enqueueOutboxJob,
  findRecoverableRecordings,
  getLastExportedAt,
  getLocalStorageStats,
  loadAllHydratedEntries,
  loadResumableNewDrafts,
  purgeUnreferencedMedia,
  type RecoverableRecording,
  recoverRecordingSessionToDraft,
  requestPersistentStorage,
  saveEntryToDb,
  type StoredDraftRow,
  updateEntryPatchInDb,
} from "@/lib/db";
import { exportMemoryBookZip } from "@/lib/export-zip";
import { ROOMS } from "@/lib/rooms";
import {
  type CloudHealthStatus,
  fetchCloudHealth,
  runCloudSync,
} from "@/lib/sync";
import type {
  CategoryKey,
  FeedFilterState,
  MemoryEntry,
} from "@/types/memory";

type ActiveScreen =
  | { kind: "feed" }
  | { kind: "write"; category: CategoryKey; editEntryId: string | null }
  | { kind: "entry"; entryId: string }
  | { kind: "checkin" };

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const AUTO_LOCK_AFTER_MS = 2 * 60 * 1000;

function detectDevicePasskeyLabel(): string {
  if (typeof navigator === "undefined") return "My Device";
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return "Android Phone";
  if (/iPhone|iPad/i.test(ua)) return "iOS Device";
  return "Browser Passkey";
}

export function MemoryBookApp() {
  const [isLocked, setIsLocked] = useState(true);
  const [isPrivacyCovered, setIsPrivacyCovered] = useState(false);
  const [passkeyRegistered, setPasskeyRegistered] = useState(false);
  const [isRegisteringPasskey, setIsRegisteringPasskey] = useState(false);
  const autoBiometricEnabled = useAutoBiometricEnabled();
  const [skipAutoBiometric, setSkipAutoBiometric] = useState(false);
  const [biometricSetupOpen, setBiometricSetupOpen] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const hiddenAtRef = useRef<number | null>(null);
  const isLockedRef = useRef(true);
  const passkeyRegisteredRef = useRef(false);
  const [entries, setEntries] = useState<MemoryEntry[]>([]);
  const [resumableDrafts, setResumableDrafts] = useState<StoredDraftRow[]>([]);
  const [recoverableRecordings, setRecoverableRecordings] = useState<
    RecoverableRecording[]
  >([]);
  const [storageStats, setStorageStats] = useState<{
    mediaBytes: number;
    mediaCount: number;
    quotaBytes: number | null;
    usageBytes: number | null;
    persisted: boolean;
    pendingSyncCount: number;
  } | null>(null);
  const [cloudHealth, setCloudHealth] = useState<CloudHealthStatus | null>(
    null
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [lastExportedAt, setLastExportedAt] = useState<string | null>(null);
  const [clockNowMs] = useState(() => Date.now());
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const [screen, setScreen] = useState<ActiveScreen>({ kind: "feed" });
  const [filter, setFilter] = useState<FeedFilterState>({
    category: "all",
    dateRange: "all",
  });
  const [filterOpen, setFilterOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [afterNinePreview, setAfterNinePreview] = useState(false);
  const [checkInDismissed, setCheckInDismissed] = useState(false);

  useEffect(() => {
    isLockedRef.current = isLocked;
  }, [isLocked]);

  useEffect(() => {
    passkeyRegisteredRef.current = passkeyRegistered;
  }, [passkeyRegistered]);

  const handleLockNow = useCallback(
    async (options?: { manual?: boolean }) => {
      const manual = options?.manual ?? false;
      setSettingsOpen(false);
      setFilterOpen(false);
      setBiometricSetupOpen(false);
      setScreen({ kind: "feed" });
      setEntries([]);
      setResumableDrafts([]);
      setRecoverableRecordings([]);
      setSkipAutoBiometric(manual);
      setIsLocked(true);
      setIsPrivacyCovered(false);
      try {
        await fetch("/api/auth/logout", { method: "POST" });
      } catch {
        // Offline lock still wipes in-memory state and hides book behind LockScreen
      }
    },
    []
  );

  const handleUnlock = useCallback((method: UnlockMethod) => {
    hiddenAtRef.current = null;
    setSkipAutoBiometric(false);
    setIsPrivacyCovered(false);
    setIsLocked(false);

    if (method === "passkey") {
      markDeviceBiometricEnrolled();
      return;
    }

    if (
      method === "pin" &&
      window.isSecureContext &&
      browserSupportsWebAuthn() &&
      !isBiometricSetupDismissed() &&
      (!passkeyRegisteredRef.current || !isDeviceBiometricEnrolled())
    ) {
      void (async () => {
        const supported =
          typeof window.PublicKeyCredential !== "undefined" &&
          typeof window.PublicKeyCredential
            .isUserVerifyingPlatformAuthenticatorAvailable === "function"
            ? await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(
                () => false
              )
            : true;

        if (supported && !isLockedRef.current) {
          window.setTimeout(() => {
            if (!isLockedRef.current) {
              setBiometricSetupOpen(true);
            }
          }, 260);
        }
      })();
    }
  }, []);

  const handleToggleAutoBiometric = useCallback(() => {
    const next = !autoBiometricEnabled;
    setAutoBiometricEnabled(next);
    toast(
      next
        ? "App kholte hi fingerprint lock maangega."
        : "Auto fingerprint prompt band kar diya gaya."
    );
  }, [autoBiometricEnabled]);

  const handleRegisterPasskey = useCallback(async () => {
    if (isRegisteringPasskey) return;
    if (!window.isSecureContext || !browserSupportsWebAuthn()) {
      toast(
        "Fingerprint/Passkey ke liye HTTPS origin (jaise mymemorybook.vercel.app) zaroori hai."
      );
      return;
    }

    setIsRegisteringPasskey(true);
    try {
      const optRes = await fetch("/api/auth/passkey/register-options", {
        method: "POST",
      });
      if (optRes.status === 401) {
        toast("Session expire ho gaya — dobara unlock karo.");
        await handleLockNow({ manual: true });
        return;
      }
      const optData = (await optRes.json().catch(() => ({}))) as {
        options?: Parameters<typeof startRegistration>[0]["optionsJSON"];
        error?: string;
      };
      if (!optRes.ok || !optData.options) {
        toast(optData.error ?? "Passkey setup start nahi ho paaya.");
        return;
      }

      const credential = await startRegistration({
        optionsJSON: optData.options,
      });

      const verifyRes = await fetch("/api/auth/passkey/register-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          response: credential,
          label: detectDevicePasskeyLabel(),
        }),
      });
      const verifyData = (await verifyRes.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!verifyRes.ok || !verifyData.ok) {
        toast(verifyData.error ?? "Passkey verify nahi ho paaya.");
        return;
      }

      markDeviceBiometricEnrolled();
      setPasskeyRegistered(true);
      setBiometricSetupOpen(false);
      toast("Fingerprint lock chalu ho gaya.");
    } catch (error) {
      const errName = error instanceof Error ? error.name : "";
      if (errName === "NotAllowedError" || errName === "AbortError") {
        toast("Passkey add karna cancel kiya gaya.");
      } else {
        toast("Passkey registration mein dikkat aayi.");
      }
    } finally {
      setIsRegisteringPasskey(false);
    }
  }, [handleLockNow, isRegisteringPasskey]);

  const syncWithCloud = useCallback(async (showFeedback = false) => {
    if (isLockedRef.current) return;
    setIsSyncing(true);
    try {
      const [health, result] = await Promise.all([
        fetchCloudHealth(),
        runCloudSync(),
      ]);
      setCloudHealth(health);
      const [freshEntries, stats] = await Promise.all([
        loadAllHydratedEntries(),
        getLocalStorageStats(),
      ]);
      if (!isLockedRef.current) {
        setEntries(freshEntries);
        setStorageStats(stats);
      }

      if (showFeedback) {
        if (!result.cloudReady) {
          toast("Cloud env vars (.env.local) ya internet abhi ready nahi hain.");
        } else if (result.remainingJobs === 0) {
          toast("Sabhi yaadein cloud se sync ho gayi.");
        } else {
          toast(`${result.remainingJobs} items sync hone baaki hain.`);
        }
      }
    } finally {
      setIsSyncing(false);
    }
  }, []);

  useEffect(() => {
    if (isLocked) return;
    let cancelled = false;
    void requestPersistentStorage();

    async function hydrateInitialBook() {
      const [loadedEntries, drafts, recordings, stats, health, exportedIso] =
        await Promise.all([
          loadAllHydratedEntries(),
          loadResumableNewDrafts(),
          findRecoverableRecordings(),
          getLocalStorageStats(),
          fetchCloudHealth(),
          getLastExportedAt(),
        ]);
      if (cancelled || isLockedRef.current) return;
      setEntries(loadedEntries);
      setResumableDrafts(drafts);
      setRecoverableRecordings(recordings);
      setStorageStats(stats);
      setCloudHealth(health);
      setLastExportedAt(exportedIso);

      if (health?.ready) {
        const result = await runCloudSync();
        if (
          !cancelled &&
          !isLockedRef.current &&
          (result.syncedJobs > 0 || result.pulledEntries > 0)
        ) {
          setEntries(await loadAllHydratedEntries());
          setStorageStats(await getLocalStorageStats());
        }
      }
    }

    void hydrateInitialBook();
    return () => {
      cancelled = true;
    };
  }, [isLocked]);

  useEffect(() => {
    let backgroundTimer: number | null = null;

    const clearTimer = () => {
      if (backgroundTimer !== null) {
        window.clearTimeout(backgroundTimer);
        backgroundTimer = null;
      }
    };

    const enterBackgroundCover = () => {
      if (isLockedRef.current) return;
      if (hiddenAtRef.current === null) {
        hiddenAtRef.current = Date.now();
      }
      setIsPrivacyCovered(true);
      clearTimer();
      backgroundTimer = window.setTimeout(() => {
        if (!isLockedRef.current) {
          void handleLockNow();
        }
      }, AUTO_LOCK_AFTER_MS);
    };

    const leaveBackgroundCover = () => {
      clearTimer();
      const hiddenAt = hiddenAtRef.current;
      hiddenAtRef.current = null;

      if (
        !isLockedRef.current &&
        hiddenAt !== null &&
        Date.now() - hiddenAt >= AUTO_LOCK_AFTER_MS
      ) {
        void handleLockNow();
        return;
      }
      setIsPrivacyCovered(false);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        enterBackgroundCover();
      } else {
        leaveBackgroundCover();
      }
    };

    const handlePageHide = () => {
      enterBackgroundCover();
    };

    const handlePageShow = () => {
      if (document.visibilityState === "visible") {
        leaveBackgroundCover();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      clearTimer();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pagehide", handlePageHide);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [handleLockNow]);

  useEffect(() => {
    const handleOnline = () => {
      if (!isLockedRef.current) {
        void syncWithCloud(false);
      }
    };
    window.addEventListener("online", handleOnline);
    return () => window.removeEventListener("online", handleOnline);
  }, [syncWithCloud]);

  useEffect(() => {
    if (screen.kind === "feed") {
      void loadResumableNewDrafts().then(setResumableDrafts);
    }
  }, [screen.kind]);

  useEffect(() => {
    if (settingsOpen) {
      void Promise.all([
        getLocalStorageStats(),
        fetchCloudHealth(),
        getLastExportedAt(),
      ]).then(([stats, health, exportedIso]) => {
        setStorageStats(stats);
        setCloudHealth(health);
        setLastExportedAt(exportedIso);
      });
    }
  }, [settingsOpen]);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const activeEntries = useMemo(
    () => entries.filter((entry) => entry.deletedAt === null),
    [entries]
  );

  const trashedEntries = useMemo(
    () => entries.filter((entry) => entry.deletedAt !== null),
    [entries]
  );

  const upsertEntry = async (
    category: CategoryKey,
    draft: RoomSavePayload,
    returnToFeed = true
  ) => {
    const nowIso = new Date().toISOString();
    const roomName = ROOMS[category].name;

    if (draft.id) {
      const existing = entries.find((item) => item.id === draft.id);
      if (!existing) return;
      const updated: MemoryEntry = {
        ...existing,
        entryDate: draft.entryDate,
        text: draft.text,
        audio: draft.audio,
        photos: draft.photos,
        updatedAt: nowIso,
        syncStatus: "pending",
      };
      await saveEntryToDb(updated, draft.draftId, "update-entry");
      setEntries((prev) =>
        prev.map((item) => (item.id === draft.id ? updated : item))
      );
      if (returnToFeed) toast(`${roomName} update ho gaya.`);
    } else {
      const created: MemoryEntry = {
        id: createClientUuid(),
        category,
        entryDate: draft.entryDate,
        createdAt: nowIso,
        updatedAt: nowIso,
        deletedAt: null,
        text: draft.text,
        audio: draft.audio,
        photos: draft.photos,
        followUps: [],
        syncStatus: "pending",
      };
      await saveEntryToDb(created, draft.draftId, "create-entry");
      setEntries((prev) => [created, ...prev]);
      if (returnToFeed) toast(`${roomName} mein sambhal liya.`);
    }

    await purgeUnreferencedMedia();
    setResumableDrafts(await loadResumableNewDrafts());

    if (returnToFeed) {
      setScreen({ kind: "feed" });
    }

    void syncWithCloud(false);
  };

  const handleDeleteEntry = async (entryId: string) => {
    const nowIso = new Date().toISOString();
    await updateEntryPatchInDb(entryId, {
      deletedAt: nowIso,
      syncStatus: "pending",
    });
    await enqueueOutboxJob({ kind: "delete-entry", entryId });

    setEntries((prev) =>
      prev.map((item) =>
        item.id === entryId
          ? { ...item, deletedAt: nowIso, syncStatus: "pending" }
          : item
      )
    );
    setScreen({ kind: "feed" });
    void syncWithCloud(false);

    toast("Trash mein daal diya (30 din tak safe hai).", {
      action: {
        label: "Undo",
        onClick: () => {
          void updateEntryPatchInDb(entryId, {
            deletedAt: null,
            syncStatus: "pending",
          })
            .then(() =>
              enqueueOutboxJob({ kind: "restore-entry", entryId })
            )
            .then(() => {
              setEntries((prev) =>
                prev.map((item) =>
                  item.id === entryId
                    ? { ...item, deletedAt: null, syncStatus: "pending" }
                    : item
                )
              );
              void syncWithCloud(false);
            });
        },
      },
    });
  };

  const handleRestoreEntry = async (entryId: string) => {
    await updateEntryPatchInDb(entryId, {
      deletedAt: null,
      syncStatus: "pending",
    });
    await enqueueOutboxJob({ kind: "restore-entry", entryId });
    setEntries((prev) =>
      prev.map((item) =>
        item.id === entryId
          ? { ...item, deletedAt: null, syncStatus: "pending" }
          : item
      )
    );
    toast("Yaad wapas aa gayi.");
    void syncWithCloud(false);
  };

  const handleDeleteForever = async (entryId: string) => {
    await db.entries.delete(entryId);
    await enqueueOutboxJob({ kind: "purge-entry", entryId });
    await purgeUnreferencedMedia();
    setEntries((prev) => prev.filter((item) => item.id !== entryId));
    setStorageStats(await getLocalStorageStats());
    toast("Hamesha ke liye hata diya.");
    void syncWithCloud(false);
  };

  const handleEmptyTrash = async () => {
    if (trashedEntries.length === 0) return;
    const ids = trashedEntries.map((t) => t.id);
    for (const id of ids) {
      await db.entries.delete(id);
      await enqueueOutboxJob({ kind: "purge-entry", entryId: id });
    }
    await purgeUnreferencedMedia();
    setEntries((prev) => prev.filter((item) => item.deletedAt === null));
    setStorageStats(await getLocalStorageStats());
    toast("Trash khali ho gaya.");
    void syncWithCloud(false);
  };

  const handleExportZip = async () => {
    if (isExportingZip) return;
    setIsExportingZip(true);
    try {
      const result = await exportMemoryBookZip(entries);
      setLastExportedAt(result.exportedAt);
      const skippedText =
        result.mediaSkippedCount > 0
          ? ` (${result.mediaSkippedCount} offline media skip hui)`
          : "";
      toast(
        `Backup ZIP ready: ${result.entryCount} yaadein, ${result.mediaIncludedCount} media${skippedText}.`
      );
    } catch {
      toast("ZIP export banate waqt dikkat aayi.");
    } finally {
      setIsExportingZip(false);
    }
  };

  const handleAddFollowUp = async (entryId: string, text: string) => {
    const nowIso = new Date().toISOString();
    const today = getTodayIstString();
    const target = entries.find((item) => item.id === entryId);
    if (!target) return;

    const fuId = `fu-${createClientUuid()}`;
    const nextFollowUps = [
      ...target.followUps,
      {
        id: fuId,
        createdAt: nowIso,
        entryDate: today,
        text,
      },
    ];

    await updateEntryPatchInDb(entryId, {
      updatedAt: nowIso,
      followUps: nextFollowUps,
      syncStatus: "pending",
    });
    await enqueueOutboxJob({
      kind: "add-followup",
      entryId,
      followupId: fuId,
    });

    setEntries((prev) =>
      prev.map((item) =>
        item.id === entryId
          ? {
              ...item,
              updatedAt: nowIso,
              followUps: nextFollowUps,
              syncStatus: "pending",
            }
          : item
      )
    );
    toast("Follow-up jod diya.");
    void syncWithCloud(false);
  };

  const handleRecoverRecording = async (sessionId: string) => {
    const recovered = await recoverRecordingSessionToDraft(sessionId);
    setRecoverableRecordings(await findRecoverableRecordings());
    setResumableDrafts(await loadResumableNewDrafts());
    if (!recovered) {
      toast("Recording chunks khali the.");
      return;
    }
    toast("Recording recover ho gayi.");
    setScreen({
      kind: "write",
      category: recovered.category,
      editEntryId: recovered.editEntryId,
    });
  };

  const handleDiscardRecording = async (sessionId: string) => {
    await discardRecordingSession(sessionId);
    setRecoverableRecordings(await findRecoverableRecordings());
    toast("Adhoori recording hata di.");
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstallPrompt(null);
      toast("MyMemoryBook install ho raha hai.");
    }
  };

  // Security rule: render nothing behind the Lock screen
  if (isLocked) {
    return (
      <>
        <LockScreen
          onUnlock={handleUnlock}
          onPasskeyStatusChange={setPasskeyRegistered}
          autoBiometricEnabled={autoBiometricEnabled}
          skipAutoBiometric={skipAutoBiometric}
          splashComplete={splashDone}
        />
        <AnimatePresence>
          {!splashDone ? (
            <LaunchSplash onComplete={() => setSplashDone(true)} />
          ) : null}
        </AnimatePresence>
      </>
    );
  }

  const editingEntry =
    screen.kind === "write" && screen.editEntryId
      ? activeEntries.find((item) => item.id === screen.editEntryId) ?? null
      : null;

  const viewedEntry =
    screen.kind === "entry"
      ? activeEntries.find((item) => item.id === screen.entryId) ?? null
      : null;

  return (
    <>
      <AnimatePresence mode="wait">
        {screen.kind === "write" ? (
          <RoomWritingScreen
            key={`write-${screen.category}-${screen.editEntryId ?? "new"}`}
            category={screen.category}
            initialEntry={editingEntry}
            onClose={() =>
              setScreen(
                editingEntry
                  ? { kind: "entry", entryId: editingEntry.id }
                  : { kind: "feed" }
              )
            }
            onSave={(draft) => void upsertEntry(screen.category, draft, true)}
          />
        ) : screen.kind === "checkin" ? (
          <CheckInFlow
            key="checkin"
            onExit={() => setScreen({ kind: "feed" })}
            onSaveEntry={(category, draft) =>
              void upsertEntry(category, draft, false)
            }
          />
        ) : screen.kind === "entry" && viewedEntry ? (
          <RoomEntryView
            key={`entry-${viewedEntry.id}`}
            entry={viewedEntry}
            onBack={() => setScreen({ kind: "feed" })}
            onEdit={(entry) =>
              setScreen({
                kind: "write",
                category: entry.category,
                editEntryId: entry.id,
              })
            }
            onDelete={(id) => void handleDeleteEntry(id)}
            onAddFollowUp={(id, text) => void handleAddFollowUp(id, text)}
          />
        ) : (
          <HomeFeed
            key="feed"
            entries={activeEntries}
            filter={filter}
            afterNinePreview={afterNinePreview}
            checkInDismissed={checkInDismissed}
            recoverableRecordings={recoverableRecordings}
            resumableDrafts={resumableDrafts}
            onRecoverRecording={(sid) => void handleRecoverRecording(sid)}
            onDiscardRecording={(sid) => void handleDiscardRecording(sid)}
            onResumeDraft={(category) =>
              setScreen({ kind: "write", category, editEntryId: null })
            }
            onDismissCheckIn={() => setCheckInDismissed(true)}
            onStartCheckIn={() => setScreen({ kind: "checkin" })}
            onOpenRoom={(category) =>
              setScreen({ kind: "write", category, editEntryId: null })
            }
            onOpenEntry={(entry) =>
              setScreen({ kind: "entry", entryId: entry.id })
            }
            onOpenFilter={() => setFilterOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onLockNow={() => void handleLockNow({ manual: true })}
            exportReminderDot={
              activeEntries.length > 0 &&
              (!lastExportedAt ||
                clockNowMs - Date.parse(lastExportedAt) >=
                  30 * 24 * 60 * 60 * 1000)
            }
          />
        )}
      </AnimatePresence>

      <FilterSheet
        open={filterOpen}
        onOpenChange={setFilterOpen}
        filter={filter}
        onChange={setFilter}
      />

      <SettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        afterNinePreview={afterNinePreview}
        onToggleAfterNinePreview={() => {
          setAfterNinePreview((prev) => !prev);
          setCheckInDismissed(false);
        }}
        trashedEntries={trashedEntries}
        onRestoreEntry={(id) => void handleRestoreEntry(id)}
        onDeleteForever={(id) => void handleDeleteForever(id)}
        onLockNow={() => void handleLockNow({ manual: true })}
        activeEntryCount={activeEntries.length}
        storageStats={storageStats}
        canInstallPwa={Boolean(installPrompt)}
        onInstallPwa={() => void handleInstallPwa()}
        cloudHealth={cloudHealth}
        isSyncing={isSyncing}
        onSyncNow={() => void syncWithCloud(true)}
        passkeyRegistered={passkeyRegistered}
        isRegisteringPasskey={isRegisteringPasskey}
        onRegisterPasskey={() => void handleRegisterPasskey()}
        autoBiometricEnabled={autoBiometricEnabled}
        onToggleAutoBiometric={handleToggleAutoBiometric}
        isExportingZip={isExportingZip}
        onExportZip={() => void handleExportZip()}
        lastExportedAt={lastExportedAt}
        onEmptyTrash={() => void handleEmptyTrash()}
      />

      <BiometricSetupSheet
        open={biometricSetupOpen}
        onOpenChange={setBiometricSetupOpen}
        isRegistering={isRegisteringPasskey}
        onEnable={() => void handleRegisterPasskey()}
        onSkip={() => {
          setBiometricSetupDismissed(true);
          setBiometricSetupOpen(false);
        }}
      />

      {isPrivacyCovered ? (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#17161C] text-[#EDEBF2]"
        >
          <BrandLogo size={56} />
          <p className="mt-3 text-sm font-medium tracking-tight text-[#EDEBF2]/85">
            MyMemoryBook
          </p>
        </div>
      ) : null}
    </>
  );
}
