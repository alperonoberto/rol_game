export type PlayerClass = 'caballero' | 'mago' | 'bardo';
export type PlayerAction = 'attack' | 'ability' | 'potion';
export type GameStatus = 'active' | 'victory' | 'defeat';
export type OutfitId = 'acero' | 'musgo' | 'granate';
export type TraitId = 'cicatriz' | 'trenza' | 'diadema';
export type FurnitureKind = 'wall' | 'door' | 'barrel' | 'pillar';
export type EquipmentRarity = 'basica' | 'royale' | 'gloriosa';
export type EquipmentSlot = 'weapon' | 'armor';

export interface Equipment {
  id: string;
  name: string;
  rarity: EquipmentRarity;
  slot: EquipmentSlot;
  attackBonus: number;
  armorBonus: number;
}

export interface PlayerAppearance {
  outfit: OutfitId;
  trait: TraitId;
}

export interface Position {
  x: number;
  y: number;
}

export interface Furniture extends Position {
  kind: FurnitureKind;
  open?: boolean;
}

export interface Player {
  name: string;
  class: PlayerClass;
  level: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  attack: number;
  armor: number;
  potions: number;
  xp: number;
  gold: number;
  position: Position;
  outfit: OutfitId;
  trait: TraitId;
  equipment: Equipment[];
}

export interface Enemy {
  name: string;
  hp: number;
  maxHp: number;
  attack: number;
  armor: number;
  position: Position;
}

export interface GameState {
  player: Player;
  enemy: Enemy;
  status: GameStatus;
  turn: number;
  log: string[];
  furniture: Furniture[];
  discovered: Position[];
  enemyRevealed: boolean;
  loot: Equipment | null;
}

export const MAP_SIZE = 7;
export const VISION_RADIUS = 3;
export const DEFAULT_APPEARANCE: PlayerAppearance = { outfit: 'acero', trait: 'cicatriz' };

export function createFurnitureLayout(): Furniture[] {
  return [
    { x: 2, y: 1, kind: 'wall' },
    { x: 3, y: 1, kind: 'wall' },
    { x: 4, y: 1, kind: 'wall' },
    { x: 3, y: 4, kind: 'door', open: false },
    { x: 0, y: 1, kind: 'pillar' },
    { x: 6, y: 0, kind: 'pillar' },
    { x: 6, y: 5, kind: 'pillar' },
    { x: 1, y: 6, kind: 'pillar' },
    { x: 1, y: 5, kind: 'barrel' },
    { x: 5, y: 4, kind: 'barrel' }
  ];
}

export function isVisibleFrom(center: Position, target: Position, radius = VISION_RADIUS): boolean {
  return manhattanDistance(center, target) <= radius;
}

export function revealAround(discovered: Position[], center: Position): Position[] {
  const known = new Map(discovered.map((position) => [`${position.x},${position.y}`, position]));
  for (let y = 0; y < MAP_SIZE; y++) {
    for (let x = 0; x < MAP_SIZE; x++) {
      const position = { x, y };
      if (isVisibleFrom(center, position)) known.set(`${x},${y}`, position);
    }
  }
  return [...known.values()];
}

const classStats: Record<PlayerClass, Omit<Player, 'name' | 'class' | 'position' | 'outfit' | 'trait'>> = {
  caballero: { level: 1, hp: 58, maxHp: 58, mana: 6, maxMana: 6, attack: 10, armor: 4, potions: 2, xp: 0, gold: 12, equipment: startingEquipment('caballero') },
  mago: { level: 1, hp: 38, maxHp: 38, mana: 12, maxMana: 12, attack: 7, armor: 1, potions: 2, xp: 0, gold: 12, equipment: startingEquipment('mago') },
  bardo: { level: 1, hp: 46, maxHp: 46, mana: 10, maxMana: 10, attack: 8, armor: 2, potions: 2, xp: 0, gold: 12, equipment: startingEquipment('bardo') }
};

export function createGame(
  name: string,
  playerClass: PlayerClass,
  previousPlayer?: Player,
  appearance: PlayerAppearance = DEFAULT_APPEARANCE
): GameState {
  const player: Player = previousPlayer
    ? { ...previousPlayer, hp: previousPlayer.maxHp, mana: previousPlayer.maxMana, position: { x: 1, y: 4 } }
    : { name, class: playerClass, ...classStats[playerClass], position: { x: 1, y: 4 }, ...appearance };

  return {
    player,
    enemy: { name: 'Guardián hueco', hp: 42, maxHp: 42, attack: 8, armor: 2, position: { x: 5, y: 2 } },
    status: 'active',
    turn: 1,
    log: ['Un guardián despierta entre las piedras.'],
    furniture: createFurnitureLayout(),
    discovered: revealAround([], player.position),
    enemyRevealed: false,
    loot: null
  };
}

