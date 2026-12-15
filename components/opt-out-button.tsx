"use client";

import { useSyncExternalStore } from "react";

const KEY = "umami.disabled";
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

function isDisabled() {
  return typeof window !== "undefined" && window.localStorage.getItem(KEY) === "1";
}

function toggle() {
  if (isDisabled()) {
    window.localStorage.removeItem(KEY);
  } else {
    window.localStorage.setItem(KEY, "1");
  }
  listeners.forEach((callback) => callback());
}

export function OptOutButton() {
  const disabled = useSyncExternalStore(subscribe, isDisabled, () => false);

  return (
    <button
      type="button"
      onClick={toggle}
      className="mt-6 rounded-md border border-light-green px-5 py-2.5 text-lg text-beige hover:bg-light-green/10"
    >
      {disabled ? "Tracking is disabled. Enable it" : "Disable tracking"}
    </button>
  );
}
