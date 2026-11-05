import {
  createFurnitureLayout,
  DEFAULT_APPEARANCE,
  Equipment,
  GameState,
  OutfitId,
  revealAround,
  TraitId
} from './game-rules';

const SAVE_KEY = 'umbra.save.v1';

export function loadSavedGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const save: unknown = JSON.parse(raw);
    if (!isGameState(save)) {
      localStorage.removeItem(SAVE_KEY);
      return null;
    }
    return migrateSavedGame(save);
  } catch {
    return null;
  }
}

export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // The game remains playable if browser storage is unavailable.
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Storage can be disabled by the browser or privacy settings.
  }
}

function isGameState(value: unknown): value is GameState {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<GameState>;
  return !!candidate.player && !!candidate.enemy &&
    ['active', 'victory', 'defeat'].includes(candidate.status ?? '') &&
    typeof candidate.player.hp === 'number' && typeof candidate.enemy.hp === 'number' &&
    Array.isArray(candidate.log);
}

function migrateSavedGame(state: GameState): GameState {
  return {
    ...state,
    player: {
      ...state.player,
      outfit: isOutfitId(state.player.outfit) ? state.player.outfit : DEFAULT_APPEARANCE.outfit,
      trait: isTraitId(state.player.trait) ? state.player.trait : DEFAULT_APPEARANCE.trait,
      equipment: Array.isArray(state.player.equipment)
        ? state.player.equipment.filter(isEquipment)
        : createDefaultEquipment(state)
    },
    furniture: Array.isArray(state.furniture) ? state.furniture : createFurnitureLayout(),
    discovered: Array.isArray(state.discovered) ? state.discovered : revealAround([], state.player.position),
    enemyRevealed: state.enemyRevealed === true,
    loot: isEquipment(state.loot) ? state.loot : null
  };
}

function createDefaultEquipment(state: GameState): Equipment[] {
  return state.player.class === 'caballero'
    ? [
      { id: 'caballero-weapon', name: 'Espada de guardia', rarity: 'basica', slot: 'weapon', attackBonus: 0, armorBonus: 0 },
      { id: 'caballero-armor', name: 'Armadura de plata', rarity: 'basica', slot: 'armor', attackBonus: 0, armorBonus: 0 }
    ]
    : state.player.class === 'mago'
      ? [
        { id: 'mago-weapon', name: 'Bastón de fresno', rarity: 'basica', slot: 'weapon', attackBonus: 0, armorBonus: 0 },
        { id: 'mago-armor', name: 'Túnica de aprendiz', rarity: 'basica', slot: 'armor', attackBonus: 0, armorBonus: 0 }
      ]
      : [
        { id: 'bardo-weapon', name: 'Laúd de viaje', rarity: 'basica', slot: 'weapon', attackBonus: 0, armorBonus: 0 },
        { id: 'bardo-armor', name: 'Jubón de trovador', rarity: 'basica', slot: 'armor', attackBonus: 0, armorBonus: 0 }
      ];
}

function isEquipment(value: unknown): value is Equipment {
  if (!value || typeof value !== 'object') return false;
  const item = value as Partial<Equipment>;
  return typeof item.id === 'string' && typeof item.name === 'string' &&
    ['basica', 'royale', 'gloriosa'].includes(item.rarity ?? '') &&
    ['weapon', 'armor'].includes(item.slot ?? '') &&
    typeof item.attackBonus === 'number' && typeof item.armorBonus === 'number';
}

function isOutfitId(value: unknown): value is OutfitId {
  return value === 'acero' || value === 'musgo' || value === 'granate';
}

function isTraitId(value: unknown): value is TraitId {
  return value === 'cicatriz' || value === 'trenza' || value === 'diadema';
}