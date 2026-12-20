/*
 * Labs Cyber Portal — estado editorial local.
 * O painel administra uma cópia local do portal.json via localStorage e exportação JSON.
 */
import { useSyncExternalStore } from "react";
import defaultPortal from "../data/portal.json";

export type PortalData = typeof defaultPortal;
const STORAGE_KEY = "labs-portal-config-v1";
const EVENT_NAME = "labs-portal-config-updated";

export function getPortalData(): PortalData {
  if (typeof window === "undefined") return defaultPortal;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : defaultPortal;
  } catch {
    return defaultPortal;
  }
}

export function savePortalData(data: PortalData) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data, null, 2));
  window.dispatchEvent(new Event(EVENT_NAME));
}

export function resetPortalData() {
  window.localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(EVENT_NAME));
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT_NAME, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT_NAME, callback);
    window.removeEventListener("storage", callback);
  };
}

export function usePortalData() {
  return useSyncExternalStore(subscribe, getPortalData, () => defaultPortal);
}
