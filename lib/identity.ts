const STORAGE_KEY = "chat_identity";

interface Identity {
  userId: string;
  username: string;
}

export function getOrCreateIdentity(): Identity {
  if (typeof window === "undefined") {
    return { userId: "", username: "" };
  }

  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored) as Identity;
    } catch {
      /* corrupt — regenerate */
    }
  }

  const userId = crypto.randomUUID();
  const username = `Guest_${userId.slice(0, 4)}`;
  const identity: Identity = { userId, username };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(identity));
  return identity;
}
