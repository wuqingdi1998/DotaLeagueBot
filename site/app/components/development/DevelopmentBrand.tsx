"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";

const legacyBrandKey = "ls-legacy-brand";
const brandChangeEvent = "ls-brand-change";
const DevelopmentBrandContext = createContext(false);

function subscribeToBrand(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(brandChangeEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(brandChangeEvent, onChange);
  };
}

function getLegacyBrand() {
  return window.localStorage.getItem(legacyBrandKey) === "true";
}

function setLegacyBrand(isLegacy: boolean) {
  window.localStorage.setItem(legacyBrandKey, String(isLegacy));
  window.dispatchEvent(new Event(brandChangeEvent));
}

export function DevelopmentBrandProvider({ isEnabled, children }: {
  isEnabled: boolean;
  children: ReactNode;
}) {
  const isLegacy = useSyncExternalStore(subscribeToBrand, getLegacyBrand, () => false);
  return (
    <DevelopmentBrandContext.Provider value={isEnabled && !isLegacy}>
      {children}
    </DevelopmentBrandContext.Provider>
  );
}

export function useLinkaBrand() {
  return useContext(DevelopmentBrandContext);
}

export function BrandToggle({ className }: { className: string }) {
  const isLinka = useLinkaBrand();
  return (
    <button type="button" className={className} onClick={() => setLegacyBrand(isLinka)}>
      {isLinka ? "Вернуть прежний логотип и название" : "Показать Linka"}
    </button>
  );
}
