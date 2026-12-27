import { P, Patron, Pose, eq } from './motor';
import {
  ACOSTADO, ASIENTO, CUADRUPEDIA, DE_FRENTE, DE_PIE, PATRONES, PLANCHA_ALTA, PLANCHA_BAJA, SENTADO, SENTADO_PISO, SENT_ABAJO,
  con, pie, piernasFrente, po, rel,
} from './patrones';

// Mas movimientos: variantes que antes salian sin figura o con la de otro ejercicio.
// Mismas reglas que patrones.ts (lienzo 200x150, piso en y=132, la figura mira a la derecha).

const T = '#4c6a8c', F = '#15243a', C = '#a3b3c6';
const balon = (x: number, y: number, r = 15) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1e3a5f" stroke="#93c5fd" stroke-width="1.8"/>`;
const poste = (x: number, y = 20) => `<path d="M${x} ${y} V132" stroke="${T}" stroke-width="4.5" stroke-linecap="round"/>`;
const correas = (x: number) => `<path d="M${x - 26} 8 H${x + 26}" stroke="${C}" stroke-width="3" stroke-linecap="round"/>`;
const escalones = `<path d="M70 132 V124 H94 V114 H118 V104 H142 V94 H168 V132 Z" fill="${F}" stroke="${T}" stroke-width="1.6"/>`;
const asientoFrente = `<rect x="80" y="100" width="40" height="6" rx="2" fill="${F}" stroke="${T}" stroke-width="1.6"/><path d="M100 106 V132" stroke="${T}" stroke-width="3"/>`;
const respaldoFrente = `<rect x="86" y="46" width="28" height="54" rx="6" fill="${F}" stroke="${T}" stroke-width="1.6"/>`;
const manivela = (n: number, r: number, pose: (c: number, s: number) => Pose): Pose[] =>
  Array.from({ length: n }, (_, i) => { const a = (i * 2 * Math.PI) / n; return pose(r * Math.cos(a), r * Math.sin(a)); });

// ── Poses que se reutilizan ──
const DOBLADO = po([86, 86], 108, { ln: pie(104), lf: pie(96), an: [0, 0], af: [-2, -2] });
const SENT_FRENTE = po([100, 98], 180, { ln: pie(114), lf: pie(86), an: [10, 4], af: [-10, -4] });
const SILLA = eq.silla(72, 108, 30);
const EN_SILLA = con(SENTADO, { h: [88, 104] });
const BOCA_ABAJO = po([84, 126], 90, { ln: [-90, -90], lf: [-90, -90], an: [90, 90], af: [90, 90] });
const COLGADO = po([100, 92], 180, { an: { x: 104, y: 24 }, af: { x: 102, y: 24 }, ln: [0, -6], lf: [-3, -12] });
const PUENTE_ARRIBA = con(ACOSTADO, { h: [84, 108], t: 296 });
const HINCADO = po([92, 104], 180, { ln: [0, -90], lf: [-3, -90], an: [2, 2], af: [-2, -2] });
const MEDIA_RODILLA = po([92, 104], 180, { ln: pie(116), lf: [-4, -90], an: [4, 4], af: [0, 0] });
const ZANCADA_BAJA = po([88, 106], 180, { ln: pie(116), lf: { x: 52, y: 127 }, ff: 15, an: [2, 2], af: [-2, -2] });
const PINO = po([100, 63], 0, { ln: [180, 180], lf: [178, 178], an: { x: 104, y: 131 }, af: { x: 100, y: 131 } });
const PERRO = po([88, 82], 50, { ln: pie(64, 127), lf: pie(61, 127), an: { x: 136, y: 131 }, af: { x: 132, y: 131 }, fn: 30, ff: 30 });
const COBRA = po([78, 124], 128, { hd: 20, ln: [-90, -90], lf: [-90, -90], an: { x: 110, y: 131 }, af: { x: 107, y: 131 } });
const ANTEBRAZOS = po([95, 117], 105.4, { an: [0, 90], af: [-2, 92], ln: pie(52, 126), lf: pie(49, 126), fn: 20, ff: 20 });
// Acostado visto desde arriba (para piernas que van de lado a lado)
const DESDE_ARRIBA = po([100, 78], 180, { an: [90, 90], af: [-90, -90], ln: [4, 0], lf: [-4, 0] });
const TAPETE_ARRIBA = `<rect x="56" y="14" width="88" height="114" rx="6" fill="#1d3557" opacity=".55"/>`;
const BESTIA = po([80, 102], 103, { ln: [30, -76], lf: [26, -74], an: { x: 114, y: 131 }, af: { x: 111, y: 131 }, fn: 20, ff: 20 });
const colch = eq.colch(20, 170);

const quieto = (p: Pose, o: Partial<Pose> = {}): Pose[] => [p, con(p, { h: [p.h[0], p.h[1] - 1], ...o })];

