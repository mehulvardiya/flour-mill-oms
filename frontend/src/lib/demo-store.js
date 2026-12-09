import { loadOmsSnapshot } from "./oms-api";

const serverSnapshot = {
  shops: [],
  products: [],
  orders: [],
  connection: "loading",
  connectionError: "",
};
const listeners = new Set();
let snapshot = serverSnapshot;
let loadingPromise;

function notify() {
  listeners.forEach((listener) => listener());
}

export function getDemoServerSnapshot() {
  return serverSnapshot;
}

export function getDemoSnapshot() {
  return snapshot;
}

export function subscribeToDemo(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function updateDemo(updater) {
  const next = typeof updater === "function" ? updater(snapshot) : updater;
  snapshot = next;
  notify();
}

export function loadDatabaseData() {
  if (loadingPromise) return loadingPromise;

  snapshot = {
    ...snapshot,
    connection: "loading",
    connectionError: "",
  };
  notify();

  loadingPromise = loadOmsSnapshot()
    .then((data) => {
      snapshot = {
        ...data,
        connection: "connected",
        connectionError: "",
      };
      return true;
    })
    .catch((error) => {
      snapshot = {
        ...snapshot,
        connection: "error",
        connectionError: error instanceof Error ? error.message : String(error),
      };
      return false;
    })
    .finally(() => {
      loadingPromise = undefined;
      notify();
    });

  return loadingPromise;
}
