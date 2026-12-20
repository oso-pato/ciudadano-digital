import Phaser from 'phaser';
import type { BackgroundTheme } from './BackgroundThemes';

export function addPainterlyClouds(
  scene: Phaser.Scene, keyPrefix: string, theme: BackgroundTheme, depth: number
): void {
  const texKey = `bg_clouds_${keyPrefix}`;
  if (!scene.textures.exists(texKey)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    for (let i = 0; i < 10; i++) {
      const cx = 60 + i * 102;
      const cy = 54 + ((i * 53) % 165);
      const rx = 84 + (i % 4) * 32;
      const ry = 14 + (i % 3) * 6;
      const alpha = theme.cloudAlpha * (0.45 + (i % 3) * 0.16);
      g.fillStyle(theme.cloudColor, alpha * 0.45).fillEllipse(cx, cy, rx * 2.5, ry * 2.4);
      g.fillStyle(theme.cloudColor, alpha * 0.7).fillEllipse(cx - rx * 0.38, cy - 3, rx * 1.5, ry * 1.4);
      g.fillStyle(theme.cloudColor, alpha * 0.65).fillEllipse(cx + rx * 0.34, cy + 3, rx * 1.3, ry * 1.2);
    }
    g.generateTexture(texKey, 1024, 260);
    g.destroy();
  }
  const sprite = scene.add
    .tileSprite(0, 0, scene.scale.width, 260, texKey)
    .setOrigin(0)
    .setDepth(depth)
    .setScrollFactor(0);
  const update = (_time: number, dt: number) => {
    sprite.tilePositionX -= dt * 0.011;
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, update);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, update);
    sprite.destroy();
  });
}

export function addGodRays(
  scene: Phaser.Scene, keyPrefix: string, theme: BackgroundTheme, depth: number
): void {
  const texKey = `bg_rays_${keyPrefix}`;
  if (!scene.textures.exists(texKey)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    for (let i = 0; i < 6; i++) {
      const topX = 60 + i * 240;
      const width = 56 + (i % 3) * 26;
      const slant = 115 + (i % 2) * 35;
      g.fillStyle(theme.rayColor, theme.rayAlpha).fillPoints(
        [{ x: topX, y: 0 }, { x: topX + width, y: 0 }, { x: topX + slant + width * 1.65, y: 540 }, { x: topX + slant, y: 540 }],
        true
      );
      g.fillStyle(theme.rayColor, theme.rayAlpha * 0.55).fillPoints(
        [
          { x: topX + width * 0.22, y: 0 }, { x: topX + width * 0.72, y: 0 },
          { x: topX + slant + width * 1.1, y: 540 }, { x: topX + slant + width * 0.35, y: 540 }
        ],
        true
      );
    }
    g.generateTexture(texKey, 1520, 540);
    g.destroy();
  }
  const rays = scene.add.image(0, 0, texKey).setOrigin(0).setDepth(depth).setScrollFactor(0.18, 0);
  let clock = 0;
  const update = (_time: number, dt: number) => {
    clock += dt * 0.001;
    rays.setAlpha(0.72 + 0.28 * Math.sin(clock * 0.55));
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, update);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, update);
    rays.destroy();
  });
}

