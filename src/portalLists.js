import { useEffect, useState } from "react";

export const supportList = {
  key: "cornell-chess-support-roster-v1",
  idField: "supportId",
  title: "CHESS support roster",
  empty: "No support staff added.",
  help: "Names are available for primary and secondary support across all cycles.",
  newLabel: "Staff name",
  inputId: "support-person-name",
};
export const detectorList = {
  key: "cornell-chess-detectors-v1",
  idField: "detectorId",
  title: "Detectors",
  empty: "No detectors added.",
  help: "Detectors are available on both beamlines across all cycles.",
  newLabel: "Detector name",
  inputId: "detector-name",
};

function readList(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved)) {
      return saved.filter(
        (item) =>
          item && typeof item.id === "string" && typeof item.name === "string",
      );
    }
  } catch {
    // Browser storage can be unavailable.
  }
  return [];
}

export function usePortalList(config) {
  const [items, setItems] = useState(() => readList(config.key));
  useEffect(() => {
    function reload(event) {
      if (
        event.storageArea === localStorage &&
        (event.key === config.key || event.key === null)
      ) {
        setItems(readList(config.key));
        setStorageError(false);
      }
    }
    window.addEventListener("storage", reload);
    return () => window.removeEventListener("storage", reload);
  }, [config.key]);
  const [storageError, setStorageError] = useState(false);
  function updateItems(next) {
    setItems(next);
    try {
      localStorage.setItem(config.key, JSON.stringify(next));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }
  return { items, updateItems, storageError };
}
