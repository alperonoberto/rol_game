// Reglas puras de Umbra: generación de mazmorras, turnos, combate, progresión y botín.
// Todo es determinista a partir de la semilla guardada en el estado, así una partida
// guardada continúa exactamente donde se dejó.

export type PlayerClass = 'caballero' | 'mago' | 'bardo';
export type GameStatus = 'active' | 'defeat';
export type OutfitId = 'acero' | 'musgo' | 'granate';
export type TraitId = 'cicatriz' | 'trenza' | 'diadema';
export type EquipmentRarity = 'basica' | 'royale' | 'gloriosa';
export type EquipmentSlot = 'weapon' | 'armor' | 'charm';
export type EnemyKind =
  | 'rata' | 'murcielago' | 'esqueleto' | 'espectro' | 'necrofago' | 'arquero' | 'hinchado'
  | 'acolito' | 'caido' | 'gargola' | 'nigromante' | 'sombra'
  | 'guardian' | 'reina' | 'rey';
export type EnemyAI = 'melee' | 'fast' | 'erratic' | 'ranged' | 'kiter' | 'bomber' | 'healer' | 'summoner' | 'boss';
export type HazardKind = 'slam' | 'wail' | 'bones' | 'blast';
export type PropKind = 'door' | 'barrel' | 'pillar' | 'chest' | 'stairs' | 'merchant';
export type PickupKind = 'gold' | 'potion';
export type LogTone = 'info' | 'hit' | 'hurt' | 'loot' | 'level' | 'danger';
export type PerkId =
  | 'vigor' | 'filo' | 'coraza' | 'certero' | 'reflejos' | 'sed'
  | 'arcano' | 'alquimia' | 'codicia' | 'verdugo' | 'espinas' | 'aliento';
export type ActorRef = 'player' | number;

export interface Position { x: number; y: number; }

export interface PlayerAppearance { outfit: OutfitId; trait: TraitId; }

export interface Equipment {
  id: string;
  name: string;
  rarity: EquipmentRarity;
  slot: EquipmentSlot;
  attack: number;
  armor: number;
  maxHp: number;
  crit: number;
  dodge: number;
}

export interface Player {
  name: string;
  class: PlayerClass;
  outfit: OutfitId;
  trait: TraitId;
  level: number;
  xp: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  attack: number;
  armor: number;
  crit: number;
  dodge: number;
  lifesteal: number;
  thorns: number;
  executioner: number;
  potionPower: number;
  goldFind: number;
  potions: number;
  gold: number;
  guard: boolean;
  lastStandUsed: boolean;
  position: Position;
  equipment: Equipment[];
  perks: PerkId[];
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  name: string;
  elite: boolean;
  hp: number;
  maxHp: number;
  attack: number;
  armor: number;
  range: number;
  xp: number;
  gold: number;
  dodge: number;
  awake: boolean;
  stunned: number;
  /** Contador genérico de habilidades (recarga, turnos de jefe, hinchazón…). */
  cooldown: number;
  /** Fase de combate de los jefes: 2 cuando bajan del 50 % de salud. */
  phase: number;
  position: Position;
}

export interface Hazard extends Position { damage: number; kind: HazardKind; source: number; }

export interface Prop extends Position { id: number; kind: PropKind; open?: boolean; }
export interface Pickup extends Position { id: number; kind: PickupKind; amount: number; }

export interface ShopOffer {
  id: string;
  kind: 'potion' | 'heal' | 'perk' | 'item';
  name: string;
  description: string;
  price: number;
  sold: boolean;
  item?: Equipment;
  perk?: PerkId;
}

export interface LogEntry { text: string; tone: LogTone; }

export interface RunStats { kills: number; goldEarned: number; damageDealt: number; bossKills: number; chests: number; }

export interface GameState {
  version: 2;
  rng: number;
  nextId: number;
  floor: number;
  width: number;
  height: number;
  tiles: string;        // '#' muro, '.' suelo, ' ' vacío
  discovered: string;   // '1' explorado, '0' desconocido
  props: Prop[];
  pickups: Pickup[];
  torches: Position[];
  enemies: Enemy[];
  hazards: Hazard[];
  player: Player;
  status: GameStatus;
  turn: number;
  log: LogEntry[];
  perkChoices: PerkId[] | null;
  pendingLevelUps: number;
  loot: Equipment | null;
  shop: ShopOffer[];
  shopOpen: boolean;
  stats: RunStats;
}

export type GameEvent =
  | { type: 'move'; actor: ActorRef; from: Position; to: Position }
  | { type: 'attack'; actor: ActorRef; target: ActorRef; from: Position; to: Position; style: 'melee' | 'ranged'; ability: boolean }
  | { type: 'damage'; target: ActorRef; at: Position; amount: number; crit: boolean; dodged: boolean; blocked: boolean }
  | { type: 'heal'; at: Position; amount: number }
  | { type: 'death'; target: number; at: Position; boss: boolean }
  | { type: 'open'; prop: number; at: Position; kind: PropKind }
  | { type: 'break'; prop: number; at: Position }
  | { type: 'pickup'; kind: PickupKind; amount: number; at: Position }
  | { type: 'stun'; target: number; at: Position }
  | { type: 'spawn'; target: number; at: Position }
  | { type: 'levelup'; level: number }
  | { type: 'laststand'; at: Position }
  | { type: 'bump'; at: Position }
  | { type: 'shop' }
  | { type: 'telegraph'; tiles: Position[]; kind: HazardKind; source: number }
  | { type: 'hazard'; tiles: Position[]; kind: HazardKind }
  | { type: 'phase'; target: number; at: Position; name: string }
  | { type: 'teleport'; actor: number; from: Position; to: Position }
  | { type: 'enemyheal'; target: number; at: Position; amount: number }
  | { type: 'bosswake'; target: number; name: string; title: string };

export interface TurnResult { state: GameState; events: GameEvent[]; tookTurn: boolean; }

export interface PerkInfo { id: PerkId; name: string; description: string; icon: string; }

export const VISION_RADIUS = 6;
export const BOSS_EVERY = 5;
export const MERCHANT_EVERY = 3;
export const DEFAULT_APPEARANCE: PlayerAppearance = { outfit: 'acero', trait: 'cicatriz' };
const MAX_LOG = 7;

// ---------------------------------------------------------------- datos

export const CLASS_INFO: Record<PlayerClass, {
  name: string; title: string; description: string; range: number;
  ability: string; abilityText: string; abilityCost: number;
}> = {
  caballero: {
    name: 'Caballero', title: 'Vanguardia', range: 1, abilityCost: 3,
    description: 'Mucha salud y armadura. Combate cuerpo a cuerpo y aguanta lo que otros no.',
    ability: 'Golpe de guardia', abilityText: 'Golpe brutal (×2,1) que además reduce mucho el siguiente daño recibido.'
  },
  mago: {
    name: 'Mago', title: 'Arcanista', range: 3, abilityCost: 5,
    description: 'Frágil pero ataca a distancia. Sus ascuas explotan y alcanzan a los enemigos cercanos.',
    ability: 'Ascua del vacío', abilityText: 'Daño enorme (×2,2) al objetivo y la mitad a los enemigos pegados a él.'
  },
  bardo: {
    name: 'Bardo', title: 'Trovador', range: 2, abilityCost: 3,
    description: 'Ágil y versátil. Aturde, se cura y esquiva más que nadie.',
    ability: 'Acorde disonante', abilityText: 'Daño (×1,4), aturde un turno (no a los jefes) y te cura.'
  }
};

const CLASS_STATS: Record<PlayerClass, Pick<Player, 'maxHp' | 'maxMana' | 'attack' | 'armor' | 'crit' | 'dodge'>> = {
  caballero: { maxHp: 76, maxMana: 6, attack: 10, armor: 5, crit: 0.05, dodge: 0.03 },
  mago: { maxHp: 36, maxMana: 12, attack: 8, armor: 1, crit: 0.08, dodge: 0.05 },
  bardo: { maxHp: 48, maxMana: 9, attack: 7, armor: 2, crit: 0.07, dodge: 0.1 }
};

interface EnemyTemplate {
  name: string; epithet: string; description: string; ai: EnemyAI;
  hp: number; attack: number; armor: number; range: number; dodge: number;
  xp: number; gold: [number, number]; minFloor: number; maxFloor: number; weight: number;
  boss?: boolean; title?: string;
}

