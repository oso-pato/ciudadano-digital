import type Phaser from 'phaser';
import type { MinibusLevelConfig } from '../types/minibus';
import type { MinibusCrossings } from './MinibusCrossings';

export class MinibusCrossingView {
  private readonly rows;

  constructor(scene: Phaser.Scene, config: MinibusLevelConfig) {
    this.rows = config.crossings.map(({ y, lane }, i) => {
      const x = config.lanes[lane];
      const side = lane === 0 ? -1 : 1;
      const paint = scene.add.graphics().setDepth(8);
      for (let stripe = -4; stripe <= 4; stripe++) {
        paint.fillStyle(0xcbd9dc, 0.72).fillRect(x + stripe * 26 - 8, y - 20, 16, 40);
      }
      paint.fillStyle(0xffbb45).fillRect(x - 114, y + 25, 228, 4);
      const light = scene.add.image(x + side * 145, y - 28, 'pedestrian_red').setDepth(15);
      const walker = scene.add.image(0, 0, 'walker_0_0').setDepth(22);
      const label = scene.add.text(x - side * 65, y + 46, '¡BOCINA!', {
        fontSize: '14px', fontStyle: 'bold', color: '#ffdb74', backgroundColor: '#111827',
        padding: { x: 5, y: 3 }
      }).setOrigin(0.5).setDepth(23);
      return { x, side, walker, light, label, paint, variant: i % 2 };
    });
  }

  sync(crossings: MinibusCrossings, time: number) {
    crossings.rows.forEach(({ def, progress, retreat, resolved, alerted }, i) => {
      const { walker, label, x, side, variant } = this.rows[i];
      const step = progress && retreat < 1 ? Math.floor(time / 110) % 2 : 0;
      const pos = progress * (1 - retreat);
      walker.setTexture(`walker_${variant}_${step}`).setFlipX(side > 0 !== (alerted || resolved))
        .setPosition(Math.round(x + side * 126 * (1 - pos)), def.y - 14 - 2 * step);
      label.setVisible(progress > 0 && !resolved).setText(alerted ? '¡LIBRE!' : '¡BOCINA!');
    });
  }

  destroy() {
    for (const row of this.rows) {
      row.walker.destroy();
      row.light.destroy();
      row.label.destroy();
      row.paint.destroy();
    }
  }
}
