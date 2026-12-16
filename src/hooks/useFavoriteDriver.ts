import { useEffect, useState } from "react";

const storageKey = "f1-central.favorite-driver";

function readFavorite() {
  try {
    return window.localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

export function useFavoriteDriver() {
  const [favoriteId, setFavoriteId] = useState(readFavorite);

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) {
        setFavoriteId(readFavorite());
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function saveFavorite(id: string | null) {
    setFavoriteId(id);
    try {
      if (id === null) window.localStorage.removeItem(storageKey);
      else window.localStorage.setItem(storageKey, id);
    } catch {
      // Keep the selection for this session when browser storage is unavailable.
    }
  }

  return { favoriteId, saveFavorite };
}
