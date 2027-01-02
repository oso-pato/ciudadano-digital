import { visualLevelId } from '../data/levelVisual';
import type { BuiltinLevelId, LevelDefinition } from '../types/game';

export type HorizonStyle = 'tax_cathedral' | 'gothic_archive' | 'transit_viaduct' | 'customs_harbor';
export type AmbientPropStyle = 'gears' | 'pendulums' | 'cable_cars' | 'crane_gears';

export interface BackgroundTheme {
  skyStops: [number, number, number, number];
  glowColor: number;
  glowY: number;
  cloudColor: number;
  cloudAlpha: number;
  farSilhouette: number;
  midSilhouette: number;
  nearArch: number;
  windowLit: number;
  rayColor: number;
  rayAlpha: number;
  moteColor: number;
  emberColor: number;
  paperLight: number;
  paperShade: number;
  arenaTint: number;
  signBorder: number;
  signText: string;
  horizonStyle: HorizonStyle;
  propStyle: AmbientPropStyle;
  signs: string[];
}

export const LEVEL_BG_THEMES: Record<BuiltinLevelId, BackgroundTheme> = {
  impuestos: {
    skyStops: [0x12182b, 0x262238, 0x4c3136, 0x804f2d],
    glowColor: 0xf4b65c,
    glowY: 365,
    cloudColor: 0xd99b66,
    cloudAlpha: 0.14,
    farSilhouette: 0x1b1a2e,
    midSilhouette: 0x151828,
    nearArch: 0x0d121e,
    windowLit: 0xf8c96b,
    rayColor: 0xffd584,
    rayAlpha: 0.085,
    moteColor: 0xffe4a0,
    emberColor: 0xff9b42,
    paperLight: 0xfff1cd,
    paperShade: 0xe3c28d,
    arenaTint: 0x421024,
    signBorder: 0xd8b47e,
    signText: '#ffdda7',
    horizonStyle: 'tax_cathedral',
    propStyle: 'gears',
    signs: ['SAQUE FICHA', 'VENTANILLA CERRADA', 'SISTEMA CAÍDO', 'VUELVA MAÑANA']
  },
  derechos_reales: {
    skyStops: [0x0c0a1d, 0x1e1538, 0x382254, 0x5c3368],
    glowColor: 0xc084fc,
    glowY: 340,
    cloudColor: 0xa78bfa,
    cloudAlpha: 0.13,
    farSilhouette: 0x151029,
    midSilhouette: 0x120d24,
    nearArch: 0x0b0818,
    windowLit: 0xd8b4fe,
    rayColor: 0xc4b5fd,
    rayAlpha: 0.075,
    moteColor: 0xe9d5ff,
    emberColor: 0xc084fc,
    paperLight: 0xf3e8ff,
    paperShade: 0xc4b5fd,
    arenaTint: 0x3b0744,
    signBorder: 0xa78bfa,
    signText: '#e9d5ff',
    horizonStyle: 'gothic_archive',
    propStyle: 'pendulums',
    signs: ['ARCHIVO CENTRAL', 'FOLIO OBSERVADO', 'SELLO PENDIENTE', 'TRAIGA TESTIMONIO']
  },
  transito: {
    skyStops: [0x0b1724, 0x1a2838, 0x453034, 0x7a4b32],
    glowColor: 0xf59e42,
    glowY: 375,
    cloudColor: 0xe29a6b,
    cloudAlpha: 0.13,
    farSilhouette: 0x121d2b,
    midSilhouette: 0x0f1824,
    nearArch: 0x0a111a,
    windowLit: 0xfbbf24,
    rayColor: 0xffc078,
    rayAlpha: 0.07,
    moteColor: 0xfde68a,
    emberColor: 0xf97316,
    paperLight: 0xfff3d6,
    paperShade: 0xdcb985,
    arenaTint: 0x3d1414,
    signBorder: 0xf59e0b,
    signText: '#fde68a',
    horizonStyle: 'transit_viaduct',
    propStyle: 'cable_cars',
    signs: ['PARE EN ROJO', 'FOTOMULTA ACTIVA', 'NO HAY SISTEMA', 'RADAR 360°']
  },
  aduana: {
    skyStops: [0x08141e, 0x112836, 0x1f424e, 0x3b636b],
    glowColor: 0x5eead4,
    glowY: 350,
    cloudColor: 0x7dd3c8,
    cloudAlpha: 0.12,
    farSilhouette: 0x0d1f2b,
    midSilhouette: 0x0b1924,
    nearArch: 0x07121b,
    windowLit: 0x5eead4,
    rayColor: 0x99f6e4,
    rayAlpha: 0.075,
    moteColor: 0xccfbf1,
    emberColor: 0x2dd4bf,
    paperLight: 0xe6fffa,
    paperShade: 0x99d6cc,
    arenaTint: 0x0b2e3a,
    signBorder: 0x2dd4bf,
    signText: '#99f6e4',
    horizonStyle: 'customs_harbor',
    propStyle: 'crane_gears',
    signs: ['ADUANA NACIONAL', 'DECLARE MERCANCÍA', 'EN REVISIÓN', 'ARANCEL PENDIENTE']
  },
  minibus: {
    skyStops: [0x0c1624, 0x1b2738, 0x3c2e38, 0x6b4532],
    glowColor: 0xf4b65c,
    glowY: 360,
    cloudColor: 0xd99b66,
    cloudAlpha: 0.12,
    farSilhouette: 0x131d2b,
    midSilhouette: 0x0f1724,
    nearArch: 0x0a1019,
    windowLit: 0xfcd34d,
    rayColor: 0xffd584,
    rayAlpha: 0.07,
    moteColor: 0xffe4a0,
    emberColor: 0xf97316,
    paperLight: 0xfff1cd,
    paperShade: 0xe3c28d,
    arenaTint: 0x2b1024,
    signBorder: 0xd8b47e,
    signText: '#ffdda7',
    horizonStyle: 'transit_viaduct',
    propStyle: 'cable_cars',
    signs: []
  },
  salud: {
    skyStops: [0x0b1c22, 0x14343a, 0x1f5554, 0x3d7a6e],
    glowColor: 0x7ee0c8,
    glowY: 352,
    cloudColor: 0xa7f3d0,
    cloudAlpha: 0.12,
    farSilhouette: 0x0d2428,
    midSilhouette: 0x0b1c20,
    nearArch: 0x081418,
    windowLit: 0x6ee7d8,
    rayColor: 0xccfbf1,
    rayAlpha: 0.08,
    moteColor: 0xd1fae5,
    emberColor: 0x34d399,
    paperLight: 0xecfdf5,
    paperShade: 0x99f6e4,
    arenaTint: 0x0f3d3a,
    signBorder: 0x2dd4bf,
    signText: '#ccfbf1',
    horizonStyle: 'customs_harbor',
    propStyle: 'pendulums',
    signs: ['CAJA DE SALUD', 'FICHA ÚNICA', 'SALA DE ESPERA', 'RECETA ILEGIBLE']
  }
};

export function themeForLevel(level: LevelDefinition): BackgroundTheme {
  return LEVEL_BG_THEMES[visualLevelId(level)];
}