export function resolvePlayerAction(state: GameState, action: PlayerAction): GameState {
  if (state.status !== 'active') return state;
  if (action !== 'potion' && !isVisibleFrom(state.player.position, state.enemy.position)) {
    return appendLog(state, 'No distingues al guardián entre la niebla.');
  }
  if (
    state.player.class === 'caballero' &&
    action !== 'potion' &&
    manhattanDistance(state.player.position, state.enemy.position) > 1
  ) {
    return appendLog(state, 'El guardián está fuera de alcance. Acércate con la espada.');
  }

  const player = { ...state.player };
  const enemy = { ...state.enemy };
  let log = state.log;

  if (action === 'potion') {
    if (player.potions < 1 || player.hp === player.maxHp) {
      return appendLog(state, player.potions < 1 ? 'No quedan pociones.' : 'Tu salud ya está al máximo.');
    }
    const restored = Math.min(18, player.maxHp - player.hp);
    player.hp += restored;
    player.potions -= 1;
    log = addLog(log, `${player.name} recupera ${restored} de salud.`);
  } else {
    const isAbility = action === 'ability';
    const manaCost = isAbility ? (player.class === 'mago' ? 4 : 3) : 0;
    if (player.mana < manaCost) return appendLog(state, 'No tienes energía suficiente.');

    if (isAbility) {
      player.mana -= manaCost;
      const damage = player.class === 'caballero' ? 17 : player.class === 'mago' ? 23 : 12;
      const dealt = Math.max(1, damage - enemy.armor);
      enemy.hp = Math.max(0, enemy.hp - dealt);
      if (player.class === 'bardo') player.hp = Math.min(player.maxHp, player.hp + 8);
      log = addLog(log, `${player.name} usa ${abilityName(player.class)}: ${dealt} de daño${player.class === 'bardo' ? ' y recupera 8 de salud' : ''}.`);
    } else {
      const dealt = Math.max(1, player.attack - enemy.armor);
      enemy.hp = Math.max(0, enemy.hp - dealt);
      log = addLog(log, `${player.name} golpea por ${dealt} de daño.`);
    }
  }

  if (enemy.hp === 0) {
    player.xp += 35;
    player.gold += 18;
    const loot = createLoot(state.player);
    return { ...state, player, enemy, status: 'victory', turn: state.turn + 1, loot, log: addLog(log, `El guardián cae. Encuentras 18 monedas y ${loot.name}.`) };
  }

  return { ...state, player, enemy, turn: state.turn + 1, log };
}

export function resolveAction(state: GameState, action: PlayerAction): GameState {
  const next = resolvePlayerAction(state, action);
  if (next.turn === state.turn || next.status !== 'active') return next;
  return resolveEnemyTurn(next);
}

export function resolveEnemyTurn(state: GameState): GameState {
  if (state.status !== 'active' || state.enemy.hp <= 0) return state;
  const discovered = new Map(state.discovered.map((position) => [`${position.x},${position.y}`, position]));
  discovered.set(`${state.enemy.position.x},${state.enemy.position.y}`, state.enemy.position);
  return enemyTurn({ ...state, enemyRevealed: true, discovered: [...discovered.values()] });
}

export function isEquipmentUpgrade(player: Player, item: Equipment): boolean {
  const current = player.equipment.find((equipped) => equipped.slot === item.slot);
  return item.attackBonus + item.armorBonus > (current?.attackBonus ?? 0) + (current?.armorBonus ?? 0);
}

export function equipItem(state: GameState, item: Equipment): GameState {
  const current = state.player.equipment.find((equipped) => equipped.slot === item.slot);
  const player: Player = {
    ...state.player,
    attack: state.player.attack + item.attackBonus - (current?.attackBonus ?? 0),
    armor: state.player.armor + item.armorBonus - (current?.armorBonus ?? 0),
    equipment: [...state.player.equipment.filter((equipped) => equipped.slot !== item.slot), item]
  };
  return { ...state, player, loot: null, log: addLog(state.log, `Equipas ${item.name}.`) };
}

