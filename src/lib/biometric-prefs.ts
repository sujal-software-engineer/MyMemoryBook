"use client";

import { useSyncExternalStore } from "react";

const AUTO_BIOMETRIC_KEY = "mmb_biometric_auto_unlock";
const SETUP_DISMISSED_KEY = "mmb_biometric_setup_dismissed";
const DEVICE_ENROLLED_KEY = "mmb_biometric_device_enrolled";
const BIOMETRIC_PREF_EVENT = "mmb-biometric-pref";

function notifyBiometricPrefChange(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(BIOMETRIC_PREF_EVENT));
  }
}

function subscribeBiometricPrefs(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(BIOMETRIC_PREF_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(BIOMETRIC_PREF_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function isAutoBiometricEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(AUTO_BIOMETRIC_KEY) !== "0";
  } catch {
    return true;
  }
}

export function useAutoBiometricEnabled(): boolean {
  return useSyncExternalStore(
    subscribeBiometricPrefs,
    isAutoBiometricEnabled,
    () => true
  );
}

export function setAutoBiometricEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AUTO_BIOMETRIC_KEY, enabled ? "1" : "0");
    notifyBiometricPrefChange();
  } catch {
    // Ignore storage quota errors
  }
}

export function isBiometricSetupDismissed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SETUP_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function setBiometricSetupDismissed(dismissed: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (dismissed) {
      window.localStorage.setItem(SETUP_DISMISSED_KEY, "1");
    } else {
      window.localStorage.removeItem(SETUP_DISMISSED_KEY);
    }
    notifyBiometricPrefChange();
  } catch {
    // Ignore storage quota errors
  }
}

export function isDeviceBiometricEnrolled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(DEVICE_ENROLLED_KEY) === "1";
  } catch {
    return false;
  }
}

export function markDeviceBiometricEnrolled(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEVICE_ENROLLED_KEY, "1");
    window.localStorage.setItem(AUTO_BIOMETRIC_KEY, "1");
    window.localStorage.removeItem(SETUP_DISMISSED_KEY);
    notifyBiometricPrefChange();
  } catch {
    // Ignore storage quota errors
  }
}
