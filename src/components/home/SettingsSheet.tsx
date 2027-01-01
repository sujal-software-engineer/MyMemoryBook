"use client";

import {
  ArchiveRestore,
  Cloud,
  Download,
  Fingerprint,
  LockKeyhole,
  Moon,
  RefreshCw,
  Smartphone,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Drawer } from "vaul";
import {
  formatLongLetterDate,
  getTrashDaysRemaining,
} from "@/lib/date-utils";
import type { CloudHealthStatus } from "@/lib/sync";
import type { MemoryEntry } from "@/types/memory";

interface LocalStorageStats {
  mediaBytes: number;
  mediaCount: number;
  quotaBytes: number | null;
  usageBytes: number | null;
  persisted: boolean;
  pendingSyncCount: number;
}

interface SettingsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  afterNinePreview: boolean;
  onToggleAfterNinePreview: () => void;
  trashedEntries: MemoryEntry[];
  onRestoreEntry: (id: string) => void;
  onDeleteForever: (id: string) => void;
  onLockNow: () => void;
  activeEntryCount: number;
  storageStats: LocalStorageStats | null;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  cloudHealth: CloudHealthStatus | null;
  isSyncing: boolean;
  onSyncNow: () => void;
  passkeyRegistered: boolean;
  isRegisteringPasskey: boolean;
  onRegisterPasskey: () => void;
  autoBiometricEnabled: boolean;
  onToggleAutoBiometric: () => void;
  isExportingZip: boolean;
  onExportZip: () => void;
  lastExportedAt: string | null;
  onEmptyTrash: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SettingsSheet({
  open,
  onOpenChange,
  afterNinePreview,
  onToggleAfterNinePreview,
  trashedEntries,
  onRestoreEntry,
  onDeleteForever,
  onLockNow,
  activeEntryCount,
  storageStats,
  canInstallPwa,
  onInstallPwa,
  cloudHealth,
  isSyncing,
  onSyncNow,
  passkeyRegistered,
  isRegisteringPasskey,
  onRegisterPasskey,
  autoBiometricEnabled,
  onToggleAutoBiometric,
  isExportingZip,
  onExportZip,
  lastExportedAt,
  onEmptyTrash,
}: SettingsSheetProps) {
  const [renderNowMs] = useState(() => Date.now());
  const localBytes =
    storageStats?.usageBytes ?? storageStats?.mediaBytes ?? 0;
  const pendingCount = storageStats?.pendingSyncCount ?? 0;
  const lastExportDateLabel = lastExportedAt
    ? formatLongLetterDate(lastExportedAt.slice(0, 10))
    : null;
  const daysSinceExport = lastExportedAt
    ? Math.floor(
        (renderNowMs - Date.parse(lastExportedAt)) / (24 * 60 * 60 * 1000)
      )
    : null;
  const exportReminderDue =
    activeEntryCount > 0 &&
    (daysSinceExport === null || Number.isNaN(daysSinceExport) || daysSinceExport >= 30);

  const cloudMongoBytes = cloudHealth?.estimatedMongoBytes ?? 0;
  const cloudMediaBytes = cloudHealth?.cloudMediaBytes ?? 0;
  const mongoLimitBytes = 512 * 1024 * 1024;
  const b2LimitBytes = 10 * 1024 * 1024 * 1024;

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[2px]" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] max-w-[430px] flex-col rounded-t-3xl border-t border-white/12 bg-[#1E1C25] text-[#EDEBF2] outline-none">
          <div className="shrink-0 px-5 pt-3 pb-3">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/25" />

            <Drawer.Title className="text-base font-medium">
              Settings &amp; Safety
            </Drawer.Title>
            <Drawer.Description className="text-xs text-[#B6B1C3]">
              Local-first IndexedDB + encrypted cloud sync (MongoDB &amp; Backblaze B2)
            </Drawer.Description>
          </div>

          <div className="no-scrollbar min-h-0 flex-1 space-y-2.5 overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            {/* Cloud Sync Status */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#272430] px-3.5 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <Cloud className="h-4.5 w-4.5 shrink-0 text-[#7FD1FF]" />
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {cloudHealth?.ready
                      ? pendingCount > 0
                        ? `${pendingCount} sync baaki hai`
                        : "Cloud synced"
                      : "Cloud env vars pending"}
                  </p>
                  <p className="text-xs text-[#B6B1C3]">
                    {cloudHealth?.ready
                      ? "AES-256-GCM text + B2 private bucket"
                      : "Add MONGODB_URI, B2_* and TEXT_ENCRYPTION_KEY in .env.local"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onSyncNow}
                disabled={isSyncing}
                aria-label="Sync with cloud now"
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#EDEBF2] px-2.5 text-xs font-medium text-[#17161C] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`}
                />
                <span>{isSyncing ? "Syncing" : "Sync"}</span>
              </button>
            </div>

            {/* Install PWA action if browser exposed install prompt */}
            {canInstallPwa ? (
              <button
                type="button"
                onClick={onInstallPwa}
                className="flex w-full items-center justify-between rounded-2xl border border-[#FF7A93]/35 bg-[#3A1430] px-3.5 py-3 text-left text-[#F8E1E4]"
              >
                <div className="flex items-center gap-3">
                  <Smartphone className="h-4.5 w-4.5 text-[#FF7A93]" />
                  <div>
                    <p className="text-sm font-medium">Install app on phone</p>
                    <p className="text-xs text-[#F8E1E4]/78">
                      Full-screen home screen app banao
                    </p>
                  </div>
                </div>
                <span className="rounded-lg bg-[#FF7A93] px-2.5 py-1 text-xs font-semibold text-[#3A1430]">
                  Install
                </span>
              </button>
            ) : null}

            {/* Fingerprint / Passkey enrollment + auto-prompt toggle */}
            <div className="rounded-2xl border border-white/10 bg-[#272430] px-3.5 py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Fingerprint className="h-4.5 w-4.5 shrink-0 text-[#FF7A93]" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {passkeyRegistered
                        ? "Fingerprint / Passkey active"
                        : "Fingerprint / Passkey jodo"}
                    </p>
                    <p className="text-xs text-[#B6B1C3]">
                      {passkeyRegistered
                        ? "Ek aur device ya backup passkey bhi add kar sakte ho"
                        : "Phone ke fingerprint sensor se jaldi unlock karne ke liye"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onRegisterPasskey}
                  disabled={isRegisteringPasskey}
                  className="inline-flex h-8 shrink-0 items-center rounded-lg bg-[#EDEBF2] px-2.5 text-xs font-medium text-[#17161C] disabled:opacity-50"
                >
                  {isRegisteringPasskey
                    ? "Waiting..."
                    : passkeyRegistered
                      ? "Add more"
                      : "Register"}
                </button>
              </div>

              {passkeyRegistered ? (
                <button
                  type="button"
                  onClick={onToggleAutoBiometric}
                  aria-pressed={autoBiometricEnabled}
                  className="mt-2.5 flex w-full items-center justify-between border-t border-white/8 pt-2.5 text-left"
                >
                  <div>
                    <p className="text-xs font-medium text-[#EDEBF2]">
                      Ask fingerprint on app open
                    </p>
                    <p className="text-[11px] text-[#B6B1C3]">
                      App kholte hi seedha biometric maangega
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                      autoBiometricEnabled
                        ? "bg-[#FF7A93] text-[#3A1430]"
                        : "bg-white/10 text-[#EDEBF2]"
                    }`}
                  >
                    {autoBiometricEnabled ? "On" : "Off"}
                  </span>
                </button>
              ) : null}
            </div>

            {/* Lock now */}
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onLockNow();
              }}
              className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-[#272430] px-3.5 py-3 text-left"
            >
              <div className="flex items-center gap-3">
                <LockKeyhole className="h-4.5 w-4.5 text-[#FF7A93]" />
                <div>
                  <p className="text-sm font-medium">Lock book now</p>
                  <p className="text-xs text-[#B6B1C3]">
                    2 min background mein auto-lock ho jaata hai
                  </p>
                </div>
              </div>
              <span className="text-xs text-[#B6B1C3]">Lock</span>
            </button>

            {/* After 9 PM preview toggle */}
            <button
              type="button"
              onClick={onToggleAfterNinePreview}
              aria-pressed={afterNinePreview}
              className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-[#272430] px-3.5 py-3 text-left"
            >
              <div className="flex items-center gap-3">
                <Moon className="h-4.5 w-4.5 text-[#EDEBF2]" />
                <div>
                  <p className="text-sm font-medium">9 PM Check-in preview</p>
                  <p className="text-xs text-[#B6B1C3]">
                    Top soft card vs compact button test karo
                  </p>
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  afterNinePreview
                    ? "bg-[#FF7A93] text-[#3A1430]"
                    : "bg-white/10 text-[#EDEBF2]"
                }`}
              >
                {afterNinePreview ? "On" : "Auto"}
              </span>
            </button>

            {/* Storage meter (local + cloud free tiers) */}
            <div className="rounded-2xl border border-white/10 bg-[#272430] px-3.5 py-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">Storage meter</span>
                <span className="text-xs tabular-nums text-[#B6B1C3]">
                  {activeEntryCount} yaadein
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  style={{
                    width: `${Math.min(100, Math.max(4, Math.round((localBytes / (50 * 1024 * 1024)) * 100)))}%`,
                  }}
                  className="h-full rounded-full bg-[#FF7A93]"
                />
              </div>
              <p className="mt-1.5 text-xs text-[#B6B1C3]">
                Phone: {formatBytes(localBytes)} · {storageStats?.mediaCount ?? 0} cached files ·{" "}
                {storageStats?.persisted ? "Persistent" : "Browser"}
              </p>

              {typeof cloudHealth?.cloudEntryCount === "number" ? (
                <div className="mt-2.5 border-t border-white/8 pt-2.5">
                  <div className="flex items-center justify-between text-[11px] text-[#B6B1C3]">
                    <span>Cloud DB &amp; B2 Media</span>
                    <span className="tabular-nums">
                      {cloudHealth.cloudEntryCount} active
                      {(cloudHealth.cloudTrashedCount ?? 0) > 0
                        ? ` · ${cloudHealth.cloudTrashedCount} trash`
                        : ""}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(
                            3,
                            Math.round(
                              Math.max(
                                cloudMongoBytes / mongoLimitBytes,
                                cloudMediaBytes / b2LimitBytes
                              ) * 100
                            )
                          )
                        )}%`,
                      }}
                      className="h-full rounded-full bg-[#7FD1FF]"
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-[#B6B1C3]">
                    {formatBytes(cloudMongoBytes)} / 512 MB Mongo ·{" "}
                    {formatBytes(cloudMediaBytes)} / 10 GB B2 ({cloudHealth.cloudMediaCount ?? 0} files)
                  </p>
                </div>
              ) : null}
            </div>

            {/* Export ZIP backup + monthly reminder */}
            <div
              className={`rounded-2xl border px-3.5 py-3 ${
                exportReminderDue
                  ? "border-[#FFB347]/40 bg-[#2C2522]"
                  : "border-white/10 bg-[#272430]"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <Download
                    className={`h-4.5 w-4.5 shrink-0 ${
                      exportReminderDue ? "text-[#FFB347]" : "text-[#EDEBF2]"
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium">Export ZIP backup</p>
                    <p className="text-xs text-[#B6B1C3]">
                      {lastExportDateLabel
                        ? `Last backup: ${lastExportDateLabel}`
                        : "JSON + offline HTML reader + media"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onExportZip}
                  disabled={isExportingZip}
                  className="inline-flex h-8 shrink-0 items-center rounded-lg bg-[#EDEBF2] px-2.5 text-xs font-medium text-[#17161C] disabled:opacity-50"
                >
                  {isExportingZip ? "Zipping..." : "Export"}
                </button>
              </div>
              {exportReminderDue ? (
                <p className="mt-2 text-[11px] leading-relaxed text-[#FFB347]">
                  {daysSinceExport === null
                    ? "MongoDB free tier mein auto-backup nahi hota — ek offline ZIP backup save kar lo."
                    : `Pichhla backup ${daysSinceExport} din pehle liya tha — naya ZIP export kar lo.`}
                </p>
              ) : null}
            </div>

            {/* 30-day Trash */}
            <div className="rounded-2xl border border-white/10 bg-[#272430] px-3.5 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Trash2 className="h-4 w-4 text-[#B6B1C3]" />
                  <span className="text-sm font-medium">
                    30-day Trash ({trashedEntries.length})
                  </span>
                </div>
                {trashedEntries.length > 0 ? (
                  <button
                    type="button"
                    onClick={onEmptyTrash}
                    className="text-[11px] font-medium text-[#FF7A93]"
                  >
                    Empty trash
                  </button>
                ) : null}
              </div>

              {trashedEntries.length === 0 ? (
                <p className="mt-2 text-xs text-[#B6B1C3]">
                  Abhi trash khali hai.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {trashedEntries.map((item) => {
                    const daysLeft = getTrashDaysRemaining(
                      item.deletedAt,
                      renderNowMs
                    );
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/8 bg-[#1E1C25] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium">
                            {item.text || "Voice / Photo memory"}
                          </p>
                          <p className="text-[11px] text-[#B6B1C3]">
                            {formatLongLetterDate(item.entryDate)} ·{" "}
                            {daysLeft === 0
                              ? "Aaj auto-delete"
                              : `${daysLeft} din baaki`}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onRestoreEntry(item.id)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#EDEBF2] px-2.5 text-xs font-medium text-[#17161C]"
                          >
                            <ArchiveRestore className="h-3.5 w-3.5" />
                            <span>Restore</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteForever(item.id)}
                            aria-label="Delete permanently"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-[#B6B1C3] hover:text-[#FF7A93]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
