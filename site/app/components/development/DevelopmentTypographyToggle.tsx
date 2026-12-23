"use client";

import { useEffect, useSyncExternalStore } from "react";

const storageKey = "ls-legacy-typography";
const changeEvent = "ls-typography-change";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(changeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(changeEvent, onChange);
  };
}

function isLegacyTypography() {
  return window.localStorage.getItem(storageKey) === "true";
}

export function DevelopmentTypographyToggle() {
  const isLegacy = useSyncExternalStore(subscribe, isLegacyTypography, () => false);

  useEffect(() => {
    document.body.dataset.siteTypography = isLegacy ? "legacy" : "unbounded";
  }, [isLegacy]);

  return (
    <button
      type="button"
      className="development-brand-toggle"
      onClick={() => {
        window.localStorage.setItem(storageKey, String(!isLegacy));
        window.dispatchEvent(new Event(changeEvent));
      }}
    >
      {isLegacy ? "Включить шрифт Unbounded" : "Вернуть прежние шрифты"}
    </button>
  );
}
