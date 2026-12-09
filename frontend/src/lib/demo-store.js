import { createDemoData } from "./demo-data";

const STORAGE_KEY = "purvik-gold-demo-v1";
const LEGACY_STORAGE_KEY = "flourmill-demo-v1";
const serverDemo = createDemoData();
const listeners = new Set();
let snapshot;

function isDemoData(value) {
  return (
    value &&
    Array.isArray(value.shops) &&
    Array.isArray(value.products) &&
    Array.isArray(value.orders)
  );
}

export function getDemoServerSnapshot() {
  return serverDemo;
}

export function getDemoSnapshot() {
  if (typeof window === "undefined") return serverDemo;
  if (snapshot) return snapshot;

  try {
    const stored =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    const parsed = stored ? JSON.parse(stored) : null;
    snapshot = isDemoData(parsed) ? parsed : createDemoData();
    if (stored && !window.localStorage.getItem(STORAGE_KEY)) {
      window.localStorage.setItem(STORAGE_KEY, stored);
    }
  } catch (error) {
    console.error("Could not read Purvik Gold demo data from local storage.", error);
    snapshot = createDemoData();
  }

  return snapshot;
}

export function subscribeToDemo(listener) {
  listeners.add(listener);

  function onStorage(event) {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    snapshot = null;
    listeners.forEach((notify) => notify());
  }

  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function updateDemo(updater) {
  const current = getDemoSnapshot();
  const next = typeof updater === "function" ? updater(current) : updater;
  snapshot = next;

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    console.error("Could not save Purvik Gold demo data to local storage.", error);
  }

  listeners.forEach((notify) => notify());
}
