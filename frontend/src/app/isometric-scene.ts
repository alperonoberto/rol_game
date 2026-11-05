import Phaser from 'phaser';
import {
  createFurnitureLayout,
  Furniture,
  GameState,
  isVisibleFrom,
  MAP_SIZE,
  PlayerAction,
  PlayerClass,
  Position,
  revealAround,
  VISION_RADIUS
} from './game-rules';

export class IsometricScene extends Phaser.Scene {
  private readonly tileWidth = 72;
  private readonly tileHeight = 38;
  private tiles!: Phaser.GameObjects.Container;
  private units!: Phaser.GameObjects.Container;
  private playerUnit?: Phaser.GameObjects.Container;
  private enemyUnit?: Phaser.GameObjects.Container;
  private playerSprite?: Phaser.GameObjects.Image;
  private playerOutfitSprite?: Phaser.GameObjects.Image;
  private playerTraitSprite?: Phaser.GameObjects.Image;
  private enemySprite?: Phaser.GameObjects.Image;
  private playerClass: PlayerClass = 'caballero';
  private playerOutfit: GameState['player']['outfit'] = 'acero';
  private playerTrait: GameState['player']['trait'] = 'cicatriz';
  private enemyRevealed = false;
  private enemyFallen = false;
  private playerPosition: Position = { x: 1, y: 4 };
  private enemyPosition: Position = { x: 5, y: 2 };
  private furniture: Furniture[] = createFurnitureLayout();
  private discovered: Position[] = revealAround([], this.playerPosition);
  private onCellSelected: (x: number, y: number) => void;
  private originX = 0;
  private originY = 0;

  constructor(onCellSelected: (x: number, y: number) => void) {
    super({ key: 'IsometricScene' });
    this.onCellSelected = onCellSelected;
  }

  preload(): void {
    this.load.svg('tile-moss', 'assets/tiles/floor-moss.svg', { width: 72, height: 38 });
    this.load.svg('tile-path', 'assets/tiles/floor-path.svg', { width: 72, height: 38 });
    this.load.svg('tile-fog', 'assets/tiles/floor-fog.svg', { width: 72, height: 38 });
    this.load.svg('crypt-stone', 'assets/tiles/crypt-stone.svg', { width: 32, height: 40 });
    this.load.svg('crypt-wall', 'assets/tiles/wall.svg', { width: 72, height: 54 });
    this.load.svg('crypt-door-closed', 'assets/tiles/door-closed.svg', { width: 48, height: 58 });
    this.load.svg('crypt-door-open', 'assets/tiles/door-open.svg', { width: 48, height: 58 });
    this.load.svg('crypt-barrel', 'assets/tiles/barrel.svg', { width: 28, height: 32 });
    this.load.svg('actor-knight', 'assets/actors/knight.svg', { width: 32, height: 40 });
    this.load.svg('actor-mage', 'assets/actors/mage.svg', { width: 32, height: 40 });
    this.load.svg('actor-bard', 'assets/actors/bard.svg', { width: 32, height: 40 });
    this.load.svg('actor-guardian', 'assets/actors/hollow-guardian.svg', { width: 32, height: 40 });
    this.load.svg('outfit-acero', 'assets/actors/outfit-acero.svg', { width: 32, height: 40 });
    this.load.svg('outfit-musgo', 'assets/actors/outfit-musgo.svg', { width: 32, height: 40 });
    this.load.svg('outfit-granate', 'assets/actors/outfit-granate.svg', { width: 32, height: 40 });
    this.load.svg('trait-cicatriz', 'assets/actors/trait-cicatriz.svg', { width: 32, height: 40 });
    this.load.svg('trait-trenza', 'assets/actors/trait-trenza.svg', { width: 32, height: 40 });
    this.load.svg('trait-diadema', 'assets/actors/trait-diadema.svg', { width: 32, height: 40 });
    this.load.svg('fx-slash', 'assets/fx/slash.svg', { width: 24, height: 24 });
    this.load.svg('fx-ember', 'assets/fx/ember.svg', { width: 16, height: 16 });
    this.load.svg('fx-note', 'assets/fx/note.svg', { width: 16, height: 16 });
    this.load.svg('fx-soul', 'assets/fx/soul.svg', { width: 16, height: 16 });
  }