// Las estadísticas son las de la profundidad 1; makeEnemy las escala con el piso.
// Cada enemigo tiene una franja de pisos: los débiles desaparecen y llegan otros más peligrosos.
export const ENEMY_INFO: Record<EnemyKind, EnemyTemplate> = {
  rata: { name: 'Rata de osario', epithet: 'ALIMAÑA · VELOZ', description: 'Avanza dos casillas por turno.', ai: 'fast', hp: 9, attack: 4, armor: 0, range: 1, dodge: 0, xp: 4, gold: [0, 1], minFloor: 1, maxFloor: 6, weight: 5 },
  murcielago: { name: 'Murciélago de cripta', epithet: 'ALIMAÑA · ERRÁTICO', description: 'Vuela de forma imprevisible y esquiva golpes.', ai: 'erratic', hp: 7, attack: 3, armor: 0, range: 1, dodge: 0.2, xp: 3, gold: [0, 1], minFloor: 1, maxFloor: 8, weight: 4 },
  esqueleto: { name: 'Esqueleto', epithet: 'NO MUERTO', description: 'Lento pero tenaz.', ai: 'melee', hp: 16, attack: 6, armor: 2, range: 1, dodge: 0, xp: 7, gold: [0, 2], minFloor: 1, maxFloor: 11, weight: 4 },
  espectro: { name: 'Espectro', epithet: 'APARICIÓN · DISTANCIA', description: 'Ataca a distancia.', ai: 'ranged', hp: 12, attack: 5, armor: 0, range: 3, dodge: 0.05, xp: 8, gold: [1, 2], minFloor: 2, maxFloor: 12, weight: 3 },
  necrofago: { name: 'Necrófago', epithet: 'BESTIA', description: 'Resistente y de golpe duro.', ai: 'melee', hp: 26, attack: 8, armor: 1, range: 1, dodge: 0, xp: 12, gold: [1, 3], minFloor: 3, maxFloor: 14, weight: 3 },
  arquero: { name: 'Arquero esquelético', epithet: 'NO MUERTO · DISTANCIA', description: 'Dispara desde lejos y a veces retrocede si te acercas.', ai: 'kiter', hp: 11, attack: 4, armor: 1, range: 3, dodge: 0.05, xp: 10, gold: [1, 3], minFloor: 4, maxFloor: 99, weight: 3 },
  hinchado: { name: 'Hinchado', epithet: 'BESTIA · EXPLOSIVO', description: 'Se hincha y estalla a tu lado. También revienta al morir: mátalo de lejos.', ai: 'bomber', hp: 14, attack: 10, armor: 0, range: 1, dodge: 0, xp: 9, gold: [1, 2], minFloor: 5, maxFloor: 99, weight: 2 },
  acolito: { name: 'Acólito del velo', epithet: 'CULTISTA · SANADOR', description: 'Cura a sus aliados heridos. Mátalo primero.', ai: 'healer', hp: 13, attack: 4, armor: 0, range: 3, dodge: 0.05, xp: 12, gold: [2, 4], minFloor: 6, maxFloor: 99, weight: 2 },
  caido: { name: 'Caballero caído', epithet: 'NO MUERTO · ACORAZADO', description: 'Armadura pesada y golpes brutales.', ai: 'melee', hp: 26, attack: 9, armor: 4, range: 1, dodge: 0, xp: 18, gold: [2, 4], minFloor: 8, maxFloor: 99, weight: 3 },
  gargola: { name: 'Gárgola', epithet: 'PIEDRA VIVA', description: 'Su piel de piedra absorbe gran parte del daño.', ai: 'melee', hp: 22, attack: 8, armor: 6, range: 1, dodge: 0, xp: 18, gold: [1, 3], minFloor: 10, maxFloor: 99, weight: 2 },
  nigromante: { name: 'Nigromante', epithet: 'CULTISTA · INVOCADOR', description: 'Levanta esqueletos de entre los muertos.', ai: 'summoner', hp: 18, attack: 6, armor: 1, range: 3, dodge: 0.05, xp: 24, gold: [3, 5], minFloor: 12, maxFloor: 99, weight: 2 },
  sombra: { name: 'Sombra', epithet: 'APARICIÓN · VELOZ', description: 'Rapidísima y difícil de acertar.', ai: 'fast', hp: 18, attack: 9, armor: 0, range: 1, dodge: 0.25, xp: 22, gold: [1, 3], minFloor: 14, maxFloor: 99, weight: 3 },
  guardian: { name: 'Guardián hueco', title: 'Señor de las criptas', epithet: 'JEFE · NO MUERTO', description: 'Golpe sísmico en área e invoca esqueletos.', ai: 'boss', boss: true, hp: 85, attack: 9, armor: 3, range: 1, dodge: 0, xp: 55, gold: [20, 30], minFloor: 99, maxFloor: 99, weight: 0 },
  reina: { name: 'Reina espectral', title: 'La que llora en la niebla', epithet: 'JEFA · APARICIÓN', description: 'Lamentos en cruz, rayos a distancia y teletransporte.', ai: 'boss', boss: true, hp: 80, attack: 7, armor: 1, range: 3, dodge: 0.1, xp: 70, gold: [25, 35], minFloor: 99, maxFloor: 99, weight: 0 },
  rey: { name: 'Rey cadáver', title: 'Soberano del osario', epithet: 'JEFE · NO MUERTO', description: 'Lluvia de huesos, drenaje de vida e invocaciones.', ai: 'boss', boss: true, hp: 110, attack: 11, armor: 4, range: 3, dodge: 0, xp: 85, gold: [30, 40], minFloor: 99, maxFloor: 99, weight: 0 }
};

export const BOSS_ORDER: EnemyKind[] = ['guardian', 'reina', 'rey'];

export function isBoss(enemy: Pick<Enemy, 'kind'>): boolean {
  return !!ENEMY_INFO[enemy.kind].boss;
}

export function bossForFloor(floor: number): EnemyKind {
  return BOSS_ORDER[(Math.floor(floor / BOSS_EVERY) - 1) % BOSS_ORDER.length];
}

export const PERKS: Record<PerkId, PerkInfo> = {
  vigor: { id: 'vigor', name: 'Vigor', description: '+14 de salud máxima y te curas 14.', icon: '♥' },
  filo: { id: 'filo', name: 'Filo templado', description: '+2 de ataque.', icon: '†' },
  coraza: { id: 'coraza', name: 'Coraza', description: '+2 de armadura.', icon: '▣' },
  certero: { id: 'certero', name: 'Ojo certero', description: '+8 % de probabilidad de crítico.', icon: '✶' },
  reflejos: { id: 'reflejos', name: 'Reflejos', description: '+6 % de esquiva.', icon: '≈' },
  sed: { id: 'sed', name: 'Sed de sangre', description: 'Recuperas 2 de salud con cada golpe que das.', icon: '◆' },
  arcano: { id: 'arcano', name: 'Pozo arcano', description: '+3 de energía máxima y la recuperas toda.', icon: '◈' },
  alquimia: { id: 'alquimia', name: 'Alquimista', description: '+2 pociones y cada una cura 8 más.', icon: '!' },
  codicia: { id: 'codicia', name: 'Codicia', description: '+25 % de oro encontrado.', icon: '¤' },
  verdugo: { id: 'verdugo', name: 'Verdugo', description: '+60 % de daño a enemigos por debajo del 35 % de vida.', icon: '✠' },
  espinas: { id: 'espinas', name: 'Espinas', description: 'Quien te golpee cuerpo a cuerpo recibe 4 de daño.', icon: '✧' },
  aliento: { id: 'aliento', name: 'Último aliento', description: 'Una vez por partida, sobrevives a un golpe mortal con 1 de vida.', icon: '☥' }
};

// ---------------------------------------------------------------- utilidades

const key = (p: Position) => `${p.x},${p.y}`;
export const samePos = (a: Position, b: Position) => a.x === b.x && a.y === b.y;
export const manhattan = (a: Position, b: Position) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const DIRS: Position[] = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];

