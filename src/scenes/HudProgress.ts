import type Phaser from 'phaser';
import type { ProgressMilestone } from '../stats/progressRanking';

export class HudProgress {
  private readonly track;
  private readonly caption;
  private entries?: ProgressMilestone[];
  private pct = -1;

  constructor(scene: Phaser.Scene) {
    const x = 18;
    this.track = scene.add.graphics({ x, y: 92 });
    this.caption = scene.add.text(x, 68, '', {
      fontSize: '16px', color: '#f0f6fc', backgroundColor: '#151e28', padding: { x: 4, y: 1 }
    });
  }

  public update(entries: ProgressMilestone[], progress: number): void {
    const pct = Math.round(progress);
    if (this.entries === entries && this.pct === pct) return;
    this.entries = entries;
    this.pct = pct;
    this.caption.setText('Avance ' + pct + '%');
    const width = 142;
    this.track.clear().fillStyle(0x151e28).fillRect(0, 0, width, 8)
      .fillStyle(0x58a6ff).fillRect(0, 2, width * pct / 100, 4);
    for (const entry of entries) {
      this.track.fillStyle(entry.personal ? 0x68eed4 : 0xffce70)
        .fillRect(Math.round((width - 3) * entry.pct / 100), entry.personal ? -4 : 0, 3, 10);
    }
  }
}
