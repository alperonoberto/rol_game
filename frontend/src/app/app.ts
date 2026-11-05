import { AfterViewInit, Component, computed, ElementRef, NgZone, OnDestroy, OnInit, signal, ViewChild } from '@angular/core';
import type Phaser from 'phaser';
import {
  createGame,
  equipItem,
  Equipment,
  EquipmentSlot,
  GameState,
  isEquipmentUpgrade,
  isVisibleFrom,
  movePlayerStep,
  OutfitId,
  PlayerAction,
  PlayerClass,
  PlayerAppearance,
  resolveEnemyTurn,
  resolvePlayerAction,
  TraitId
} from './game-rules';
import { clearSavedGame, loadSavedGame, saveGame } from './game-storage';
import type { IsometricScene } from './isometric-scene';

@Component({
  selector: 'app-root',
  templateUrl: './game.html',
  styleUrl: './app.scss'
})
export class App implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('gameViewport') private gameViewport?: ElementRef<HTMLDivElement>;

  protected readonly classes = [
    { id: 'caballero', name: 'Caballero', title: 'Vanguardia', mark: 'K', description: 'Acero, temple y una guardia imposible de quebrar.' },
    { id: 'mago', name: 'Mago', title: 'Arcanista', mark: 'M', description: 'La llama antigua responde a quien conoce su nombre.' },
    { id: 'bardo', name: 'Bardo', title: 'Trovador', mark: 'B', description: 'Una nota precisa puede cambiar el curso de la noche.' }
  ] as const;
  protected readonly outfits = [
    { id: 'acero', name: 'Acero', color: '#89958a' },
    { id: 'musgo', name: 'Musgo', color: '#55795d' },
    { id: 'granate', name: 'Granate', color: '#914f58' }
  ] as const;
  protected readonly traits = [
    { id: 'cicatriz', name: 'Cicatriz', mark: '/' },
    { id: 'trenza', name: 'Trenza', mark: '≋' },
    { id: 'diadema', name: 'Diadema', mark: '◇' }
  ] as const;
  protected readonly selectedClass = signal<PlayerClass>('caballero');
  protected readonly selectedOutfit = signal<OutfitId>('acero');
  protected readonly selectedTrait = signal<TraitId>('cicatriz');
  protected readonly heroName = signal('Aldren');
  protected readonly gameState = signal<GameState | null>(null);
  protected readonly animating = signal(false);
  protected readonly displayedGold = signal(0);
  protected readonly rewardGold = signal(0);
  protected readonly coinAnimating = signal(false);
  protected readonly pendingLoot = signal<Equipment | null>(null);
  protected readonly player = computed(() => this.gameState()?.player ?? null);
  protected readonly enemy = computed(() => this.gameState()?.enemy ?? null);
  protected readonly equippedItems = computed(() => this.player()?.equipment ?? []);
  protected readonly lootIsUpgrade = computed(() => {
    const item = this.pendingLoot();
    const player = this.player();
    return !!item && !!player && isEquipmentUpgrade(player, item);
  });
  protected readonly selectedClassInfo = computed(() => this.classes.find((entry) => entry.id === this.selectedClass()) ?? this.classes[0]);
  protected readonly selectedClassSprite = computed(() => `assets/actors/${this.selectedClass() === 'caballero' ? 'knight' : this.selectedClass() === 'mago' ? 'mage' : 'bard'}.svg`);
  protected readonly selectedOutfitSprite = computed(() => `assets/actors/outfit-${this.selectedOutfit()}.svg`);
  protected readonly selectedTraitSprite = computed(() => `assets/actors/trait-${this.selectedTrait()}.svg`);
  protected readonly enemyVisible = computed(() => {
    const state = this.gameState();
    return !!state && (state.enemyRevealed || isVisibleFrom(state.player.position, state.enemy.position));
  });
  protected readonly playerHealth = computed(() => this.percent(this.player()?.hp ?? 0, this.player()?.maxHp ?? 1));
  protected readonly enemyHealth = computed(() => this.percent(this.enemy()?.hp ?? 0, this.enemy()?.maxHp ?? 1));
  protected readonly manaPips = computed(() => Array.from({ length: this.player()?.maxMana ?? 0 }, (_, index) => index + 1));
  protected readonly combatStatus = computed(() => this.gameState()?.status ?? 'active');
  protected readonly gameLog = computed(() => this.gameState()?.log ?? []);
  private game?: Phaser.Game;
  private rewardTimers: ReturnType<typeof setTimeout>[] = [];

  constructor(private readonly zone: NgZone) {}

  ngOnInit(): void {
    const savedGame = loadSavedGame();
    if (savedGame) {
      this.gameState.set(savedGame);
      this.displayedGold.set(savedGame.player.gold);
      this.pendingLoot.set(savedGame.loot);
    }
  }

  ngAfterViewInit(): void {
    void this.initializeGame();
  }

  private async initializeGame(): Promise<void> {
    if (!this.gameViewport) return;
    const [{ default: Phaser }, { IsometricScene }] = await Promise.all([
      import('phaser'),
      import('./isometric-scene')
    ]);

    this.game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: this.gameViewport.nativeElement,
      width: 800,
      height: 520,
      backgroundColor: '#111714',
      pixelArt: true,
      antialias: false,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [new IsometricScene((x, y) => this.zone.run(() => this.moveTo(x, y)))]
    });
    this.game.events.once(Phaser.Core.Events.READY, () => {
      this.syncScene();
      if (this.gameState()?.status === 'victory') this.activeScene()?.playEnemyFall(() => undefined);
    });
  }

  ngOnDestroy(): void {
    this.clearRewardTimers();
    this.game?.destroy(true);
  }

  protected chooseClass(playerClass: PlayerClass): void {
    this.selectedClass.set(playerClass);
  }

  protected chooseOutfit(outfit: OutfitId): void {
    this.selectedOutfit.set(outfit);
  }

  protected chooseTrait(trait: TraitId): void {
    this.selectedTrait.set(trait);
  }

  protected updateName(event: Event): void {
    this.heroName.set((event.target as HTMLInputElement).value);
  }

  protected beginJourney(): void {
    const appearance: PlayerAppearance = { outfit: this.selectedOutfit(), trait: this.selectedTrait() };
    const state = createGame(this.heroName().trim() || 'Aldren', this.selectedClass(), undefined, appearance);
    this.displayedGold.set(state.player.gold);
    this.pendingLoot.set(null);
    this.setGameState(state);
  }

  protected act(action: PlayerAction): void {
    const current = this.gameState();
    if (!current || this.animating()) return;
    const next = resolvePlayerAction(current, action);
    if (next.turn === current.turn) {
      this.setGameState(next);
      return;
    }

    if (action === 'potion') {
      this.setGameState(next);
      this.animateEnemyResponse(next);
      return;
    }

    this.animating.set(true);
    const finishAttack = () => this.zone.run(() => {
      if (this.gameState() !== current) {
        this.animating.set(false);
        return;
      }
      this.setGameState(next);
      if (next.status === 'victory') {
        const fallen = () => this.zone.run(() => this.animateRewards(current.player.gold, next));
        const scene = this.activeScene();
        if (scene) scene.playEnemyFall(fallen);
        else fallen();
        return;
      }
      this.animateEnemyResponse(next);
    });
    const scene = this.activeScene();
    if (scene) scene.playAttackAnimation(current.player.class, action, finishAttack);
    else finishAttack();
  }

  protected startNewCharacter(): void {
    this.clearRewardTimers();
    this.selectedClass.set('caballero');
    this.selectedOutfit.set('acero');
    this.selectedTrait.set('cicatriz');
    this.animating.set(false);
    this.coinAnimating.set(false);
    this.displayedGold.set(0);
    this.pendingLoot.set(null);
    this.gameState.set(null);
    clearSavedGame();
    this.syncScene();
  }

  protected restartEncounter(): void {
    const current = this.gameState();
    if (!current) return;
    const restoredHero = { ...current.player, hp: current.player.maxHp, mana: current.player.maxMana, potions: 2 };
    this.setGameState(createGame(restoredHero.name, restoredHero.class, restoredHero));
  }

  protected equipped(slot: EquipmentSlot): Equipment | undefined {
    return this.player()?.equipment.find((item) => item.slot === slot);
  }

  protected equipLoot(): void {
    const state = this.gameState();
    const item = this.pendingLoot();
    if (!state || !item || !isEquipmentUpgrade(state.player, item)) return;
    this.setGameState(equipItem(state, item));
    this.pendingLoot.set(null);
  }

  protected discardLoot(): void {
    const state = this.gameState();
    const item = this.pendingLoot();
    if (!state || !item) return;
    this.setGameState({
      ...state,
      loot: null,
      log: [...state.log, `Descartas ${item.name}.`].slice(-5)
    });
    this.pendingLoot.set(null);
  }

  private moveTo(x: number, y: number): void {
    const current = this.gameState();
    if (!current || this.animating()) return;
    const next = movePlayerStep(current, { x, y });
    this.setGameState(next);
    if (next.turn !== current.turn) this.animateEnemyResponse(next);
  }

  private animateEnemyResponse(state: GameState): void {
    if (state.status !== 'active') {
      this.animating.set(false);
      return;
    }
    this.animating.set(true);
    const finish = () => this.zone.run(() => {
      if (this.gameState() === state) this.setGameState(resolveEnemyTurn(state));
      this.animating.set(false);
    });
    const scene = this.activeScene();
    if (scene) scene.playEnemyAttackAnimation(finish);
    else finish();
  }

  private animateRewards(previousGold: number, state: GameState): void {
    this.animating.set(false);
    const amount = state.player.gold - previousGold;
    if (amount <= 0) {
      this.pendingLoot.set(state.loot);
      return;
    }
    this.clearRewardTimers();
    this.displayedGold.set(previousGold);
    this.rewardGold.set(amount);
    this.coinAnimating.set(true);
    const steps = Math.min(amount, 12);
    for (let step = 1; step <= steps; step++) {
      const timer = setTimeout(() => this.zone.run(() => {
        this.displayedGold.set(previousGold + Math.round(amount * step / steps));
        if (step === steps) {
          this.coinAnimating.set(false);
          this.pendingLoot.set(state.loot);
          this.rewardTimers = [];
        }
      }), step * 65);
      this.rewardTimers.push(timer);
    }
  }

  private clearRewardTimers(): void {
    for (const timer of this.rewardTimers) clearTimeout(timer);
    this.rewardTimers = [];
  }

  private setGameState(state: GameState): void {
    this.gameState.set(state);
    saveGame(state);
    this.syncScene();
  }

  private syncScene(): void {
    const state = this.gameState();
    this.activeScene()?.setWorld(state ?? undefined);
  }

  private activeScene(): IsometricScene | undefined {
    const scene = this.game?.scene.getScene('IsometricScene') as IsometricScene | undefined;
    return scene?.scene.isActive() ? scene : undefined;
  }

  private percent(value: number, maximum: number): number {
    return Math.max(0, Math.min(100, Math.round((value / maximum) * 100)));
  }
}