  create(): void {
    this.tiles = this.add.container();
    this.units = this.add.container();
    this.drawBoard();
    this.createUnits();
    this.scale.on(Phaser.Scale.Events.RESIZE, () => {
      this.drawBoard();
      this.positionUnits();
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const cell = this.pointerToCell(pointer.x, pointer.y);
      if (cell) this.onCellSelected(cell.x, cell.y);
    });
  }

  setWorld(state?: GameState): void {
    if (state) {
      if (state.status !== 'victory') {
        this.enemyFallen = false;
        this.enemyUnit?.setAngle(0).setAlpha(1).setScale(1);
      }
      this.playerPosition = state.player.position;
      this.enemyPosition = state.enemy.position;
      this.playerClass = state.player.class;
      this.playerOutfit = state.player.outfit;
      this.playerTrait = state.player.trait;
      this.enemyRevealed = state.enemyRevealed;
      this.furniture = state.furniture;
      this.discovered = state.discovered;
    } else {
      this.playerPosition = { x: 1, y: 4 };
      this.enemyPosition = { x: 5, y: 2 };
      this.playerClass = 'caballero';
      this.playerOutfit = 'acero';
      this.playerTrait = 'cicatriz';
      this.enemyRevealed = false;
      this.enemyFallen = false;
      this.furniture = createFurnitureLayout();
      this.discovered = revealAround([], this.playerPosition);
    }
    this.playerSprite?.setTexture(this.playerTexture());
    this.playerOutfitSprite?.setTexture(`outfit-${this.playerOutfit}`);
    this.playerTraitSprite?.setTexture(`trait-${this.playerTrait}`);
    if (this.tiles) this.drawBoard();
    this.positionUnits();
  }