function nextRandom(state: { rng: number }): number {
  // mulberry32
  let t = (state.rng = (state.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const randInt = (s: { rng: number }, min: number, max: number) => min + Math.floor(nextRandom(s) * (max - min + 1));
const chance = (s: { rng: number }, p: number) => nextRandom(s) < p;
function pick<T>(s: { rng: number }, list: readonly T[]): T { return list[Math.floor(nextRandom(s) * list.length)]; }
function shuffle<T>(s: { rng: number }, list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom(s) * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function tileAt(state: Pick<GameState, 'tiles' | 'width' | 'height'>, x: number, y: number): string {
  if (x < 0 || y < 0 || x >= state.width || y >= state.height) return ' ';
  return state.tiles[y * state.width + x];
}

export function isDiscovered(state: GameState, p: Position): boolean {
  return state.discovered[p.y * state.width + p.x] === '1';
}

export function xpToNext(level: number): number {
  return 18 + (level - 1) * 14;
}

export function enemyAt(state: GameState, p: Position): Enemy | undefined {
  return state.enemies.find((e) => samePos(e.position, p));
}

export function propAt(state: GameState, p: Position): Prop | undefined {
  return state.props.find((item) => samePos(item, p));
}

function blocksMovement(prop: Prop | undefined): boolean {
  if (!prop) return false;
  if (prop.kind === 'stairs') return false;
  if (prop.kind === 'door') return !prop.open;
  if (prop.kind === 'chest') return true;
  return true;
}

function blocksSight(state: GameState, x: number, y: number): boolean {
  if (tileAt(state, x, y) !== '.') return true;
  const prop = state.props.find((item) => item.x === x && item.y === y);
  return !!prop && prop.kind === 'door' && !prop.open;
}

export function hasLineOfSight(state: GameState, from: Position, to: Position): boolean {
  let x0 = from.x, y0 = from.y;
  const x1 = to.x, y1 = to.y;
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  while (!(x0 === x1 && y0 === y1)) {
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
    if (x0 === x1 && y0 === y1) break;
    if (blocksSight(state, x0, y0)) return false;
  }
  return true;
}

export function isVisible(state: GameState, p: Position): boolean {
  const from = state.player.position;
  const dx = p.x - from.x, dy = p.y - from.y;
  if (dx * dx + dy * dy > VISION_RADIUS * VISION_RADIUS + 1) return false;
  return hasLineOfSight(state, from, p);
}

export function visibleCells(state: GameState): Set<string> {
  const result = new Set<string>();
  const { x: px, y: py } = state.player.position;
  for (let y = py - VISION_RADIUS; y <= py + VISION_RADIUS; y++) {
    for (let x = px - VISION_RADIUS; x <= px + VISION_RADIUS; x++) {
      if (x < 0 || y < 0 || x >= state.width || y >= state.height) continue;
      if (tileAt(state, x, y) === ' ') continue;
      if (isVisible(state, { x, y })) result.add(`${x},${y}`);
    }
  }
  return result;
}

function reveal(state: GameState): GameState {
  const cells = state.discovered.split('');
  for (const cell of visibleCells(state)) {
    const [x, y] = cell.split(',').map(Number);
    cells[y * state.width + x] = '1';
  }
  return { ...state, discovered: cells.join('') };
}

function addLog(state: GameState, text: string, tone: LogTone = 'info'): GameState {
  if (state.log[state.log.length - 1]?.text === text) return state;
  return { ...state, log: [...state.log, { text, tone }].slice(-MAX_LOG) };
}

function isPassable(state: GameState, p: Position, ignoreEnemies = false): boolean {
  if (tileAt(state, p.x, p.y) !== '.') return false;
  if (blocksMovement(propAt(state, p))) return false;
  if (!ignoreEnemies && enemyAt(state, p)) return false;
  return true;
}

/** Mapa de distancias BFS desde un origen por casillas transitables (sin contar enemigos). */
function distanceMap(state: GameState, origin: Position, limit = 40): Map<string, number> {
  const dist = new Map<string, number>([[key(origin), 0]]);
  const queue: Position[] = [origin];
  while (queue.length) {
    const current = queue.shift()!;
    const d = dist.get(key(current))!;
    if (d >= limit) continue;
    for (const dir of DIRS) {
      const next = { x: current.x + dir.x, y: current.y + dir.y };
      const k = key(next);
      if (dist.has(k)) continue;
      const prop = propAt(state, next);
      const walkable = tileAt(state, next.x, next.y) === '.' && (!blocksMovement(prop) || prop?.kind === 'door');
      if (!walkable) continue;
      dist.set(k, d + 1);
      queue.push(next);
    }
  }
  return dist;
}

/** Siguiente paso del jugador hacia una casilla explorada (para caminar con un clic). */
export function nextStepToward(state: GameState, target: Position): Position | null {
  if (samePos(target, state.player.position)) return null;
  const dist = new Map<string, number>([[key(target), 0]]);
  const queue: Position[] = [target];
  while (queue.length) {
    const current = queue.shift()!;
    const d = dist.get(key(current))!;
    for (const dir of DIRS) {
      const next = { x: current.x + dir.x, y: current.y + dir.y };
      const k = key(next);
      if (dist.has(k)) continue;
      if (samePos(next, state.player.position)) {
        return current;
      }
      if (tileAt(state, next.x, next.y) !== '.' || !isDiscovered(state, next)) continue;
      const prop = propAt(state, next);
      if (prop && prop.kind !== 'stairs' && prop.kind !== 'door' && prop.kind !== 'barrel') continue;
      if (enemyAt(state, next)) continue;
      dist.set(k, d + 1);
      queue.push(next);
    }
  }
  return null;
}

// ---------------------------------------------------------------- creación de partida

export function createGame(name: string, playerClass: PlayerClass, appearance: PlayerAppearance = DEFAULT_APPEARANCE, seed = Date.now()): GameState {
  const base = CLASS_STATS[playerClass];
  const player: Player = {
    name, class: playerClass, outfit: appearance.outfit, trait: appearance.trait,
    level: 1, xp: 0,
    hp: base.maxHp, maxHp: base.maxHp, mana: base.maxMana, maxMana: base.maxMana,
    attack: base.attack, armor: base.armor, crit: base.crit, dodge: base.dodge,
    lifesteal: 0, thorns: 0, executioner: 0, potionPower: 20, goldFind: 1,
    potions: 2, gold: 0, guard: false, lastStandUsed: false,
    position: { x: 0, y: 0 },
    equipment: startingEquipment(playerClass),
    perks: []
  };
  const shell: GameState = {
    version: 2, rng: seed | 0, nextId: 1, floor: 0, width: 0, height: 0, tiles: '', discovered: '',
    props: [], pickups: [], torches: [], enemies: [], hazards: [], player, status: 'active', turn: 1,
    log: [], perkChoices: null, pendingLevelUps: 0, loot: null, shop: [], shopOpen: false,
    stats: { kills: 0, goldEarned: 0, damageDealt: 0, bossKills: 0, chests: 0 }
  };
  const state = generateFloor(shell, 1);
  return addLog(state, `${name} desciende a las Criptas de Aldren. Encuentra la escalera.`, 'level');
}

function startingEquipment(playerClass: PlayerClass): Equipment[] {
  const names: Record<PlayerClass, [string, string]> = {
    caballero: ['Espada de guardia', 'Cota remendada'],
    mago: ['Bastón de fresno', 'Túnica de aprendiz'],
    bardo: ['Laúd de viaje', 'Jubón de trovador']
  };
  const empty = { attack: 0, armor: 0, maxHp: 0, crit: 0, dodge: 0, rarity: 'basica' as const };
  return [
    { id: `${playerClass}-weapon`, name: names[playerClass][0], slot: 'weapon', ...empty },
    { id: `${playerClass}-armor`, name: names[playerClass][1], slot: 'armor', ...empty }
  ];
}

interface Room { x: number; y: number; w: number; h: number; }
const roomCenter = (r: Room): Position => ({ x: r.x + Math.floor(r.w / 2), y: r.y + Math.floor(r.h / 2) });

function generateFloor(previous: GameState, floor: number): GameState {
  const s = { rng: previous.rng };
  const size = Math.min(22, 15 + Math.floor((floor - 1) / 2));
  const width = size, height = size;
  const grid: string[] = new Array(width * height).fill(' ');
  const set = (x: number, y: number, v: string) => { grid[y * width + x] = v; };
  const get = (x: number, y: number) => (x < 0 || y < 0 || x >= width || y >= height) ? ' ' : grid[y * width + x];

  const bossFloor = floor % BOSS_EVERY === 0;
  let rooms: Room[] = [];
  const targetRooms = Math.min(9, 5 + Math.floor(floor / 3));
  for (let tries = 0; tries < 30 && rooms.length < 4; tries++) {
    const placed: Room[] = [];
    for (let attempt = 0; attempt < 150 && placed.length < targetRooms; attempt++) {
      const big = bossFloor && placed.length === 1;
      const w = big ? 7 : randInt(s, 3, size > 16 ? 6 : 5);
      const h = big ? 7 : randInt(s, 3, size > 16 ? 6 : 5);
      const x = randInt(s, 1, width - w - 2);
      const y = randInt(s, 1, height - h - 2);
      const overlaps = placed.some((r) => x <= r.x + r.w + 1 && x + w + 1 >= r.x && y <= r.y + r.h + 1 && y + h + 1 >= r.y);
      if (!overlaps) placed.push({ x, y, w, h });
    }
    if (placed.length > rooms.length) rooms = placed;
  }
  if (rooms.length < 3) {
    // Respaldo determinista: tres salas en diagonal, siempre caben.
    rooms = [{ x: 1, y: 1, w: 4, h: 4 }, { x: Math.floor(width / 2) - 2, y: Math.floor(height / 2) - 2, w: 4, h: 4 }, { x: width - 6, y: height - 6, w: 4, h: 4 }];
  }
  for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) set(x, y, '.');

  const inRoom = (x: number, y: number) => rooms.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h);
  const corridorCells: Position[] = [];
  const carve = (x: number, y: number) => { if (get(x, y) !== '.') { set(x, y, '.'); corridorCells.push({ x, y }); } };
  for (let i = 1; i < rooms.length; i++) {
    const a = roomCenter(rooms[i - 1]);
    const b = roomCenter(rooms[i]);
    if (chance(s, 0.5)) {
      for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) carve(x, a.y);
      for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) carve(b.x, y);
    } else {
      for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) carve(a.x, y);
      for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) carve(x, b.y);
    }
  }
  // Un pasillo extra crea un circuito para que no todo sea lineal.
  if (rooms.length > 3) {
    const a = roomCenter(rooms[0]);
    const b = roomCenter(rooms[rooms.length - 1]);
    for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) carve(x, a.y);
    for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) carve(b.x, y);
  }

  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (get(x, y) !== ' ') continue;
    let nearFloor = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (get(x + dx, y + dy) === '.') nearFloor = true;
    if (nearFloor) set(x, y, '#');
  }
  const tiles = grid.join('');

  let nextId = previous.nextId;
  const props: Prop[] = [];
  const pickups: Pickup[] = [];
  const enemies: Enemy[] = [];
  const occupied = new Set<string>();
  const start = roomCenter(rooms[0]);
  occupied.add(key(start));

  // Escalera en la sala más lejana (por recorrido real).
  const probe = { tiles, width, height } as GameState;
  const dist = distanceMapRaw(probe, start);
  const roomDistance = (r: Room) => dist.get(key(roomCenter(r))) ?? 0;
  const farthest = rooms.slice(1).reduce((best, r) => roomDistance(r) > roomDistance(best) ? r : best, rooms[rooms.length - 1]);
  const stairs = roomCenter(farthest);
  props.push({ id: nextId++, kind: 'stairs', ...stairs });
  occupied.add(key(stairs));

  const freeCellIn = (r: Room, avoidEdges = false): Position | null => {
    for (let i = 0; i < 30; i++) {
      const p = {
        x: randInt(s, r.x + (avoidEdges ? 1 : 0), r.x + r.w - 1 - (avoidEdges ? 1 : 0)),
        y: randInt(s, r.y + (avoidEdges ? 1 : 0), r.y + r.h - 1 - (avoidEdges ? 1 : 0))
      };
      if (!occupied.has(key(p))) { occupied.add(key(p)); return p; }
    }
    return null;
  };

  // Puertas en entradas de pasillo.
  for (const c of corridorCells) {
    if (inRoom(c.x, c.y)) continue;
    const horizontal = get(c.x - 1, c.y) === '.' && get(c.x + 1, c.y) === '.' && get(c.x, c.y - 1) === '#' && get(c.x, c.y + 1) === '#';
    const vertical = get(c.x, c.y - 1) === '.' && get(c.x, c.y + 1) === '.' && get(c.x - 1, c.y) === '#' && get(c.x + 1, c.y) === '#';
    const touchesRoom = DIRS.some((d) => inRoom(c.x + d.x, c.y + d.y));
    if ((horizontal || vertical) && touchesRoom && !occupied.has(key(c)) && chance(s, 0.28)) {
      props.push({ id: nextId++, kind: 'door', open: false, ...c });
      occupied.add(key(c));
    }
  }

  // Pilares en salas grandes (sin bloquear el centro).
  for (const r of rooms) {
    if (r.w >= 5 && r.h >= 5) {
      for (const p of [{ x: r.x + 1, y: r.y + 1 }, { x: r.x + r.w - 2, y: r.y + r.h - 2 }, { x: r.x + r.w - 2, y: r.y + 1 }, { x: r.x + 1, y: r.y + r.h - 2 }]) {
        if (!occupied.has(key(p)) && chance(s, 0.55)) { props.push({ id: nextId++, kind: 'pillar', ...p }); occupied.add(key(p)); }
      }
    }
  }

  const otherRooms = rooms.filter((r) => r !== rooms[0]);

  // Mercader.
  if (floor % MERCHANT_EVERY === 0) {
    const room = otherRooms.find((r) => r !== farthest) ?? farthest;
    const p = freeCellIn(room, room.w > 2 && room.h > 2);
    if (p) props.push({ id: nextId++, kind: 'merchant', ...p });
  }

  // Cofres, barriles y oro.
  const chests = floor === 1 ? 1 : randInt(s, 1, 2);
  for (let i = 0; i < chests; i++) {
    const p = freeCellIn(pick(s, otherRooms), true) ?? freeCellIn(pick(s, otherRooms));
    if (p) props.push({ id: nextId++, kind: 'chest', open: false, ...p });
  }
  for (let i = 0, n = randInt(s, 4, 7); i < n; i++) {
    const p = freeCellIn(pick(s, rooms));
    if (p) props.push({ id: nextId++, kind: 'barrel', ...p });
  }
  for (let i = 0, n = randInt(s, 1, 2); i < n; i++) {
    const p = freeCellIn(pick(s, rooms));
    if (p) pickups.push({ id: nextId++, kind: 'gold', amount: randInt(s, 2, 4) + floor, ...p });
  }
  if (chance(s, 0.3)) {
    const p = freeCellIn(pick(s, otherRooms));
    if (p) pickups.push({ id: nextId++, kind: 'potion', amount: 1, ...p });
  }

  // Enemigos.
  const spawnEnemy = (kind: EnemyKind, p: Position, elite = false) => {
    enemies.push(makeEnemy(s, nextId++, kind, floor, p, elite));
  };
  if (bossFloor) {
    const boss = bossForFloor(floor);
    spawnEnemy(boss, stairsNeighbor(probe, stairs, occupied) ?? stairs);
    const escorts: EnemyKind[] = boss === 'reina' ? ['espectro', 'esqueleto'] : boss === 'rey' ? ['acolito', 'esqueleto'] : ['esqueleto', 'esqueleto'];
    for (const escort of escorts) {
      const p = freeCellIn(farthest);
      if (p) spawnEnemy(escort, p);
    }
  }
  const count = Math.min(12, 4 + floor) - (bossFloor ? 2 : 0);
  const pool = (Object.keys(ENEMY_INFO) as EnemyKind[]).filter((k) => ENEMY_INFO[k].minFloor <= floor && ENEMY_INFO[k].maxFloor >= floor && ENEMY_INFO[k].weight > 0);
  for (let i = 0; i < count; i++) {
    const room = pick(s, otherRooms);
    const p = freeCellIn(room);
    if (!p || manhattan(p, start) < 6) continue;
    const total = pool.reduce((sum, k) => sum + ENEMY_INFO[k].weight, 0);
    let roll = nextRandom(s) * total;
    let kind = pool[0];
    for (const k of pool) { roll -= ENEMY_INFO[k].weight; if (roll <= 0) { kind = k; break; } }
    spawnEnemy(kind, p, floor >= 2 && chance(s, 0.08 + floor * 0.01));
  }

  // Antorchas en muros que dan a una sala.
  const torches: Position[] = [];
  for (const r of rooms) {
    const candidates: Position[] = [];
    for (let x = r.x; x < r.x + r.w; x++) { if (get(x, r.y - 1) === '#') candidates.push({ x, y: r.y - 1 }); }
    for (let y = r.y; y < r.y + r.h; y++) { if (get(r.x - 1, y) === '#') candidates.push({ x: r.x - 1, y }); }
    if (candidates.length) torches.push(pick(s, candidates));
  }

  const state: GameState = {
    ...previous,
    rng: s.rng,
    nextId,
    floor,
    width,
    height,
    tiles,
    discovered: '0'.repeat(width * height),
    props,
    pickups,
    torches,
    enemies,
    hazards: [],
    player: { ...previous.player, position: start, guard: false },
    shop: floor % MERCHANT_EVERY === 0 ? createShop(s, previous.player, floor) : [],
    shopOpen: false
  };
  state.rng = s.rng;
  return reveal(state);
}

