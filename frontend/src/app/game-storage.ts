import { GameState } from './game-rules';

const SAVE_KEY = 'umbra.save.v2';
const LEGACY_KEY = 'umbra.save.v1';
const RECORD_KEY = 'umbra.record.v1';

export interface RunRecord {
  bestFloor: number;
  bestScore: number;
  runs: number;
  totalKills: number;
}

const EMPTY_RECORD: RunRecord = { bestFloor: 0, bestScore: 0, runs: 0, totalKills: 0 };

export function loadSavedGame(): GameState | null {
  try {
    localStorage.removeItem(LEGACY_KEY);
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const save: unknown = JSON.parse(raw);
    if (!isGameState(save)) {
      localStorage.removeItem(SAVE_KEY);
      return null;
    }
    // Partidas guardadas antes de añadir zonas de peligro y enemigos con habilidades.
    return {
      ...save,
      hazards: Array.isArray(save.hazards) ? save.hazards : [],
      enemies: save.enemies.map((e) => ({ ...e, dodge: e.dodge ?? 0, cooldown: e.cooldown ?? 0, phase: e.phase ?? 1 }))
    };
  } catch {
    return null;
  }
}

export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // La partida sigue siendo jugable aunque el navegador no permita guardar.
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // El almacenamiento puede estar desactivado por la configuración de privacidad.
  }
}

export function loadRecord(): RunRecord {
  try {
    const raw = localStorage.getItem(RECORD_KEY);
    if (!raw) return { ...EMPTY_RECORD };
    return { ...EMPTY_RECORD, ...(JSON.parse(raw) as Partial<RunRecord>) };
  } catch {
    return { ...EMPTY_RECORD };
  }
}

export function saveRecord(record: RunRecord): void {
  try {
    localStorage.setItem(RECORD_KEY, JSON.stringify(record));
  } catch {
    // Sin almacenamiento no hay récord, pero el juego continúa.
  }
}

function isGameState(value: unknown): value is GameState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<GameState>;
  return candidate.version === 2 && !!candidate.player && Array.isArray(candidate.enemies) &&
    typeof candidate.tiles === 'string' && typeof candidate.discovered === 'string' &&
    typeof candidate.width === 'number' && candidate.tiles.length === candidate.width * (candidate.height ?? 0) &&
    ['active', 'defeat'].includes(candidate.status ?? '') && Array.isArray(candidate.log);
}
