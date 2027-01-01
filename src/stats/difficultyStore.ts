import { DEFAULT_DIFFICULTY, DIFFICULTY_ORDER, parseDifficulty, type DifficultyId } from './difficulty';

export const DIFFICULTY_STORAGE_KEY = 'ciudadano_digital_difficulty';

function readStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function getSelectedDifficulty(): DifficultyId {
  const storage = readStorage();
  if (!storage) return DEFAULT_DIFFICULTY;
  try {
    return parseDifficulty(storage.getItem(DIFFICULTY_STORAGE_KEY));
  } catch {
    return DEFAULT_DIFFICULTY;
  }
}

export function setSelectedDifficulty(id: DifficultyId): DifficultyId {
  const next = parseDifficulty(id);
  const storage = readStorage();
  try {
    storage?.setItem(DIFFICULTY_STORAGE_KEY, next);
  } catch {
    // localStorage lleno o bloqueado: la sesión sigue con el valor en memoria.
  }
  memoryDifficulty = next;
  return next;
}

let memoryDifficulty: DifficultyId | null = null;

export function peekSelectedDifficulty(): DifficultyId {
  return memoryDifficulty ?? getSelectedDifficulty();
}

export function cycleSelectedDifficulty(): DifficultyId {
  const current = peekSelectedDifficulty();
  const index = DIFFICULTY_ORDER.indexOf(current);
  const next = DIFFICULTY_ORDER[(index + 1) % DIFFICULTY_ORDER.length] ?? DEFAULT_DIFFICULTY;
  return setSelectedDifficulty(next);
}

export function hydrateSelectedDifficulty(): DifficultyId {
  memoryDifficulty = getSelectedDifficulty();
  return memoryDifficulty;
}