function stairsNeighbor(state: GameState, stairs: Position, occupied: Set<string>): Position | null {
  for (const d of [...DIRS, { x: 1, y: 1 }, { x: -1, y: -1 }]) {
    const p = { x: stairs.x + d.x, y: stairs.y + d.y };
    if (tileAt(state, p.x, p.y) === '.' && !occupied.has(key(p))) { occupied.add(key(p)); return p; }
  }
  return null;
}

function distanceMapRaw(state: Pick<GameState, 'tiles' | 'width' | 'height'>, origin: Position): Map<string, number> {
  const dist = new Map<string, number>([[key(origin), 0]]);
  const queue = [origin];
  while (queue.length) {
    const c = queue.shift()!;
    for (const d of DIRS) {
      const n = { x: c.x + d.x, y: c.y + d.y };
      if (dist.has(key(n)) || tileAt(state, n.x, n.y) !== '.') continue;
      dist.set(key(n), dist.get(key(c))! + 1);
      queue.push(n);
    }
  }
  return dist;
}

function makeEnemy(s: { rng: number }, id: number, kind: EnemyKind, floor: number, position: Position, elite: boolean): Enemy {
  const t = ENEMY_INFO[kind];
  const depth = floor - 1;
  // Los jefes escalan de forma lineal: su peligro está en sus ataques, no en una barra interminable.
  const hpMult = t.boss ? 1 + 0.27 * depth : (1 + 0.3 * depth + 0.015 * depth * depth) * (elite ? 1.7 : 1);
  const maxHp = Math.round(t.hp * hpMult);
  // A partir del cuarto jefe se repite la rotación, más fuerte y con apellido.
  const cycle = t.boss ? Math.floor((Math.floor(floor / BOSS_EVERY) - 1) / BOSS_ORDER.length) : 0;
  const name = elite ? `${t.name} élite` : cycle > 0 ? `${t.name} ${['', 'ascendido', 'eterno', 'primigenio'][Math.min(3, cycle)]}` : t.name;
  return {
    id, kind, elite, name,
    hp: maxHp, maxHp,
    attack: Math.round((t.attack + 1.2 * depth + 0.035 * depth * depth) * (elite ? 1.25 : 1)),
    armor: t.armor + Math.floor(depth / 3),
    range: t.range,
    dodge: t.dodge,
    xp: Math.round(t.xp * (1 + 0.12 * depth) * (elite ? 2 : 1)),
    gold: Math.round(randInt(s, t.gold[0], t.gold[1]) * (1 + 0.1 * depth) * (elite ? 2 : 1)),
    awake: false,
    stunned: 0,
    cooldown: 0,
    phase: 1,
    position
  };
}

// ---------------------------------------------------------------- botín y tienda

const WEAPON_BASES: Record<PlayerClass, string[]> = {
  caballero: ['Espada', 'Mandoble', 'Hacha', 'Maza'],
  mago: ['Bastón', 'Vara', 'Grimorio', 'Cetro'],
  bardo: ['Laúd', 'Flauta', 'Arpa', 'Viola']
};
const ARMOR_BASES: Record<PlayerClass, string[]> = {
  caballero: ['Cota', 'Peto', 'Coraza', 'Loriga'],
  mago: ['Túnica', 'Manto', 'Hábito', 'Sayo'],
  bardo: ['Jubón', 'Capa', 'Chaleco', 'Gabán']
};
const CHARM_BASES = ['Amuleto', 'Anillo', 'Talismán', 'Relicario'];
const SUFFIXES: Record<EquipmentRarity, string[]> = {
  basica: ['de la cripta', 'del osario', 'de hierro viejo', 'de ceniza'],
  royale: ['del alba gris', 'de los vigías', 'de plata lunar', 'del cuervo'],
  gloriosa: ['de los reyes caídos', 'de la última vigilia', 'del sol negro', 'de Aldren']
};

export function createLoot(state: { rng: number }, player: Player, floor: number, forced?: EquipmentRarity): Equipment {
  const roll = nextRandom(state);
  const glorious = Math.min(0.3, 0.03 + 0.02 * floor);
  const royal = Math.min(0.5, 0.22 + 0.025 * floor);
  const rarity: EquipmentRarity = forced ?? (roll < glorious ? 'gloriosa' : roll < glorious + royal ? 'royale' : 'basica');
  const slot: EquipmentSlot = pick(state, ['weapon', 'weapon', 'armor', 'armor', 'charm'] as const);
  const mult = rarity === 'gloriosa' ? 2.4 : rarity === 'royale' ? 1.6 : 1;
  const item: Equipment = {
    id: `item-${Math.floor(nextRandom(state) * 1e9)}`, name: '', rarity, slot,
    attack: 0, armor: 0, maxHp: 0, crit: 0, dodge: 0
  };
  let base: string;
  if (slot === 'weapon') {
    base = pick(state, WEAPON_BASES[player.class]);
    item.attack = Math.max(1, Math.round((1 + floor * 0.3) * mult));
    if (rarity !== 'basica') item.crit = rarity === 'gloriosa' ? 0.06 : 0.03;
  } else if (slot === 'armor') {
    base = pick(state, ARMOR_BASES[player.class]);
    item.armor = Math.max(1, Math.round((0.6 + floor * 0.2) * mult));
    item.maxHp = Math.round(floor * 1.5 * mult);
  } else {
    base = pick(state, CHARM_BASES);
    item.maxHp = Math.round((4 + floor) * mult);
    if (chance(state, 0.5)) item.crit = +(0.03 * mult).toFixed(2);
    else item.dodge = +(0.025 * mult).toFixed(3);
  }
  item.name = `${base} ${pick(state, SUFFIXES[rarity])}`;
  return item;
}

export function itemPower(item: Equipment | undefined): number {
  if (!item) return 0;
  return item.attack * 3 + item.armor * 3 + item.maxHp * 0.5 + item.crit * 150 + item.dodge * 150;
}

export function equippedIn(player: Player, slot: EquipmentSlot): Equipment | undefined {
  return player.equipment.find((item) => item.slot === slot);
}

export function isEquipmentUpgrade(player: Player, item: Equipment): boolean {
  return itemPower(item) > itemPower(equippedIn(player, item.slot));
}

function createShop(s: { rng: number }, player: Player, floor: number): ShopOffer[] {
  const perkPool = (Object.keys(PERKS) as PerkId[]).filter((p) => p !== 'aliento' || !player.perks.includes('aliento'));
  const perk = pick(s, perkPool);
  const item = createLoot(s, player, floor + 1, chance(s, 0.3) ? 'gloriosa' : 'royale');
  return [
    { id: 'potion', kind: 'potion', name: 'Poción de sangre', description: 'Una poción más para el cinturón. Cada compra la encarece.', price: 22 + floor * 4, sold: false },
    { id: 'heal', kind: 'heal', name: 'Bálsamo de ámbar', description: 'Recupera toda la salud y la energía.', price: 30 + floor * 6, sold: false },
    { id: 'perk', kind: 'perk', name: `Pergamino: ${PERKS[perk].name}`, description: PERKS[perk].description, price: 60 + floor * 12, sold: false, perk },
    { id: 'item', kind: 'item', name: item.name, description: describeItem(item), price: (item.rarity === 'gloriosa' ? 95 : 55) + floor * 10, sold: false, item }
  ];
}