export function addMechanicalProps(
  scene: Phaser.Scene, keyPrefix: string, theme: BackgroundTheme, depth: number
): void {
  if (theme.propStyle === 'cable_cars') {
    addCableCars(scene, depth);
    return;
  }
  if (theme.propStyle === 'gears' || theme.propStyle === 'crane_gears') {
    const texKey = `bg_gear_${keyPrefix}`;
    if (!scene.textures.exists(texKey)) {
      const g = scene.make.graphics({ x: 0, y: 0 }, false);
      drawGear(g, 64, 64, 52, 10, theme.midSilhouette, theme.windowLit);
      g.generateTexture(texKey, 128, 128);
      g.destroy();
    }
    const specs = [
      { x: 240, y: 175, scale: 1.0, dir: 1 },
      { x: 332, y: 220, scale: 0.65, dir: -1.4 },
      { x: 860, y: 155, scale: 1.15, dir: -0.8 },
      { x: 964, y: 204, scale: 0.72, dir: 1.2 },
      { x: 1420, y: 180, scale: 0.95, dir: 0.9 }
    ];
    const gears = specs.map(spec => ({
      obj: scene.add.image(spec.x, spec.y, texKey).setScale(spec.scale).setDepth(depth).setScrollFactor(0.24, 0),
      dir: spec.dir
    }));
    const update = (_time: number, dt: number) => {
      const step = dt * 0.00038;
      for (const gear of gears) gear.obj.rotation += step * gear.dir;
    };
    scene.events.on(Phaser.Scenes.Events.UPDATE, update);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.UPDATE, update);
      for (const gear of gears) gear.obj.destroy();
    });
    return;
  }
  const texKey = `bg_pendulum_${keyPrefix}`;
  if (!scene.textures.exists(texKey)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.lineStyle(2, theme.nearArch, 0.85).lineBetween(24, 0, 24, 146);
    g.fillStyle(theme.windowLit, 0.16).fillCircle(24, 150, 22);
    g.fillStyle(theme.nearArch, 0.95).fillRoundedRect(15, 142, 18, 16, 4);
    g.fillStyle(theme.windowLit, 0.85).fillCircle(24, 150, 4.5);
    g.generateTexture(texKey, 48, 176);
    g.destroy();
  }
  const pendulums = Array.from({ length: 6 }, (_, i) => ({
    obj: scene.add
      .image(180 + i * 265, 0, texKey)
      .setOrigin(0.5, 0)
      .setScale(1, 0.88 + (i % 3) * 0.14)
      .setDepth(depth)
      .setScrollFactor(0.24, 0),
    phase: i * 1.4,
    speed: 0.9 + (i % 2) * 0.25
  }));
  let clock = 0;
  const update = (_time: number, dt: number) => {
    clock += dt * 0.001;
    for (const p of pendulums) p.obj.rotation = Math.sin(clock * p.speed + p.phase) * 0.19;
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, update);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, update);
    for (const p of pendulums) p.obj.destroy();
  });
}

function drawGear(
  g: Phaser.GameObjects.Graphics, cx: number, cy: number, r: number,
  teeth: number, fill: number, rim: number
): void {
  g.lineStyle(6, fill, 0.72).strokeCircle(cx, cy, r * 0.78);
  g.lineStyle(1.5, rim, 0.22).strokeCircle(cx, cy, r * 0.78);
  for (let i = 0; i < teeth; i++) {
    const a = (i * Math.PI * 2) / teeth;
    g.lineStyle(7, fill, 0.78).lineBetween(
      cx + Math.cos(a) * r * 0.76, cy + Math.sin(a) * r * 0.76,
      cx + Math.cos(a) * r * 1.04, cy + Math.sin(a) * r * 1.04
    );
  }
  for (let s = 0; s < 4; s++) {
    const a = (s * Math.PI) / 2;
    g.lineStyle(3, fill, 0.72).lineBetween(cx, cy, cx + Math.cos(a) * r * 0.76, cy + Math.sin(a) * r * 0.76);
  }
  g.fillStyle(fill, 0.9).fillCircle(cx, cy, r * 0.22);
  g.fillStyle(rim, 0.3).fillCircle(cx, cy, r * 0.08);
}

function addCableCars(scene: Phaser.Scene, depth: number): void {
  const wire = scene.add.graphics().setDepth(depth).setScrollFactor(0.24, 0);
  wire.lineStyle(2, 0x162230, 0.85).lineBetween(0, 128, 1600, 256);
  const texKey = 'bg_cable_car';
  if (!scene.textures.exists(texKey)) {
    const g = scene.make.graphics({ x: 0, y: 0 }, false);
    g.lineStyle(2, 0x101924, 0.9).lineBetween(18, 0, 18, 14);
    g.fillStyle(0xd9483b, 0.92).fillRoundedRect(2, 13, 32, 22, 5);
    g.fillStyle(0x1f2d3d, 0.95).fillRect(4, 16, 28, 10);
    for (const wx of [7, 15, 23]) g.fillStyle(0xffd28a, 0.82).fillRect(wx, 17, 6, 8);
    g.generateTexture(texKey, 36, 38);
    g.destroy();
  }
  const cars = Array.from({ length: 4 }, (_, i) => ({
    obj: scene.add.image(0, 0, texKey).setOrigin(0.5, 0).setDepth(depth).setScrollFactor(0.24, 0),
    offset: 180 + i * 400
  }));
  let clock = 0;
  const update = (_time: number, dt: number) => {
    clock += dt * 0.001;
    for (const car of cars) {
      const x = ((clock * 26 + car.offset) % 1660) - 40;
      car.obj.setPosition(x, 128 + x * 0.08);
    }
  };
  update(0, 0);
  scene.events.on(Phaser.Scenes.Events.UPDATE, update);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, update);
    wire.destroy();
    for (const car of cars) car.obj.destroy();
  });
}

