// ============================================================================
// AURORA ZERO — Configuração central de conteúdo e balanceamento
// ============================================================================

export const GAME_NAME = 'AURORA ZERO';
export const GAME_SUBTITLE = 'PROTOCOLO SETENTRIÃO';
export const SAVE_KEY = 'aurora-zero-save-v1';
export const ARENA_RADIUS = 72;
export const ENEMY_CAP = 22;

export const COLORS = {
  ice: '#73e8ff',
  iceSoft: '#b7f3ff',
  ember: '#ffad5c',
  emberDeep: '#ff6a3d',
  magenta: '#ff4f9a',
  mint: '#79f7c8',
  ink: '#050d16',
  panel: 'rgba(9, 22, 35, 0.72)',
  enemy: 0xff5a8c,
  enemyHot: 0xff7a3c,
  frost: 0x67e2ff,
};

// ---------------------------------------------------------------------------
// Armas
// ---------------------------------------------------------------------------
export const WEAPONS = {
  vulcan: {
    id: 'vulcan',
    slot: 1,
    order: 1,
    name: 'VULCANO P-9',
    short: 'Vulcano',
    role: 'Fuzil de pulso',
    tagline: 'Cadência que não deixa o inimigo respirar.',
    description:
      'Fuzil de assalto movido a células de brasa comprimida. Equilibrado, confiável e letal em mãos treinadas — a espinha dorsal de qualquer Sentinela.',
    unlockLevel: 1,
    color: '#ff9d52',
    glow: 0xff8a3a,
    damage: 25,
    headMult: 1.5,
    fireRate: 10.5, // tiros por segundo
    auto: true,
    pellets: 1,
    spread: 0.011,
    adsSpread: 0.0035,
    mag: 32,
    reload: 1.5,
    range: 115,
    pierce: 1,
    knockback: 1.8,
    recoil: 0.014,
    zoom: 0.72,
    charge: false,
    sfx: 'vulcan',
    tracer: 0xffb066,
    stats: { dano: 55, cadencia: 88, alcance: 80, controle: 74 },
    masteryName: 'Calibração Vulcano',
    masteryDesc: '+12% de dano e +8% de velocidade de recarga por nível.',
  },
  glacier: {
    id: 'glacier',
    slot: 2,
    order: 2,
    name: 'GLACIÁRIO M-4',
    short: 'Glaciário',
    role: 'Canhão criogênico',
    tagline: 'O frio não perdoa. Ele apenas espera.',
    description:
      'Projetado nos laboratórios do Protocolo para domar o Degelo. Dispara um jato de crioplama que desacelera e congela alvos em segundos. Curto alcance, controle absoluto.',
    unlockLevel: 2,
    color: '#73e8ff',
    glow: 0x5ddcff,
    damage: 7.5,
    headMult: 1.0,
    fireRate: 14, // ticks por segundo
    continuous: true,
    auto: true,
    pellets: 1,
    spread: 0.045,
    adsSpread: 0.028,
    mag: 90,
    reload: 2.0,
    range: 14.5,
    pierce: 1,
    knockback: 0.7,
    recoil: 0.004,
    zoom: 0.8,
    charge: false,
    chillPerHit: 0.058,
    freezeDuration: 2.6,
    sfx: 'cryo',
    tracer: 0x7fe9ff,
    stats: { dano: 34, cadencia: 96, alcance: 28, controle: 92 },
    masteryName: 'Núcleo Glaciário',
    masteryDesc: '+12% de dano e +8% de velocidade de recarga por nível.',
  },
  kraken: {
    id: 'kraken',
    slot: 3,
    order: 3,
    name: 'KRAKEN-12',
    short: 'Kraken',
    role: 'Espingarda de cerco',
    tagline: 'Curta distância. Longa memória.',
    description:
      'Cano duplo robusto forjado em aço de casco. Nove esferas de estilha incandescente por disparo, com recuo capaz de empurrar um Colosso para trás. Recarregue sempre que puder.',
    unlockLevel: 3,
    color: '#ffc266',
    glow: 0xffa23c,
    damage: 13,
    headMult: 1.25,
    fireRate: 1.25,
    auto: false,
    pellets: 9,
    spread: 0.062,
    adsSpread: 0.044,
    mag: 6,
    reload: 1.85,
    range: 44,
    pierce: 1,
    knockback: 6.5,
    recoil: 0.062,
    zoom: 0.84,
    charge: false,
    sfx: 'kraken',
    tracer: 0xffc680,
    stats: { dano: 94, cadencia: 28, alcance: 35, controle: 42 },
    masteryName: 'Munição Kraken',
    masteryDesc: '+12% de dano e +8% de velocidade de recarga por nível.',
  },
  rail: {
    id: 'rail',
    slot: 4,
    order: 4,
    name: 'FISSURA X-1',
    short: 'Fissura',
    role: 'Railgun de perfuração',
    tagline: 'Uma linha. Nenhuma saída.',
    description:
      'Prototype orbital adaptado para uso manual. Segure o disparo para carregar os trilhos e libere um feixe perfurante que atravessa esquadrões inteiros. Mire na cabeça para dano crítico.',
    unlockLevel: 5,
    color: '#a9f7ff',
    glow: 0x7ff2ff,
    damage: 92,
    chargeBonus: 128,
    headMult: 1.65,
    fireRate: 0.95,
    auto: false,
    pellets: 1,
    spread: 0.002,
    adsSpread: 0,
    mag: 5,
    reload: 2.3,
    range: 150,
    pierce: 6,
    knockback: 5,
    recoil: 0.085,
    zoom: 0.5,
    charge: true,
    chargeTime: 0.55,
    sfx: 'rail',
    tracer: 0x9ff6ff,
    stats: { dano: 98, cadencia: 16, alcance: 100, controle: 66 },
    masteryName: 'Bobinas Fissura',
    masteryDesc: '+12% de dano e +8% de velocidade de recarga por nível.',
  },
};