export function describeItem(item: Equipment): string {
  const parts: string[] = [];
  if (item.attack) parts.push(`+${item.attack} ataque`);
  if (item.armor) parts.push(`+${item.armor} armadura`);
  if (item.maxHp) parts.push(`+${item.maxHp} salud`);
  if (item.crit) parts.push(`+${Math.round(item.crit * 100)} % crítico`);
  if (item.dodge) parts.push(`+${Math.round(item.dodge * 1000) / 10} % esquiva`);
  return parts.join(' · ') || 'Sin bonificaciones';
}

// ---------------------------------------------------------------- combate

interface Ctx { state: GameState; events: GameEvent[]; s: { rng: number }; }

function rollDamage(ctx: Ctx, attack: number, armor: number, mult: number): number {
  const variance = 0.85 + nextRandom(ctx.s) * 0.3;
  return Math.max(1, Math.round(attack * mult * variance - armor * 0.7));
}

function grantXp(ctx: Ctx, amount: number): void {
  let player = { ...ctx.state.player, xp: ctx.state.player.xp + amount };
  let levels = 0;
  while (player.xp >= xpToNext(player.level)) {
    player.xp -= xpToNext(player.level);
    player.level += 1;
    player.maxHp += 6;
    player.hp = Math.min(player.maxHp, player.hp + 6 + Math.round(player.maxHp * 0.25));
    player.attack += 1;
    levels += 1;
    ctx.events.push({ type: 'levelup', level: player.level });
  }
  ctx.state = { ...ctx.state, player, pendingLevelUps: ctx.state.pendingLevelUps + levels };
  if (levels) {
    ctx.state = addLog(ctx.state, `¡Nivel ${player.level}! Elige una bendición.`, 'level');
    if (!ctx.state.perkChoices) ctx.state = { ...ctx.state, perkChoices: rollPerkChoices(ctx.s, player) };
  }
}

function rollPerkChoices(s: { rng: number }, player: Player): PerkId[] {
  const pool = (Object.keys(PERKS) as PerkId[]).filter((p) => p !== 'aliento' || !player.perks.includes('aliento'));
  return shuffle(s, pool).slice(0, 3);
}

function addGold(ctx: Ctx, base: number): number {
  const amount = Math.max(1, Math.round(base * ctx.state.player.goldFind));
  ctx.state = {
    ...ctx.state,
    player: { ...ctx.state.player, gold: ctx.state.player.gold + amount },
    stats: { ...ctx.state.stats, goldEarned: ctx.state.stats.goldEarned + amount }
  };
  return amount;
}

function updateEnemy(ctx: Ctx, id: number, patch: Partial<Enemy>): void {
  ctx.state = { ...ctx.state, enemies: ctx.state.enemies.map((e) => e.id === id ? { ...e, ...patch } : e) };
}

function damageEnemy(ctx: Ctx, enemyId: number, amount: number, crit: boolean): void {
  const enemy = ctx.state.enemies.find((e) => e.id === enemyId);
  if (!enemy) return;
  const dealt = Math.min(enemy.hp, amount);
  const hp = enemy.hp - dealt;
  ctx.events.push({ type: 'damage', target: enemyId, at: enemy.position, amount, crit, dodged: false, blocked: false });
  updateEnemy(ctx, enemyId, { hp, awake: true });
  ctx.state = { ...ctx.state, stats: { ...ctx.state.stats, damageDealt: ctx.state.stats.damageDealt + dealt } };

  const boss = isBoss(enemy);
  if (hp > 0) {
    if (boss && enemy.phase === 1 && hp <= enemy.maxHp / 2) enterPhaseTwo(ctx, { ...enemy, hp });
    return;
  }

  ctx.events.push({ type: 'death', target: enemyId, at: enemy.position, boss });
  ctx.state = {
    ...ctx.state,
    enemies: ctx.state.enemies.filter((e) => e.id !== enemyId),
    hazards: ctx.state.hazards.filter((h) => h.source !== enemyId || h.kind === 'blast'),
    stats: { ...ctx.state.stats, kills: ctx.state.stats.kills + 1, bossKills: ctx.state.stats.bossKills + (boss ? 1 : 0) },
    player: { ...ctx.state.player, mana: Math.min(ctx.state.player.maxMana, ctx.state.player.mana + 1) }
  };
  let reward = `+${enemy.xp} XP`;
  if (enemy.gold > 0) {
    const gold = addGold(ctx, enemy.gold);
    ctx.events.push({ type: 'pickup', kind: 'gold', amount: gold, at: enemy.position });
    reward = `+${gold} oro, ${reward}`;
  }
  ctx.state = addLog(ctx.state, `${enemy.name} cae. ${reward}.`, 'loot');
  if (boss) {
    const loot = createLoot(ctx.s, ctx.state.player, ctx.state.floor + 1, 'gloriosa');
    ctx.state = addLog({ ...ctx.state, loot }, `${enemy.name} se desmorona y deja ${loot.name}. La escalera se abre.`, 'level');
  } else if (chance(ctx.s, enemy.elite ? 0.4 : 0.04)) {
    ctx.state = { ...ctx.state, pickups: [...ctx.state.pickups, { id: ctx.state.nextId, kind: 'potion', amount: 1, ...enemy.position }], nextId: ctx.state.nextId + 1 };
  }
  // El hinchado revienta al morir si no estaba ya a punto de estallar.
  if (enemy.kind === 'hinchado' && enemy.cooldown === 0) explode(ctx, enemy);
  grantXp(ctx, enemy.xp);
}

function enterPhaseTwo(ctx: Ctx, boss: Enemy): void {
  updateEnemy(ctx, boss.id, { phase: 2 });
  ctx.events.push({ type: 'phase', target: boss.id, at: boss.position, name: boss.name });
  const lines: Record<string, string> = {
    guardian: `${boss.name} ruge y la cripta se agrieta. ¡Entra en furia!`,
    reina: `${boss.name} grita y la niebla se llena de espectros.`,
    rey: `${boss.name} alza su cetro: los muertos responden.`
  };
  ctx.state = addLog(ctx.state, lines[boss.kind] ?? `${boss.name} entra en furia.`, 'danger');
  if (boss.kind === 'reina') { summonNear(ctx, boss, 'espectro', 1); }
  if (boss.kind === 'rey') { summonNear(ctx, boss, 'necrofago', 1); }
}

function healPlayer(ctx: Ctx, amount: number): void {
  const player = ctx.state.player;
  const healed = Math.min(amount, player.maxHp - player.hp);
  if (healed <= 0) return;
  ctx.state = { ...ctx.state, player: { ...player, hp: player.hp + healed } };
  ctx.events.push({ type: 'heal', at: player.position, amount: healed });
}

function playerStrike(ctx: Ctx, target: Enemy, ability: boolean): void {
  const player = ctx.state.player;
  const info = CLASS_INFO[player.class];
  const style = info.range > 1 ? 'ranged' : 'melee';
  ctx.events.push({ type: 'attack', actor: 'player', target: target.id, from: player.position, to: target.position, style, ability });

  if (target.dodge && chance(ctx.s, ability ? target.dodge / 2 : target.dodge)) {
    ctx.events.push({ type: 'damage', target: target.id, at: target.position, amount: 0, crit: false, dodged: true, blocked: false });
    updateEnemy(ctx, target.id, { awake: true });
    return;
  }

  let mult = 1;
  if (ability) mult = player.class === 'caballero' ? 2.1 : player.class === 'mago' ? 2.2 : 1.4;
  if (player.executioner && target.hp / target.maxHp < 0.35) mult *= 1 + player.executioner;
  const crit = chance(ctx.s, player.crit);
  if (crit) mult *= 2;
  const amount = rollDamage(ctx, player.attack, target.armor, mult);
  const targetPos = target.position;
  damageEnemy(ctx, target.id, amount, crit);
  if (player.lifesteal) healPlayer(ctx, player.lifesteal);

  if (ability && player.class === 'mago') {
    for (const other of ctx.state.enemies.filter((e) => manhattan(e.position, targetPos) === 1)) {
      damageEnemy(ctx, other.id, Math.max(1, Math.round(amount * 0.5)), false);
    }
  }
  if (ability && player.class === 'bardo') {
    const still = ctx.state.enemies.find((e) => e.id === target.id);
    if (still && !isBoss(still)) {
      updateEnemy(ctx, target.id, { stunned: 1 });
      ctx.events.push({ type: 'stun', target: target.id, at: still.position });
    }
    healPlayer(ctx, 3 + ctx.state.player.level);
  }
  if (ability && player.class === 'caballero') {
    ctx.state = { ...ctx.state, player: { ...ctx.state.player, guard: true } };
  }
}

/** Daño al jugador desde cualquier fuente (golpes, zonas, explosiones). */
function hurtPlayer(ctx: Ctx, rawAttack: number, source: string, options: { canDodge: boolean; crit?: boolean; mult?: number }): number {
  const player = ctx.state.player;
  if (options.canDodge && chance(ctx.s, Math.min(0.4, player.dodge))) {
    ctx.events.push({ type: 'damage', target: 'player', at: player.position, amount: 0, crit: false, dodged: true, blocked: false });
    return 0;
  }
  let amount = rollDamage(ctx, rawAttack, player.armor, (options.mult ?? 1) * (options.crit ? 1.6 : 1));
  const blocked = player.guard;
  if (blocked) amount = Math.max(1, Math.round(amount * 0.35));
  let hp = player.hp - amount;
  let lastStandUsed = player.lastStandUsed;
  ctx.events.push({ type: 'damage', target: 'player', at: player.position, amount, crit: !!options.crit, dodged: false, blocked });
  if (hp <= 0 && player.perks.includes('aliento') && !player.lastStandUsed) {
    hp = 1;
    lastStandUsed = true;
    ctx.events.push({ type: 'laststand', at: player.position });
    ctx.state = addLog(ctx.state, 'Te niegas a caer. ¡Último aliento!', 'level');
  }
  ctx.state = { ...ctx.state, player: { ...player, hp: Math.max(0, hp), guard: false, lastStandUsed } };
  if (hp <= 0) {
    ctx.state = addLog({ ...ctx.state, status: 'defeat' }, `${source} acaba contigo en la profundidad ${ctx.state.floor}.`, 'danger');
  }
  return amount;
}

