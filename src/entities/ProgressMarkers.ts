import Phaser from 'phaser';
import type { ProgressMilestone } from '../stats/progressRanking';

interface Route {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export class ProgressMarkers {
  constructor(scene: Phaser.Scene, entries: ProgressMilestone[], route: Route) {
    const bounds = scene.cameras.main.getBounds();
    const markers = entries.map(entry => {
      const point = (start: number, end: number, saved?: number) =>
        typeof saved === 'number' && Number.isFinite(saved) ? saved : Phaser.Math.Linear(start, end, entry.pct / 100);
      const x = Phaser.Math.Clamp(point(route.startX, route.endX, entry.x), bounds.left + 2, bounds.right - 2);
      const y = Phaser.Math.Clamp(point(route.startY, route.endY, entry.y) - 20, bounds.top + 90, bounds.bottom - 4);
      const color = entry.personal ? 0x68eed4 : 0xffce70;
      const pole = scene.add.rectangle(0, 0, 4, entry.personal ? 62 : 36, color).setOrigin(0.5, 1);
      const label = scene.add.text(0, -pole.height, (entry.personal ? '' : 'Aquí llegó ') + entry.label + ' · ' + Math.round(entry.pct) + '%', {
        fontSize: '16px', color: entry.personal ? '#9effe9' : '#ffdf96', backgroundColor: '#151e28', padding: { x: 4, y: 2 }
      }).setOrigin(x > bounds.centerX ? 1 : 0, 1);
      const object = scene.add.container(x, y, [pole, label]).setDepth(5).setVisible(false);
      return { object, bounds: object.getBounds() };
    });
    const update = () => {
      const view = scene.cameras.main.worldView;
      for (const marker of markers) {
        marker.object.setVisible(Phaser.Geom.Intersects.RectangleToRectangle(view, marker.bounds));
      }
    };
    scene.events.on('postupdate', update);
    scene.events.once('shutdown', () => {
      scene.events.off('postupdate', update);
      for (const marker of markers) marker.object.destroy();
    });
  }
}