export const PATRONES_EXTRA: Record<string, Patron> = {
  // ── Piernas ──
  sentadillaSumo: {
    k: [po([100, 90], 180, { ln: pie(126), lf: pie(74), an: [-6, -8], af: [6, 8] }), po([100, 109], 180, { ln: pie(128), lf: pie(72), an: [-6, -8], af: [6, 8] })],
    foco: ['muslo', 'cadera'], fr: true, carga: { at: 'm', def: null },
  },
  sentadillaSumoPulso: {
    k: [po([100, 104], 180, { ln: pie(128), lf: pie(72), an: rel('h', -2, 20), af: rel('h', 2, 20) }), po([100, 110], 180, { ln: pie(128), lf: pie(72), an: rel('h', -2, 20), af: rel('h', 2, 20) })],
    foco: ['muslo', 'cadera'], fr: true, dur: 1.2,
  },
  sentadillaArriba: {
    k: [con(DE_PIE, { an: [176, 176], af: [172, 172] }), con(SENT_ABAJO, { t: 152, an: [186, 186], af: [182, 182] })],
    foco: ['muslo', 'hombro'], carga: { at: 'm', def: 'barra' }, dur: 3,
  },
  sentadillaLados: { k: [con(DE_PIE, { an: [0, 0], af: [-2, -2] }), con(SENT_ABAJO, { an: [0, 0], af: [-2, -2] })], foco: ['muslo', 'cadera'], carga: { at: 'manos', def: 'mancuerna' } },
  sissy: {
    k: [po([98, 82], 180, { ln: pie(98, 127), lf: pie(94, 127), an: { x: 114, y: 72 }, af: [-10, -10] }), po([84, 98], 205, { ln: pie(98, 126), lf: pie(94, 126), fn: 40, ff: 40, an: { x: 101, y: 74 }, af: [0, 0] })],
    foco: ['muslo'], est: poste(116, 40), cables: [{ desde: [116, 72], at: 'mN', liga: true }], dur: 3,
  },
  shrimp: {
    k: [po([98, 82], 178, { ln: pie(102), lf: [-6, -130], an: [80, 80], af: [-40, -20] }), po([84, 104], 134, { ln: pie(102), lf: [-24, -100], an: [94, 94], af: [-60, -50] })],
    foco: ['muslo', 'cadera'], dur: 3,
  },
  pistolCaja: { ...PATRONES.pistol, k: [PATRONES.pistol.k[0], po([80, 103], 146, { ln: pie(102), lf: [84, 86], an: [94, 94], af: [90, 90] })], est: eq.cajon(56, 34, 22) },
  isoParedUna: {
    k: quieto(po([82, 104], 180, { ln: pie(106), lf: [88, 88], an: [40, 10], af: [36, 8] })), foco: ['muslo'], est: eq.pared(66),
  },
  sentadillaEspanola: {
    k: [po([92, 83], 180, { ln: pie(98), lf: pie(94), an: [84, 84], af: [80, 80] }), po([74, 106], 172, { ln: pie(98), lf: pie(94), an: [90, 90], af: [86, 86] })],
    foco: ['muslo'], est: poste(170, 70), cables: [{ desde: [170, 108], at: 'rN', liga: true }], dur: 3,
  },
  sentadillaLandmine: {
    k: [con(DE_PIE, { an: rel('h', 14, 8), af: rel('h', 12, 8) }), con(SENT_ABAJO, { t: 152, an: rel('h', 14, 8), af: rel('h', 12, 8) })],
    foco: ['muslo', 'cadera'], cables: [{ desde: [190, 130], at: 'm', vara: true }],
  },
  sentadillaBalanceo: {
    k: [po([90, 110], 180, { ln: pie(124), lf: pie(76), an: rel('h', 3, 22), af: rel('h', -3, 22) }), po([110, 110], 180, { ln: pie(124), lf: pie(76), an: rel('h', 3, 22), af: rel('h', -3, 22) })],
    foco: ['cadera'], fr: true, dur: 3.2,
  },
  sentadillaGiro: {
    k: [con(SENT_ABAJO, { an: { x: 108, y: 126 }, af: { x: 104, y: 126 }, t: 130 }), con(SENT_ABAJO, { an: [182, 182], af: { x: 104, y: 126 }, t: 138 })],
    foco: ['torso', 'cadera'], dur: 3.4,
  },
  zancadaLateral: {
    k: [po([100, 84], 180, { ln: pie(108), lf: pie(92), an: [4, 4], af: [-4, -4] }), po([116, 104], 172, { ln: pie(126), lf: pie(76), an: rel('h', 2, 24), af: rel('h', -4, 24) })],
    foco: ['muslo', 'cadera'], fr: true, carga: { at: 'm', def: null },
  },
  curtsy: {
    k: [po([100, 84], 180, { ln: pie(108), lf: pie(92), an: rel('h', 2, 22), af: rel('h', -2, 22) }), po([98, 104], 180, { ln: pie(104), lf: { x: 128, y: 126, b: -1 }, an: rel('h', 2, 22), af: rel('h', -2, 22) })],
    foco: ['muslo', 'cadera'], fr: true, carga: { at: 'm', def: null },
  },
  splitSquat: {
    k: [po([90, 91], 180, { ln: pie(112), lf: { x: 66, y: 127 }, ff: 15, an: [2, 2], af: [-2, -2] }), po([90, 107], 180, { ln: pie(112), lf: { x: 62, y: 127 }, ff: 15, an: [2, 2], af: [-2, -2] })],
    foco: ['muslo', 'cadera'], carga: { at: 'manos', def: null }, barraHombros: true,
  },
  zancadaDeficit: {
    k: [po([98, 78], 180, { ln: pie(110, 121), lf: pie(98, 121), an: [2, 2], af: [-2, -2] }), po([92, 102], 176, { ln: pie(112, 121), lf: { x: 60, y: 127 }, ff: 15, an: [2, 2], af: [-2, -2] })],
    foco: ['muslo', 'cadera'], est: eq.cajon(90, 38, 8), carga: { at: 'manos', def: null }, barraHombros: true,
  },
  zancadaLandmine: {
    k: [po([104, 82], 176, { ln: pie(110), lf: pie(100), an: rel('h', 10, 0), af: [0, 0] }), po([94, 103], 170, { ln: pie(110), lf: { x: 62, y: 126 }, ff: 15, an: rel('h', 10, 0), af: [0, 0] })],
    foco: ['muslo', 'cadera'], cables: [{ desde: [192, 130], at: 'mN', vara: true }],
  },
  zancadaGiro: {
    k: [po([104, 82], 180, { ln: pie(110), lf: pie(100), an: [80, 80], af: [84, 84] }), po([94, 103], 180, { ln: pie(112), lf: { x: 62, y: 126 }, ff: 15, an: [-60, -60], af: [-40, -70] })],
    foco: ['muslo', 'torso'], dur: 3,
  },
  zancadaBrazosArriba: { k: [con(ZANCADA_BAJA, { an: [60, 60], af: [56, 56] }), con(ZANCADA_BAJA, { h: [90, 109], t: 184, an: [180, 180], af: [176, 176] })], foco: ['cadera', 'muslo'], dur: 3.6 },
  stepLateral: {
    k: [po([94, 86], 180, { ln: pie(116, 105), lf: pie(84), an: [8, 8], af: [-8, -8] }), po([114, 60], 180, { ln: pie(118, 105), lf: { x: 96, y: 104 }, an: [8, 8], af: [-8, -8] })],
    foco: ['muslo', 'cadera'], fr: true, est: eq.cajon(104, 46, 24),
  },
  subirEscalera: {
    k: [po([92, 79], 172, { ln: pie(104, 111), lf: pie(84, 121), an: [-30, 40], af: [40, 110] }), po([114, 65], 172, { ln: pie(106, 111), lf: pie(130, 101), an: [40, 110], af: [-30, 40] })],
    foco: ['muslo', 'cadera'], est: escalones, dur: 1.8,
  },
  escaladoraMaquina: {
    k: [po([96, 64], 168, { ln: pie(112, 96), lf: pie(100, 110), an: { x: 124, y: 60 }, af: { x: 122, y: 60 } }), po([96, 64], 168, { ln: pie(100, 110), lf: pie(112, 96), an: { x: 124, y: 60 }, af: { x: 122, y: 60 } })],
    foco: ['muslo', 'cadera'], est: `<path d="M76 132 V114 H106 V100 H130 V132 Z" fill="${F}" stroke="${T}" stroke-width="1.6"/><path d="M130 118 L144 40 M144 60 H120" stroke="${T}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`, dur: 1.4,
  },
  prensaUna: { ...PATRONES.prensa, k: PATRONES.prensa.k.map(p => con(p, { lf: pie(92) })) },
  prensaTalones: { ...PATRONES.prensa, k: [con(PATRONES.prensa.k[1], { ln: { x: 95, y: 77 }, lf: { x: 93, y: 79 }, fn: 215, ff: 215 }), con(PATRONES.prensa.k[1], { ln: { x: 98, y: 74 }, lf: { x: 96, y: 76 }, fn: 165, ff: 165 })], foco: ['pierna'], props: [{ k: 'plataforma', at: 'pN', dx: 7, dy: -7 }], dur: 1.8 },
  prensaHorizontal: {
    k: [po([66, 104], 200, { ln: { x: 90, y: 92 }, lf: { x: 88, y: 94 }, fn: 170, ff: 170, an: [20, 10], af: [16, 8] }), po([66, 104], 200, { ln: { x: 110, y: 92 }, lf: { x: 108, y: 94 }, fn: 170, ff: 170, an: [20, 10], af: [16, 8] })],
    foco: ['muslo', 'cadera'], est: ASIENTO(48, 86) + `<path d="M86 124 H150" stroke="${T}" stroke-width="3"/>`, cables: [], props: [{ k: 'plataforma', at: 'pN', dx: 5, dy: -2 }],
  },
  extCuadSilla: { k: [con(EN_SILLA, { an: [10, 10], af: [8, 8] }), con(EN_SILLA, { ln: [90, 86], an: [10, 10], af: [8, 8] })], foco: ['muslo'], est: SILLA },
  piernaRectaSentado: { k: [con(SENTADO_PISO, { t: 188, an: [-30, -20], af: [-32, -22] }), con(SENTADO_PISO, { t: 188, ln: [112, 112], an: [-30, -20], af: [-32, -22] })], foco: ['muslo'], est: colch },
  compresion: { k: [con(SENTADO_PISO, { t: 172, an: { x: 96, y: 130 }, af: { x: 94, y: 130 } }), con(SENTADO_PISO, { t: 172, ln: [108, 108], lf: [106, 106], an: { x: 96, y: 130 }, af: { x: 94, y: 130 } })], foco: ['torso', 'muslo'], est: colch, dur: 1.8 },
  curlFemPie: {
    k: [po([92, 82], 176, { ln: [2, -4], lf: pie(92), an: { x: 116, y: 70 }, af: { x: 114, y: 70 } }), po([92, 82], 174, { ln: [2, -112], lf: pie(92), an: { x: 116, y: 70 }, af: { x: 114, y: 70 } })],
    foco: ['muslo'], est: eq.silla(112, 100, 28),
  },
  curlFemDesliza: {
    k: [con(PUENTE_ARRIBA, { h: [84, 112], t: 292, ln: { x: 128, y: 127 }, lf: { x: 125, y: 127 } }), con(PUENTE_ARRIBA, { ln: { x: 104, y: 127 }, lf: { x: 101, y: 127 } })],
    foco: ['muslo', 'cadera'], est: eq.colch(20, 90), props: [{ k: 'toalla', at: 'pN', dx: 2, dy: 4 }],
  },
  pantorrillaUna: {
    k: [con(DE_PIE, { h: [100, 82], lf: [16, -70] }), po([100, 76], 180, { ln: pie(104, 123), lf: [16, -70], an: [2, 2], af: [-3, -3], fn: 50 })],
    foco: ['pierna'], carga: { at: 'manos', def: null }, dur: 1.8,
  },
  saltitos: {
    k: [po([98, 84], 180, { ln: pie(102, 127), lf: pie(97, 127), an: [10, 50], af: [6, 46], fn: 60, ff: 60 }), po([98, 72], 180, { ln: pie(102, 116), lf: pie(97, 116), an: [10, 50], af: [6, 46], fn: 40, ff: 40 })],
    foco: ['pierna'], dur: 0.8,
  },
  tibial: { k: [po([80, 84], 180, { ln: pie(98), lf: pie(94), an: [4, 4], af: [0, 0] }), po([80, 84], 180, { ln: pie(98), lf: pie(94), an: [4, 4], af: [0, 0], fn: 135, ff: 135 })], foco: ['pierna'], est: eq.pared(62), dur: 1.6 },
  tobilloPared: {
    k: [po([92, 104], 180, { ln: pie(116), lf: [-4, -90], an: { x: 122, y: 66 }, af: { x: 122, y: 70 } }), po([104, 105], 176, { ln: pie(116), lf: [-22, -90], an: { x: 126, y: 66 }, af: { x: 126, y: 70 } })],
    foco: ['pierna'], est: eq.pared(142), dur: 3,
  },
  dedosPie: { k: [con(EN_SILLA, { an: [20, 60], af: [16, 56], fn: 90 }), con(EN_SILLA, { an: [20, 60], af: [16, 56], fn: 55 })], foco: ['pierna'], est: SILLA + `<path d="M108 131 Q114 127 120 131 T132 131 T144 131" stroke="#f59e0b" stroke-width="3" fill="none"/>`, dur: 1.4 },
  caminarPuntas: { k: PATRONES.caminar.k.map(p => con(p, { h: [100, 79], fn: 40, ff: 40 })), foco: ['pierna'], dur: 1.6 },
  abdPie: {
    k: [po([98, 82], 180, { ln: [6, 2], lf: pie(96), an: [40, -40], af: [-40, 40] }), po([98, 82], 176, { ln: [40, 40], lf: pie(96), an: [40, -40], af: [-40, 40] })],
    foco: ['cadera'], fr: true, carga: { at: 'pN', def: null },
  },
  abdPiePolea: {
    k: [po([106, 82], 180, { ln: [4, 2], lf: pie(102), an: [40, -40], af: { x: 78, y: 70 } }), po([106, 82], 176, { ln: [42, 42], lf: pie(102), an: [40, -40], af: { x: 78, y: 70 } })],
    foco: ['cadera'], fr: true, est: eq.columna(40, 124) + `<path d="M44 70 H78" stroke="${T}" stroke-width="3"/>`, cables: [{ desde: [40, 124], at: 'pN' }],
  },
  aduccion: { ...PATRONES.abdSentadoFrente, k: [PATRONES.abdSentadoFrente.k[1], PATRONES.abdSentadoFrente.k[0]] },
  patadaAtras: {
    k: [po([92, 82], 172, { ln: [4, 0], lf: pie(92), an: { x: 116, y: 72 }, af: { x: 114, y: 72 } }), po([92, 82], 164, { ln: [-38, -38], lf: pie(92), an: { x: 116, y: 72 }, af: { x: 114, y: 72 } })],
    foco: ['cadera'], est: eq.silla(112, 100, 28),
  },
  patadaAtrasLiga: {
    k: [po([92, 82], 172, { ln: [4, 0], lf: pie(92), an: { x: 116, y: 72 }, af: { x: 114, y: 72 } }), po([92, 82], 164, { ln: [-38, -38], lf: pie(92), an: { x: 116, y: 72 }, af: { x: 114, y: 72 } })],
    foco: ['cadera'], est: eq.silla(112, 100, 28), cables: [{ desde: 'pF', at: 'pN', liga: true }],
  },
  patadaSostenida: { k: [con(CUADRUPEDIA, { ln: [-94, -94] }), con(CUADRUPEDIA, { ln: [-98, -98] })], foco: ['cadera'], est: eq.colch(40, 150), dur: 2.4 },
  patadaBurro: { k: [CUADRUPEDIA, con(CUADRUPEDIA, { ln: [-86, -176] })], foco: ['cadera'], est: eq.colch(40, 150), cables: [{ desde: 'pF', at: 'pN', liga: true }] },
  circulosCuatroPuntos: { k: [[-10, -90], [-50, -90], [-80, -120], [-45, -120]].map(a => con(CUADRUPEDIA, { ln: a as [number, number] })), foco: ['cadera'], est: eq.colch(40, 150), dur: 2.6 },
  circulosPierna: { k: [[24, 22], [6, 0], [-22, -26], [4, -22]].map(a => con(DE_PIE, { ln: a as [number, number], an: [40, -40], af: { x: 118, y: 72 } })), foco: ['cadera'], est: eq.silla(116, 100, 28), dur: 2.4 },
  ranaBanco: {
    k: [po([88, 100], 90, { ln: [-40, -130], lf: [-44, -132], an: { x: 122, y: 118 }, af: { x: 118, y: 118 } }), po([88, 100], 90, { ln: [-92, -140], lf: [-94, -142], an: { x: 122, y: 118 }, af: { x: 118, y: 118 } })],
    foco: ['cadera'], est: eq.banco(80, 148, 107),
  },
  hiperInversa: {
    k: [po([88, 100], 90, { ln: [6, -84], lf: [4, -86], an: { x: 122, y: 118 }, af: { x: 118, y: 118 } }), po([88, 100], 90, { ln: [-92, -92], lf: [-90, -90], an: { x: 122, y: 118 }, af: { x: 118, y: 118 } })],
    foco: ['cadera', 'torso'], est: eq.banco(80, 148, 107),
  },
  almeja: {
    k: [po([92, 123], 270, { ln: [100, 64], lf: [98, 66], an: [90, 90], af: [262, 262] }), po([92, 123], 270, { ln: [142, 48], lf: [98, 66], an: [90, 90], af: [262, 262] })],
    foco: ['cadera'], est: eq.colch(30, 160),
  },
  hipThrustPies: { k: [po([86, 118], 228, { ln: pie(122, 103), lf: pie(118, 103), an: rel('c', 4, -6), af: rel('c', 2, -6) }), po([88, 100], 268, { ln: pie(122, 103), lf: pie(118, 103), an: rel('c', 4, -6), af: rel('c', 2, -6) })], foco: ['cadera'], est: eq.banco(18, 60, 102) + eq.silla(112, 106, 28, 'der'), carga: { at: 'c', def: null, dy: -10 } },
  puentePies: { k: [con(ACOSTADO, { ln: pie(118, 103), lf: pie(114, 103) }), con(ACOSTADO, { h: [82, 104], t: 302, ln: pie(118, 103), lf: pie(114, 103) })], foco: ['cadera', 'muslo'], est: eq.colch(20, 100) + eq.silla(108, 106, 28, 'der') },
  puenteMarcha: { k: [con(PUENTE_ARRIBA, { ln: [150, 60] }), con(PUENTE_ARRIBA, { lf: [150, 60] })], foco: ['cadera', 'torso'], est: eq.colch(20, 150), dur: 2.6 },
  puenteSostenido: { k: [PUENTE_ARRIBA, con(PUENTE_ARRIBA, { h: [84, 106.5] })], foco: ['cadera'], est: eq.colch(20, 150), carga: { at: 'c', def: null, dy: -8 }, dur: 2 },
  puenteHombros: { k: [con(ACOSTADO, { an: [80, 170], af: [78, 168] }), con(ACOSTADO, { h: [86, 122], t: 288, hd: -14, an: [66, 170], af: [64, 168] })], foco: ['torso'], est: eq.colch(20, 150), dur: 2.4 },
  puentePared: { k: [po([82, 88], 188, { ln: pie(108), lf: pie(104), an: [0, 0], af: [-2, -2] }), po([96, 86], 210, { ln: pie(108), lf: pie(104), an: [0, 0], af: [-2, -2] })], foco: ['cadera'], est: eq.pared(62) },

  // ── Bisagra y levantamientos ──
  pesoSumo: {
    k: [po([100, 104], 180, { ln: pie(130), lf: pie(70), an: [2, 0], af: [-2, 0] }), po([100, 91], 180, { ln: pie(126), lf: pie(74), an: [2, 0], af: [-2, 0] })],
    foco: ['cadera', 'muslo'], fr: true, carga: { at: 'm', def: 'barra' },
  },
  pesoMaleta: { ...PATRONES.pesoMuerto, carga: { at: 'mN', def: 'mancuerna' } },
  jalonCargada: {
    k: [po([78, 100], 122, { ln: pie(102), lf: pie(96), an: [0, 0], af: [-2, -2] }), po([98, 76], 184, { ln: pie(104, 123), lf: pie(98, 123), fn: 50, ff: 50, tl: 1.08, an: [0, 0], af: [-2, -2] })],
    foco: ['cadera', 'hombro'], carga: { at: 'manos', def: 'barra' }, dur: 2,
  },
  cargada: {
    k: [po([78, 100], 122, { ln: pie(102), lf: pie(96), an: [0, 0], af: [-2, -2] }), po([98, 78], 182, { ln: pie(104, 126), lf: pie(98, 126), fn: 60, ff: 60, an: [40, -10], af: [38, -12] }), po([92, 92], 170, { ln: pie(104), lf: pie(98), an: rel('h', 9, 2), af: rel('h', 7, 2) }), con(DE_PIE, { an: rel('h', 9, 2), af: rel('h', 7, 2) })],
    foco: ['cadera', 'hombro'], carga: { at: 'manos', def: 'barra' }, dur: 3.4,
  },
  cargadaColgada: {
    k: [po([86, 88], 140, { ln: pie(102), lf: pie(96), an: [0, 0], af: [-2, -2] }), po([98, 78], 182, { ln: pie(104, 126), lf: pie(98, 126), fn: 60, ff: 60, an: [40, -10], af: [38, -12] }), po([92, 92], 170, { ln: pie(104), lf: pie(98), an: rel('h', 9, 2), af: rel('h', 7, 2) })],
    foco: ['cadera', 'hombro'], carga: { at: 'manos', def: 'barra' }, dur: 2.8,
  },
  arranque: {
    k: [po([84, 90], 134, { ln: pie(102), lf: pie(96), an: [0, 0], af: [-2, -2] }), po([98, 78], 182, { ln: pie(104, 126), lf: pie(98, 126), fn: 60, ff: 60, an: [60, 10], af: [58, 8] }), po([90, 96], 166, { ln: pie(104), lf: pie(98), an: [180, 180], af: [177, 177] }), con(DE_PIE, { an: [178, 178], af: [175, 175] })],
    foco: ['cadera', 'hombro'], carga: { at: 'm', def: 'barra' }, dur: 3.2,
  },
  sacoHombro: {
    k: [po([78, 104], 118, { ln: pie(100), lf: pie(94), an: { x: 116, y: 118 }, af: { x: 114, y: 118 } }), po([84, 98], 160, { ln: pie(100), lf: pie(94), an: rel('h', 14, 22), af: rel('h', 12, 22) }), con(DE_PIE, { an: rel('h', 10, -6), af: rel('h', 8, -6) })],
    foco: ['cadera', 'torso'], carga: { at: 'm', def: 'balon' }, dur: 3.2,
  },
  pushPress: {
    k: [con(DE_PIE, { an: rel('h', 9, -1), af: rel('h', 7, -1) }), po([94, 90], 178, { ln: pie(104), lf: pie(98), an: rel('h', 9, -1), af: rel('h', 7, -1) }), con(DE_PIE, { an: [178, 178], af: [176, 176] })],
    foco: ['hombro', 'muslo'], carga: { at: 'manos', def: 'barra' }, dur: 2.4,
  },
  turca: {
    k: [
      po([92, 125], 270, { ln: pie(116), lf: [90, 90], an: [180, 180], af: [60, 60] }),
      po([92, 124], 214, { ln: pie(116), lf: [90, 90], an: [180, 180], af: { x: 54, y: 130 } }),
      po([96, 104], 180, { ln: pie(118), lf: [-4, -90], an: [180, 180], af: [-20, -20] }),
      con(DE_PIE, { an: [180, 180], af: [-20, -20] }),
      po([96, 104], 180, { ln: pie(118), lf: [-4, -90], an: [180, 180], af: [-20, -20] }),
      po([92, 124], 214, { ln: pie(116), lf: [90, 90], an: [180, 180], af: { x: 54, y: 130 } }),
    ],
    foco: ['hombro', 'torso'], est: eq.colch(20, 150), carga: { at: 'mN', def: 'kb', dy: -10 }, dur: 9,
  },
  levantarPiso: {
    k: [con(SENTADO_PISO, { h: [84, 124], ln: pie(108), lf: pie(104), t: 170, an: [80, 80], af: [76, 76] }), po([84, 108], 132, { ln: pie(106), lf: pie(100), an: [90, 90], af: [86, 86] }), con(DE_PIE, { an: [20, 20], af: [16, 16] })],
    foco: ['muslo', 'cadera'], est: eq.colch(50, 150), dur: 4,
  },

  // ── Espalda ──
  jalonRodillas: {
    k: [po([92, 104], 176, { ln: [0, -90], lf: [-3, -90], an: { x: 106, y: 38 }, af: { x: 103, y: 38 } }), po([92, 104], 188, { ln: [0, -90], lf: [-3, -90], an: { x: 104, y: 74 }, af: { x: 102, y: 74 } })],
    foco: ['torso', 'brazo'], est: eq.colch(50, 150) + eq.ancla(110, 8), cables: [{ desde: [110, 8], at: 'm' }],
  },
  jalonUna: {
    k: [con(SENTADO, { h: [96, 104], t: 176, an: { x: 110, y: 40 }, af: [10, 50] }), con(SENTADO, { h: [96, 104], t: 188, an: { x: 106, y: 76 }, af: [10, 50] })],
    foco: ['torso', 'brazo'], est: eq.banco(80, 116, 108) + eq.ancla(116, 8), cables: [{ desde: [116, 8], at: 'mN' }],
  },
  jalonPiso: { k: [con(BOCA_ABAJO, { t: 96, an: [92, 92], af: [92, 92] }), con(BOCA_ABAJO, { t: 98, an: [-40, 90], af: [-44, 90] })], foco: ['torso'], est: colch, cables: [], props: [{ k: 'toalla', at: 'm' }] },
  remoApoyo: {
    k: [po([82, 96], 128, { ln: pie(66), lf: pie(62), an: [0, 0], af: [-2, -2] }), po([82, 96], 128, { ln: pie(66), lf: pie(62), an: rel('h', -10, 15), af: rel('h', -12, 15) })],
    foco: ['torso', 'brazo'], est: eq.respaldo(84, 108, 116, 82) + `<path d="M98 98 V132" stroke="${T}" stroke-width="3"/>`, carga: { at: 'manos', def: 'mancuerna' }, dur: 2.2,
  },
  kelso: {
    k: [po([82, 96], 128, { ln: pie(66), lf: pie(62), an: [0, 0], af: [-2, -2] }), po([82, 96], 132, { ln: pie(66), lf: pie(62), an: [-6, 0], af: [-8, -2] })],
    foco: ['torso'], est: eq.respaldo(84, 108, 116, 82) + `<path d="M98 98 V132" stroke="${T}" stroke-width="3"/>`, carga: { at: 'manos', def: 'mancuerna' }, dur: 1.8,
  },
  remoSello: {
    k: [po([80, 84], 90, { ln: [-90, -90], lf: [-90, -90], an: [0, 0], af: [-2, -2] }), po([80, 84], 90, { ln: [-90, -90], lf: [-90, -90], an: rel('h', -8, 14), af: rel('h', -10, 14) })],
    foco: ['torso', 'brazo'], est: eq.banco(34, 108, 91), carga: { at: 'manos', def: 'barra' }, dur: 2.2,
  },
  remoRenegado: { k: [con(PLANCHA_ALTA, { an: { x: 130, y: 128 } }), con(PLANCHA_ALTA, { an: rel('h', -14, 12) })], foco: ['torso', 'brazo'], carga: { at: 'mN', def: null }, dur: 2 },
  remoPie: {
    k: [po([92, 84], 172, { ln: pie(106), lf: pie(94), an: { x: 128, y: 66 }, af: { x: 126, y: 66 } }), po([90, 84], 186, { ln: pie(106), lf: pie(94), an: { x: 98, y: 70 }, af: { x: 96, y: 70 } })],
    foco: ['torso', 'brazo'], est: eq.columna(170, 66), cables: [{ desde: [170, 66], at: 'm' }],
  },
  remoUnaPolea: {
    k: [po([84, 90], 142, { ln: pie(106), lf: pie(84), an: { x: 134, y: 86 }, af: [20, 40] }), po([84, 90], 158, { ln: pie(106), lf: pie(84), an: { x: 92, y: 80 }, af: [20, 40] })],
    foco: ['torso', 'brazo'], est: eq.columna(172, 112), cables: [{ desde: [172, 112], at: 'mN' }],
  },
  remoLandmine: { ...PATRONES.remoInclinado, k: [con(DOBLADO, { t: 122, an: [8, 8], af: [6, 6] }), con(DOBLADO, { t: 122, an: rel('h', -4, 18), af: rel('h', -6, 18) })], carga: undefined, cables: [{ desde: [18, 130], at: 'm', vara: true }] },
  remoJalado: {
    k: [po([98, 88], 208, { ln: pie(118), lf: pie(114), an: { x: 113, y: 64 }, af: { x: 111, y: 66 } }), po([112, 82], 190, { ln: pie(118), lf: pie(114), an: { x: 114, y: 62 }, af: { x: 112, y: 64 } })],
    foco: ['torso', 'brazo'], est: eq.pared(148), cables: [{ desde: [148, 58], at: 'm', cuerda: false, vara: true }], dur: 2.8,
  },
  curlCorporal: {
    k: [po([98, 88], 208, { ln: pie(118), lf: pie(114), an: { x: 113, y: 60 }, af: { x: 111, y: 62 } }), po([110, 83], 194, { ln: pie(118), lf: pie(114), an: { x: 106, y: 40 }, af: { x: 104, y: 40 } })],
    foco: ['brazo'], est: correas(120), cables: [{ desde: [120, 8], at: 'm', vara: true }], dur: 2.8,
  },
  yToallas: {
    k: [po([94, 88], 210, { ln: pie(116), lf: pie(112), an: [120, 120], af: [118, 118] }), po([106, 83], 196, { ln: pie(116), lf: pie(112), an: [176, 176], af: [172, 172] })],
    foco: ['hombro', 'torso'], est: correas(124), cables: [{ desde: [124, 8], at: 'm', vara: true }], dur: 2.8,
  },
  tricepsCorporal: {
    k: [po([86, 94], 150, { ln: pie(58, 126), lf: pie(55, 126), fn: 20, ff: 20, an: { x: 130, y: 82 }, af: { x: 128, y: 82 } }), po([94, 103], 132, { ln: pie(58, 126), lf: pie(55, 126), fn: 20, ff: 20, an: { x: 128, y: 82, b: -1 }, af: { x: 126, y: 82, b: -1 } })],
    foco: ['brazo'], est: `<path d="M124 86 H176 M170 86 V132 M130 86 V132" stroke="${T}" stroke-width="3.6" stroke-linecap="round"/>`, dur: 2.4,
  },
  frontLever: { k: quieto(po([72, 62], 92, { ln: [150, -20], lf: [146, -24], an: { x: 100, y: 27 }, af: { x: 98, y: 27 } }), { h: [72, 61] }), foco: ['torso', 'brazo'], est: eq.barra(100, 25), dur: 2.4 },
  frontLeverAbierto: { k: quieto(po([72, 60], 92, { ln: [-88, -88], lf: [150, -20], an: { x: 100, y: 27 }, af: { x: 98, y: 27 } }), { h: [72, 59] }), foco: ['torso', 'brazo'], est: eq.barra(100, 25), dur: 2.4 },
  frontLeverNegativa: { k: [po([100, 34], 10, { ln: [180, 180], lf: [178, 178], an: { x: 102, y: 38 }, af: { x: 100, y: 38 } }), po([72, 72], 92, { ln: [-88, -88], lf: [-86, -86], an: { x: 100, y: 38 }, af: { x: 98, y: 38 } })], foco: ['torso'], est: eq.barra(100, 38), dur: 4 },
  frontLeverRemo: { k: [po([72, 64], 92, { ln: [150, -20], lf: [146, -24], an: { x: 100, y: 27 }, af: { x: 98, y: 27 } }), po([74, 46], 92, { ln: [150, -20], lf: [146, -24], an: { x: 100, y: 27 }, af: { x: 98, y: 27 } })], foco: ['torso', 'brazo'], est: eq.barra(100, 25), dur: 2.4 },
  dominadaIso: { k: quieto(po([100, 72], 180, { an: { x: 110, y: 24 }, af: { x: 106, y: 24 }, ln: [0, -18], lf: [-4, -34] })), foco: ['torso', 'brazo'], est: eq.barra(106, 22), sinBarra: true, dur: 2 },
  escapular: { k: [con(COLGADO, { tl: 1.04 }), con(COLGADO, { h: [100, 85], tl: 0.96 })], foco: ['torso', 'hombro'], est: eq.barra(104, 22), dur: 2 },
  colgadoUna: { k: quieto(con(COLGADO, { af: [10, 10] })), foco: ['antebrazo', 'torso'], est: eq.barra(104, 22), dur: 3 },
  colgadoPies: { k: quieto(po([92, 90], 172, { an: { x: 104, y: 25 }, af: { x: 102, y: 25 }, ln: pie(114), lf: pie(110) })), foco: ['antebrazo', 'torso'], est: eq.barra(104, 24), dur: 3 },
  rodillasColgado: { k: [COLGADO, con(COLGADO, { h: [100, 90], t: 176, ln: [104, -4], lf: [100, -8] })], foco: ['torso'], est: eq.barra(104, 22), dur: 2.4 },
  limpiaColgado: {
    k: [po([100, 90], 180, { an: { x: 114, y: 24 }, af: { x: 86, y: 24 }, ln: [118, 118], lf: [112, 112] }), po([100, 90], 180, { an: { x: 114, y: 24 }, af: { x: 86, y: 24 }, ln: [-112, -112], lf: [-118, -118] })],
    foco: ['torso'], fr: true, est: eq.barra(100, 22, 70), dur: 2.6,
  },
  circulosColgado: {
    k: [[0, 0], [60, 60], [110, 110], [60, 60]].map((a, i) => con(COLGADO, { ln: (i === 3 ? [70, 30] : a) as [number, number], lf: (i === 3 ? [66, 26] : [a[0] - 3, a[1] - 3]) as [number, number] })), foco: ['torso'], est: eq.barra(104, 22), dur: 3,
  },
  muscleUp: {
    k: [po([102, 58], 184, { an: { x: 108, y: 56 }, af: { x: 106, y: 56 }, ln: [6, -10], lf: [2, -14] }), po([98, 86], 168, { an: { x: 108, y: 56 }, af: { x: 106, y: 56 }, ln: [16, -60], lf: [12, -64] }), po([100, 106], 176, { an: { x: 108, y: 56 }, af: { x: 106, y: 56 }, ln: [10, -90], lf: [6, -92] })],
    foco: ['torso', 'brazo'], est: eq.barra(108, 56, 64), dur: 4,
  },
  soporte: { k: quieto(po([103, 74], 180, { an: { x: 108, y: 76 }, af: { x: 106, y: 76 }, ln: [0, -10], lf: [-3, -14] })), foco: ['brazo', 'hombro'], est: correas(108), cables: [{ desde: [108, 8], at: 'm', vara: true }], dur: 2 },
  pulloverMaquina: { k: [con(SENTADO, { h: [92, 104], an: [176, 200], af: [174, 198] }), con(SENTADO, { h: [92, 104], an: [36, 60], af: [34, 58] })], foco: ['torso'], est: ASIENTO(76, 108), props: [{ k: 'almohadilla', at: 'oN' }] },
  pulloverBanco: { k: [po([100, 102], 270, { ln: pie(126), lf: pie(122), an: [184, 184], af: [182, 182] }), po([100, 102], 270, { ln: pie(126), lf: pie(122), an: [266, 274], af: [264, 272] })], foco: ['torso'], est: eq.banco(56, 116, 108), carga: { at: 'm', def: 'mancuerna' } },
  encogSentado: { k: [con(SENTADO, { an: [0, 0], af: [-2, -2] }), con(SENTADO, { an: [0, 0], af: [-2, -2], tl: 1.12 })], foco: ['hombro'], est: eq.banco(74, 110, 108), carga: { at: 'manos', def: 'mancuerna' }, dur: 1.8 },
  escapularPlancha: { k: [con(PLANCHA_ALTA, { t: 110, tl: 0.98 }), con(PLANCHA_ALTA, { t: 118 })], foco: ['hombro', 'torso'], dur: 1.8 },
  supermanAlterno: { k: [con(BOCA_ABAJO, { t: 94, an: [110, 110], lf: [-106, -106] }), con(BOCA_ABAJO, { t: 94, af: [110, 110], ln: [-106, -106] })], foco: ['torso', 'cadera'], est: colch, dur: 2.4 },
  supermanW: { k: [con(BOCA_ABAJO, { an: [60, 110], af: [58, 108] }), con(BOCA_ABAJO, { t: 101, ln: [-98, -98], lf: [-97, -97], an: [-120, 100], af: [-124, 98] })], foco: ['torso', 'hombro'], est: colch, dur: 2.6 },
  yPiso: { k: [BOCA_ABAJO, con(BOCA_ABAJO, { t: 96, an: [118, 118], af: [114, 114] })], foco: ['hombro', 'torso'], est: colch, carga: { at: 'manos', def: null }, dur: 2.4 },
  piernaBocaAbajo: { k: [con(BOCA_ABAJO, { an: [90, 140], af: [90, 140] }), con(BOCA_ABAJO, { an: [90, 140], af: [90, 140], ln: [-112, -112] })], foco: ['cadera'], est: colch, dur: 2.2 },
  angelesPared: {
    k: [con(DE_FRENTE, { an: [70, 178], af: [-70, -178] }), con(DE_FRENTE, { an: [158, 176], af: [-158, -176] })],
    foco: ['hombro', 'torso'], fr: true, est: `<rect x="40" y="10" width="120" height="122" fill="${F}" stroke="${T}" stroke-width="1.6"/>`, dur: 3,
  },
  wPie: { k: [con(DE_FRENTE, { an: [70, 120], af: [-70, -120] }), con(DE_FRENTE, { an: [36, 150], af: [-36, -150] })], foco: ['hombro', 'torso'], fr: true, dur: 2.2 },
  retraccionPared: { k: [po([84, 82], 180, { ln: pie(94), lf: pie(90), an: [10, 95], af: [6, 93] }), po([84, 82], 180, { ln: pie(94), lf: pie(90), hd: 0, an: [-26, 85], af: [-28, 83] })], foco: ['torso', 'hombro'], est: eq.pared(66), dur: 1.8 },
  rotExterna: {
    k: [con(DE_FRENTE, { an: [6, -70], af: [-20, 30] }), con(DE_FRENTE, { an: [6, 74], af: [-20, 30] })],
    foco: ['hombro'], fr: true, est: eq.columna(40, 68), cables: [{ desde: [40, 68], at: 'mN' }],
  },
  rotExternaLibre: { k: [con(DE_FRENTE, { an: [6, -60], af: [-6, 60] }), con(DE_FRENTE, { an: [6, 74], af: [-6, -74] })], foco: ['hombro'], fr: true, carga: { at: 'manos', def: null } },
  rotExternaLiga: { k: [con(DE_FRENTE, { an: [6, 20], af: [-6, -20] }), con(DE_FRENTE, { an: [6, 74], af: [-6, -74] })], foco: ['hombro'], fr: true, cables: [{ desde: 'mF', at: 'mN', liga: true }] },
  rotAcostado: { k: [po([100, 122], 270, { ln: [98, 70], lf: [94, 72], an: [98, 84], af: [264, 264] }), po([100, 122], 270, { ln: [98, 70], lf: [94, 72], an: [98, 172], af: [264, 264] })], foco: ['hombro'], est: eq.colch(30, 160), carga: { at: 'mN', def: 'botella' }, dur: 2.4 },

  // ── Pecho ──
  pecDeck: { k: [con(SENT_FRENTE, { an: [88, 92], af: [-88, -92] }), con(SENT_FRENTE, { an: { x: 104, y: 72, b: 1 }, af: { x: 96, y: 72, b: -1 } })], foco: ['torso'], fr: true, est: respaldoFrente + asientoFrente, props: [{ k: 'almohadilla', at: 'mN' }, { k: 'almohadilla', at: 'mF' }] },
  pecDeckInverso: { k: [con(SENT_FRENTE, { an: { x: 104, y: 68, b: 1 }, af: { x: 96, y: 68, b: -1 } }), con(SENT_FRENTE, { an: [90, 94], af: [-90, -94] })], foco: ['hombro'], fr: true, est: respaldoFrente + asientoFrente, props: [{ k: 'almohadilla', at: 'mN' }, { k: 'almohadilla', at: 'mF' }] },
  cruceAlto: { k: [con(DE_FRENTE, { an: [112, 118], af: [-112, -118] }), con(DE_FRENTE, { an: { x: 103, y: 80, b: 1 }, af: { x: 97, y: 80, b: -1 } })], foco: ['torso'], fr: true, est: eq.columna(24, 20) + eq.columna(176, 20), cables: [{ desde: [176, 20], at: 'mN' }, { desde: [24, 20], at: 'mF' }] },
  cruceMedio: { k: [con(DE_FRENTE, { an: [90, 94], af: [-90, -94] }), con(DE_FRENTE, { an: { x: 103, y: 62, b: 1 }, af: { x: 97, y: 62, b: -1 } })], foco: ['torso'], fr: true, est: eq.columna(24, 54) + eq.columna(176, 54), cables: [{ desde: [176, 54], at: 'mN' }, { desde: [24, 54], at: 'mF' }] },
  cruceBajo: { k: [con(DE_FRENTE, { an: [50, 46], af: [-50, -46] }), con(DE_FRENTE, { an: { x: 103, y: 46, b: 1 }, af: { x: 97, y: 46, b: -1 } })], foco: ['torso'], fr: true, est: eq.columna(24, 124) + eq.columna(176, 124), cables: [{ desde: [176, 124], at: 'mN' }, { desde: [24, 124], at: 'mF' }] },
  cruceInverso: { k: [con(DE_FRENTE, { an: { x: 92, y: 58, b: 1 }, af: { x: 108, y: 58, b: -1 } }), con(DE_FRENTE, { an: [92, 94], af: [-92, -94] })], foco: ['hombro'], fr: true, est: eq.columna(24, 40) + eq.columna(176, 40), cables: [{ desde: [24, 40], at: 'mN' }, { desde: [176, 40], at: 'mF' }] },
  aperturaLiga: { k: [con(DE_FRENTE, { an: [90, 94], af: [-90, -94] }), con(DE_FRENTE, { an: { x: 103, y: 60, b: 1 }, af: { x: 97, y: 60, b: -1 } })], foco: ['torso'], fr: true, cables: [{ desde: [184, 50], at: 'mN', liga: true }, { desde: [16, 50], at: 'mF', liga: true }] },
  aperturaBanco: { k: [po([100, 102], 270, { ln: pie(126), lf: pie(122), an: [236, 206], af: [124, 154] }), po([100, 102], 270, { ln: pie(126), lf: pie(122), an: [182, 180], af: [178, 180] })], foco: ['torso'], est: eq.banco(44, 116, 108), carga: { at: 'manos', def: 'mancuerna' } },
  aperturaInclinada: { k: [po([90, 106], 224, { ln: pie(126), lf: pie(122), an: [228, 200], af: [120, 150] }), po([90, 106], 224, { ln: pie(126), lf: pie(122), an: [180, 178], af: [176, 178] })], foco: ['torso'], est: eq.respaldo(56, 66, 84, 112) + eq.banco(80, 112, 110), carga: { at: 'manos', def: 'mancuerna' } },
  aperturaInclinadaPolea: { k: [po([90, 106], 224, { ln: pie(126), lf: pie(122), an: [228, 200], af: [120, 150] }), po([90, 106], 224, { ln: pie(126), lf: pie(122), an: [180, 178], af: [176, 178] })], foco: ['torso'], est: eq.respaldo(56, 66, 84, 112) + eq.banco(80, 112, 110) + eq.columna(14, 124) + eq.columna(178, 124), cables: [{ desde: [14, 124], at: 'mN' }, { desde: [178, 124], at: 'mF' }] },
  aperturaBalon: { k: [po([98, 104], 270, { ln: pie(122), lf: pie(118), an: [236, 206], af: [124, 154] }), po([98, 104], 270, { ln: pie(122), lf: pie(118), an: [182, 180], af: [178, 180] })], foco: ['torso'], est: balon(64, 121, 11.5), carga: { at: 'manos', def: 'mancuerna' } },
  aperturaDesliza: { k: [PLANCHA_ALTA, con(PLANCHA_BAJA, { an: { x: 158, y: 131 }, af: { x: 126, y: 131 } })], foco: ['torso', 'brazo'], props: [{ k: 'toalla', at: 'mN', dy: 2 }], dur: 2.6 },
  aperturaColgada: { k: [po([90, 98], 124, { ln: pie(52, 126), lf: pie(49, 126), fn: 20, ff: 20, an: [8, 8], af: [4, 4] }), po([94, 108], 112, { ln: pie(52, 126), lf: pie(49, 126), fn: 20, ff: 20, an: [70, 50], af: [66, 46] })], foco: ['torso'], est: correas(122), cables: [{ desde: [122, 8], at: 'm', vara: true }], dur: 2.6 },
  pressSuelo: { k: [po([92, 125], 270, { ln: pie(118), lf: pie(114), an: { x: 70, y: 110 }, af: { x: 68, y: 110 } }), po([92, 125], 270, { ln: pie(118), lf: pie(114), an: [180, 180], af: [178, 178] })], foco: ['torso', 'brazo'], est: eq.colch(20, 150), carga: { at: 'manos', def: 'mancuerna' } },
  pressSueloUna: { k: [po([92, 125], 270, { ln: pie(118), lf: pie(114), an: { x: 70, y: 110 }, af: [80, 120] }), po([92, 125], 270, { ln: pie(118), lf: pie(114), an: [180, 180], af: [80, 120] })], foco: ['torso', 'brazo'], est: eq.colch(20, 150), carga: { at: 'mN', def: 'mancuerna' } },
  pressBalon: { k: [po([98, 104], 270, { ln: pie(122), lf: pie(118), an: { x: 70, y: 97 }, af: { x: 68, y: 97 } }), po([98, 104], 270, { ln: pie(122), lf: pie(118), an: [180, 180], af: [178, 178] })], foco: ['torso', 'brazo'], est: balon(64, 121, 11.5), carga: { at: 'manos', def: 'mancuerna' } },
  declinado: { k: [po([104, 88], 292, { ln: pie(128, 108), lf: pie(124, 108), an: { x: 80, y: 82 }, af: { x: 78, y: 82 } }), po([104, 88], 292, { ln: pie(128, 108), lf: pie(124, 108), an: [172, 172], af: [170, 170] })], foco: ['torso', 'brazo'], est: eq.respaldo(56, 112, 112, 93) + `<path d="M66 112 V132 M108 98 V132 M118 114 H132" stroke="${T}" stroke-width="3"/>`, carga: { at: 'manos', def: 'barra' } },
  pressPie: { k: [po([92, 83], 174, { ln: pie(108), lf: pie(80), an: rel('h', 4, 10), af: rel('h', 2, 10) }), po([94, 83], 170, { ln: pie(108), lf: pie(80), an: [92, 92], af: [90, 90] })], foco: ['torso', 'brazo'], est: eq.columna(24, 56), cables: [{ desde: [24, 56], at: 'm' }] },
  pressPieUna: { k: [po([92, 83], 174, { ln: pie(80), lf: pie(108), an: rel('h', 4, 10), af: [20, 80] }), po([94, 83], 170, { ln: pie(80), lf: pie(108), an: [92, 92], af: [20, 80] })], foco: ['torso', 'brazo'], est: eq.columna(24, 56), cables: [{ desde: [24, 56], at: 'mN' }] },
  pressPieInclinado: { k: [po([92, 83], 174, { ln: pie(108), lf: pie(80), an: rel('h', 6, 8), af: rel('h', 4, 8) }), po([94, 83], 170, { ln: pie(108), lf: pie(80), an: [132, 132], af: [130, 130] })], foco: ['torso', 'hombro'], cables: [{ desde: 'pF', at: 'm', liga: true }] },
  pressLandmine: { k: [po([92, 83], 172, { ln: pie(80), lf: pie(106), an: rel('h', 10, 4), af: [-10, 20] }), po([94, 83], 166, { ln: pie(80), lf: pie(106), an: [140, 140], af: [-10, 20] })], foco: ['hombro', 'torso'], cables: [{ desde: [192, 130], at: 'mN', vara: true }] },
  svend: { k: [con(DE_PIE, { an: rel('h', 10, 10), af: rel('h', 10, 10) }), con(DE_PIE, { an: [92, 92], af: [90, 90] })], foco: ['torso'], carga: { at: 'm', def: 'disco' } },
  lanzaPecho: {
    k: [con(DE_PIE, { an: rel('h', 9, 6), af: rel('h', 7, 6), x: [109, 53] }), con(DE_PIE, { t: 172, an: [94, 94], af: [92, 92], x: [140, 50] }), con(DE_PIE, { t: 174, an: [92, 92], af: [90, 90], x: [166, 50] })],
    foco: ['torso', 'brazo'], est: eq.pared(176), props: [{ k: 'balon', at: 'x' }], dur: 1.8,
  },
  lanzaRotacion: {
    k: [po([92, 88], 172, { ln: pie(106), lf: pie(82), an: [-50, -50], af: [-30, -50], x: [66, 80] }), po([98, 84], 176, { ln: pie(106), lf: pie(84), an: [76, 80], af: [74, 78], x: [136, 62] }), po([98, 84], 176, { ln: pie(106), lf: pie(84), an: [84, 88], af: [82, 86], x: [166, 62] })],
    foco: ['torso', 'cadera'], est: eq.pared(176), props: [{ k: 'balon', at: 'x' }], dur: 2,
  },
  slam: {
    k: [po([98, 80], 186, { ln: pie(104, 127), lf: pie(98, 127), fn: 60, ff: 60, an: [184, 184], af: [180, 180], x: [96, 4] }), po([82, 98], 124, { ln: pie(104), lf: pie(98), an: [20, 20], af: [18, 18], x: [122, 124] })],
    foco: ['torso', 'hombro'], props: [{ k: 'balon', at: 'x' }], dur: 1.5,
  },

  // ── Lagartijas ──
  lagartijaPared: { k: [po([82.2, 83.6], 165, { ln: pie(70), lf: pie(66), an: { x: 122, y: 58 }, af: { x: 122, y: 61 } }), po([91.3, 87.1], 153, { ln: pie(70), lf: pie(66), an: { x: 122, y: 58 }, af: { x: 122, y: 61 } })], foco: ['torso', 'brazo'], est: eq.pared(126), dur: 2.2 },
  lagartijaSmith: { ...PATRONES.lagartijaInclinada, est: `${poste(130, 30)}<circle cx="130" cy="106" r="5" fill="${C}"/>` },
  lagartijaColgada: { ...PATRONES.lagartija, k: [con(PLANCHA_ALTA, { h: [95.7, 98.5], t: 126, an: { x: 126, y: 112 }, af: { x: 123, y: 112 } }), con(PLANCHA_ALTA, { h: [99, 110], t: 112, an: { x: 126, y: 112 }, af: { x: 123, y: 112 } })], carga: undefined, est: correas(126), cables: [{ desde: [126, 8], at: 'm', vara: true }] },
  lagartijaUna: { k: [con(PLANCHA_ALTA, { af: [-70, -110] }), con(PLANCHA_BAJA, { af: [-70, -110] })], foco: ['torso', 'brazo'], dur: 3 },
  lagartijaMesaUna: { ...PATRONES.lagartijaInclinada, k: PATRONES.lagartijaInclinada.k.map(p => con(p, { af: [-50, -90] })) },
  lagartijaPiesPared: { ...PATRONES.lagartijaDeclinada, k: PATRONES.lagartijaDeclinada.k.map(p => con(p, { fn: -90, ff: -90 })), est: eq.pared(28) },
  picaManosSilla: {
    k: [po([90, 84], 108, { ln: pie(70, 127), lf: pie(67, 127), fn: 30, ff: 30, an: { x: 124, y: 104 }, af: { x: 121, y: 104 } }), po([92, 85], 84, { ln: pie(70, 127), lf: pie(67, 127), fn: 30, ff: 30, an: { x: 124, y: 104 }, af: { x: 121, y: 104 } })],
    foco: ['hombro', 'brazo'], est: eq.silla(114, 105, 30, null), dur: 2.4,
  },
  lagartijaHindu: { k: [PERRO, con(PLANCHA_BAJA, { h: [94, 119], ln: pie(49, 127), lf: pie(46, 127), an: { x: 136, y: 131 }, af: { x: 132, y: 131 } }), po([98, 121], 134, { ln: pie(56, 127), lf: pie(53, 127), fn: 20, ff: 20, an: { x: 136, y: 131 }, af: { x: 132, y: 131 } })], foco: ['torso', 'hombro'], dur: 3.6 },
  lagartijaSpiderman: { k: [PLANCHA_ALTA, con(PLANCHA_BAJA, { ln: [84, -60] })], foco: ['torso', 'brazo'], dur: 2.4 },
  lagartijaT: { k: [PLANCHA_BAJA, PLANCHA_ALTA, con(PLANCHA_ALTA, { an: [180, 180] })], foco: ['torso', 'hombro'], dur: 3.4 },
  pseudoPlanche: { k: [po([102, 109], 106, { ln: pie(58, 126), lf: pie(55, 126), fn: 20, ff: 20, an: { x: 118, y: 131 }, af: { x: 115, y: 131 } }), po([104, 118], 98, { ln: pie(58, 126), lf: pie(55, 126), fn: 20, ff: 20, an: { x: 118, y: 131 }, af: { x: 115, y: 131 } })], foco: ['torso', 'hombro'], dur: 2.6 },
  plancheLean: { k: [PLANCHA_ALTA, po([106, 111], 108, { ln: pie(60, 126), lf: pie(57, 126), fn: 20, ff: 20, an: { x: 128, y: 131 }, af: { x: 124, y: 131 } })], foco: ['hombro', 'torso'], dur: 3 },
  tuckPlanche: { k: quieto(po([82, 100], 96, { ln: [70, -80], lf: [66, -84], an: { x: 108, y: 129 }, af: { x: 105, y: 129 } })), foco: ['hombro', 'torso'], est: eq.colch(40, 160), dur: 2.4 },
  pinoIso: { k: quieto(PINO), foco: ['hombro', 'brazo'], est: eq.pared(80), dur: 2.6 },
  pinoLibre: { k: [po([94, 88], 60, { ln: pie(66, 126), lf: [-140, -140], fn: 20, an: { x: 126, y: 131 }, af: { x: 122, y: 131 } }), con(PINO, { h: [122, 63], an: { x: 126, y: 131 }, af: { x: 122, y: 131 } })], foco: ['hombro', 'torso'], dur: 3 },
  pinoToques: { k: [con(PINO, { h: [100, 63], t: 2, ln: [186, 186], lf: [186, 186] }), con(PINO, { ln: [180, 180], lf: [204, 200] })], foco: ['hombro', 'torso'], est: eq.pared(78), dur: 2.4 },
  pinoEscapular: { k: [con(PINO, { h: [100, 68] }), PINO], foco: ['hombro'], est: eq.pared(80), dur: 1.8 },
  pinoDesdePica: { k: [PATRONES.picaElevada.k[0], po([104, 64], 14, { ln: [170, 170], lf: [150, 60], an: { x: 116, y: 131 }, af: { x: 112, y: 131 } })], foco: ['hombro', 'torso'], est: eq.silla(44, 104, 30, 'izq'), dur: 3 },
  caminataPared: { k: [con(PLANCHA_ALTA, { h: [84, 108], t: 106, ln: pie(40, 100), lf: pie(40, 104), fn: -90, ff: -90, an: { x: 118, y: 131 }, af: { x: 112, y: 131 } }), po([52, 64], 12, { ln: [190, 184], lf: [192, 186], an: { x: 66, y: 131 }, af: { x: 58, y: 131 } })], foco: ['hombro', 'torso'], est: eq.pared(26), dur: 4 },

  // ── Hombros ──
  pressUna: { k: [con(DE_PIE, { an: rel('h', 8, -1), af: [-6, 30] }), con(DE_PIE, { an: [178, 178], af: [-6, 30] })], foco: ['hombro', 'brazo'], carga: { at: 'mN', def: 'mancuerna' } },
  pressAlterno: { k: [con(DE_PIE, { an: [178, 178], af: rel('h', 8, -1) }), con(DE_PIE, { an: rel('h', 8, -1), af: [178, 178] })], foco: ['hombro', 'brazo'], carga: { at: 'manos', def: 'mancuerna' } },
  pressRodilla: { k: [con(MEDIA_RODILLA, { an: rel('h', 8, -1), af: [-6, 30] }), con(MEDIA_RODILLA, { an: [178, 178], af: [-6, 30] })], foco: ['hombro', 'brazo'], est: eq.colch(50, 150), carga: { at: 'mN', def: 'kb', dy: -6 } },
  sots: { k: [con(SENT_ABAJO, { t: 156, an: rel('h', 6, -2), af: rel('h', 4, -2) }), con(SENT_ABAJO, { t: 156, an: [184, 184], af: [181, 181] })], foco: ['hombro', 'muslo'], carga: { at: 'm', def: 'barra' } },
  cuban: { k: [con(DE_FRENTE, { an: [6, 4], af: [-6, -4] }), con(DE_FRENTE, { an: [88, 0], af: [-88, 0] }), con(DE_FRENTE, { an: [88, 178], af: [-88, -178] }), con(DE_FRENTE, { an: [168, 178], af: [-168, -178] })], foco: ['hombro'], fr: true, carga: { at: 'manos', def: 'botella' }, dur: 4 },
  lateralSentado: { k: [con(SENT_FRENTE, { an: [8, 4], af: [-8, -4] }), con(SENT_FRENTE, { an: [88, 92], af: [-88, -92] })], foco: ['hombro'], fr: true, est: asientoFrente, carga: { at: 'manos', def: 'mancuerna' } },
  lateralMaquina: { k: [con(SENT_FRENTE, { an: [12, 60], af: [-12, -60] }), con(SENT_FRENTE, { an: [88, 100], af: [-88, -100] })], foco: ['hombro'], fr: true, est: respaldoFrente + asientoFrente, props: [{ k: 'almohadilla', at: 'mN' }, { k: 'almohadilla', at: 'mF' }] },
  lateralPolea: { k: [con(DE_FRENTE, { an: [-6, -14], af: [-40, 40] }), con(DE_FRENTE, { an: [88, 92], af: [-40, 40] })], foco: ['hombro'], fr: true, est: eq.columna(34, 124), cables: [{ desde: [34, 124], at: 'mN' }] },
  lateralInclinado: { k: [po([92, 106], 224, { ln: pie(126), lf: pie(122), an: [44, 44], af: [44, 44] }), po([92, 106], 224, { ln: pie(126), lf: pie(122), an: [140, 140], af: [44, 44] })], foco: ['hombro'], est: eq.respaldo(58, 68, 86, 112) + eq.banco(82, 114, 110), carga: { at: 'mN', def: 'mancuerna' } },
  yPolea: { k: [con(DE_FRENTE, { an: [-8, -14], af: [8, 14] }), con(DE_FRENTE, { an: [146, 150], af: [-146, -150] })], foco: ['hombro'], fr: true, est: eq.columna(24, 124) + eq.columna(176, 124), cables: [{ desde: [24, 124], at: 'mN' }, { desde: [176, 124], at: 'mF' }] },
  circulosLaterales: { k: [[82, 82], [90, 98], [98, 98], [90, 82]].map(a => con(DE_FRENTE, { an: a as [number, number], af: [-a[0], -a[1]] })), foco: ['hombro'], fr: true, dur: 1.2 },
  brazosAlto: { k: [con(DE_PIE, { an: [178, 178], af: [174, 174] }), con(DE_PIE, { an: [181, 181], af: [177, 177] })], foco: ['hombro'], carga: { at: 'manos', def: null }, dur: 2.4 },
  pullApart: { k: [con(DE_FRENTE, { an: { x: 110, y: 58, b: 1 }, af: { x: 90, y: 58, b: -1 } }), con(DE_FRENTE, { an: [90, 92], af: [-90, -92] })], foco: ['hombro', 'torso'], fr: true, cables: [{ desde: 'mF', at: 'mN', liga: true }] },
  pullApartAlto: { k: [con(DE_FRENTE, { an: [168, 176], af: [-168, -176] }), con(DE_FRENTE, { an: [122, 126], af: [-122, -126] })], foco: ['hombro', 'torso'], fr: true, cables: [{ desde: 'mF', at: 'mN', liga: true }] },
  pajarosApoyo: { k: [po([82, 96], 128, { ln: pie(66), lf: pie(62), an: [6, 6], af: [2, 2] }), po([82, 96], 128, { ln: pie(66), lf: pie(62), an: [-58, -54], af: [70, 66] })], foco: ['hombro', 'torso'], est: eq.respaldo(84, 108, 116, 82) + `<path d="M98 98 V132" stroke="${T}" stroke-width="3"/>`, carga: { at: 'manos', def: 'mancuerna' } },
  pajarosSentado: { k: [con(SENTADO, { h: [82, 104], t: 116, an: [4, 4], af: [0, 0] }), con(SENTADO, { h: [82, 104], t: 116, an: [-66, -62], af: [-62, -58] })], foco: ['hombro', 'torso'], est: eq.banco(62, 98, 108), carga: { at: 'manos', def: 'mancuerna' } },
  pajarosLado: { k: [po([100, 102], 270, { ln: [100, 60], lf: [96, 62], an: [20, 20], af: [268, 268] }), po([100, 102], 270, { ln: [100, 60], lf: [96, 62], an: [176, 176], af: [268, 268] })], foco: ['hombro'], est: eq.banco(44, 134, 108), carga: { at: 'mN', def: 'mancuerna' } },
  halo: { k: ([[100, 58], [122, 36], [100, 16], [78, 36]] as P[]).map(([x, y]) => con(DE_FRENTE, { an: { x: x + 2, y, b: 1 }, af: { x: x - 2, y, b: -1 } })), foco: ['hombro'], fr: true, carga: { at: 'm', def: 'kb' }, dur: 3 },

  // ── Brazos ──
  patadaTriceps: { k: [con(DOBLADO, { an: [-92, 6], af: [-90, 8] }), con(DOBLADO, { an: [-92, -84], af: [-90, -82] })], foco: ['brazo'], carga: { at: 'manos', def: 'mancuerna' }, dur: 2.2 },
  patadaTricepsPolea: { k: [con(DOBLADO, { an: [-92, 20], af: { x: 112, y: 96 } }), con(DOBLADO, { an: [-92, -84], af: { x: 112, y: 96 } })], foco: ['brazo'], est: eq.columna(172, 84), cables: [{ desde: [172, 84], at: 'mN' }], dur: 2.2 },
  tricepsSentado: { k: [con(SENTADO, { h: [92, 104], an: [172, -16], af: [168, -20] }), con(SENTADO, { h: [92, 104], an: [176, 176], af: [172, 172] })], foco: ['brazo'], est: eq.banco(74, 110, 108), carga: { at: 'm', def: 'mancuerna' } },
  tricepsMaquina: { k: [con(SENTADO, { h: [86, 104], t: 172, an: [44, 150], af: [42, 148] }), con(SENTADO, { h: [86, 104], t: 172, an: [44, 48], af: [42, 46] })], foco: ['brazo'], est: eq.banco(70, 102, 108) + eq.respaldo(106, 96, 120, 84), props: [{ k: 'almohadilla', at: 'm' }] },
  tricepsLigaPuerta: { ...PATRONES.jalonTriceps, est: eq.pared(150), cables: [{ desde: [150, 14], at: 'm', liga: true }] },
  fondosMaquina: { k: [con(SENTADO, { h: [92, 104], an: { x: 104, y: 78 }, af: { x: 102, y: 78 } }), con(SENTADO, { h: [92, 104], an: { x: 106, y: 98 }, af: { x: 104, y: 98 } })], foco: ['brazo', 'torso'], est: ASIENTO(74, 108), props: [{ k: 'almohadilla', at: 'm' }] },
  curlSentado: { k: [con(SENTADO, { an: [2, 2], af: [-2, -2] }), con(SENTADO, { an: [2, 150], af: [-2, 146] })], foco: ['brazo'], est: eq.banco(74, 110, 108), carga: { at: 'manos', def: 'mancuerna' } },
  curlArrastre: { k: [con(DE_PIE, { an: [2, 10], af: [-2, 6] }), con(DE_PIE, { an: [-46, 118], af: [-50, 114] })], foco: ['brazo'], carga: { at: 'manos', def: 'barra' } },
  curlPoleaAlta: { k: [con(DE_FRENTE, { an: [92, 92], af: [-92, -92] }), con(DE_FRENTE, { an: [92, 214], af: [-92, -214] })], foco: ['brazo'], fr: true, est: eq.columna(24, 40) + eq.columna(176, 40), cables: [{ desde: [176, 40], at: 'mN' }, { desde: [24, 40], at: 'mF' }] },
  curlMuneca: { k: [con(SENTADO, { h: [80, 104], t: 148, an: [2, 72], af: [-2, 70] }), con(SENTADO, { h: [80, 104], t: 148, an: [2, 104], af: [-2, 102] })], foco: ['antebrazo'], est: eq.banco(60, 96, 108), carga: { at: 'manos', def: 'mancuerna' }, dur: 1.6 },
  curlSostenido: { ...PATRONES.curlIso, carga: { at: 'manos', def: 'mochila' } },
  exprimir: { k: [con(DE_FRENTE, { an: { x: 107, y: 66, b: 1 }, af: { x: 93, y: 72, b: -1 } }), con(DE_FRENTE, { an: { x: 107, y: 72, b: 1 }, af: { x: 93, y: 66, b: -1 } })], foco: ['antebrazo'], fr: true, props: [{ k: 'toalla', at: 'm' }], dur: 1.2 },
  circulosMuneca: { k: ([[100, 64], [104, 68], [100, 72], [96, 68]] as P[]).map(([x, y]) => con(DE_FRENTE, { an: { x: x + 1, y, b: 1 }, af: { x: x - 1, y, b: -1 } })), foco: ['antebrazo'], fr: true, dur: 1.8 },
  enrollar: { k: [con(DE_PIE, { an: [88, 88], af: [86, 86], x: [132, 118] }), con(DE_PIE, { an: [92, 92], af: [90, 90], x: [132, 66] })], foco: ['antebrazo', 'hombro'], cables: [{ desde: 'm', at: 'x' }], props: [{ k: 'botella', at: 'x' }], dur: 4 },
  pinza: { k: quieto(con(DE_PIE, { an: [2, 2], af: [-3, -3] })), foco: ['antebrazo'], carga: { at: 'manos', def: 'disco' }, dur: 2.4 },
  estMuneca: { k: [con(DE_PIE, { an: [90, 90], af: { x: 124, y: 52 } }), con(DE_PIE, { an: [90, 90], af: { x: 128, y: 44 } })], foco: ['antebrazo'], dur: 3 },
  manosPiso: { k: [con(CUADRUPEDIA, { h: [78, 104] }), con(CUADRUPEDIA, { h: [86, 104], ln: [-8, -90], lf: [-12, -90], an: { x: 115, y: 129 }, af: { x: 113, y: 129 } })].map(p => con(p, { an: { x: 115, y: 129 }, af: { x: 113, y: 129 } })), foco: ['antebrazo'], est: eq.colch(40, 150), dur: 3 },

  // ── Core ──
  crunchInverso: { k: [po([96, 126], 270, { ln: [172, 78], lf: [170, 76], an: [90, 90], af: [88, 88] }), po([92, 116], 292, { ln: [214, 120], lf: [212, 118], an: { x: 92, y: 130 }, af: { x: 90, y: 130 } })], foco: ['torso'], est: eq.colch(30, 160) },
  crunchInversoBanco: { k: [po([96, 102], 270, { ln: [172, 78], lf: [170, 76], an: { x: 44, y: 110 }, af: { x: 42, y: 110 } }), po([90, 92], 292, { ln: [214, 120], lf: [212, 118], an: { x: 44, y: 110 }, af: { x: 42, y: 110 } })], foco: ['torso'], est: eq.banco(40, 110, 108) },
  crunchPesa: { k: [con(ACOSTADO, { an: [178, 178], af: [176, 176] }), con(ACOSTADO, { t: 240, an: [180, 180], af: [178, 178] })], foco: ['torso'], est: eq.colch(20, 150), carga: { at: 'm', def: 'balon' }, dur: 2 },
  crunchPecho: { k: [con(ACOSTADO, { an: rel('h', 14, -8), af: rel('h', 12, -8) }), con(ACOSTADO, { t: 236, an: rel('h', 14, 0), af: rel('h', 12, 0) })], foco: ['torso'], est: eq.colch(20, 150), carga: { at: 'm', def: 'disco' }, dur: 2 },
  crunchBalon: { k: [po([94, 104], 274, { ln: pie(118), lf: pie(114), an: rel('cab', -2, 2), af: rel('cab', -4, 2) }), po([94, 104], 236, { ln: pie(118), lf: pie(114), an: rel('cab', -2, 2), af: rel('cab', -4, 2) })], foco: ['torso'], est: balon(80, 119, 13), dur: 2 },
  crunchDeclinado: { k: [po([98, 98], 290, { ln: [118, 30], lf: [116, 28], an: rel('cab', -2, 2), af: rel('cab', -4, 2) }), po([98, 98], 238, { ln: [118, 30], lf: [116, 28], an: rel('cab', -2, 2), af: rel('cab', -4, 2) })], foco: ['torso'], est: eq.respaldo(56, 121, 106, 103) + `<path d="M104 106 V132 M118 110 H134" stroke="${T}" stroke-width="3"/>`, dur: 2.2 },
  crunchPoleaPie: { k: [con(DE_PIE, { t: 176, an: rel('cab', 6, 0), af: rel('cab', 4, 0) }), con(DE_PIE, { t: 122, hd: -20, an: rel('cab', 6, 0), af: rel('cab', 4, 0) })], foco: ['torso'], est: eq.columna(168, 14), cables: [{ desde: [168, 14], at: 'm' }] },
  crunchLado: { k: [po([92, 124], 270, { ln: [104, 62], lf: [100, 64], an: rel('cab', 4, -4), af: [90, 90] }), po([92, 124], 246, { ln: [118, 62], lf: [100, 64], an: rel('cab', 4, -4), af: [90, 90] })], foco: ['torso'], est: eq.colch(20, 150), dur: 2 },
  toquesTalon: { k: [con(ACOSTADO, { t: 246, an: [84, 84], af: [76, 76] }), con(ACOSTADO, { t: 246, h: [88, 125], an: [76, 76], af: [92, 92] })], foco: ['torso'], est: eq.colch(20, 150), dur: 1.2 },
  codoRodillaSilla: { k: [con(EN_SILLA, { an: rel('cab', 0, 2), af: rel('cab', -2, 2) }), con(EN_SILLA, { t: 156, ln: [122, 20], an: rel('cab', 0, 2), af: rel('cab', -2, 2) })], foco: ['torso'], est: SILLA, dur: 1.8 },
  codoRodillaPie: { k: [con(DE_PIE, { an: rel('cab', 0, 2), af: rel('cab', -2, 2) }), con(DE_PIE, { t: 160, ln: [118, 0], an: rel('cab', 4, 10), af: rel('cab', -2, 2) })], foco: ['torso'], dur: 1.6 },
  abdMariposa: { k: [po([90, 125], 270, { ln: [120, 60], lf: [116, 62], an: [262, 262], af: [260, 260] }), po([90, 125], 160, { ln: [120, 60], lf: [116, 62], an: [76, 76], af: [74, 74] })], foco: ['torso'], est: colch, dur: 2.6 },
  situpBarra: { k: [con(ACOSTADO, { an: [182, 182], af: [180, 180] }), con(ACOSTADO, { t: 184, an: [180, 180], af: [178, 178] })], foco: ['torso', 'hombro'], est: eq.colch(20, 150), carga: { at: 'm', def: 'barra' }, dur: 2.8 },
  vsit: { k: quieto(po([92, 122], 214, { ln: [136, 136], lf: [134, 134], an: [104, 104], af: [102, 102] })), foco: ['torso'], est: colch, dur: 2.4 },
  inclinacionAtras: { k: quieto(con(ACOSTADO, { t: 214, an: [40, 110], af: [36, 106] })), foco: ['torso'], est: eq.colch(20, 150), dur: 2.4 },
  rodillasSilla: { k: [po([90, 104], 208, { ln: [84, 60], lf: [82, 58], an: { x: 80, y: 106 }, af: { x: 78, y: 106 } }), po([90, 104], 200, { ln: [140, 40], lf: [138, 38], an: { x: 80, y: 106 }, af: { x: 78, y: 106 } })], foco: ['torso'], est: eq.silla(70, 108, 30, null), dur: 2 },
  marchaSilla: { k: [con(EN_SILLA, { ln: [126, 6], an: [-30, 50], af: [30, 110] }), con(EN_SILLA, { lf: [126, 6], ln: [90, 0], an: [30, 110], af: [-30, 50] })], foco: ['muslo', 'torso'], est: SILLA, dur: 1 },
  tijeras: { k: [po([96, 126], 270, { ln: [118, 118], lf: [98, 98], an: [90, 90], af: [88, 88] }), po([96, 126], 270, { ln: [98, 98], lf: [118, 118], an: [90, 90], af: [88, 88] })], foco: ['torso'], est: eq.colch(30, 160), dur: 1 },
  hollowTijera: { k: [po([92, 124], 256, { ln: [122, 122], lf: [100, 100], an: [256, 256], af: [230, 230] }), po([92, 124], 256, { ln: [100, 100], lf: [122, 122], an: [230, 230], af: [256, 256] })], foco: ['torso'], est: colch, dur: 1.2 },
  limpiaPiso: { k: [con(DESDE_ARRIBA, { ln: [62, 62], lf: [58, 58] }), con(DESDE_ARRIBA, { ln: [-58, -58], lf: [-62, -62] })], foco: ['torso'], fr: true, est: TAPETE_ARRIBA, dur: 2.8 },
  limpiaRodillas: { k: [con(DESDE_ARRIBA, { ln: [70, -20], lf: [64, -24] }), con(DESDE_ARRIBA, { ln: [-64, 24], lf: [-70, 20] })], foco: ['torso', 'cadera'], fr: true, est: TAPETE_ARRIBA, dur: 3.4 },
  mariposaAcostado: { k: [con(DESDE_ARRIBA, { an: [40, 30], af: [-40, -30], ln: [30, -28], lf: [-30, 28] }), con(DESDE_ARRIBA, { an: [40, 30], af: [-40, -30], ln: [58, -56], lf: [-58, 56] })], foco: ['cadera'], fr: true, est: TAPETE_ARRIBA, dur: 3.6 },
  bichoBrazos: { k: [po([92, 126], 270, { ln: [180, 90], lf: [178, 88], an: [180, 180], af: [262, 262] }), po([92, 126], 270, { ln: [180, 90], lf: [178, 88], an: [262, 262], af: [180, 180] })], foco: ['torso'], est: colch, dur: 2.4 },
  curlUp: { k: [con(ACOSTADO, { lf: [90, 90], an: [70, 110], af: [68, 108] }), con(ACOSTADO, { t: 256, lf: [90, 90], an: [70, 110], af: [68, 108] })], foco: ['torso'], est: eq.colch(20, 150), dur: 2.2 },
  paseBalon: { k: [po([92, 125], 262, { ln: [98, 98], lf: [96, 96], an: [262, 262], af: [260, 260], x: [20, 114] }), po([92, 123], 226, { ln: [140, 140], lf: [138, 138], an: [136, 136], af: [134, 134], x: [106, 76] })], foco: ['torso'], est: colch, props: [{ k: 'balon', at: 'x' }], dur: 2.8 },
  planchaAlta: { k: quieto(PLANCHA_ALTA), foco: ['torso', 'hombro'], carga: { at: 'h', def: null, dx: -14, dy: -8 }, sinBarra: true, dur: 2.6 },
  planchaAlcance: { k: [PLANCHA_ALTA, con(PLANCHA_ALTA, { an: [100, 100] })], foco: ['torso', 'hombro'], dur: 2.2 },
  planchaPierna: { k: [ANTEBRAZOS, con(ANTEBRAZOS, { ln: [-92, -92] })], foco: ['torso', 'cadera'], est: eq.colch(40, 160), dur: 2.4 },
  planchaRodillas: { k: quieto(po([90, 116], 108, { ln: [-62, -100], lf: [-60, -100], an: [0, 90], af: [-2, 92] })), foco: ['torso'], est: eq.colch(40, 160), dur: 2.6 },
  planchaToqueRodillas: { k: [PATRONES.lagartijaRodillas.k[0], con(PATRONES.lagartijaRodillas.k[0], { an: rel('h', -2, 6, 1) })], foco: ['torso', 'hombro'], est: eq.colch(40, 150), dur: 1.6 },
  planchaBanco: { k: quieto(po([92, 104], 121, { ln: pie(52, 126), lf: pie(49, 126), fn: 20, ff: 20, an: [2, 90], af: [0, 90] })), foco: ['torso'], est: eq.banco(110, 158, 106), dur: 2.6 },
  planchaBancoAlta: { ...PATRONES.lagartijaInclinada, k: quieto(PATRONES.lagartijaInclinada.k[0]), est: eq.banco(118, 164, 106), foco: ['torso'] },
  planchaTRX: { k: quieto(po([92, 115], 94, { ln: [-88, -88], lf: [-88, -88], an: [0, 90], af: [-2, 92] })), foco: ['torso'], est: eq.colch(96, 160) + correas(46), cables: [{ desde: [46, 8], at: 'pN', vara: true }], dur: 2.6 },
  planchaBalon: { k: manivela(4, 3, (c, s) => po([88 + c, 102 + s / 2], 122, { ln: pie(46, 126), lf: pie(43, 126), fn: 20, ff: 20, an: { x: 126 + c, y: 101 + s }, af: { x: 124 + c, y: 101 + s } })), foco: ['torso', 'hombro'], est: balon(124, 117), dur: 2.4 },
  planchaPerro: { k: [con(PLANCHA_ALTA, { h: [98.8, 110.6], ln: pie(54, 126), lf: pie(51, 126), an: { x: 132, y: 131 }, af: { x: 128, y: 131 } }), con(PERRO, { h: [88, 82], t: 52, ln: pie(62, 126), lf: pie(59, 126), an: { x: 132, y: 131 }, af: { x: 128, y: 131 } })], foco: ['torso', 'hombro'], dur: 2.8 },
  pikeTRX: { k: [con(PLANCHA_ALTA, { h: [96, 104], t: 100, ln: { x: 50, y: 108 }, lf: { x: 48, y: 108 } }), po([94, 78], 42, { ln: { x: 72, y: 112 }, lf: { x: 70, y: 112 }, fn: 20, ff: 20, an: { x: 126, y: 131 }, af: { x: 122, y: 131 } })], foco: ['torso'], est: correas(62), cables: [{ desde: [62, 8], at: 'pN', vara: true }], dur: 2.6 },
  pikeBalon: { k: [con(PLANCHA_ALTA, { h: [96, 102], t: 99, ln: { x: 50, y: 98 }, lf: { x: 48, y: 98 }, x: [50, 117] }), po([98, 72], 30, { ln: { x: 78, y: 98 }, lf: { x: 76, y: 98 }, fn: 20, ff: 20, an: { x: 126, y: 131 }, af: { x: 122, y: 131 }, x: [76, 117] })], foco: ['torso'], props: [{ k: 'fitball', at: 'x' }], dur: 2.6 },
  rodillasDesliza: { k: [con(PLANCHA_ALTA, { ln: pie(52, 127), lf: pie(49, 127) }), con(PLANCHA_ALTA, { h: [90, 102], t: 104, ln: { x: 94, y: 127 }, lf: { x: 91, y: 127 } })], foco: ['torso', 'muslo'], props: [{ k: 'toalla', at: 'pN', dy: 4 }], dur: 2 },
  rodillasTRX: { k: [con(PLANCHA_ALTA, { h: [96, 104], t: 100, ln: { x: 50, y: 108 }, lf: { x: 48, y: 108 } }), con(PLANCHA_ALTA, { h: [92, 100], t: 98, ln: { x: 86, y: 114 }, lf: { x: 84, y: 114 } })], foco: ['torso', 'muslo'], est: correas(66), cables: [{ desde: [66, 8], at: 'pN', vara: true }], dur: 2 },
  osoPlancha: { k: [BESTIA, con(PLANCHA_ALTA, { h: [82, 110.6], ln: pie(38, 126), lf: pie(35, 126), an: { x: 114, y: 131 }, af: { x: 111, y: 131 } })], foco: ['torso', 'hombro'], dur: 2.4 },
  planchaLateralRemo: { k: [po([94, 114], 106.8, { an: { x: 156, y: 88 }, af: [0, 70], ln: pie(52, 127), lf: pie(49, 128) }), po([94, 114], 106.8, { an: rel('h', -10, -10), af: [0, 70], ln: pie(52, 127), lf: pie(49, 128) })], foco: ['torso', 'brazo'], est: eq.colch(40, 150) + eq.columna(182, 84), cables: [{ desde: [182, 84], at: 'mN' }], dur: 2.4 },
  giroSentado: { k: [con(SENT_FRENTE, { an: { x: 74, y: 72 }, af: { x: 72, y: 74 } }), con(SENT_FRENTE, { an: { x: 128, y: 74 }, af: { x: 126, y: 72 } })], foco: ['torso'], fr: true, est: asientoFrente, carga: { at: 'm', def: null }, dur: 2.4 },
  giroPie: { k: [con(DE_FRENTE, { an: { x: 72, y: 62 }, af: { x: 70, y: 64 } }), con(DE_FRENTE, { an: { x: 130, y: 64 }, af: { x: 128, y: 62 } })], foco: ['torso'], fr: true, carga: { at: 'm', def: null }, dur: 2.2 },
  giroPolea: { k: [con(DE_FRENTE, { an: { x: 72, y: 60 }, af: { x: 70, y: 62 } }), con(DE_FRENTE, { an: { x: 130, y: 62 }, af: { x: 128, y: 60 } })], foco: ['torso'], fr: true, est: eq.columna(28, 60), cables: [{ desde: [28, 60], at: 'm' }], dur: 2.4 },
  landmineGiro: { k: ([[72, 80], [100, 34], [128, 80], [100, 34]] as P[]).map(([x, y]) => con(DE_FRENTE, { an: { x: x + 2, y, b: 1 }, af: { x: x - 2, y, b: -1 } })), foco: ['torso', 'hombro'], fr: true, est: eq.ancla(100, 130), cables: [{ desde: [100, 130], at: 'm', vara: true }], dur: 3.2 },
  lenadorBajo: { k: [con(DE_FRENTE, { h: [98, 86], an: { x: 72, y: 88 }, af: { x: 70, y: 86 } }), con(DE_FRENTE, { an: { x: 130, y: 36 }, af: { x: 128, y: 34 } })], foco: ['torso'], fr: true, est: eq.columna(28, 124), cables: [{ desde: [28, 124], at: 'm' }], dur: 2 },
  lenadorLibre: { ...PATRONES.lenador, est: undefined, cables: undefined },
  inclinacionLateral: { k: [con(DE_FRENTE, { t: 164, an: [4, 2], af: [-40, 60] }), con(DE_FRENTE, { t: 190, an: [4, 2], af: [-40, 60] })], foco: ['torso'], fr: true, carga: { at: 'mN', def: 'mancuerna' }, dur: 2.6 },
  inclinacionPolea: { k: [con(DE_FRENTE, { t: 164, an: [10, 10], af: [-40, 60] }), con(DE_FRENTE, { t: 190, an: [10, 10], af: [-40, 60] })], foco: ['torso'], fr: true, est: eq.columna(164, 126), cables: [{ desde: [164, 126], at: 'mN' }], dur: 2.6 },
  lateralEstiramiento: { k: [con(DE_FRENTE, { an: [30, -30], af: [-176, -176] }), con(DE_FRENTE, { t: 158, an: [20, -20], af: [-206, -216] })], foco: ['torso'], fr: true, dur: 3.4 },

  lumbarMaquina: { k: [con(SENTADO, { h: [88, 104], t: 138, an: rel('h', 12, 12), af: rel('h', 10, 12) }), con(SENTADO, { h: [88, 104], t: 200, an: rel('h', 12, 12), af: rel('h', 10, 12) })], foco: ['torso'], est: eq.banco(70, 106, 108), props: [{ k: 'almohadilla', at: 'h', dx: -10 }] },

  // ── Cardio y cuerpo completo ──
  burpeeSinSalto: { ...PATRONES.burpee, k: [...PATRONES.burpee.k.slice(0, 4), con(DE_PIE, { an: [176, 176], af: [172, 172] })] },
  cuerdaSaltar: {
    k: [po([100, 84], 180, { ln: pie(105, 128), lf: pie(95, 128), an: [22, 60], af: [-22, -60] }), po([100, 74], 180, { ln: pie(105, 118), lf: pie(95, 118), an: [22, 64], af: [-22, -64] })],
    fr: true, foco: ['pierna'], dur: 0.8,
    est: a => `<path d="M124 76 C150 -24 50 -24 76 76" stroke="#f59e0b" stroke-width="2.2" fill="none">${a ? `<animate attributeName="d" dur="0.8s" repeatCount="indefinite" values="M124 74 C150 -24 50 -24 76 74;M124 74 C170 74 30 74 76 74;M124 68 C150 144 50 144 76 68;M124 74 C170 74 30 74 76 74;M124 74 C150 -24 50 -24 76 74"/>` : ''}</path>`,
  },
  saltoLado: { k: [po([82, 90], 176, { ln: pie(80), lf: pie(74), an: [30, 60], af: [-20, 20] }), po([100, 70], 180, { ln: pie(103, 114), lf: pie(97, 114), an: [50, 60], af: [-50, -60] }), po([118, 90], 184, { ln: pie(126), lf: pie(120), an: [20, -20], af: [-30, -60] }), po([100, 70], 180, { ln: pie(103, 114), lf: pie(97, 114), an: [50, 60], af: [-50, -60] })], foco: ['muslo', 'pierna'], fr: true, est: `<path d="M100 127 V137" stroke="#f59e0b" stroke-width="3"/>`, dur: 1.4 },
  saltoUna: { k: [po([78, 92], 164, { ln: pie(84), lf: [10, -80], an: [-30, 10], af: [-26, 14] }), po([110, 70], 172, { ln: pie(118, 114), lf: [40, -60], fn: 60, an: [60, 90], af: [56, 86] })], foco: ['muslo', 'pierna'], dur: 1.5 },
  piesRapidos: { k: [po([98, 88], 166, { ln: pie(106, 129), lf: pie(94, 120), an: [10, 90], af: [-20, 60], fn: 60, ff: 60 }), po([98, 88], 166, { ln: pie(106, 120), lf: pie(94, 129), an: [-20, 60], af: [10, 90], fn: 60, ff: 60 })], foco: ['pierna', 'muslo'], dur: 0.5 },
  talones: { k: [po([100, 82], 176, { ln: [-4, -140], lf: [0, 0], an: [-30, 60], af: [30, 110] }), po([100, 82], 176, { lf: [-4, -140], ln: [0, 0], af: [-30, 60], an: [30, 110] })], foco: ['muslo'], dur: 0.8 },
  marchaBrazos: { k: PATRONES.marcha.k.map(p => con(p, { an: [176, 176], af: [172, 172] })), foco: ['muslo', 'hombro'], dur: 1.4 },
  pasoLateral: { k: [po([90, 84], 180, { ln: pie(100), lf: pie(82), an: [20, 160], af: [-20, -160] }), po([106, 84], 180, { ln: pie(122), lf: pie(90), an: [140, 170], af: [-140, -170] })], fr: true, foco: ['cadera'], dur: 1.4 },
  equilibrio: { k: [con(DE_FRENTE, { h: [98, 82], ln: [40, -30], lf: pie(97), an: [80, 84], af: [-80, -84] }), con(DE_FRENTE, { h: [98, 82], t: 178, ln: [42, -28], lf: pie(97), an: [88, 92], af: [-74, -78] })], foco: ['pierna', 'cadera'], fr: true, dur: 2.4 },
  eliptica: {
    k: manivela(8, 1, (c, s) => po([92, 76], 176, { ln: pie(98 + 15 * c, 117 + 6 * s), lf: pie(98 - 15 * c, 117 - 6 * s), an: { x: 116 - 9 * c, y: 60 }, af: { x: 116 + 9 * c, y: 60 } })),
    foco: ['muslo', 'cadera'], est: `<circle cx="142" cy="112" r="15" fill="${F}" stroke="${T}" stroke-width="1.6"/><path d="M58 131 H160 M142 112 L128 38" stroke="${T}" stroke-width="3" stroke-linecap="round"/>`, cables: [{ desde: [130, 112], at: 'pN', vara: true }, { desde: [134, 100], at: 'mN', vara: true }], dur: 1.4,
  },
  skiErg: { k: [po([92, 82], 176, { ln: pie(100), lf: pie(94), an: [160, 160], af: [156, 156] }), po([84, 92], 132, { ln: pie(100), lf: pie(94), an: [-10, -20], af: [-14, -24] })], foco: ['torso', 'brazo'], est: eq.columna(150, 16), cables: [{ desde: [150, 16], at: 'mN' }, { desde: [150, 16], at: 'mF' }], dur: 1.6 },
  biciPie: { k: manivela(8, 11, (c, s) => po([96, 70 + s / 8], 146, { an: { x: 130, y: 66 }, af: { x: 128, y: 66 }, ln: pie(104 + c, 112 + s), lf: pie(104 - c, 112 - s) })), foco: ['muslo'], est: eq.bici(), dur: 1.4 },
  biciReclinada: { k: manivela(8, 10, (c, s) => po([64, 106], 204, { an: { x: 76, y: 100 }, af: { x: 74, y: 100 }, ln: { x: 102 + c, y: 100 + s }, lf: { x: 102 - c, y: 100 - s }, fn: 150, ff: 150 })), foco: ['muslo'], est: ASIENTO(46, 82, 111) + `<circle cx="102" cy="100" r="4" fill="${C}"/><path d="M82 126 H140 M102 100 L112 126 M126 126 V70 H116" stroke="${T}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`, dur: 1.4 },
  trineo: { k: [po([72, 96], 118, { ln: [70, -10], lf: [-34, -40], an: { x: 126, y: 76 }, af: { x: 124, y: 78 }, x: [138, 122] }), po([72, 96], 118, { lf: [70, -10], ln: [-34, -40], an: { x: 126, y: 76 }, af: { x: 124, y: 78 }, x: [138, 122] })], foco: ['muslo', 'cadera'], props: [{ k: 'trineo', at: 'x' }], dur: 1.1 },
  arrastre: { k: [po([72, 92], 196, { ln: pie(98), lf: pie(74), an: [80, 80], af: [78, 78], x: [156, 122] }), po([66, 92], 196, { lf: pie(92), ln: pie(68), an: [80, 80], af: [78, 78], x: [150, 122] })], foco: ['muslo'], props: [{ k: 'trineo', at: 'x' }], cables: [{ desde: 'x', at: 'm' }], dur: 1.4 },
  cargaArriba: { k: PATRONES.granjero.k.map(p => con(p, { an: [178, 178], af: [175, 175] })), foco: ['hombro', 'torso'], carga: { at: 'm', def: 'barra' }, dur: 1.6 },
  cargaArribaUna: { k: PATRONES.granjero.k.map((p, i) => con(p, { an: [178, 178], af: i ? [-14, -8] : [14, 22] })), foco: ['hombro', 'torso'], carga: { at: 'mN', def: 'mancuerna' }, dur: 1.6 },
  cargaPecho: { k: PATRONES.granjero.k.map(p => con(p, { an: rel('h', 11, 10), af: rel('h', 9, 10) })), foco: ['torso', 'brazo'], carga: { at: 'm', def: 'mochila', dy: -2 }, dur: 1.6 },
  bestia: { k: quieto(BESTIA), foco: ['torso', 'hombro'], dur: 2.4 },
  escorpion: { k: [BESTIA, con(BESTIA, { h: [86, 92], t: 82, ln: [-130, -200], lf: pie(74, 127), ff: 20 })], foco: ['cadera', 'torso'], dur: 3 },
  underswitch: { k: [BESTIA, po([84, 112], 200, { ln: [96, 60], lf: pie(104, 128), an: [150, 150], af: { x: 58, y: 131 } })], foco: ['torso', 'cadera'], dur: 2.8 },
  colaBestia: { k: [po([66, 114], 92, { ln: [70, -84], lf: [68, -84], fn: 20, ff: 20, an: { x: 126, y: 131 }, af: { x: 123, y: 131 } }), con(BESTIA, { h: [90, 104], an: { x: 126, y: 131 }, af: { x: 123, y: 131 }, ln: [10, -76], lf: [6, -74] })], foco: ['cadera', 'hombro'], dur: 2.8 },
  cangrejo: { k: [po([92, 114], 238, { ln: pie(122), lf: pie(118), an: { x: 54, y: 131 }, af: { x: 58, y: 131 } }), po([92, 102], 256, { ln: pie(122), lf: pie(118), an: [210, 220], af: { x: 58, y: 131 } })], foco: ['cadera', 'hombro'], dur: 2.8 },
  cangrejoCamina: { k: [po([92, 112], 236, { ln: pie(120), lf: pie(108), an: { x: 52, y: 131 }, af: { x: 62, y: 131 } }), po([98, 112], 236, { ln: pie(114), lf: pie(126), an: { x: 66, y: 131 }, af: { x: 58, y: 131 } })], foco: ['hombro', 'cadera'], dur: 1.2 },
  boxeoArriba: { k: PATRONES.boxeo.k.map((p, i) => con(p, i ? { an: [24, 164], af: [150, 150] } : { an: [150, 150], af: [24, 164] })), foco: ['hombro'], dur: 0.9 },
  ganchos: { k: [po([96, 86], 174, { ln: pie(112), lf: pie(84), an: [86, 200], af: [24, 164] }), po([96, 86], 174, { ln: pie(112), lf: pie(84), an: [24, 164], af: [86, 200] })], foco: ['hombro', 'torso'], dur: 1 },
  uppercut: { k: [po([94, 90], 170, { ln: pie(112), lf: pie(84), an: [0, 90], af: [24, 164] }), po([98, 83], 176, { ln: pie(112), lf: pie(84), an: [76, 170], af: [24, 164] })], foco: ['hombro', 'torso'], dur: 1 },
  esquivas: { k: [po([88, 98], 170, { ln: pie(116), lf: pie(84), an: { x: 90, y: 58, b: 1 }, af: { x: 78, y: 58, b: -1 } }), po([112, 98], 190, { ln: pie(116), lf: pie(84), an: { x: 122, y: 58, b: 1 }, af: { x: 110, y: 58, b: -1 } })], foco: ['muslo', 'torso'], fr: true, dur: 1.4 },

  // ── Movilidad y estiramientos ──
  cuelloLado: { k: [con(SENT_FRENTE, { hd: -28 }), con(SENT_FRENTE, { hd: 28 })], foco: ['hombro'], fr: true, est: asientoFrente, dur: 4 },
  cuelloMano: { k: [con(SENT_FRENTE, { hd: 0, an: rel('cab', 2, -6, 1) }), con(SENT_FRENTE, { hd: -28, an: rel('cab', 2, -6, 1) })], foco: ['hombro'], fr: true, est: asientoFrente, dur: 4 },
  barbilla: { k: [con(DE_PIE, { hd: -26 }), con(DE_PIE, { hd: 4 })], foco: ['hombro'], dur: 2.6 },
  hombrosSoltar: { k: [con(DE_FRENTE, { tl: 0.94 }), con(DE_FRENTE, { tl: 1.16 })], foco: ['hombro'], fr: true, dur: 2 },
  cruzado: { k: [con(DE_FRENTE, { an: [60, 20], af: [-10, -4] }), con(DE_FRENTE, { an: { x: 70, y: 56, b: -1 }, af: { x: 88, y: 58, b: -1 } })], foco: ['hombro'], fr: true, dur: 3.6 },
  tricepsNuca: { k: [con(DE_FRENTE, { an: [160, 176], af: [-150, -176] }), con(DE_FRENTE, { an: [172, -40], af: { x: 106, y: 30, b: -1 } })], foco: ['brazo'], fr: true, dur: 3.6 },
  abrazo: { k: [con(DE_FRENTE, { an: [88, 92], af: [-88, -92] }), con(DE_FRENTE, { an: { x: 86, y: 58, b: 1 }, af: { x: 114, y: 60, b: -1 } })], foco: ['torso', 'hombro'], fr: true, dur: 3.6 },
  rackBarra: { k: [con(DE_PIE, { an: [40, 170], af: [38, 168] }), con(DE_PIE, { an: [84, 190], af: [82, 188] })], foco: ['brazo', 'hombro'], est: poste(118, 30), carga: { at: 'm', def: 'barra' }, dur: 3.4 },
  alcanzarTocar: { k: [con(DE_PIE, { an: [180, 180], af: [177, 177] }), po([86, 84], 40, { hd: -10, ln: pie(102), lf: pie(96), an: [4, 4], af: [2, 2] })], foco: ['torso', 'muslo'], dur: 4 },
  femoralBanco: { k: [po([84, 82], 178, { ln: { x: 128, y: 100 }, lf: pie(82), fn: 170, an: [40, 40], af: [36, 36] }), po([82, 82], 134, { ln: { x: 128, y: 100 }, lf: pie(82), fn: 170, an: [70, 70], af: [66, 66] })], foco: ['muslo'], est: eq.banco(116, 160, 106), dur: 3.8 },
  cuadPie: { k: [con(DE_PIE, { lf: pie(100), ln: [-2, -120], an: [-30, -20], af: { x: 122, y: 60 } }), con(DE_PIE, { lf: pie(100), ln: [-8, -164], an: [-34, -30], af: { x: 122, y: 60 } })], foco: ['muslo'], est: poste(124, 30), dur: 3.6 },
  cuadBanco: { k: [po([96, 104], 172, { ln: pie(122), lf: { x: 74, y: 104 }, ff: 180, an: [14, 14], af: [10, 10] }), po([96, 104], 186, { ln: pie(122), lf: { x: 74, y: 104 }, ff: 180, an: [14, 14], af: [10, 10] })], foco: ['muslo'], est: eq.banco(28, 74, 108), dur: 3.6 },
  cuadLado: { k: [po([94, 122], 270, { ln: [96, 150], lf: [90, 90], an: [130, 130], af: [264, 264] }), po([94, 122], 270, { ln: [86, 236], lf: [90, 90], an: [106, 106], af: [264, 264] })], foco: ['muslo'], est: eq.colch(20, 160), cables: [{ desde: 'mN', at: 'pN', liga: true }], dur: 3.6 },
  rana: { k: [po([84, 112], 98, { ln: [40, -84], lf: [36, -84], an: [0, 90], af: [-2, 90] }), po([68, 116], 94, { ln: [62, -84], lf: [58, -84], an: { x: 114, y: 129 }, af: { x: 112, y: 129 } })], foco: ['cadera', 'muslo'], est: eq.colch(30, 160), dur: 3.8 },
  cobra: { k: [con(COBRA, { t: 96, hd: 0, h: [78, 126] }), COBRA], foco: ['torso'], est: colch, dur: 3.8 },
  perro: { k: [con(PERRO, { h: [90, 86], t: 58 }), PERRO], foco: ['muslo', 'hombro'], est: eq.colch(40, 160), dur: 3.6 },
  paloma: { k: [po([84, 119], 178, { ln: [84, -60], lf: [-84, -90], an: { x: 102, y: 128 }, af: { x: 98, y: 128 } }), po([84, 120], 126, { ln: [84, -60], lf: [-84, -90], an: [80, 80], af: [78, 78] })], foco: ['cadera'], est: eq.colch(30, 160), dur: 4 },
  medioSplit: { k: [po([82, 104], 176, { ln: { x: 122, y: 128 }, fn: 160, lf: [-2, -90], an: [20, 20], af: [16, 16] }), po([76, 105], 126, { ln: { x: 116, y: 128 }, fn: 160, lf: [10, -90], an: [30, 30], af: [26, 26] })], foco: ['muslo'], est: eq.colch(40, 150), dur: 3.8 },
  mariposa: { k: [po([100, 120], 180, { ln: [106, -76], lf: [-106, 76], an: { x: 104, y: 124, b: 1 }, af: { x: 96, y: 124, b: -1 } }), po([100, 120], 180, { ln: [84, -98], lf: [-84, 98], an: { x: 104, y: 124, b: 1 }, af: { x: 96, y: 124, b: -1 } })], foco: ['cadera', 'muslo'], fr: true, est: eq.colch(40, 160), dur: 2.8 },
  camello: { k: [HINCADO, po([98, 105], 226, { hd: 20, ln: [-14, -90], lf: [-16, -90], an: { x: 64, y: 112 }, af: { x: 62, y: 112 } })], foco: ['torso', 'muslo'], est: eq.colch(40, 150), dur: 4 },
  seiza: { k: [po([78, 116], 180, { ln: [76, -90], lf: [74, -90], an: [30, 50], af: [26, 46] }), po([78, 117], 188, { ln: [77, -90], lf: [75, -90], an: [20, 40], af: [16, 36] })], foco: ['pierna', 'muslo'], est: eq.colch(40, 150), dur: 3.6 },
  rotToracica: { k: [con(CUADRUPEDIA, { an: { x: 104, y: 112 } }), con(CUADRUPEDIA, { t: 110, an: { r: 'cab', x: -4, y: -4, b: 1 } }), con(CUADRUPEDIA, { t: 110, an: [176, 176] })], foco: ['torso'], est: eq.colch(40, 150), dur: 4.4 },
  codosBanco: { k: [po([72, 104], 112, { ln: [0, -90], lf: [-3, -90], an: { x: 126, y: 98 }, af: { x: 124, y: 98 } }), po([64, 108], 92, { hd: -10, ln: [28, -90], lf: [25, -90], an: { x: 126, y: 98 }, af: { x: 124, y: 98 } })], foco: ['torso', 'hombro'], est: eq.colch(30, 100) + eq.banco(106, 156, 104), dur: 3.8 },
  femoralLiga: { k: [con(ACOSTADO, { ln: [140, 140], lf: [90, 90], an: [130, 130], af: [128, 128] }), con(ACOSTADO, { ln: [182, 182], lf: [90, 90], an: [140, 140], af: [138, 138] })], foco: ['muslo'], est: eq.colch(20, 150), cables: [{ desde: 'm', at: 'pN', liga: true }], dur: 3.8 },
  pantorrillaLiga: { k: [con(SENTADO_PISO, { t: 176, an: [60, 80], af: [58, 78], fn: 130, ff: 130 }), con(SENTADO_PISO, { t: 186, an: [50, 80], af: [48, 78], fn: 200, ff: 200 })], foco: ['pierna'], est: colch, cables: [{ desde: 'm', at: 'pN', liga: true }], dur: 3.4 },
  pantorrillaPared: { k: [po([92, 86], 172, { ln: pie(112), lf: pie(74), an: { x: 128, y: 58 }, af: { x: 128, y: 62 } }), po([100, 90], 160, { ln: pie(112), lf: pie(74), an: { x: 128, y: 58 }, af: { x: 128, y: 62 } })], foco: ['pierna'], est: eq.pared(132), dur: 3.6 },
  rodilloCuad: { k: [po([100, 118], 100, { ln: [-92, -92], lf: [-90, -90], an: [0, 90], af: [-2, 90] }), po([86, 118], 100, { ln: [-92, -92], lf: [-90, -90], an: { x: 136, y: 128 }, af: { x: 133, y: 128 } })], foco: ['muslo'], est: `<circle cx="74" cy="125" r="6.5" fill="#1e3a5f" stroke="${C}" stroke-width="1.6"/>`, dur: 2.6 },
  rodilloGluteo: { k: [po([96, 112], 214, { ln: pie(122), lf: [100, 20], an: { x: 66, y: 131 }, af: { x: 64, y: 131 } }), po([104, 112], 214, { ln: pie(122), lf: [100, 20], an: { x: 66, y: 131 }, af: { x: 64, y: 131 } })], foco: ['cadera'], est: `<circle cx="100" cy="124" r="7" fill="#1e3a5f" stroke="${C}" stroke-width="1.6"/>`, dur: 2.6 },
  rodillasPecho: { k: [con(ACOSTADO, { ln: [196, 70], lf: [194, 68], an: { x: 80, y: 104 }, af: { x: 78, y: 104 } }), con(ACOSTADO, { h: [86, 123], ln: [222, 86], lf: [220, 84], an: { x: 72, y: 104 }, af: { x: 70, y: 104 } })], foco: ['cadera', 'torso'], est: eq.colch(20, 150), dur: 3.4 },
  piernasPared: { k: quieto(po([122, 125], 270, { ln: [176, 176], lf: [174, 174], an: [70, 110], af: [68, 108] })), foco: ['muslo'], est: colch + eq.pared(132), dur: 4 },
  pies90Pared: { k: [po([90, 126], 270, { ln: [178, 92], lf: [176, 90], an: [70, 110], af: [68, 108] }), po([90, 124], 270, { ln: [176, 90], lf: [174, 88], an: [70, 112], af: [68, 110] })], foco: ['torso'], est: colch + eq.pared(118), dur: 4 },
  figura4: { k: [con(ACOSTADO, { ln: [150, 30], lf: [140, 60], an: { x: 92, y: 106 }, af: { x: 90, y: 106 } }), con(ACOSTADO, { ln: [172, 40], lf: [176, 80], an: { x: 84, y: 104 }, af: { x: 82, y: 104 } })], foco: ['cadera'], est: eq.colch(20, 150), dur: 3.8 },
  figura4Silla: { k: [con(EN_SILLA, { ln: [98, 60], an: [30, 60], af: [26, 56] }), con(EN_SILLA, { t: 134, ln: [98, 60], an: [30, 70], af: [26, 66] })], foco: ['cadera'], est: SILLA, dur: 3.8 },
  brazosCama: { k: [con(ACOSTADO, { ln: [90, 90], lf: [90, 90], an: [200, 200], af: [198, 198] }), con(ACOSTADO, { ln: [90, 90], lf: [90, 90], tl: 1.04, an: [270, 270], af: [268, 268] })], foco: ['torso'], est: colch, dur: 4 },
  descanso: { k: [con(ACOSTADO, { ln: [90, 90], lf: [90, 90], an: [80, 110], af: [78, 108] }), con(ACOSTADO, { h: [86, 124.4], ln: [91, 90], lf: [91, 90], an: [80, 116], af: [78, 114] })], foco: ['torso'], est: colch, dur: 5 },
  respira: { k: [po([100, 120], 180, { ln: [100, -84], lf: [-100, 84], an: [34, 30], af: [-34, -30] }), po([100, 120], 180, { tl: 1.06, ln: [100, -84], lf: [-100, 84], an: [42, 26], af: [-42, -26] })], foco: ['torso'], fr: true, est: eq.colch(40, 160), dur: 5 },
  respiraPie: { k: [con(DE_FRENTE, { an: [36, -46], af: [-36, 46] }), con(DE_FRENTE, { tl: 1.06, an: [40, -46], af: [-40, 46] })], foco: ['torso'], fr: true, dur: 4 },
  respiraRodillas: { k: [con(HINCADO, { an: [20, 20], af: [16, 16] }), con(HINCADO, { t: 188, hd: 14, an: [118, 120], af: [-112, -114] })], foco: ['torso'], est: eq.colch(40, 150), dur: 5 },
  gatoSentado: { k: [con(EN_SILLA, { t: 172, hd: 24, an: [30, 50], af: [26, 46] }), con(EN_SILLA, { t: 160, hd: -40, h: [84, 105], an: [36, 70], af: [32, 66] })], foco: ['torso'], est: SILLA, dur: 3.6 },
  triangulo: { k: [po([100, 90], 180, { ln: pie(126), lf: pie(74), an: [90, 90], af: [-90, -90] }), po([96, 91], 112, { ln: pie(126), lf: pie(74), an: [4, 4], af: [184, 184] })], foco: ['torso', 'muslo'], fr: true, dur: 4 },
  guerrero2: { k: [po([100, 90], 180, { ln: pie(126), lf: pie(74), an: [90, 90], af: [-90, -90] }), po([110, 104], 180, { ln: pie(130), lf: pie(70), an: [90, 90], af: [-90, -90] })], foco: ['muslo', 'cadera'], fr: true, dur: 4 },
  empujePoste: { k: [po([84, 88], 158, { ln: pie(104), lf: pie(64), an: { x: 122, y: 60 }, af: { x: 122, y: 64 } }), po([86, 88], 156, { ln: pie(104), lf: pie(64), an: { x: 122, y: 60 }, af: { x: 122, y: 64 } })], foco: ['torso', 'brazo'], est: poste(127, 20), dur: 1.6 },
};
