import type Phaser from 'phaser';
import { SoundFX } from '../audio/SoundFX';
import { PLAYER_SHEET_KEY, hasPlayerSpritesheet } from './PlayerAnims';
import type { MinibusDuel } from './MinibusDuel';

export class MinibusDuelView {
  private readonly root;
  private readonly hero;
  private readonly rival;
  private readonly instruction;
  private readonly score;
  private readonly bar;
  private readonly sheet;
  private previous = '';

  constructor(scene: Phaser.Scene) {
    this.root = scene.add.container(480, 268).setDepth(100).setVisible(false).setScrollFactor(0);
    const push = <T extends Phaser.GameObjects.GameObject>(object: T) => {
      this.root.add(object);
      return object;
    };
    const rect = (x: number, y: number, w: number, h: number, color: number) =>
      push(scene.add.rectangle(x, y, w, h, color));
    const text = (x: number, y: number, value: string, size: number, color = '#f6f6ef') =>
      push(scene.add.text(x, y, value, {
        fontFamily: 'monospace', fontSize: size + 'px', fontStyle: 'bold', color
      }).setOrigin(0.5));
    rect(0, 0, 960, 540, 0x041021).setAlpha(0.76);
    rect(0, 0, 646, 328, 0x111e31).setStrokeStyle(4, 0xf9bd50);
    rect(0, -25, 630, 174, 0x283f56);
    for (let i = 0; i < 15; i++) {
      const x = -294 + i * 42;
      const h = 30 + i * 31 % 82;
      rect(x, 38 - h / 2, 40, h, 0x152c42);
      for (let n = 0; n < 4; n++) rect(x - 12 + n * 8, 51 - h, 4, 6, n === i % 4 ? 0xf4ac60 : 0x395471);
    }
    rect(0, 57, 630, 44, 0x344451);
    for (let i = 0; i < 21; i++) rect(-300 + i * 30, 41, 30, 8, i % 2 ? 0xf5a940 : 0x0e1624);
    text(0, -137, 'PARADA  •  DUELO DE CHOFERES', 24, '#ffcc65');
    text(-180, -89, 'CIUDADANO', 18, '#56ffdc');
    text(180, -89, 'CHOFER 21', 18, '#ff9674');
    this.score = text(0, -89, '', 17);
    this.sheet = hasPlayerSpritesheet(scene);
    this.hero = push(scene.add.image(-80, -12, this.sheet ? PLAYER_SHEET_KEY : 'player', 0).setScale(3));
    this.rival = push(scene.add.image(80, -12, 'driver_guard').setScale(3));
    this.instruction = text(0, 108, '', 22);
    rect(0, 140, 540, 8, 0x37475c);
    this.bar = rect(-270, 140, 540, 8, 0x42f7da).setOrigin(0, 0.5);
  }

  sync(duel: MinibusDuel) {
    this.root.setVisible(duel.active);
    if (!duel.active) return;
    const { phase, progress: t, side, hits, misses, def } = duel;
    const hit = phase === 'hit';
    const miss = phase === 'miss';
    const dodge = phase === 'counter';
    if (this.previous !== phase) {
      if (hit) SoundFX.getInstance().playBusHorn();
      if (miss) SoundFX.getInstance().playHitstop();
      this.previous = phase;
    }
    const messages = {
      ready: 'ESQUIVA Y RESPONDE CON BOCINA',
      dodge: side < 0 ? '◀  ESQUIVA A LA IZQUIERDA' : 'ESQUIVA A LA DERECHA  ▶',
      counter: '¡AHORA!  BOCINA / ESPACIO',
      miss: '¡GOLPE DEL RIVAL!',
      hit: '¡CONTRAATAQUE!',
      won: '¡PASO LIBRE!', road: '', done: '', lost: ''
    };
    this.score.setText(`${def.maxMisses - misses}  VS  ${def.dodges.length - hits}`);
    this.instruction.setText(messages[phase]).setColor(miss ? '#ff8267' : dodge ? '#51ffda' : '#ffe6ac');
    this.bar.setScale(1 - t, 1).setFillStyle(t > 0.72 ? 0xff9266 : 0x42f7da);
    const recoil = Math.round(Math.sin(t * Math.PI) * 60);
    const bob = Math.round(Math.sin(t * Math.PI * 4) * 3);
    if (this.sheet) this.hero.setFrame(miss ? 20 + Math.floor(t * 4) : hit ? 31 : dodge ? 28 : Math.floor(t * 4));
    this.hero.setPosition(-80 + (hit ? recoil : miss ? -recoil : dodge ? 38 * side : 0), dodge ? -36 : -12 + bob);
    this.rival.setTexture(hit ? 'driver_hurt' : miss || dodge ? 'driver_punch' : 'driver_guard')
      .setPosition(80 + (hit ? recoil : miss ? -recoil : dodge ? -40 : 0), -12 - bob);
    this.rival.setTint(hit ? 0xff907d : 0xffffff);
    this.hero.setTint(miss ? 0xff907d : 0xffffff);
  }

  destroy() { this.root.destroy(true); }
}
