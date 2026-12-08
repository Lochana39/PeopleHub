/** Adds or removes address-bar values. Empty values are removed, and page 0 is never stored. */
export function applyPatch(previous, patch) {
  const next = new URLSearchParams(previous);
  Object.entries(patch).forEach(([key, value]) => {
    const empty = value === '' || value === null || value === undefined || value === false;
    if (empty || (key === 'page' && Number(value) === 0)) {
      next.delete(key);
    } else {
      next.set(key, String(value));
    }
  });
  return next;
}