  playEnemyFall(onComplete: () => void): void {
    if (!this.enemyUnit) {
      onComplete();
      return;
    }
    this.tweens.add({
      targets: this.enemyUnit,
      angle: 78,
      y: this.enemyUnit.y + 13,
      alpha: 0,
      scaleX: 0.78,
      scaleY: 0.72,
      duration: 620,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.enemyFallen = true;
        this.enemyUnit?.setVisible(false);
        onComplete();
      }
    });
  }

  playAttackAnimation(playerClass: PlayerClass, action: PlayerAction, onComplete: () => void): void {
    if (!this.playerUnit || !this.enemyUnit || !this.playerSprite) {
      onComplete();
      return;
    }

    if (playerClass === 'caballero') {
      const distance = Math.abs(this.playerPosition.x - this.enemyPosition.x) + Math.abs(this.playerPosition.y - this.enemyPosition.y);
      if (distance > 1) {
        onComplete();
        return;
      }
      const origin = this.project(this.playerPosition.x, this.playerPosition.y);
      const target = this.project(this.enemyPosition.x, this.enemyPosition.y);
      const directionX = target.x - origin.x;
      const directionY = target.y - origin.y;
      this.tweens.add({
        targets: this.playerUnit,
        x: origin.x + directionX * 0.3,
        y: origin.y + directionY * 0.3 - 4,
        duration: 100,
        yoyo: true,
        ease: 'Sine.easeInOut',
        onComplete: () => this.showImpact('fx-slash', action === 'ability', onComplete)
      });
      return;
    }

    const origin = this.project(this.playerPosition.x, this.playerPosition.y);
    const target = this.project(this.enemyPosition.x, this.enemyPosition.y);
    const projectile = this.add.image(origin.x, origin.y - 27, playerClass === 'mago' ? 'fx-ember' : 'fx-note')
      .setDisplaySize(18, 18)
      .setDepth(origin.y + 3);
    const scale = action === 'ability' ? 1.8 : 1.25;
    this.tweens.add({
      targets: projectile,
      x: target.x,
      y: target.y - 25,
      scaleX: scale,
      scaleY: scale,
      duration: 220,
      ease: 'Quad.easeIn',
      onComplete: () => {
        projectile.destroy();
        this.showImpact(playerClass === 'mago' ? 'fx-ember' : 'fx-note', action === 'ability', onComplete);
      }
    });
  }

  playEnemyAttackAnimation(onComplete: () => void): void {
    if (!this.enemyUnit || !this.playerUnit) {
      onComplete();
      return;
    }
    if (!this.isVisible(this.enemyPosition)) {
      const player = this.project(this.playerPosition.x, this.playerPosition.y);
      const omen = this.add.image(player.x + 20, player.y - 30, 'fx-soul')
        .setDisplaySize(17, 17)
        .setDepth(player.y + 3);
      this.tweens.add({
        targets: omen,
        x: player.x + 27,
        y: player.y - 38,
        alpha: 0,
        duration: 170,
        onComplete: () => omen.destroy()
      });
      this.flashPlayer(onComplete);
      return;
    }
    const enemy = this.project(this.enemyPosition.x, this.enemyPosition.y);
    const player = this.project(this.playerPosition.x, this.playerPosition.y);
    const directionX = player.x - enemy.x;
    const directionY = player.y - enemy.y;
    this.tweens.add({
      targets: this.enemyUnit,
      x: enemy.x + directionX * 0.08,
      y: enemy.y + directionY * 0.08 - 3,
      duration: 85,
      yoyo: true,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        const projectile = this.add.image(enemy.x, enemy.y - 27, 'fx-soul')
          .setDisplaySize(18, 18)
          .setDepth(enemy.y + 3);
        this.tweens.add({
          targets: projectile,
          x: player.x,
          y: player.y - 25,
          scaleX: 1.4,
          scaleY: 1.4,
          duration: 200,
          ease: 'Quad.easeIn',
          onComplete: () => {
            projectile.destroy();
            this.flashPlayer(onComplete);
          }
        });
      }
    });
  }

  private drawBoard(): void {
    const width = this.scale.width;
    const height = this.scale.height;
    this.originX = width / 2 - ((MAP_SIZE - MAP_SIZE) * this.tileWidth) / 4;
    this.originY = Math.max(92, height / 2 - ((MAP_SIZE - 1) * this.tileHeight) / 2);
    this.tiles.removeAll(true);

    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const center = this.project(x, y);
        const isPath = (x + y) % 4 === 1 || (x === 3 && y > 1);
        const tile = this.add.image(center.x, center.y, isPath ? 'tile-path' : 'tile-moss');
        this.tiles.add(tile);
      }
    }

    this.drawFurniture();
    this.drawFog();
  }

  private drawFurniture(): void {
    for (const item of this.furniture) {
      if (!this.isDiscovered(item)) continue;
      const point = this.project(item.x, item.y);
      const texture = item.kind === 'wall' ? 'crypt-wall'
        : item.kind === 'door' ? item.open ? 'crypt-door-open' : 'crypt-door-closed'
        : item.kind === 'barrel' ? 'crypt-barrel' : 'crypt-stone';
      const image = this.add.image(point.x, point.y + 4, texture).setOrigin(0.5, 1);
      if (item.kind === 'wall') image.setDisplaySize(72, 54);
      else if (item.kind === 'door') image.setDisplaySize(43, 52);
      else if (item.kind === 'barrel') image.setDisplaySize(28, 32);
      else image.setDisplaySize(36, 45);
      this.tiles.add(image);
    }
  }

  private drawFog(): void {
    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const position = { x, y };
        if (this.isCellVisible(position)) continue;
        const point = this.project(x, y);
        const fog = this.add.image(point.x, point.y, 'tile-fog')
          .setAlpha(this.isDiscovered(position) ? 0.66 : 0.97);
        this.tiles.add(fog);
      }
    }
  }

  private createUnits(): void {
    const playerShadow = this.add.ellipse(0, 0, 28, 10, 0x0b100e, 0.58);
    this.playerSprite = this.add.image(0, -4, this.playerTexture()).setOrigin(0.5, 1).setDisplaySize(36, 45);
    this.playerOutfitSprite = this.add.image(0, -4, `outfit-${this.playerOutfit}`).setOrigin(0.5, 1).setDisplaySize(36, 45);
    this.playerTraitSprite = this.add.image(0, -4, `trait-${this.playerTrait}`).setOrigin(0.5, 1).setDisplaySize(36, 45);
    this.playerUnit = this.add.container(0, 0, [playerShadow, this.playerSprite, this.playerOutfitSprite, this.playerTraitSprite]);
    this.units.add(this.playerUnit);

    const enemyShadow = this.add.ellipse(0, 0, 30, 11, 0x0b100e, 0.64);
    this.enemySprite = this.add.image(0, -4, 'actor-guardian').setOrigin(0.5, 1).setDisplaySize(38, 48);
    this.enemyUnit = this.add.container(0, 0, [enemyShadow, this.enemySprite]);
    this.units.add(this.enemyUnit);
    this.positionUnits();
  }

  private positionUnits(): void {
    const player = this.project(this.playerPosition.x, this.playerPosition.y);
    const enemy = this.project(this.enemyPosition.x, this.enemyPosition.y);
    this.playerUnit?.setPosition(player.x, player.y).setDepth(player.y);
    this.enemyUnit?.setPosition(enemy.x, enemy.y).setDepth(enemy.y);
    this.enemyUnit?.setVisible(!this.enemyFallen && this.isCellVisible(this.enemyPosition));
  }

  private showImpact(texture: string, isAbility: boolean, onComplete: () => void): void {
    const target = this.project(this.enemyPosition.x, this.enemyPosition.y);
    const effect = this.add.image(target.x, target.y - 27, texture)
      .setDisplaySize(isAbility ? 32 : 25, isAbility ? 32 : 25)
      .setDepth(target.y + 4);
    this.tweens.add({
      targets: effect,
      scaleX: isAbility ? 1.8 : 1.35,
      scaleY: isAbility ? 1.8 : 1.35,
      alpha: 0,
      angle: texture === 'fx-slash' ? -18 : 0,
      duration: 150,
      onComplete: () => effect.destroy()
    });
    if (!this.enemyUnit) {
      onComplete();
      return;
    }
    this.tweens.add({
      targets: this.enemyUnit,
      alpha: 0.3,
      yoyo: true,
      repeat: 1,
      duration: 45,
      onComplete: () => {
        this.enemyUnit?.setAlpha(1);
        onComplete();
      }
    });
  }

  private playerTexture(): string {
    const sprite = this.playerClass === 'caballero' ? 'knight' : this.playerClass === 'mago' ? 'mage' : 'bard';
    return `actor-${sprite}`;
  }

  private isVisible(position: Position): boolean {
    return isVisibleFrom(this.playerPosition, position, VISION_RADIUS);
  }

  private isCellVisible(position: Position): boolean {
    const enemyTile = position.x === this.enemyPosition.x && position.y === this.enemyPosition.y;
    return this.isVisible(position) || (enemyTile && this.enemyRevealed);
  }

  private isDiscovered(position: Position): boolean {
    return this.discovered.some((cell) => cell.x === position.x && cell.y === position.y);
  }

  private flashPlayer(onComplete: () => void): void {
    if (!this.playerUnit) {
      onComplete();
      return;
    }
    const target = this.project(this.playerPosition.x, this.playerPosition.y);
    const effect = this.add.image(target.x, target.y - 26, 'fx-soul')
      .setDisplaySize(22, 22)
      .setDepth(target.y + 4);
    this.tweens.add({
      targets: effect,
      scaleX: 1.6,
      scaleY: 1.6,
      alpha: 0,
      duration: 130,
      onComplete: () => effect.destroy()
    });
    this.tweens.add({
      targets: this.playerUnit,
      alpha: 0.25,
      yoyo: true,
      repeat: 1,
      duration: 45,
      onComplete: () => {
        this.playerUnit?.setAlpha(1);
        onComplete();
      }
    });
  }

  private project(x: number, y: number): Position {
    return {
      x: this.originX + (x - y) * (this.tileWidth / 2),
      y: this.originY + (x + y) * (this.tileHeight / 2)
    };
  }

  private pointerToCell(x: number, y: number): Position | null {
    const deltaX = (x - this.originX) / (this.tileWidth / 2);
    const deltaY = (y - this.originY) / (this.tileHeight / 2);
    const cellX = Math.round((deltaX + deltaY) / 2);
    const cellY = Math.round((deltaY - deltaX) / 2);
    if (cellX < 0 || cellY < 0 || cellX >= MAP_SIZE || cellY >= MAP_SIZE) return null;
    const center = this.project(cellX, cellY);
    const insideDiamond = Math.abs(x - center.x) / (this.tileWidth / 2) + Math.abs(y - center.y) / (this.tileHeight / 2) <= 1;
    return insideDiamond ? { x: cellX, y: cellY } : null;
  }
}