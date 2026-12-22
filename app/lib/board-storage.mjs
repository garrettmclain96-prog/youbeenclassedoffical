import { parseBackup, STORAGE_KEY } from './board-state.mjs';

// Access storage lazily: accessing window.localStorage itself can throw.
export function writeBoardState(state, getStorage) {
  try {
    getStorage().setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

// A backup import replaces current activity. Require a successful write first;
// otherwise preserve the currently displayed state and let the user retry.
export function restoreBackupDurably(text, getStorage) {
  const result = parseBackup(text);
  if (result.error) return result;
  if (!writeBoardState(result.state, getStorage)) {
    return { error: 'Could not save the backup in this browser. Your current progress is unchanged. Free storage or allow browser storage and retry.', storageError: true };
  }
  return result;
}