function enemyStrike(ctx: Ctx, enemy: Enemy, mult = 1): number {
  const player = ctx.state.player;
  const style = manhattan(enemy.position, player.position) > 1 ? 'ranged' : 'melee';
  ctx.events.push({ type: 'attack', actor: enemy.id, target: 'player', from: enemy.position, to: player.position, style, ability: false });
  const dealt = hurtPlayer(ctx, enemy.attack, enemy.name, { canDodge: true, crit: chance(ctx.s, 0.06), mult });
  if (dealt > 0 && style === 'melee' && player.thorns && ctx.state.status === 'active') {
    damageEnemy(ctx, enemy.id, player.thorns, false);
  }
  return dealt;
}

// ------------------------------------------------------------ zonas de peligro

function floorTilesAround(state: GameState, center: Position, radius: number, includeCenter: boolean, diagonal = false): Position[] {
  const tiles: Position[] = [];
  for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
    const d = diagonal ? Math.max(Math.abs(dx), Math.abs(dy)) : Math.abs(dx) + Math.abs(dy);
    if (d > radius || (!includeCenter && dx === 0 && dy === 0)) continue;
    const p = { x: center.x + dx, y: center.y + dy };
    if (tileAt(state, p.x, p.y) === '.') tiles.push(p);
  }
  return tiles;
}

function telegraph(ctx: Ctx, source: Enemy, tiles: Position[], kind: HazardKind, damage: number): void {
  const unique = [...new Map(tiles.map((t) => [key(t), t])).values()];
  ctx.state = { ...ctx.state, hazards: [...ctx.state.hazards, ...unique.map((t) => ({ ...t, damage, kind, source: source.id }))] };
  ctx.events.push({ type: 'telegraph', tiles: unique, kind, source: source.id });
}

/** Las zonas marcadas el turno anterior estallan ahora: el jugador ha tenido un turno para apartarse. */
function resolveHazards(ctx: Ctx): void {
  const hazards = ctx.state.hazards;
  if (!hazards.length) return;
  ctx.state = { ...ctx.state, hazards: [] };
  const groups = new Map<string, Hazard[]>();
  for (const h of hazards) {
    const groupKey = `${h.source}:${h.kind}`;
    groups.set(groupKey, [...(groups.get(groupKey) ?? []), h]);
  }
  for (const group of groups.values()) {
    if (ctx.state.status !== 'active') return;
    const { kind, source, damage } = group[0];
    const sourceEnemy = ctx.state.enemies.find((e) => e.id === source);
    ctx.events.push({ type: 'hazard', tiles: group.map(({ x, y }) => ({ x, y })), kind });
    const names: Record<HazardKind, string> = { slam: 'El golpe sísmico', wail: 'El lamento espectral', bones: 'La lluvia de huesos', blast: 'La explosión' };
    if (group.some((h) => samePos(h, ctx.state.player.position))) {
      hurtPlayer(ctx, damage, sourceEnemy?.name ?? names[kind], { canDodge: false });
      if (ctx.state.status === 'active') ctx.state = addLog(ctx.state, `${names[kind]} te alcanza.`, 'hurt');
    }
    if (kind === 'blast') {
      // El hinchado estalla: daña también a los enemigos de alrededor y desaparece.
      if (sourceEnemy) {
        ctx.state = { ...ctx.state, enemies: ctx.state.enemies.filter((e) => e.id !== source) };
        ctx.events.push({ type: 'death', target: source, at: sourceEnemy.position, boss: false });
      }
      for (const victim of ctx.state.enemies.filter((e) => group.some((h) => samePos(h, e.position)))) {
        damageEnemy(ctx, victim.id, Math.round(damage * 0.8), false);
      }
    }
  }
}

function explode(ctx: Ctx, bomber: Enemy): void {
  const tiles = floorTilesAround(ctx.state, bomber.position, 1, true, true);
  ctx.events.push({ type: 'hazard', tiles, kind: 'blast' });
  ctx.state = addLog(ctx.state, `${bomber.name} revienta en una nube pútrida.`, 'danger');
  if (tiles.some((t) => samePos(t, ctx.state.player.position)) && ctx.state.status === 'active') {
    hurtPlayer(ctx, bomber.attack, bomber.name, { canDodge: false });
  }
  for (const victim of ctx.state.enemies.filter((e) => tiles.some((t) => samePos(t, e.position)))) {
    damageEnemy(ctx, victim.id, Math.round(bomber.attack * 0.8), false);
  }
}

// ------------------------------------------------------------ movimiento e invocaciones

function moveEnemy(ctx: Ctx, enemy: Enemy, to: Position): Enemy {
  ctx.events.push({ type: 'move', actor: enemy.id, from: enemy.position, to });
  updateEnemy(ctx, enemy.id, { position: to });
  return { ...enemy, position: to };
}

function freeNeighbors(ctx: Ctx, from: Position): Position[] {
  return DIRS.map((d) => ({ x: from.x + d.x, y: from.y + d.y }))
    .filter((p) => isPassable(ctx.state, p) && !samePos(p, ctx.state.player.position));
}

function stepToward(ctx: Ctx, enemy: Enemy, dist: Map<string, number>): Enemy | null {
  const here = dist.get(key(enemy.position)) ?? 999;
  const options = freeNeighbors(ctx, enemy.position)
    .map((p) => ({ p, d: dist.get(key(p)) ?? 999 }))
    .filter((o) => o.d < here)
    .sort((a, b) => a.d - b.d);
  return options.length ? moveEnemy(ctx, enemy, options[0].p) : null;
}

function stepAway(ctx: Ctx, enemy: Enemy): Enemy | null {
  const player = ctx.state.player.position;
  const current = manhattan(enemy.position, player);
  const options = freeNeighbors(ctx, enemy.position)
    .filter((p) => manhattan(p, player) > current)
    .sort((a, b) => manhattan(b, player) - manhattan(a, player));
  return options.length ? moveEnemy(ctx, enemy, options[0]) : null;
}

function summonNear(ctx: Ctx, summoner: Enemy, kind: EnemyKind, count: number): number {
  let made = 0;
  const spots = floorTilesAround(ctx.state, summoner.position, 2, false, true)
    .filter((p) => isPassable(ctx.state, p) && !samePos(p, ctx.state.player.position));
  for (const spot of shuffle(ctx.s, spots).slice(0, count)) {
    const minion = makeEnemy(ctx.s, ctx.state.nextId, kind, ctx.state.floor, spot, false);
    minion.awake = true;
    minion.gold = 0;
    minion.xp = Math.round(minion.xp / 2);
    ctx.state = { ...ctx.state, nextId: ctx.state.nextId + 1, enemies: [...ctx.state.enemies, minion] };
    ctx.events.push({ type: 'spawn', target: minion.id, at: spot });
    made++;
  }
  return made;
}

function canHit(ctx: Ctx, enemy: Enemy, range = enemy.range): boolean {
  const player = ctx.state.player.position;
  const dist = manhattan(enemy.position, player);
  return dist <= range && (dist === 1 || hasLineOfSight(ctx.state, enemy.position, player));
}

// ------------------------------------------------------------ jefes

function bossTurn(ctx: Ctx, boss: Enemy, dist: () => Map<string, number>): void {
  const turn = boss.cooldown + 1;
  updateEnemy(ctx, boss.id, { cooldown: turn });
  const enraged = boss.phase === 2;
  const player = ctx.state.player.position;
  const minions = ctx.state.enemies.filter((e) => !isBoss(e)).length;

  if (boss.kind === 'guardian') {
    if (turn % (enraged ? 3 : 4) === 0) {
      // Las 8 casillas que rodean al jefe: siempre se puede escapar con un paso.
      telegraph(ctx, boss, floorTilesAround(ctx.state, boss.position, 1, false, true), 'slam', Math.round(boss.attack * 1.5));
      ctx.state = addLog(ctx.state, `${boss.name} alza la maza: ¡aléjate de él!`, 'danger');
      return;
    }
    if (turn % 7 === 0 && minions < 4) {
      if (summonNear(ctx, boss, 'esqueleto', enraged ? 3 : 2)) {
        ctx.state = addLog(ctx.state, `${boss.name} alza esqueletos de entre los huesos.`, 'danger');
        return;
      }
    }
    if (canHit(ctx, boss)) { enemyStrike(ctx, boss); return; }
    let moved = stepToward(ctx, boss, dist());
    if (moved && enraged && !canHit(ctx, moved)) moved = stepToward(ctx, moved, dist());
    if (moved && enraged && canHit(ctx, moved)) enemyStrike(ctx, moved);
    return;
  }

  if (boss.kind === 'reina') {
    if (turn % 5 === 0) {
      const spots: Position[] = [];
      for (let y = player.y - 5; y <= player.y + 5; y++) for (let x = player.x - 5; x <= player.x + 5; x++) {
        const p = { x, y };
        const d = manhattan(p, player);
        if (d >= 3 && d <= 5 && isPassable(ctx.state, p) && hasLineOfSight(ctx.state, p, player)) spots.push(p);
      }
      if (spots.length) {
        const to = pick(ctx.s, spots);
        ctx.events.push({ type: 'teleport', actor: boss.id, from: boss.position, to });
        updateEnemy(ctx, boss.id, { position: to });
        ctx.state = addLog(ctx.state, `${boss.name} se desvanece en la niebla y reaparece.`, 'danger');
        return;
      }
    }
    if (turn % (enraged ? 2 : 3) === 0) {
      // Cruz (+) y, en furia, alterna con aspa (×). Un paso lateral siempre sale de la figura.
      const tiles: Position[] = [player];
      const diagonal = enraged && turn % 4 === 0;
      const dirs = diagonal ? [{ x: 1, y: 1 }, { x: -1, y: -1 }, { x: 1, y: -1 }, { x: -1, y: 1 }] : DIRS;
      for (const d of dirs) {
        for (let i = 1; i <= 4; i++) {
          const p = { x: player.x + d.x * i, y: player.y + d.y * i };
          if (tileAt(ctx.state, p.x, p.y) !== '.') break;
          tiles.push(p);
        }
      }
      telegraph(ctx, boss, tiles, 'wail', Math.round(boss.attack * 1.3));
      ctx.state = addLog(ctx.state, `${boss.name} inspira para un lamento: ¡sal de la ${diagonal ? 'aspa' : 'cruz'}!`, 'danger');
      return;
    }
    if (enraged && manhattan(boss.position, player) <= 1 && chance(ctx.s, 0.5) && stepAway(ctx, boss)) return;
    if (canHit(ctx, boss)) { enemyStrike(ctx, boss); return; }
    stepToward(ctx, boss, dist());
    return;
  }

  // Rey cadáver
  if (turn % (enraged ? 2 : 3) === 0) {
    const around = floorTilesAround(ctx.state, player, 2, false, true);
    const tiles = [player, ...shuffle(ctx.s, around).slice(0, enraged ? 7 : 5)];
    telegraph(ctx, boss, tiles, 'bones', Math.round(boss.attack * 1.3));
    ctx.state = addLog(ctx.state, `${boss.name} invoca una lluvia de huesos: ¡muévete!`, 'danger');
    return;
  }
  if (turn % 6 === 0 && minions < 4) {
    if (summonNear(ctx, boss, enraged ? 'necrofago' : 'esqueleto', 2)) {
      ctx.state = addLog(ctx.state, `${boss.name} ordena a los muertos que se levanten.`, 'danger');
      return;
    }
  }
  if (canHit(ctx, boss)) {
    const dealt = enemyStrike(ctx, boss);
    if (dealt > 0) {
      const current = ctx.state.enemies.find((e) => e.id === boss.id);
      if (current) {
        const healed = Math.min(current.maxHp - current.hp, Math.round(dealt * 0.6));
        if (healed > 0) {
          updateEnemy(ctx, boss.id, { hp: current.hp + healed });
          ctx.events.push({ type: 'enemyheal', target: boss.id, at: current.position, amount: healed });
        }
      }
    }
    return;
  }
  stepToward(ctx, boss, dist());
}