export function movePlayerStep(state: GameState, destination: Position): GameState {
  if (state.status !== 'active') return state;
  const { x, y } = destination;
  const distance = Math.abs(x - state.player.position.x) + Math.abs(y - state.player.position.y);
  if (x < 0 || y < 0 || x >= MAP_SIZE || y >= MAP_SIZE || distance !== 1 || (x === state.enemy.position.x && y === state.enemy.position.y)) {
    return appendLog(state, 'Solo puedes avanzar a una casilla vecina libre.');
  }

  const furniture = state.furniture.find((item) => item.x === x && item.y === y);
  if (furniture?.kind === 'wall' || furniture?.kind === 'barrel' || furniture?.kind === 'pillar') {
    return appendLog(state, 'El mobiliario bloquea el paso.');
  }
  if (furniture?.kind === 'door' && !furniture.open) {
    const updatedFurniture = state.furniture.map((item) => item === furniture ? { ...item, open: true } : item);
    return { ...state, furniture: updatedFurniture, turn: state.turn + 1, log: addLog(state.log, 'Abres la puerta de la cripta.') };
  }

  const player = { ...state.player, position: destination };
  const log = addLog(state.log, `${player.name} avanza entre las ruinas.`);
  return {
    ...state,
    player,
    turn: state.turn + 1,
    discovered: revealAround(state.discovered, destination),
    log
  };
}

export function movePlayer(state: GameState, destination: Position): GameState {
  const next = movePlayerStep(state, destination);
  if (next.turn === state.turn || next.status !== 'active') return next;
  return resolveEnemyTurn(next);
}

export function abilityName(playerClass: PlayerClass): string {
  if (playerClass === 'caballero') return 'Golpe de guardia';
  if (playerClass === 'mago') return 'Ascua del vacio';
  return 'Acorde disonante';
}

function manhattanDistance(first: Position, second: Position): number {
  return Math.abs(first.x - second.x) + Math.abs(first.y - second.y);
}

function enemyTurn(state: GameState): GameState {
  const player = { ...state.player };
  const damage = Math.max(1, state.enemy.attack - player.armor);
  player.hp = Math.max(0, player.hp - damage);
  const status: GameStatus = player.hp === 0 ? 'defeat' : 'active';
  const log = addLog(state.log, `${state.enemy.name} te hiere por ${damage}.`);
  return { ...state, player, status, log };
}

function startingEquipment(playerClass: PlayerClass): Equipment[] {
  const weapon = playerClass === 'caballero' ? 'Espada de guardia'
    : playerClass === 'mago' ? 'Bastón de fresno' : 'Laúd de viaje';
  const armor = playerClass === 'caballero' ? 'Armadura de plata'
    : playerClass === 'mago' ? 'Túnica de aprendiz' : 'Jubón de trovador';
  return [
    { id: `${playerClass}-weapon`, name: weapon, rarity: 'basica', slot: 'weapon', attackBonus: 0, armorBonus: 0 },
    { id: `${playerClass}-armor`, name: armor, rarity: 'basica', slot: 'armor', attackBonus: 0, armorBonus: 0 }
  ];
}

function createLoot(player: Player): Equipment {
  const victories = Math.floor(player.xp / 35);
  const rarity: EquipmentRarity = victories >= 2 ? 'gloriosa' : victories === 1 ? 'royale' : 'basica';
  const slot: EquipmentSlot = victories % 2 === 0 ? 'weapon' : 'armor';
  const bonus = rarity === 'gloriosa' ? 3 : rarity === 'royale' ? 2 : 1;
  const name = slot === 'weapon'
    ? ({ basica: 'Filo de la cripta', royale: 'Hoja royale', gloriosa: 'Espada gloriosa' } satisfies Record<EquipmentRarity, string>)[rarity]
    : ({ basica: 'Cota de piedra', royale: 'Peto royale', gloriosa: 'Armadura gloriosa' } satisfies Record<EquipmentRarity, string>)[rarity];
  return {
    id: `${rarity}-${slot}-${victories + 1}`,
    name,
    rarity,
    slot,
    attackBonus: slot === 'weapon' ? bonus : 0,
    armorBonus: slot === 'armor' ? bonus : 0
  };
}

function appendLog(state: GameState, message: string): GameState {
  return { ...state, log: addLog(state.log, message) };
}

function addLog(log: string[], message: string): string[] {
  return [...log, message].slice(-5);
}