const STORAGE_KEY = 'peoplehub.accessToken';

let memoryToken = null;

function readStorage() {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // the browser may block storage
  }
}

export const tokenStore = {
  get() {
    if (!memoryToken) {
      memoryToken = readStorage();
    }
    return memoryToken;
  },
  set(token) {
    memoryToken = token;
    try {
      window.sessionStorage.setItem(STORAGE_KEY, token);
    } catch {
      /* keep the in-memory copy only */
    }
  },
  clear() {
    memoryToken = null;
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* nothing to remove */
    }
  },
};