export function addAmbientDrift(
  scene: Phaser.Scene, theme: BackgroundTheme, depth: number, speedBoost = 1
): void {
  const g = scene.add.graphics().setDepth(depth).setScrollFactor(0);
  let clock = 0;
  const drift = (_time: number, dt: number) => {
    clock += dt * 0.001 * speedBoost;
    g.clear();
    for (let i = 0; i < 24; i++) {
      const phase = clock * (0.9 + (i % 4) * 0.25) + i * 7.3;
      const x = ((i * 223 + clock * (12 + (i % 7) * 4) + Math.sin(phase) * 16) % 1020) - 30;
      const y = ((i * 119 + (i % 3 === 0 ? -clock * (11 + (i % 5) * 3) : clock * (7 + (i % 4) * 2)) + 5800) % 570) - 15;
      if (i % 6 === 0) {
        const tilt = Math.sin(phase * 1.2) * 4.5;
        const fold = Math.cos(phase * 1.7) * 6;
        g.fillStyle(theme.paperLight, 0.62).fillTriangle(x - 6, y + tilt, x + 6, y - tilt, x + 3, y + fold);
        g.fillStyle(theme.paperShade, 0.48).fillTriangle(x - 6, y + tilt, x - 3, y + tilt + fold, x + 3, y + fold);
      } else if (i % 5 === 0) {
        g.lineStyle(1.4, theme.moteColor, 0.08 + 0.06 * Math.sin(phase)).lineBetween(x, y, x + 28, y - 2);
      } else if (i % 3 === 0) {
        const alpha = 0.35 + 0.35 * Math.sin(phase * 1.4);
        g.fillStyle(theme.emberColor, alpha * 0.3).fillCircle(x, y, 4);
        g.fillStyle(theme.emberColor, alpha).fillCircle(x, y, 1.6);
      } else {
        g.fillStyle(theme.moteColor, 0.3 + 0.35 * Math.sin(phase)).fillCircle(x, y, 1.5);
      }
    }
  };
  drift(0, 0);
  scene.events.on(Phaser.Scenes.Events.UPDATE, drift);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, drift);
    g.destroy();
  });
}

export function addBossArenaAtmosphere(
  scene: Phaser.Scene, theme: BackgroundTheme, leftX: number, rightX: number, height: number
): void {
  const width = rightX - leftX;
  scene.add.rectangle(leftX, 0, width, height, theme.arenaTint, 0.34).setOrigin(0).setDepth(-11);
  const border = scene.add.rectangle(leftX + 2, 0, 3, height, theme.emberColor, 0.35).setOrigin(0).setDepth(-10);
  const embers = Array.from({ length: 8 }, (_, i) => ({
    dot: scene.add.circle(leftX + ((i * 97) % Math.max(40, width)), height - 20, 2.2, theme.emberColor, 0.55).setDepth(-10),
    baseX: i * 97,
    baseY: i * 71,
    speed: 34 + (i % 4) * 12
  }));
  let clock = 0;
  const update = (_time: number, dt: number) => {
    clock += dt * 0.001;
    const pulse = 0.5 + 0.5 * Math.sin(clock * 2.4);
    border.setAlpha(0.22 + 0.22 * pulse);
    for (const e of embers) {
      e.dot.setPosition(
        leftX + ((e.baseX + clock * 18) % Math.max(40, width)),
        height - (((e.baseY + clock * e.speed) % (height - 40)) + 20)
      );
      e.dot.setAlpha(0.35 + 0.35 * pulse);
    }
  };
  scene.events.on(Phaser.Scenes.Events.UPDATE, update);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.UPDATE, update);
    border.destroy();
    for (const e of embers) e.dot.destroy();
  });
}
