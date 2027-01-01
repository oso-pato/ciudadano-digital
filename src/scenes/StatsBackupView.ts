import type Phaser from 'phaser';

export interface StatsBackupHandlers {
  onExport: () => void;
  onImport: () => void;
}

export function mountStatsBackupControls(
  scene: Phaser.Scene,
  handlers: StatsBackupHandlers,
  status: string,
  remoteLabel: string
): void {
  const makeButton = (x: number, label: string, onPress: () => void): void => {
    const bg = scene.add
      .rectangle(x, 500, 150, 36, 0x192f40)
      .setStrokeStyle(1, 0xebbf80)
      .setInteractive({ useHandCursor: true });
    scene.add
      .text(x, 500, label, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffedca'
      })
      .setOrigin(0.5);
    bg.on('pointerdown', onPress);
  };

  makeButton(120, 'EXPORTAR [E]', handlers.onExport);
  makeButton(290, 'IMPORTAR [I]', handlers.onImport);

  scene.add
    .text(36, 468, remoteLabel, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '13px',
      color: '#c5d4e4'
    })
    .setData('role', 'remote-stub');

  if (status) {
    scene.add
      .text(480, 468, status, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '12px',
        color: status.startsWith('Respaldo importado') ? '#7ee787' : '#ffb4a8'
      })
      .setOrigin(0.5, 0)
      .setData('role', 'backup-status');
  }
}