export const WEAPON_ORDER = ['vulcan', 'glacier', 'kraken', 'rail'];

// ---------------------------------------------------------------------------
// Habilidades elementais
// ---------------------------------------------------------------------------
export const ABILITIES = {
  wall: {
    id: 'wall',
    name: 'Muralha Glacial',
    short: 'Muralha',
    key: 'E',
    unlockLevel: 1,
    color: '#7fe9ff',
    icon: 'wall',
    cooldown: 9,
    maxCharges: 2,
    duration: 14,
    hp: 420,
    width: 5.8,
    height: 3.0,
    distance: 3.4,
    description:
      'Ergue uma barreira de cristal à sua frente. Bloqueia investidas e projéteis inimigos, mas não os seus disparos. Possui 2 cargas.',
    tip: 'Use antes de recarregar ou para criar cobertura contra o Titã.',
  },
  nova: {
    id: 'nova',
    name: 'Nova Criogênica',
    short: 'Nova',
    key: 'Q',
    unlockLevel: 2,
    color: '#b8f6ff',
    icon: 'nova',
    cooldown: 18,
    maxCharges: 1,
    radius: 8.5,
    damage: 52,
    freeze: 2.8,
    chill: 1,
    description:
      'Libera uma onda de choque criogênica ao seu redor. Congela todos os inimigos próximos, causa dano e estilhaça alvos já congelados.',
    tip: 'Perfeita para escapar de cercos ou interromper o ataque de um chefe.',
  },
};

export const ABILITY_ORDER = ['wall', 'nova'];