// ------------------------------------------------------------ turno de los enemigos

function enemiesTurn(ctx: Ctx): void {
  resolveHazards(ctx);
  if (ctx.state.status !== 'active') return;

  const order = [...ctx.state.enemies].sort((a, b) => manhattan(a.position, ctx.state.player.position) - manhattan(b.position, ctx.state.player.position));
  let cachedDist: Map<string, number> | null = null;
  const dist = () => (cachedDist ??= distanceMap(ctx.state, ctx.state.player.position));

  for (const snapshot of order) {
    if (ctx.state.status !== 'active') return;
    let enemy = ctx.state.enemies.find((e) => e.id === snapshot.id);
    if (!enemy) continue;
    const player = ctx.state.player.position;
    const distance = manhattan(enemy.position, player);
    const sees = distance <= VISION_RADIUS + 1 && hasLineOfSight(ctx.state, enemy.position, player);
    const info = ENEMY_INFO[enemy.kind];

    if (enemy.stunned > 0) {
      updateEnemy(ctx, enemy.id, { stunned: enemy.stunned - 1 });
      continue;
    }
    if (!enemy.awake) {
      if (sees && distance <= (info.boss ? 5 : 6)) {
        updateEnemy(ctx, enemy.id, { awake: true });
        if (info.boss) {
          ctx.events.push({ type: 'bosswake', target: enemy.id, name: enemy.name, title: info.title ?? '' });
          ctx.state = addLog(ctx.state, `${enemy.name} despierta. La cripta tiembla.`, 'danger');
        }
      }
      continue;
    }

    switch (info.ai) {
      case 'boss':
        bossTurn(ctx, enemy, dist);
        break;

      case 'fast': {
        if (canHit(ctx, enemy)) { enemyStrike(ctx, enemy); break; }
        const moved = stepToward(ctx, enemy, dist());
        if (moved && !canHit(ctx, moved)) stepToward(ctx, moved, dist());
        break;
      }

      case 'erratic': {
        if (chance(ctx.s, 0.4)) {
          const options = freeNeighbors(ctx, enemy.position);
          if (options.length) { moveEnemy(ctx, enemy, pick(ctx.s, options)); break; }
        }
        if (canHit(ctx, enemy)) { enemyStrike(ctx, enemy); break; }
        stepToward(ctx, enemy, dist());
        break;
      }

      case 'kiter': {
        if (distance <= 1 && chance(ctx.s, 0.5) && stepAway(ctx, enemy)) break;
        if (canHit(ctx, enemy)) { enemyStrike(ctx, enemy); break; }
        stepToward(ctx, enemy, dist());
        break;
      }

      case 'bomber': {
        if (enemy.cooldown > 0) break; // ya está hinchado: estallará al resolver las zonas
        if (distance <= 1) {
          updateEnemy(ctx, enemy.id, { cooldown: 1 });
          telegraph(ctx, enemy, floorTilesAround(ctx.state, enemy.position, 1, true, true), 'blast', enemy.attack);
          ctx.state = addLog(ctx.state, `${enemy.name} se hincha… ¡va a reventar!`, 'danger');
          break;
        }
        if (ctx.state.turn % 2 === 0) stepToward(ctx, enemy, dist()); // lento: avanza un turno sí y otro no
        break;
      }

      case 'healer': {
        const wounded = ctx.state.enemies
          .filter((e) => e.id !== enemy!.id && e.hp < e.maxHp * 0.6 && manhattan(e.position, enemy!.position) <= 4 && hasLineOfSight(ctx.state, enemy!.position, e.position))
          .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (wounded && enemy.cooldown <= 0) {
          const amount = Math.min(wounded.maxHp - wounded.hp, Math.round(wounded.maxHp * 0.35));
          updateEnemy(ctx, wounded.id, { hp: wounded.hp + amount });
          updateEnemy(ctx, enemy.id, { cooldown: 3 });
          ctx.events.push({ type: 'enemyheal', target: wounded.id, at: wounded.position, amount });
          ctx.state = addLog(ctx.state, `${enemy.name} cura a ${wounded.name} (+${amount}).`, 'danger');
          break;
        }
        updateEnemy(ctx, enemy.id, { cooldown: enemy.cooldown - 1 });
        if (distance <= 1 && chance(ctx.s, 0.5) && stepAway(ctx, enemy)) break;
        if (canHit(ctx, enemy)) { enemyStrike(ctx, enemy); break; }
        stepToward(ctx, enemy, dist());
        break;
      }

      case 'summoner': {
        const next = enemy.cooldown + 1;
        updateEnemy(ctx, enemy.id, { cooldown: next });
        enemy = { ...enemy, cooldown: next };
        const skeletons = ctx.state.enemies.filter((e) => e.kind === 'esqueleto').length;
        if (sees && next % 5 === 0 && skeletons < 4 && summonNear(ctx, enemy, 'esqueleto', 1)) {
          ctx.state = addLog(ctx.state, `${enemy.name} levanta un esqueleto.`, 'danger');
          break;
        }
        if (distance <= 1 && chance(ctx.s, 0.5) && stepAway(ctx, enemy)) break;
        if (canHit(ctx, enemy)) { enemyStrike(ctx, enemy); break; }
        stepToward(ctx, enemy, dist());
        break;
      }

      default: {
        if (canHit(ctx, enemy)) { enemyStrike(ctx, enemy); break; }
        stepToward(ctx, enemy, dist());
      }
    }
  }
}

function finishTurn(ctx: Ctx): TurnResult {
  if (ctx.state.status === 'active' && !ctx.state.perkChoices && !ctx.state.shopOpen) {
    enemiesTurn(ctx);
  }
  let state = ctx.state;
  const regen = state.turn % 2 === 0 ? 1 : 0;
  state = {
    ...state,
    turn: state.turn + 1,
    rng: ctx.s.rng,
    player: { ...state.player, mana: Math.min(state.player.maxMana, state.player.mana + regen) }
  };
  return { state: reveal(state), events: ctx.events, tookTurn: true };
}

function begin(state: GameState): Ctx {
  return { state, events: [], s: { rng: state.rng } };
}

function rejected(state: GameState, message: string, events: GameEvent[] = []): TurnResult {
  return { state: addLog(state, message), events, tookTurn: false };
}

function canAct(state: GameState): boolean {
  return state.status === 'active' && !state.perkChoices && !state.loot && !state.shopOpen;
}

// ---------------------------------------------------------------- acciones públicas

export function canTarget(state: GameState, enemy: Enemy): boolean {
  const range = CLASS_INFO[state.player.class].range;
  return manhattan(state.player.position, enemy.position) <= range && isVisible(state, enemy.position);
}

export function defaultTarget(state: GameState, preferred?: number | null): Enemy | undefined {
  const chosen = state.enemies.find((e) => e.id === preferred);
  if (chosen && canTarget(state, chosen)) return chosen;
  return state.enemies
    .filter((e) => canTarget(state, e))
    .sort((a, b) => manhattan(a.position, state.player.position) - manhattan(b.position, state.player.position) || a.hp - b.hp)[0];
}

export function attack(state: GameState, targetId?: number | null): TurnResult {
  if (!canAct(state)) return { state, events: [], tookTurn: false };
  const target = defaultTarget(state, targetId);
  if (!target) return rejected(state, 'No hay ningún enemigo a tu alcance.');
  const ctx = begin(state);
  playerStrike(ctx, target, false);
  return finishTurn(ctx);
}

export function useAbility(state: GameState, targetId?: number | null): TurnResult {
  if (!canAct(state)) return { state, events: [], tookTurn: false };
  const cost = CLASS_INFO[state.player.class].abilityCost;
  if (state.player.mana < cost) return rejected(state, 'No tienes energía suficiente.');
  const target = defaultTarget(state, targetId);
  if (!target) return rejected(state, 'No hay ningún enemigo a tu alcance.');
  const ctx = begin({ ...state, player: { ...state.player, mana: state.player.mana - cost } });
  ctx.state = addLog(ctx.state, `${state.player.name} usa ${CLASS_INFO[state.player.class].ability}.`, 'hit');
  playerStrike(ctx, target, true);
  return finishTurn(ctx);
}

export function drinkPotion(state: GameState): TurnResult {
  if (!canAct(state)) return { state, events: [], tookTurn: false };
  if (state.player.potions < 1) return rejected(state, 'No quedan pociones.');
  if (state.player.hp >= state.player.maxHp) return rejected(state, 'Tu salud ya está al máximo.');
  const ctx = begin({ ...state, player: { ...state.player, potions: state.player.potions - 1 } });
  const before = ctx.state.player.hp;
  healPlayer(ctx, state.player.potionPower + state.floor * 2);
  ctx.state = addLog(ctx.state, `Bebes una poción: +${ctx.state.player.hp - before} salud.`, 'loot');
  return finishTurn(ctx);
}

export function waitTurn(state: GameState): TurnResult {
  if (!canAct(state)) return { state, events: [], tookTurn: false };
  // Esperar solo deja pasar el turno: no cura. Así no se puede recuperar la vida manteniendo pulsada la tecla.
  return finishTurn(begin(state));
}

