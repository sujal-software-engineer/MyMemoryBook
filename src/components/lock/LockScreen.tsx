"use client";

import { ArrowRight, Delete, Fingerprint } from "lucide-react";
import { browserSupportsWebAuthn, startAuthentication } from "@simplewebauthn/browser";
import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/common/BrandLogo";
import { vibrateLight } from "@/lib/audio-recorder";

export type UnlockMethod = "pin" | "passkey";

interface SessionStatusResponse {
  authenticated: boolean;
  method: UnlockMethod | null;
  pinConfigured: boolean;
  passkeyRegistered: boolean;
  lockedUntilMs: number | null;
}

interface LockScreenProps {
  onUnlock: (method: UnlockMethod) => void;
  onPasskeyStatusChange?: (registered: boolean) => void;
  autoBiometricEnabled?: boolean;
  skipAutoBiometric?: boolean;
  splashComplete?: boolean;
}

const MIN_PIN_LENGTH = 6;
const MAX_PIN_LENGTH = 12;
const KEYPAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

function formatRemainingTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function LockScreen({
  onUnlock,
  onPasskeyStatusChange,
  autoBiometricEnabled = true,
  skipAutoBiometric = false,
  splashComplete = true,
}: LockScreenProps) {
  const prefersReducedMotion = useReducedMotion();
  const [pin, setPin] = useState("");
  const [shakeError, setShakeError] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [biometricTapHint, setBiometricTapHint] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [pinConfigured, setPinConfigured] = useState(true);
  const [passkeyRegistered, setPasskeyRegistered] = useState(false);
  const [lockedUntilMs, setLockedUntilMs] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [sessionData, setSessionData] = useState<SessionStatusResponse | null>(
    null
  );
  const autoAttemptedRef = useRef(false);
  const handledSessionRef = useRef(false);

  const remainingLockMs =
    lockedUntilMs !== null ? Math.max(0, lockedUntilMs - nowMs) : 0;
  const isRateLocked = remainingLockMs > 0;

  const triggerErrorFeedback = useCallback((message: string) => {
    vibrateLight([30, 40, 30]);
    setShakeError(true);
    setStatusMessage(message);
    window.setTimeout(() => {
      setShakeError(false);
      setPin("");
    }, 450);
  }, []);

  const handlePasskeyUnlock = useCallback(
    async (options?: { isAuto?: boolean; overrideRegistered?: boolean }) => {
      const isAuto = options?.isAuto ?? false;
      const registered = options?.overrideRegistered ?? passkeyRegistered;

      if (isBusy || isRateLocked) return;

      if (!window.isSecureContext || !browserSupportsWebAuthn()) {
        if (!isAuto) {
          setStatusMessage(
            "Fingerprint ke liye HTTPS origin (jaise mymemorybook.vercel.app) zaroori hai."
          );
        }
        return;
      }

      if (!registered) {
        if (!isAuto) {
          setStatusMessage(
            "Pehle PIN daal kar Settings mein Fingerprint/Passkey jodo."
          );
        }
        return;
      }

      setIsBusy(true);
      setBiometricTapHint(false);
      if (!isAuto) {
        setStatusMessage(null);
      }

      try {
        const optionsRes = await fetch("/api/auth/passkey/login-options", {
          method: "POST",
        });
        const optionsData = (await optionsRes.json().catch(() => ({}))) as {
          options?: Parameters<typeof startAuthentication>[0]["optionsJSON"];
          error?: string;
        };

        if (!optionsRes.ok || !optionsData.options) {
          if (!isAuto) {
            setStatusMessage(
              optionsData.error ?? "Passkey options nahi mil sake."
            );
          }
          return;
        }

        const authResponse = await startAuthentication({
          optionsJSON: optionsData.options,
        });

        const verifyRes = await fetch("/api/auth/passkey/login-verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ response: authResponse }),
        });

        const verifyData = (await verifyRes.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
        };

        if (!verifyRes.ok || !verifyData.ok) {
          setStatusMessage(
            verifyData.error ?? "Fingerprint verify nahi ho paaya."
          );
          return;
        }

        vibrateLight(18);
        setPin("");
        onUnlock("passkey");
      } catch (error) {
        const errName = error instanceof Error ? error.name : "";
        if (errName === "NotAllowedError" || errName === "AbortError") {
          if (isAuto) {
            setBiometricTapHint(true);
          } else {
            setStatusMessage("Fingerprint cancel kiya gaya — PIN use karo.");
          }
        } else if (!isAuto) {
          setStatusMessage("Fingerprint unlock complete nahi ho paaya.");
        }
      } finally {
        setIsBusy(false);
      }
    },
    [isBusy, isRateLocked, onUnlock, passkeyRegistered]
  );

  useEffect(() => {
    let cancelled = false;
    async function checkExistingSession() {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as SessionStatusResponse;
        if (cancelled) return;

        setPinConfigured(data.pinConfigured);
        setPasskeyRegistered(data.passkeyRegistered);
        onPasskeyStatusChange?.(data.passkeyRegistered);

        const activeLock =
          data.lockedUntilMs !== null && data.lockedUntilMs > Date.now();
        if (activeLock && data.lockedUntilMs) {
          setLockedUntilMs(data.lockedUntilMs);
          setNowMs(Date.now());
        }
        setSessionData(data);
      } catch {
        // Offline or unreachable server keeps lock screen usable
      } finally {
        if (!cancelled) {
          setCheckingSession(false);
        }
      }
    }

    void checkExistingSession();
    return () => {
      cancelled = true;
    };
  }, [onPasskeyStatusChange]);

  useEffect(() => {
    if (!splashComplete || !sessionData || handledSessionRef.current) return;
    handledSessionRef.current = true;

    if (sessionData.authenticated) {
      onUnlock(sessionData.method ?? "pin");
      return;
    }

    const activeLock =
      sessionData.lockedUntilMs !== null &&
      sessionData.lockedUntilMs > Date.now();

    if (
      !activeLock &&
      !skipAutoBiometric &&
      autoBiometricEnabled &&
      sessionData.passkeyRegistered &&
      !autoAttemptedRef.current &&
      window.isSecureContext &&
      browserSupportsWebAuthn()
    ) {
      autoAttemptedRef.current = true;
      const timer = window.setTimeout(() => {
        void handlePasskeyUnlock({
          isAuto: true,
          overrideRegistered: sessionData.passkeyRegistered,
        });
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [
    autoBiometricEnabled,
    handlePasskeyUnlock,
    onUnlock,
    sessionData,
    skipAutoBiometric,
    splashComplete,
  ]);

  useEffect(() => {
    if (!lockedUntilMs) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= lockedUntilMs) {
        setLockedUntilMs(null);
        setStatusMessage(null);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockedUntilMs]);

  const submitPin = useCallback(
    async (candidate: string) => {
      if (isBusy || isRateLocked) return;
      if (
        candidate.length < MIN_PIN_LENGTH ||
        candidate.length > MAX_PIN_LENGTH
      ) {
        return;
      }

      setIsBusy(true);
      setStatusMessage(null);
      try {
        const res = await fetch("/api/auth/pin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: candidate }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          method?: UnlockMethod;
          error?: string;
          lockedUntilMs?: number;
        };

        if (res.ok && data.ok) {
          vibrateLight(18);
          setPin("");
          onUnlock(data.method ?? "pin");
          return;
        }

        if (res.status === 429 && data.lockedUntilMs) {
          setLockedUntilMs(data.lockedUntilMs);
          setNowMs(Date.now());
          triggerErrorFeedback(
            data.error ?? "5 galat koshish — 15 minute ke liye lock ho gaya."
          );
          return;
        }

        const fallbackMessage =
          res.status >= 500
            ? `Server/Database error (${res.status}) — Vercel env aur Atlas Network Access check karo.`
            : "Galat PIN — dobara try karo";
        triggerErrorFeedback(data.error ?? fallbackMessage);
      } catch {
        triggerErrorFeedback("Server se connect nahi ho paaya.");
      } finally {
        setIsBusy(false);
      }
    },
    [isBusy, isRateLocked, onUnlock, triggerErrorFeedback]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (
        shakeError ||
        isBusy ||
        isRateLocked ||
        pin.length >= MAX_PIN_LENGTH
      ) {
        return;
      }
      vibrateLight(8);
      setStatusMessage(null);
      setPin((prev) => prev + digit);
    },
    [isBusy, isRateLocked, pin.length, shakeError]
  );

  const handleBackspace = useCallback(() => {
    if (shakeError || isBusy || isRateLocked || pin.length === 0) return;
    vibrateLight(6);
    setPin((prev) => prev.slice(0, -1));
  }, [isBusy, isRateLocked, pin.length, shakeError]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^\d$/.test(event.key)) {
        handleDigit(event.key);
      } else if (event.key === "Backspace") {
        handleBackspace();
      } else if (event.key === "Enter" && pin.length >= MIN_PIN_LENGTH) {
        void submitPin(pin);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleBackspace, handleDigit, pin, submitPin]);

  const dotCount = Math.max(MIN_PIN_LENGTH, pin.length);
  const helperText = isRateLocked
    ? `Locked · ${formatRemainingTime(remainingLockMs)} baad try karo`
    : statusMessage
      ? statusMessage
      : !pinConfigured
        ? "PIN_HASH .env.local mein set karo (pnpm run set-pin)"
        : checkingSession
          ? "Session check ho raha hai..."
          : "";

  const showBiometricPill =
    pin.length < MIN_PIN_LENGTH &&
    !isRateLocked &&
    !checkingSession &&
    (biometricTapHint || (passkeyRegistered && autoBiometricEnabled));

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col items-center justify-between bg-[#17161C] px-6 pt-12 pb-[max(2rem,env(safe-area-inset-bottom))] text-[#EDEBF2]">
      <div className="flex w-full flex-col items-center text-center">
        <BrandLogo size={64} />
        <h1 className="mt-3.5 text-xl font-medium tracking-tight text-[#EDEBF2]">
          MyMemoryBook
        </h1>
        <p className="mt-1 text-xs text-[#B6B1C3]">
          Apna PIN daalo ya fingerprint use karo
        </p>

        {/* PIN dots (6 minimum, expands up to 12) */}
        <motion.div
          animate={
            shakeError && !prefersReducedMotion
              ? { x: [-8, 8, -6, 6, 0] }
              : { x: 0 }
          }
          transition={{ duration: 0.32 }}
          aria-label={`Entered ${pin.length} digits`}
          className={`mt-8 flex flex-wrap items-center justify-center ${
            dotCount > 8 ? "gap-2" : "gap-3.5"
          }`}
        >
          {Array.from({ length: dotCount }, (_, idx) => {
            const filled = idx < pin.length;
            return (
              <span
                key={idx}
                className={`h-3.5 w-3.5 rounded-full border transition-all ${
                  shakeError
                    ? "border-[#FF7A93] bg-[#FF7A93]"
                    : filled
                      ? "scale-110 border-[#EDEBF2] bg-[#EDEBF2]"
                      : "border-white/28 bg-transparent"
                }`}
              />
            );
          })}
        </motion.div>

        <p
          aria-live="polite"
          className="mt-3 min-h-5 px-2 text-xs leading-5 text-[#FF7A93]"
        >
          {helperText}
        </p>
      </div>

      {/* One-thumb numeric keypad + contextual unlock / fingerprint CTA */}
      <div className="w-full max-w-[300px]">
        <div className="mb-4 flex h-11 items-center justify-center">
          {pin.length >= MIN_PIN_LENGTH ? (
            <button
              type="button"
              onClick={() => void submitPin(pin)}
              disabled={isBusy || isRateLocked}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#EDEBF2] text-sm font-semibold text-[#17161C] transition-transform active:scale-[0.98] disabled:opacity-50"
            >
              <span>{isBusy ? "Checking..." : "Unlock book"}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </button>
          ) : showBiometricPill ? (
            <button
              type="button"
              onClick={() => void handlePasskeyUnlock({ isAuto: false })}
              disabled={isBusy}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#FF7A93]/35 bg-[#3A1430]/75 px-4 text-xs font-medium text-[#F8E1E4] transition-transform active:scale-[0.98] disabled:opacity-50"
            >
              <Fingerprint className="h-4 w-4 text-[#FF7A93]" strokeWidth={1.85} />
              <span>
                {isBusy ? "Fingerprint check ho raha hai..." : "Fingerprint se kholo"}
              </span>
            </button>
          ) : (
            <p className="text-[11px] text-[#B6B1C3]/85">
              Kam se kam 6 digits daalo
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3.5">
          {KEYPAD.map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={isBusy || isRateLocked}
              onClick={() => handleDigit(digit)}
              className="flex h-16 items-center justify-center rounded-2xl border border-white/10 bg-[#22202A] text-2xl font-medium tabular-nums text-[#EDEBF2] transition-transform active:scale-95 disabled:opacity-45"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            disabled={isBusy || isRateLocked}
            onClick={() => void handlePasskeyUnlock({ isAuto: false })}
            aria-label="Unlock with fingerprint passkey"
            className={`flex h-16 items-center justify-center rounded-2xl border bg-[#22202A]/60 text-[#EDEBF2] transition-transform active:scale-95 disabled:opacity-45 ${
              biometricTapHint
                ? "border-[#FF7A93]/60 ring-1 ring-[#FF7A93]/40"
                : "border-white/10"
            }`}
          >
            <Fingerprint
              className={`h-6 w-6 ${
                passkeyRegistered ? "text-[#FF7A93]" : "text-[#B6B1C3]"
              }`}
              strokeWidth={1.75}
            />
          </button>

          <button
            type="button"
            disabled={isBusy || isRateLocked}
            onClick={() => handleDigit("0")}
            className="flex h-16 items-center justify-center rounded-2xl border border-white/10 bg-[#22202A] text-2xl font-medium tabular-nums text-[#EDEBF2] transition-transform active:scale-95 disabled:opacity-45"
          >
            0
          </button>

          <button
            type="button"
            disabled={isBusy || isRateLocked || pin.length === 0}
            onClick={handleBackspace}
            aria-label="Delete last digit"
            className="flex h-16 items-center justify-center rounded-2xl border border-white/10 bg-[#22202A]/60 text-[#EDEBF2] transition-transform active:scale-95 disabled:opacity-45"
          >
            <Delete className="h-5 w-5" strokeWidth={1.75} />
          </button>
        </div>

        <p className="mt-5 text-center text-[11px] text-[#B6B1C3]/75">
          Private · Argon2id + WebAuthn Passkey
        </p>
      </div>
    </main>
  );
}