// ---------------------------------------------------------------------------
// Inimigos — O Degelo
// ---------------------------------------------------------------------------
export const ENEMIES = {
  stalker: {
    id: 'stalker',
    name: 'Espectro',
    role: 'Assalto',
    color: '#ff5a8c',
    uiColor: 0xff5a8c,
    hp: 48,
    speed: 4.55,
    radius: 0.52,
    height: 1.85,
    xp: 20,
    crystals: 8,
    score: 100,
    melee: { range: 2.15, damage: 9, windup: 0.34, cooldown: 0.95 },
    description: 'Predador veloz que caça em matilha e ataca corpo a corpo sem hesitar.',
  },
  ranger: {
    id: 'ranger',
    name: 'Tecelão',
    role: 'À distância',
    color: '#ff9d52',
    uiColor: 0xff9d52,
    hp: 66,
    speed: 3.15,
    radius: 0.56,
    height: 2.05,
    xp: 30,
    crystals: 12,
    score: 160,
    ranged: {
      minRange: 8,
      maxRange: 27,
      preferred: 15,
      damage: 13,
      windup: 0.55,
      cooldown: 2.0,
      projectileSpeed: 21,
      radius: 0.24,
    },
    description: 'Mantém distância, circunda a presa e dispara esferas de fogo de fusão.',
  },
  shaman: {
    id: 'shaman',
    name: 'Arauto',
    role: 'Artilharia',
    color: '#ff6a3d',
    uiColor: 0xff6a3d,
    hp: 92,
    speed: 2.75,
    radius: 0.62,
    height: 2.3,
    hover: 0.55,
    xp: 46,
    crystals: 20,
    score: 240,
    mortar: {
      minRange: 9,
      maxRange: 30,
      cooldown: 3.2,
      windup: 1.35,
      radius: 2.9,
      damage: 21,
      count: 2,
      spread: 2.2,
    },
    description: 'Flutua sobre o campo e bombardeia sua posição com meteoros do Degelo.',
  },
  brute: {
    id: 'brute',
    name: 'Colosso',
    role: 'Bruto',
    color: '#f3b7ff',
    uiColor: 0xd58cff,
    hp: 245,
    speed: 1.85,
    radius: 1.05,
    height: 2.95,
    armor: 0.12,
    slowResist: 0.45,
    freezeResist: 0.55,
    xp: 58,
    crystals: 26,
    score: 320,
    slam: { range: 3.8, radius: 4.4, damage: 23, windup: 0.72, cooldown: 2.1 },
    description: 'Montanha de placas fósseis. Lento, resistente ao frio e devastador de perto.',
  },
  boss: {
    id: 'boss',
    name: 'TITÃ DO DEGELO',
    role: 'Chefe',
    color: '#ff4b7d',
    uiColor: 0xff4b7d,
    hp: 1850,
    speed: 1.95,
    radius: 2.05,
    height: 5.8,
    armor: 0.08,
    slowResist: 0.7,
    freezeResist: 0.88,
    xp: 330,
    crystals: 190,
    score: 2500,
    isBoss: true,
    slam: { range: 7.2, radius: 8.4, damage: 30, windup: 0.95, cooldown: 4.6 },
    fan: { cooldown: 3.4, windup: 0.65, count: 7, spread: 0.92, damage: 15, projectileSpeed: 17 },
    summonAt: [0.66, 0.33],
    description: 'A vanguarda do Degelo. Alterna golpes sísmicos, leques de fogo e invocações.',
  },
};

export const ENEMY_CODEX_ORDER = ['stalker', 'ranger', 'shaman', 'brute', 'boss'];

// ---------------------------------------------------------------------------
// Progressão, loja e melhorias
// ---------------------------------------------------------------------------
export const MAX_LEVEL = 30;

export function xpForLevel(level) {
  return 110 + (level - 1) * 85;
}

export function xpProgress(level, xp) {
  const need = xpForLevel(level);
  return { need, pct: Math.max(0, Math.min(1, xp / need)) };
}

/** Aplica XP e retorna o novo nível, XP restante e quantos níveis subiu. */
export function applyXP(level, xp, amount) {
  let newLevel = level;
  let newXP = Math.max(0, xp) + Math.max(0, amount);
  let gained = 0;
  while (newLevel < MAX_LEVEL && newXP >= xpForLevel(newLevel)) {
    newXP -= xpForLevel(newLevel);
    newLevel++;
    gained++;
  }
  if (newLevel >= MAX_LEVEL) newXP = Math.min(newXP, xpForLevel(MAX_LEVEL));
  return { level: newLevel, xp: newXP, gained };
}

const masteryUpgrade = (weaponId, costs) => {
  const w = WEAPONS[weaponId];
  return {
    id: `mastery_${weaponId}`,
    name: w.masteryName,
    category: 'arsenal',
    icon: 'weapon',
    color: w.color,
    desc: w.masteryDesc,
    max: costs.length,
    costs,
    perLevel: 'Dano +12% · Recarga +8%',
    weapon: weaponId,
  };
};