export function onStairs(state: GameState): boolean {
  return state.props.some((p) => p.kind === 'stairs' && samePos(p, state.player.position));
}

export function descend(state: GameState): TurnResult {
  if (!canAct(state) || !onStairs(state)) return { state, events: [], tookTurn: false };
  const boss = state.enemies.find((e) => isBoss(e));
  if (boss) {
    return rejected(state, `Una fuerza antigua sella la escalera. Derrota a ${boss.name}.`);
  }
  const player = state.player;
  const rested = {
    ...player,
    hp: Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.2)),
    mana: player.maxMana
  };
  let next = generateFloor({ ...state, player: rested }, state.floor + 1);
  const bossFloor = next.floor % BOSS_EVERY === 0;
  next = addLog(next, bossFloor
    ? `Profundidad ${next.floor}. Huele a tumba antigua… algo enorme vigila la escalera.`
    : next.floor % MERCHANT_EVERY === 0
      ? `Profundidad ${next.floor}. Se oye el tintineo de un mercader.`
      : `Profundidad ${next.floor}. Recuperas el aliento en la escalera.`, bossFloor ? 'danger' : 'level');
  return { state: next, events: [], tookTurn: true };
}

/** Interactúa con una casilla: atacar, moverse, abrir, romper o hablar con el mercader. */
export function interact(state: GameState, target: Position, preferredTarget?: number | null): TurnResult {
  if (!canAct(state)) return { state, events: [], tookTurn: false };
  const enemy = enemyAt(state, target);
  if (enemy && isVisible(state, enemy.position)) {
    if (canTarget(state, enemy)) return attack(state, enemy.id);
    const step = nextStepToward(state, target);
    return step ? interact(state, step, preferredTarget) : rejected(state, 'No encuentras camino hasta ahí.');
  }
  const from = state.player.position;
  if (manhattan(from, target) !== 1) {
    const step = nextStepToward(state, target);
    return step ? interact(state, step, preferredTarget) : rejected(state, 'No encuentras camino hasta ahí.');
  }
  if (tileAt(state, target.x, target.y) !== '.') return { state, events: [{ type: 'bump', at: target }], tookTurn: false };

  const ctx = begin(state);
  const prop = propAt(state, target);
  if (prop) {
    if (prop.kind === 'door' && !prop.open) {
      ctx.state = { ...ctx.state, props: ctx.state.props.map((p) => p.id === prop.id ? { ...p, open: true } : p) };
      ctx.events.push({ type: 'open', prop: prop.id, at: target, kind: 'door' });
      return finishTurn(ctx);
    }
    if (prop.kind === 'barrel') {
      ctx.state = { ...ctx.state, props: ctx.state.props.filter((p) => p.id !== prop.id) };
      ctx.events.push({ type: 'break', prop: prop.id, at: target });
      const roll = nextRandom(ctx.s);
      if (roll < 0.2) {
        ctx.state = { ...ctx.state, pickups: [...ctx.state.pickups, { id: ctx.state.nextId, kind: 'gold', amount: randInt(ctx.s, 1, 3) + Math.floor(state.floor / 2), ...target }], nextId: ctx.state.nextId + 1 };
      } else if (roll < 0.28) {
        ctx.state = { ...ctx.state, pickups: [...ctx.state.pickups, { id: ctx.state.nextId, kind: 'potion', amount: 1, ...target }], nextId: ctx.state.nextId + 1 };
      }
      return finishTurn(ctx);
    }
    if (prop.kind === 'chest' && !prop.open) {
      ctx.state = {
        ...ctx.state,
        props: ctx.state.props.map((p) => p.id === prop.id ? { ...p, open: true } : p),
        stats: { ...ctx.state.stats, chests: ctx.state.stats.chests + 1 }
      };
      ctx.events.push({ type: 'open', prop: prop.id, at: target, kind: 'chest' });
      const gold = addGold(ctx, randInt(ctx.s, 3, 6) + Math.round(state.floor * 1.5));
      ctx.events.push({ type: 'pickup', kind: 'gold', amount: gold, at: target });
      const loot = createLoot(ctx.s, ctx.state.player, state.floor);
      ctx.state = addLog({ ...ctx.state, loot }, `El cofre guarda ${gold} oro y ${loot.name}.`, 'loot');
      return { state: { ...ctx.state, rng: ctx.s.rng }, events: ctx.events, tookTurn: true };
    }
    if (prop.kind === 'chest' && prop.open) return rejected(state, 'El cofre está vacío.');
    if (prop.kind === 'merchant') {
      return { state: addLog({ ...state, shopOpen: true }, '«Monedas por esperanza, viajero.»', 'loot'), events: [{ type: 'shop' }], tookTurn: false };
    }
    if (prop.kind === 'pillar') return { state, events: [{ type: 'bump', at: target }], tookTurn: false };
  }

  ctx.events.push({ type: 'move', actor: 'player', from, to: target });
  ctx.state = { ...ctx.state, player: { ...ctx.state.player, position: target } };
  const found = ctx.state.pickups.filter((p) => samePos(p, target));
  for (const pickup of found) {
    if (pickup.kind === 'gold') {
      const amount = addGold(ctx, pickup.amount);
      ctx.events.push({ type: 'pickup', kind: 'gold', amount, at: target });
      ctx.state = addLog(ctx.state, `Recoges ${amount} monedas.`, 'loot');
    } else {
      ctx.state = { ...ctx.state, player: { ...ctx.state.player, potions: ctx.state.player.potions + 1 } };
      ctx.events.push({ type: 'pickup', kind: 'potion', amount: 1, at: target });
      ctx.state = addLog(ctx.state, 'Encuentras una poción.', 'loot');
    }
  }
  if (found.length) ctx.state = { ...ctx.state, pickups: ctx.state.pickups.filter((p) => !samePos(p, target)) };
  if (onStairs(ctx.state)) ctx.state = addLog(ctx.state, 'Estás sobre la escalera. Pulsa Descender (E) cuando estés listo.', 'level');
  return finishTurn(ctx);
}

export function choosePerk(state: GameState, perk: PerkId): GameState {
  if (!state.perkChoices?.includes(perk)) return state;
  const s = { rng: state.rng };
  const player = applyPerk(state.player, perk);
  const pending = state.pendingLevelUps - 1;
  const next: GameState = {
    ...state,
    player,
    pendingLevelUps: Math.max(0, pending),
    perkChoices: pending > 0 ? rollPerkChoices(s, player) : null,
    rng: s.rng
  };
  return addLog(next, `Bendición obtenida: ${PERKS[perk].name}.`, 'level');
}

export function applyPerk(player: Player, perk: PerkId): Player {
  const p = { ...player, perks: [...player.perks, perk] };
  switch (perk) {
    case 'vigor': p.maxHp += 14; p.hp = Math.min(p.maxHp, p.hp + 14); break;
    case 'filo': p.attack += 2; break;
    case 'coraza': p.armor += 2; break;
    case 'certero': p.crit = +(p.crit + 0.08).toFixed(3); break;
    case 'reflejos': p.dodge = +(p.dodge + 0.06).toFixed(3); break;
    case 'sed': p.lifesteal += 2; break;
    case 'arcano': p.maxMana += 3; p.mana = p.maxMana; break;
    case 'alquimia': p.potions += 2; p.potionPower += 8; break;
    case 'codicia': p.goldFind = +(p.goldFind + 0.25).toFixed(2); break;
    case 'verdugo': p.executioner = +(p.executioner + 0.6).toFixed(2); break;
    case 'espinas': p.thorns += 4; break;
    case 'aliento': break;
  }
  return p;
}

export function equipItem(state: GameState, item: Equipment): GameState {
  const current = equippedIn(state.player, item.slot);
  const p = state.player;
  const maxHp = p.maxHp + item.maxHp - (current?.maxHp ?? 0);
  const player: Player = {
    ...p,
    attack: p.attack + item.attack - (current?.attack ?? 0),
    armor: p.armor + item.armor - (current?.armor ?? 0),
    maxHp,
    hp: Math.max(1, Math.min(maxHp, p.hp + Math.max(0, item.maxHp - (current?.maxHp ?? 0)))),
    crit: +(p.crit + item.crit - (current?.crit ?? 0)).toFixed(3),
    dodge: +(p.dodge + item.dodge - (current?.dodge ?? 0)).toFixed(3),
    equipment: [...p.equipment.filter((e) => e.slot !== item.slot), item]
  };
  return addLog({ ...state, player, loot: state.loot?.id === item.id ? null : state.loot }, `Equipas ${item.name}.`, 'loot');
}

export function discardLoot(state: GameState): GameState {
  if (!state.loot) return state;
  // Vender lo descartado da algo de oro: nunca se siente como una pérdida total.
  const value = Math.max(1, Math.round(itemPower(state.loot) / 5));
  return addLog({
    ...state,
    loot: null,
    player: { ...state.player, gold: state.player.gold + value },
    stats: { ...state.stats, goldEarned: state.stats.goldEarned + value }
  }, `Desmontas ${state.loot.name} y sacas ${value} oro.`, 'loot');
}

export function buyOffer(state: GameState, offerId: string): GameState {
  const offer = state.shop.find((o) => o.id === offerId);
  if (!offer || offer.sold || state.player.gold < offer.price) return state;
  let next: GameState = {
    ...state,
    player: { ...state.player, gold: state.player.gold - offer.price },
    shop: state.shop.map((o) => o.id === offerId ? { ...o, sold: offer.kind !== 'potion', price: offer.kind === 'potion' ? Math.round(o.price * 1.6) : o.price } : o)
  };
  if (offer.kind === 'potion') next = { ...next, player: { ...next.player, potions: next.player.potions + 1 } };
  if (offer.kind === 'heal') next = { ...next, player: { ...next.player, hp: next.player.maxHp, mana: next.player.maxMana } };
  if (offer.kind === 'perk' && offer.perk) next = { ...next, player: applyPerk(next.player, offer.perk) };
  if (offer.kind === 'item' && offer.item) next = equipItem(next, offer.item);
  return addLog(next, `Compras ${offer.name}.`, 'loot');
}

export function closeShop(state: GameState): GameState {
  return { ...state, shopOpen: false };
}

export function runScore(state: GameState): number {
  return state.floor * 100 + state.stats.kills * 10 + state.stats.bossKills * 250 + state.player.level * 25 + Math.round(state.stats.goldEarned / 2);
}
