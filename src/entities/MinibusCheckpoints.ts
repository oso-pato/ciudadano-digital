import type Phaser from 'phaser';
import type { MinibusLevelConfig } from '../types/minibus';
import type { MinibusRun } from './MinibusRun';

/** Las vistas pertenecen a la escena. El reloj del tráfico controla también el pago. */
export class MinibusCheckpoints {
  private readonly barriers;
  private readonly posts;

  constructor(scene: Phaser.Scene, config: MinibusLevelConfig) {
    const sign = (x: number, y: number, text: string, color: string) =>
      scene.add.text(x, y, text, {
        fontSize: '15px', fontStyle: 'bold', align: 'center', color,
        backgroundColor: '#0b1324', padding: { x: 7, y: 4 }
      }).setOrigin(0.5, 1).setDepth(19);

    this.barriers = config.barriers.map(def => {
      const x = config.lanes[def.lane];
      const image = scene.add.image(x, def.y, 'minibus_barrier').setDepth(17);
      const label = sign(x, def.y - 27, `${def.label}\n+${def.penaltyMs / 1000}s`, '#ffdb78');
      return { image, label };
    });

    this.posts = config.retenes.map(def => {
      const x = config.lanes[def.lane];
      const partner = def.secondLane === undefined ? undefined :
        scene.add.image(config.lanes[def.secondLane], def.y, 'minibus_police').setDepth(17);
      const image = scene.add.image(x, def.y, partner ? 'minibus_police' : 'minibus_barrier').setDepth(17);
      const side = def.lane === config.lanes.length - 1 ? -1 : 1;
      const officer = scene.add.image(x + side * 86, def.y, 'cop_corrupt').setDepth(18);
      const price = `BOCINA +${def.bribeCostMs / 1000}s`;
      const label = sign(x, def.y - 36, `${def.label ?? 'RETÉN'}\n${price}`, '#ffb65b');
      const bill = scene.add.image(x, def.y, 'minibus_bill').setDepth(32).setVisible(false);
      return { image, partner, officer, label, bill };
    });
  }

  sync(run: MinibusRun) {
    const clock = run.traffic.clock;
    this.barriers.forEach(({ image, label }, i) => {
      if (!run.barriers[i].resolved) return;
      image.setAlpha(0.45);
      label.setAlpha(0.55);
    });
    this.posts.forEach(({ image, partner, officer, label, bill }, i) => {
      const post = run.retenes[i];
      const offer = !post.resolved && !post.bribed && Math.floor(clock / 380) % 2;
      const pose = offer ? 'cop_offer' : 'cop_corrupt';
      if (officer.texture.key !== pose) officer.setTexture(pose);
      if (post.outcome === 'fined') {
        if (label.text === '¡BOLETA POR DESACATO!') return;
        label.setText('¡BOLETA POR DESACATO!').setColor('#ff887a');
        return;
      }
      if (!post.paymentFrom || post.outcomeAt === undefined) return;
      const t = Math.min(1, (clock - post.outcomeAt) / 440);
      const { x, y } = post.paymentFrom;
      bill.setVisible(t < 1).setAngle(20 - t * 50)
        .setPosition(x + (officer.x - x) * t, y + (officer.y - y) * t - 38 * Math.sin(t * Math.PI));
      if (label.text === 'COIMA PAGADA') return;
      label.setText('COIMA PAGADA').setColor('#68ec97');
      partner?.setAlpha(0.45);
      image.setAlpha(0.45).setVisible(!!partner);
    });
  }
}