export const UPGRADES = [
  {
    id: 'vitality',
    name: 'Blindagem Vital',
    category: 'traje',
    icon: 'heart',
    color: '#7cf5c7',
    desc: 'Reforça o traje com placas de aerogel. Aumenta a vida máxima.',
    max: 5,
    costs: [110, 200, 320, 470, 650],
    perLevel: '+20 de vida máxima',
  },
  {
    id: 'shield',
    name: 'Escudo Criogênico',
    category: 'traje',
    icon: 'shield',
    color: '#73e8ff',
    desc: 'Campo de deflexão que absorve dano e recarrega após alguns segundos sem levar golpes.',
    max: 4,
    costs: [140, 260, 410, 590],
    perLevel: '+15 de escudo · recarga mais rápida',
  },
  {
    id: 'stamina',
    name: 'Célula de Fôlego',
    category: 'traje',
    icon: 'bolt',
    color: '#ffcf6b',
    desc: 'Reservatório pulmonar ampliado. Corra por mais tempo e deslize com mais impulso.',
    max: 4,
    costs: [100, 190, 310, 460],
    perLevel: '+18 de fôlego · corrida eficiente',
  },
  {
    id: 'mobility',
    name: 'Servos Cinéticos',
    category: 'traje',
    icon: 'move',
    color: '#ffad5c',
    desc: 'Atuadores de perna recalibrados para resposta mais ágil em terreno acidentado.',
    max: 4,
    costs: [130, 250, 400, 580],
    perLevel: '+3,5% de velocidade · salto +2%',
  },
  {
    id: 'wall',
    name: 'Muralha Reforçada',
    category: 'habilidade',
    icon: 'wall',
    color: '#7fe9ff',
    desc: 'Cristais mais densos: a Muralha Glacial dura mais, aguenta mais dano e recarrega antes.',
    max: 3,
    costs: [150, 270, 430],
    perLevel: '+25% resistência · +2s duração · −0,8s recarga',
  },
  {
    id: 'nova',
    name: 'Núcleo da Nova',
    category: 'habilidade',
    icon: 'nova',
    color: '#b8f6ff',
    desc: 'Amplia o raio e o poder da Nova Criogênica e reduz seu tempo de recarga.',
    max: 3,
    costs: [160, 290, 450],
    perLevel: '+0,8m raio · +15% dano · −1,5s recarga',
  },
  masteryUpgrade('vulcan', [160, 290, 460]),
  masteryUpgrade('glacier', [170, 300, 470]),
  masteryUpgrade('kraken', [190, 330, 500]),
  masteryUpgrade('rail', [230, 390, 580]),
];

export const UPGRADE_MAP = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));

export const UPGRADE_CATEGORIES = {
  all: 'Tudo',
  traje: 'Traje',
  arsenal: 'Arsenal',
  habilidade: 'Habilidades',
};

// ---------------------------------------------------------------------------
// Configurações padrão
// ---------------------------------------------------------------------------
export const DEFAULT_SETTINGS = {
  sensitivity: 1,
  fov: 82,
  volume: 0.8,
  music: 0.55,
  sfx: 0.85,
  invertY: false,
  quality: 'alta', // baixa | media | alta
  showFps: false,
  screenShake: true,
};

export const DEFAULT_PROFILE = {
  version: 1,
  callsign: 'SENTINELA-07',
  level: 1,
  xp: 0,
  crystals: 240,
  upgrades: {},
  selectedWeapon: 'vulcan',
  settings: { ...DEFAULT_SETTINGS },
  stats: {
    kills: 0,
    bosses: 0,
    bestWave: 0,
    bestScore: 0,
    matches: 0,
    playtimeSec: 0,
    totalXp: 0,
    totalCrystals: 0,
    wavesCleared: 0,
    headshots: 0,
  },
  unlockedSeen: { glacier: false, kraken: false, rail: false, nova: false },
  tipsSeen: 0,
};

// ---------------------------------------------------------------------------
// Dicas de campo exibidas no menu e no HUD
// ---------------------------------------------------------------------------
export const FIELD_TIPS = [
  'Deslizar (C durante a corrida) reduz sua silhueta e atravessa o gelo mais rápido que correr.',
  'A Muralha Glacial bloqueia projéteis inimigos — mas os seus disparos a atravessam.',
  'O Glaciário congela após cerca de um segundo de jato contínuo. Alvos congelados recebem dano extra da Nova.',
  'Pule e deslize para escapar das áreas marcadas pelos meteoros do Arauto.',
  'Contra o Titã, guarde a Nova Criogênica para interromper o leque de fogo.',
  'Cada abate dentro da janela de combo aumenta seus pontos e seus Cristais.',
  'A cabeça dos inimigos é o ponto fraco. A Fissura X-1 causa dano crítico devastador.',
  'Você pode trocar de arma com as teclas 1–4 ou com a roda do mouse.',
];

export const WAVE_LINES = {
  boss: 'O solo treme. O Titã do Degelo despertou.',
  clear: 'Setor limpo. Reagrupe e respire.',
  start: 'O Degelo avança. Defenda o Reator Aurora.',
  lowHealth: 'Sinais vitais críticos. Procure cobertura.',
  lastEnemy: 'Último contato da onda.',
};

export const QUALITY_PRESETS = {
  baixa: { pixelRatio: 0.75, shadows: false, shadowSize: 1024, snow: 450, particles: 350, segments: 100, mountains: 14 },
  media: { pixelRatio: 1.1, shadows: true, shadowSize: 1024, snow: 900, particles: 700, segments: 140, mountains: 20 },
  alta: { pixelRatio: 1.5, shadows: true, shadowSize: 2048, snow: 1500, particles: 1100, segments: 176, mountains: 26 },
};
