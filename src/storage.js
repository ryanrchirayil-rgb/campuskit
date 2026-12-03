
let activeUserId = null;

const STORAGE_PREFIX = "campuskit-user";

export function setActiveUser(userId) {
  if (!userId) {
    throw new Error("A valid user ID is required.");
  }

  activeUserId = userId;
}

export function clearActiveUser() {
  activeUserId = null;
}

function getStorageKey(key) {
  if (!activeUserId) {
    throw new Error("No active user. Please sign in first.");
  }

  return `${STORAGE_PREFIX}:${activeUserId}:${key}`;
}

export function readStorage(key, fallback = null) {
  try {
    const saved = localStorage.getItem(getStorageKey(key));
    return saved === null ? fallback : JSON.parse(saved);
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  localStorage.setItem(
    getStorageKey(key),
    JSON.stringify(value)
  );
}

export function removeStorage(key) {
  localStorage.removeItem(getStorageKey(key));
}

export function getAllUserData() {
  if (!activeUserId) {
    throw new Error("No active user. Please sign in first.");
  }

  const prefix = `${STORAGE_PREFIX}:${activeUserId}:`;
  const data = {};

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);

    if (key && key.startsWith(prefix)) {
      const originalKey = key.slice(prefix.length);

      try {
        data[originalKey] = JSON.parse(
          localStorage.getItem(key)
        );
      } catch {
        // Skip invalid stored data.
      }
    }
  }

  return data;
}

export function replaceAllUserData(data) {
  if (!activeUserId) {
    throw new Error("No active user. Please sign in first.");
  }

  const prefix = `${STORAGE_PREFIX}:${activeUserId}:`;

  for (let i = localStorage.length - 1; i >= 0; i--) {
    const key = localStorage.key(i);

    if (key && key.startsWith(prefix)) {
      localStorage.removeItem(key);
    }
  }

  Object.entries(data || {}).forEach(([key, value]) => {
    writeStorage(key, value);
  });
}
