// ===== ECLIPSE: DADOS DO MUNDO, CLASSES, ITENS, MONSTROS E GUILDAS =====
const GAME_TITLE = 'ECLIPSE';
const GAME_SUBTITLE = 'O Despertar dos Mundos';
const SAVE_KEY = 'eclipse_save_v1';

// ---------- CLASSES ----------
const CLASSES = {
  espadachim: {
    id: 'espadachim', name: 'Lâmina do Alvorecer', short: 'Espadachim', role: 'Combatente corpo a corpo',
    color: '#ffb36b', accent: '#ffe4b0', icon: { shape: 'slash', color: '#ffb36b', color2: '#fff4dc' },
    desc: 'Um espadachim veloz que transforma cada golpe em abertura para o próximo. Combos de três cortes, investidas relâmpago e uma postura de contra-ataque devastadora.',
    tags: ['Corpo a corpo', 'Combo de 3 golpes', 'Contra-ataque'],
    hp: 132, mp: 48, atk: 18, def: 10, speed: 6.6, atkCd: .4, range: 2.9, ranged: false, basicName: 'Combo de três cortes',
    startWeapon: 'arma_aprendiz',
    skills: [
      { id: 'corte_celeste', name: 'Corte Celeste', icon: { shape: 'dash', color: '#7fdcff', color2: '#effcff' }, cd: 4.2, mp: 8, mult: 1.9, kind: 'dash_slash', desc: 'Avança cortando todos os inimigos no caminho. Dano e alcance aumentam com o nível.' },
      { id: 'onda_de_aco', name: 'Onda de Aço', icon: { shape: 'wave', color: '#9fe8ff', color2: '#ffffff' }, cd: 6, mp: 10, mult: 1.65, kind: 'wave', desc: 'Lança uma lâmina de vento que atravessa inimigos a até 16 m e os empurra.' },
      { id: 'postura_guardia', name: 'Postura de Guardia', icon: { shape: 'shield', color: '#ffd06e', color2: '#fff8df' }, cd: 10, mp: 9, mult: 2.6, kind: 'counter', desc: 'Por 4 s anula o próximo golpe recebido e responde com um corte em área que atordoa.' },
      { id: 'eclipse_absoluto', name: 'Eclipse Absoluto', icon: { shape: 'storm', color: '#ffcf6a', color2: '#fff7dc' }, cd: 0, mp: 0, mult: .75, kind: 'blade_storm', ult: true, desc: 'DESPERTAR: por 5 s gira cortando todos ao redor, mais rápido e imune a controle.' },
    ]
  },
  arcanista: {
    id: 'arcanista', name: 'Arcanista do Eclipse', short: 'Arcanista', role: 'Dano mágico à distância',
    color: '#8f9bff', accent: '#dfe2ff', icon: { shape: 'fire', color: '#8f9bff', color2: '#f0eaff' },
    desc: 'Canaliza a luz proibida do eclipse em fogo, gelo e meteoros. Frágil, mas capaz de apagar exércitos inteiros antes que se aproximem.',
    tags: ['À distância', 'Elemental', 'Controle de área'],
    hp: 88, mp: 88, atk: 17, def: 6, speed: 5.9, atkCd: .52, range: 12, ranged: true, basicName: 'Orbe arcano',
    startWeapon: 'arma_aprendiz',
    skills: [
      { id: 'orbe_arcano', name: 'Orbe Arcano', icon: { shape: 'fire', color: '#ff7b4d', color2: '#ffe6a8' }, cd: 1.8, mp: 9, mult: 1.7, kind: 'fireball', element: 'fire', desc: 'Bola de fogo que explode em área e queima os inimigos atingidos.' },
      { id: 'prisao_de_gelo', name: 'Prisão de Gelo', icon: { shape: 'ice', color: '#7fe2ff', color2: '#f2fdff' }, cd: 5, mp: 12, mult: 1.4, kind: 'frost', element: 'ice', desc: 'Cristais congelantes explodem no alvo, causando dano e lentidão.' },
      { id: 'salto_estelar', name: 'Salto Estelar', icon: { shape: 'blink', color: '#c39bff', color2: '#f4edff' }, cd: 6, mp: 8, mult: 0, kind: 'blink', desc: 'Teleporta na direção do movimento com breve invulnerabilidade.' },
      { id: 'chuva_de_meteoros', name: 'Chuva de Meteoros', icon: { shape: 'meteor', color: '#ff8d4f', color2: '#fff0bd' }, cd: 0, mp: 0, mult: 1.8, kind: 'meteor', ult: true, element: 'fire', desc: 'DESPERTAR: invoca meteoros flamejantes sobre os inimigos por 4,5 s.' },
    ]
  },
  arqueira: {
    id: 'arqueira', name: 'Arqueira da Lua', short: 'Arqueira', role: 'Precisão e mobilidade',
    color: '#7fe08b', accent: '#e9ffe9', icon: { shape: 'arrow', color: '#7fe08b', color2: '#f4ffe9' },
    desc: 'Rápida, letal e sempre fora de alcance. Flechas carregadas perfuram fileiras inimigas enquanto a arqueira dança entre as sombras.',
    tags: ['À distância', 'Tiro carregado', 'Mobilidade'],
    hp: 100, mp: 56, atk: 16, def: 7, speed: 7.1, atkCd: .34, range: 22, ranged: true, basicName: 'Flecha veloz — segure para carregar',
    startWeapon: 'arma_aprendiz',
    skills: [
      { id: 'tiro_perfurante', name: 'Tiro Perfurante', icon: { shape: 'arrow', color: '#c8ff6e', color2: '#f8ffe8' }, cd: 4.5, mp: 8, mult: 2.3, kind: 'pierce', desc: 'Dispara uma flecha carregada que atravessa até 5 inimigos e os empurra.' },
      { id: 'flecha_tripla', name: 'Flecha Tripla', icon: { shape: 'triple', color: '#9ff07e', color2: '#ffffff' }, cd: 3.5, mp: 9, mult: 1.05, kind: 'triple', desc: 'Três flechas em leque. Cada uma causa dano e reduz a velocidade do alvo.' },
      { id: 'passo_do_vento', name: 'Passo do Vento', icon: { shape: 'wind', color: '#8fe9d0', color2: '#f2fffb' }, cd: 7, mp: 8, mult: 0, kind: 'evade', desc: 'Esquiva veloz na direção do movimento e garante crítico nos próximos ataques.' },
      { id: 'tempestade_de_flechas', name: 'Tempestade de Flechas', icon: { shape: 'storm', color: '#c8ff6e', color2: '#ffffff' }, cd: 0, mp: 0, mult: .8, kind: 'arrow_rain', ult: true, desc: 'DESPERTAR: por 5 s, uma chuva de flechas atinge repetidamente os inimigos ao redor.' },
    ]
  },
  cleriga: {
    id: 'cleriga', name: 'Clériga da Aurora', short: 'Clériga', role: 'Luz, cura e julgamento',
    color: '#ffe28a', accent: '#fffbe8', icon: { shape: 'bless', color: '#ffe28a', color2: '#fffbe8' },
    desc: 'Empunha a luz da aurora contra as trevas. Cura as próprias feridas e pune mortos-vivos com o dobro de dano sagrado.',
    tags: ['Híbrida', 'Cura', '+Dano vs mortos-vivos'],
    hp: 118, mp: 76, atk: 15, def: 10, speed: 6.1, atkCd: .48, range: 3.2, ranged: false, basicName: 'Golpe sagrado',
    startWeapon: 'arma_aprendiz',
    skills: [
      { id: 'lanca_sagrada', name: 'Lança Sagrada', icon: { shape: 'bolt', color: '#ffe07a', color2: '#fffdf0' }, cd: 2.4, mp: 8, mult: 1.55, kind: 'holy_bolt', element: 'holy', desc: 'Projétil radiante que causa dano dobrado a mortos-vivos.' },
      { id: 'luz_curativa', name: 'Luz Curativa', icon: { shape: 'heal', color: '#8ff0a5', color2: '#f2fff5' }, cd: 8, mp: 16, mult: 0, kind: 'heal', desc: 'Restaura 30% do HP máximo e limpa queimaduras e venenos.' },
      { id: 'julgamento', name: 'Julgamento', icon: { shape: 'nova', color: '#ffe98c', color2: '#ffffff' }, cd: 6, mp: 12, mult: 1.8, kind: 'nova', element: 'holy', desc: 'Uma explosão de luz sagrada atinge todos os inimigos ao redor.' },
      { id: 'aurora_divina', name: 'Aurora Divina', icon: { shape: 'dawn', color: '#ffe98c', color2: '#ffffff' }, cd: 0, mp: 0, mult: 1.3, kind: 'judgment', ult: true, element: 'holy', desc: 'DESPERTAR: pilares de luz atingem até 5 inimigos por 4 s e curam você a cada golpe.' },
    ]
  }
};
const CLASS_IDS = Object.keys(CLASSES);
for (const cid of CLASS_IDS) CLASSES[cid].skills.forEach((s, i) => { s.classId = cid; s.index = i; });

// ---------- RAÇAS DE AURÉLIA ----------
const RACES = {
  humano: {
    id: 'humano', name: 'Humano de Aurélia', short: 'Humano', icon: '✦', color: '#f6c66b',
    desc: 'Versáteis e obstinados, os humanos de Aurélia se adaptam a qualquer caminho e aprendem depressa com cada jornada.',
    skins: ['#f3d3b8', '#e6b68c', '#c98e62', '#8a5a3a'], hairs: ['#4a3020', '#7a3d24', '#1b1626', '#c8a56a'],
    mods: { xpPct: .08, hpPct: .03, mpPct: .03 },
    trait: 'Vontade da Aurora: +8% XP, +3% vida e +3% mana.'
  },
  elfo: {
    id: 'elfo', name: 'Elfo do Crepúsculo', short: 'Elfo', icon: '☾', color: '#b896ff',
    desc: 'Ouvidos atentos ao vento e pés leves como folhas. Elfos dançam entre golpes e feitiços com graça sobrenatural.',
    skins: ['#f7e4d5', '#e9cdb8', '#d9b6a0', '#c19a86'], hairs: ['#d9d0e8', '#8a5a36', '#2a2742', '#e8d9a8'],
    ears: true, longHair: true,
    mods: { speedPct: .08, crit: .04, mpPct: .08 },
    trait: 'Sangue do Crepúsculo: +8% velocidade, +4% crítico e +8% mana.'
  },
  anao: {
    id: 'anao', name: 'Anão das Forjas', short: 'Anão', icon: '⛏', color: '#ffb36b',
    desc: 'Baixos em estatura, gigantes em coragem. Forjados no calor das montanhas, resistem onde outros caem.',
    skins: ['#e8c1a4', '#c99574', '#9c6a50'], hairs: ['#8a5a36', '#b0703e', '#2a2030'],
    scale: .88, beard: true,
    mods: { defPct: .15, hpPct: .12, speedPct: -.03, resist: .06 },
    trait: 'Forja Ancestral: +15% defesa, +12% vida, +6% resistência e -3% velocidade.'
  },
  ogro: {
    id: 'ogro', name: 'Ogro de Pedra', short: 'Ogro', icon: '⛰', color: '#8fbe62',
    desc: 'Gigantes de pele grossa e força bruta. Um ogro encara investidas de chefes e continua de pé, pronto para revidar.',
    skins: ['#9ab06e', '#7fa05a', '#8a8f62', '#b7a878'], hairs: ['#2a2030', '#3a2c1a'],
    scale: 1.16, tusk: true, bulk: true,
    mods: { hpPct: .22, atkPct: .08, defPct: .08, resist: .12, speedPct: -.06 },
    trait: 'Pele de Pedra: +22% vida, +8% ataque/defesa, +12% resistência e -6% velocidade.'
  },
  felina: {
    id: 'felina', name: 'Felino de Lua', short: 'Felino', icon: '❂', color: '#ff9ec8',
    desc: 'Ágeis caçadores das colinas e telhados. Seus reflexos felinos tornam cada esquiva uma oportunidade de abate.',
    skins: ['#f1d3b0', '#d9aa7c', '#b98962', '#8a6248'], hairs: ['#e8d7b6', '#3a2c22', '#a8643c', '#6e4a70'],
    scale: .96, catEars: true, tail: true,
    mods: { speedPct: .1, crit: .05, hpPct: -.02 },
    trait: 'Reflexos Felinos: +10% velocidade, +5% crítico e -2% vida.'
  },
  silfide: {
    id: 'silfide', name: 'Sílfide da Aurora', short: 'Sílfide', icon: '✺', color: '#8fe9ff',
    desc: 'Espíritos leves tecidos de luz e orvalho. Frágeis no corpo, mas seu domínio elemental e sua cura são lendários.',
    skins: ['#e8f4ff', '#cfe8f7', '#f5e6ff', '#d8f5ea'], hairs: ['#8fe9ff', '#d8c4ff', '#f6ecd7', '#a8f0c8'],
    scale: .92, ears: true, glow: true,
    mods: { mpPct: .2, skillPct: .1, healPct: .1, hpPct: -.06, speedPct: .05 },
    trait: 'Essência Etérea: +20% mana, +10% dano de habilidade/cura, +5% velocidade e -6% vida.'
  }
};
const RACE_IDS = Object.keys(RACES);

// ---------- MUTAÇÕES E TRANSFORMAÇÕES ----------
const MUTATIONS = {
  lobo: {
    id: 'lobo', name: 'Mutações Lupina', short: 'Lobo', icon: '◐', color: '#b8c6ff',
    desc: 'Pele prateada, presas afiadas e instinto de matilha. A mutação lupina desperta a fera adormecida em seu sangue.',
    item: 'mutacao_lobo', essence: 'essencia_lobo',
    mods: { atkPct: .1, speedPct: .12, crit: .04 },
    trait: 'Instinto de Matilha: +10% ataque, +12% velocidade e +4% crítico.',
    skill: { id: 'uivo_lunar', name: 'Uivo Lunar', icon: { shape: 'claw', color: '#b8c6ff', color2: '#f4f7ff' }, cd: 6, mult: 2.15, desc: 'Avança em um bote feroz, dilacerando inimigos no caminho e reduzindo a velocidade deles.' },
    transform: { id: 'lobo_selvagem', name: 'Fera Lunar', color: '#9fc4ff', dur: 12, cd: 28, mods: { atkPct: .26, speedPct: .28, crit: .16 }, desc: 'Assume a forma de uma fera lunar: +26% ataque, +28% velocidade e +16% crítico por 12 s.' }
  },
  dragao: {
    id: 'dragao', name: 'Mutações Dracônica', short: 'Dragão', icon: '◑', color: '#ff8a54',
    desc: 'Escamas rubras, chifres e uma centelha de fogo ancestral. A mutação dracônica transforma o corpo em uma fornalha viva.',
    item: 'mutacao_dragao', essence: 'essencia_dragao',
    mods: { atkPct: .14, defPct: .12, hpPct: .12 },
    trait: 'Sangue de Dragão: +14% ataque, +12% defesa e +12% vida.',
    skill: { id: 'sopro_draconico', name: 'Sopro Dracônico', icon: { shape: 'breath', color: '#ff8a54', color2: '#fff0bd' }, cd: 7, mult: 1.9, desc: 'Cospe uma rajada de fogo em leque que incendeia e empurra os inimigos à frente.' },
    transform: { id: 'dragao_escarlate', name: 'Dragão Escarlate', color: '#ff7a45', dur: 12, cd: 30, mods: { atkPct: .28, defPct: .25, hpPct: .2 }, desc: 'Reveste-se de escamas dracônicas: +28% ataque, +25% defesa e +20% vida por 12 s.' }
  },
  fenix: {
    id: 'fenix', name: 'Mutações de Fênix', short: 'Fênix', icon: '✹', color: '#ffcf6a',
    desc: 'Asas de brasa e penas que renascem das cinzas. A mutação da fênix cura feridas enquanto queima os inimigos.',
    item: 'mutacao_fenix', essence: 'essencia_fenix',
    mods: { healPct: .15, mpPct: .12, atkPct: .06 },
    trait: 'Ciclo da Fênix: +15% cura, +12% mana e +6% ataque.',
    skill: { id: 'chama_renovadora', name: 'Chama Renovadora', icon: { shape: 'phoenix', color: '#ffcf6a', color2: '#fff3d0' }, cd: 7, mult: 1.6, desc: 'Explode em chamas sagradas ao redor, ferindo inimigos e curando suas próprias feridas.' },
    transform: { id: 'fenix_radiante', name: 'Fênix Radiante', color: '#ffe08a', dur: 12, cd: 28, mods: { atkPct: .18, healPct: .35, speedPct: .15 }, desc: 'Renova-se em luz: +18% ataque, +35% cura e +15% velocidade por 12 s.' }
  }
};
const MUTATION_IDS = Object.keys(MUTATIONS);
const TRANSFORMATIONS = {};
for (const m of Object.values(MUTATIONS)) TRANSFORMATIONS[m.id] = m.transform;

// ---------- ITENS ----------
const ITEMS = {};
function defItem(id, o) { o.id = id; ITEMS[id] = o; return o; }
const MATS = [
  ['slime_gel', 'Gel de Slime', '●', '#6fdd8e', 4], ['wolf_pelt', 'Pele de Lobo', '◒', '#a9947d', 6],
  ['presa_goblin', 'Presa de Goblin', '◀', '#8fbe62', 6], ['seda_sombria', 'Seda Sombria', '≋', '#9b8fce', 8],
  ['osso_antigo', 'Osso Antigo', '✧', '#e5e1d2', 7], ['nucleo_de_pedra', 'Núcleo de Pedra', '⬢', '#c69a6a', 12],
  ['cristal_gelido', 'Cristal Gélido', '❄', '#a9e8ff', 14], ['ferrao_igneo', 'Ferrão Ígneo', '☠', '#d9b45c', 11],
  ['brasa_cultista', 'Brasa de Cultista', '✹', '#ff9b5c', 13], ['escama_dragao', 'Escama de Dragão', '⬟', '#ff8a54', 26],
  ['poeira_estelar', 'Poeira Estelar', '✦', '#c3b6ff', 20], ['reliquia_astral', 'Relíquia Astral', '☼', '#ffe08a', 55],
  ['couro_bruto', 'Couro Selvagem', '◒', '#b08a68', 7], ['pena_tempestade', 'Pena da Tempestade', '≋', '#bfe6ff', 12],
  ['essencia_espectral', 'Essência Espectral', '✦', '#b9a6ff', 15], ['chave_tesouro', 'Chave de Tesouro', '⚿', '#ffe08a', 45],
  ['erva_lunar', 'Erva Lunar', '☘', '#8fe0a8', 9], ['erva_solar', 'Erva Solar', '✿', '#ffd27a', 11],
  ['flor_eclipse', 'Flor do Eclipse', '✺', '#c3b6ff', 18],
];
for (const [id, name, icon, color, price] of MATS) defItem(id, { name, type: 'material', icon, color, price, stack: true, desc: 'Material de artesanato e trocas.' });

const RARITIES = {
  common: { name: 'Comum', color: '#d8deec' },
  uncommon: { name: 'Incomum', color: '#8fe0a8' },
  rare: { name: 'Raro', color: '#8fd4ff' },
  epic: { name: 'Épico', color: '#c3a6ff' },
  legendary: { name: 'Lendário', color: '#ffcf6a' },
};
function rarityName(it) { return (RARITIES[it?.rarity || 'common'] || RARITIES.common).name; }
function rarityColor(it) { return (RARITIES[it?.rarity || 'common'] || RARITIES.common).color; }

defItem('pocao_vida', { name: 'Poção de Vida', type: 'consumable', icon: '✚', color: '#ff6f7d', price: 16, stack: true, use: { hp: 80 }, desc: 'Restaura 80 de HP.' });
defItem('pocao_mana', { name: 'Poção de Mana', type: 'consumable', icon: '◈', color: '#6ab8ff', price: 16, stack: true, use: { mp: 60 }, desc: 'Restaura 60 de MP.' });
defItem('elixir', { name: 'Elixir do Eclipse', type: 'consumable', icon: '✺', color: '#ffd27a', price: 65, stack: true, reqLevel: 5, use: { hp: 9999, mp: 9999, cleanse: true }, desc: 'Restaura todo o HP/MP e remove efeitos negativos.' });
defItem('pocao_maior', { name: 'Poção de Vida Maior', type: 'consumable', icon: '✚', color: '#ff465c', price: 42, stack: true, reqLevel: 4, use: { hp: 220 }, desc: 'Restaura 220 de HP.' });

const WEAPON_NAMES = {
  arma_aprendiz: { espadachim: 'Espada de Aprendiz', arcanista: 'Cajado de Aprendiz', arqueira: 'Arco de Aprendiz', cleriga: 'Cetro de Aprendiz' },
  arma_ferro: { espadachim: 'Lâmina de Ferro Estelar', arcanista: 'Cajado de Ferro Estelar', arqueira: 'Arco de Ferro Estelar', cleriga: 'Cetro de Ferro Estelar' },
  arma_cristal: { espadachim: 'Espada de Cristal', arcanista: 'Cajado de Cristal', arqueira: 'Arco de Cristal', cleriga: 'Cetro de Cristal' },
  arma_eclipse: { espadachim: 'Lâmina do Eclipse', arcanista: 'Cajado do Eclipse', arqueira: 'Arco do Eclipse', cleriga: 'Cetro do Eclipse' },
};
defItem('arma_aprendiz', { name: 'Arma de Aprendiz', type: 'weapon', slot: 'weapon', icon: '⚔', color: '#c9b18b', price: 0, rarity: 'common', stats: { atk: 4 }, desc: 'Sua primeira arma. Simples, mas confiável.' });
defItem('arma_ferro', { name: 'Arma de Ferro Estelar', type: 'weapon', slot: 'weapon', icon: '⚔', color: '#b8c6d8', price: 120, reqLevel: 3, shop: true, rarity: 'uncommon', stats: { atk: 11, hp: 8 }, desc: 'Forjada com ferro caído das estrelas.' });
defItem('arma_cristal', { name: 'Arma de Cristal', type: 'weapon', slot: 'weapon', icon: '⚔', color: '#9fe8ff', price: 340, reqLevel: 8, shop: true, rarity: 'rare', stats: { atk: 21, crit: .04 }, desc: 'O cristal canta quando encontra um inimigo.' });
defItem('arma_eclipse', { name: 'Arma do Eclipse', type: 'weapon', slot: 'weapon', icon: '⚔', color: '#c3a6ff', price: 760, reqLevel: 13, shop: true, rarity: 'legendary', stats: { atk: 37, crit: .06, atkPct: .06, skillPct: .08 }, desc: 'Uma arma lendária forjada durante o último eclipse.' });
defItem('armadura_viagem', { name: 'Roupas de Viagem', type: 'armor', slot: 'armor', icon: '⛨', color: '#9a8d75', price: 30, rarity: 'common', stats: { def: 3, hp: 12 }, desc: 'Proteção leve para quem segue estradas.' });
defItem('armadura_ferro', { name: 'Armadura de Ferro', type: 'armor', slot: 'armor', icon: '⛨', color: '#9aa9b8', price: 180, reqLevel: 4, shop: true, rarity: 'uncommon', stats: { def: 8, hp: 30 }, desc: 'Placas resistentes, quentes sob o sol.' });
defItem('armadura_cristal', { name: 'Armadura de Cristal', type: 'armor', slot: 'armor', icon: '⛨', color: '#8fd9ff', price: 420, reqLevel: 9, shop: true, rarity: 'rare', stats: { def: 15, hp: 62, mp: 22 }, desc: 'Cristais vivos absorvem parte da dor.' });
defItem('anel_lunar', { name: 'Anel Lunar', type: 'ring', slot: 'ring', icon: '○', color: '#c3b6ff', price: 200, reqLevel: 5, shop: true, rarity: 'rare', stats: { crit: .06, mp: 22 }, desc: 'Um anel frio que pulsa com a lua.' });
defItem('anel_igneo', { name: 'Anel Ígneo', type: 'ring', slot: 'ring', icon: '○', color: '#ff9b6a', price: 240, reqLevel: 7, shop: true, rarity: 'rare', stats: { atk: 6, def: 3 }, desc: 'A brasa nunca se apaga.' });
defItem('anel_tempestade', { name: 'Anel da Tempestade', type: 'ring', slot: 'ring', icon: '○', color: '#9fd8ff', price: 500, reqLevel: 12, rarity: 'epic', stats: { atk: 10, crit: .07, speed: .35 }, desc: 'Forjado com penas da tempestade e essência espectral. Pulsa como um trovão distante.' });
defItem('lamina_goblin', { name: 'Lâmina do Chefe Goblin', type: 'weapon', slot: 'weapon', icon: '⚔', color: '#8fe0a8', price: 320, reqLevel: 6, rarity: 'rare', stats: { atk: 16, crit: .03, speed: .15 }, desc: 'Uma lâmina dentada tomada do chefe goblin. Rápida e cruel.' });
defItem('coroa_goblin', { name: 'Coroa de Ossos Goblins', type: 'ring', slot: 'ring', icon: '♛', color: '#b8e08a', price: 280, reqLevel: 6, rarity: 'rare', stats: { hp: 34, def: 4, crit: .02 }, desc: 'O troféu do acampamento goblin. Ainda cheira a fumaça.' });
defItem('amuleto_anciao', { name: 'Amuleto do Dragão Ancião', type: 'ring', slot: 'ring', icon: '⬟', color: '#ffcf6a', price: 900, reqLevel: 16, rarity: 'legendary', stats: { atk: 14, hp: 80, crit: .08, skillPct: .12 }, desc: 'Escamas fundidas no coração de um dragão que viu o primeiro eclipse.' });
defItem('reliquia_astral', { name: 'Relíquia Astral', type: 'ring', slot: 'ring', icon: '☼', color: '#ffe08a', price: 380, guild: 'astral', reqRep: 30, rarity: 'epic', stats: { hp: 40, mp: 40, skillPct: .1, healPct: .1 }, desc: 'Exclusiva da Ordem Astral. +10% dano de habilidades e cura.' });
defItem('martelo_ferro', { name: 'Martelo da Irmandade', type: 'weapon', slot: 'weapon', icon: '⚒', color: '#ffb36b', price: 380, guild: 'ferro', reqRep: 30, rarity: 'epic', stats: { atk: 18, hp: 30, atkPct: .08 }, desc: 'Exclusivo da Irmandade do Ferro. Um símbolo de força.' });
defItem('manto_veu', { name: 'Manto do Véu', type: 'armor', slot: 'armor', icon: '☾', color: '#c39bff', price: 380, guild: 'veu', reqRep: 30, rarity: 'epic', stats: { def: 9, hp: 24, crit: .08, speed: .25 }, desc: 'Exclusivo do Clã do Véu. Tecido com sombras.' });

const SHOP_GOODS = ['pocao_vida', 'pocao_maior', 'pocao_mana', 'elixir', 'arma_ferro', 'arma_cristal', 'arma_eclipse', 'armadura_viagem', 'armadura_ferro', 'armadura_cristal', 'anel_lunar', 'anel_igneo'];
const GUILD_GOODS = { astral: 'reliquia_astral', ferro: 'martelo_ferro', veu: 'manto_veu' };
const RECIPES = [
  { id: 'r_armadura', out: 'armadura_ferro', name: 'Forjar Armadura de Ferro', mats: { nucleo_de_pedra: 2, wolf_pelt: 2 }, gold: 45 },
  { id: 'r_arma', out: 'arma_ferro', name: 'Forjar Arma de Ferro Estelar', mats: { nucleo_de_pedra: 3, presa_goblin: 2 }, gold: 55 },
  { id: 'r_pocao', out: 'pocao_vida', qty: 2, name: 'Preparar 2 Poções de Vida', mats: { slime_gel: 2, cristal_gelido: 1 }, gold: 0 },
  { id: 'r_elixir', out: 'elixir', name: 'Destilar Elixir do Eclipse', mats: { brasa_cultista: 1, cristal_gelido: 2, poeira_estelar: 1 }, gold: 25 },
  { id: 'r_chave', out: 'chave_tesouro', name: 'Forjar Chave de Tesouro', mats: { osso_antigo: 2, presa_goblin: 2 }, gold: 20 },
  { id: 'r_anel_tempestade', out: 'anel_tempestade', name: 'Forjar Anel da Tempestade', mats: { pena_tempestade: 3, essencia_espectral: 2, cristal_gelido: 2 }, gold: 120 },
];

// ---------- GUILDAS ----------
const GUILDS = {
  astral: { id: 'astral', name: 'Ordem Astral', short: 'Astral', color: '#8fd4ff', icon: '☼', motto: 'A luz que resta deve ser guardada.', desc: 'Magos e clérigos que estudam o eclipse para impedir que as estrelas se apaguem.', perk: '+10% XP e +8% dano de habilidades.', guildhall: 'lumen' },
  ferro: { id: 'ferro', name: 'Irmandade do Ferro', short: 'Ferro', color: '#ffb36b', icon: '⚔', motto: 'Nenhuma muralha cai enquanto houver um irmão de pé.', desc: 'Guerreiros e ferreiros que protegem as vilas com aço e suor.', perk: '+10% dano físico e +10% defesa.', guildhall: 'ember' },
  veu: { id: 'veu', name: 'Clã do Véu', short: 'Véu', color: '#c39bff', icon: '☾', motto: 'O que não é visto não pode ser detido.', desc: 'Exploradores e caçadores que caminham entre as sombras da Floresta dos Sussurros.', perk: '+8% crítico e +10% velocidade de movimento.', guildhall: 'sylva' },
};
const GUILD_IDS = Object.keys(GUILDS);

// ---------- MONTARIAS ----------
const MOUNTS = {
  corcel: { id: 'corcel', name: 'Corcel da Aurora', model: 'horse', kind: 'horse', flying: false, price: 90, speed: 1.55, desc: 'Um cavalo leal criado nos campos de Aurélia. Rápido e resistente.', color: '#e7d4b0' },
  cavalo: { id: 'cavalo', name: 'Cavalo de Guerra', model: 'horse_war', kind: 'horse', flying: false, price: 180, speed: 1.7, desc: 'Um cavalo de guerra treinado em Brasa, com manta reforçada e passada firme.', color: '#a87a52' },
  lobo: { id: 'lobo', name: 'Lobo do Crepúsculo', model: 'wolf_mount', kind: 'beast', flying: false, price: 260, speed: 1.8, desc: 'Um lobo gigante da floresta que aceitou sua liderança.', color: '#6e7c95' },
  dragao: { id: 'dragao', name: 'Dragão de Cristal Voador', model: 'drake', kind: 'dragon', flying: true, maxAltitude: 16, price: 560, speed: 1.95, desc: 'Um jovem dragão de cristal que corta os céus. Segure Espaço para subir, C ou Shift para descer e Q para cuspir fogo.', color: '#9fe8ff' },
};
const MOUNT_LIST = Object.keys(MOUNTS);

// ---------- REGIÕES E MUNDO ----------
const WORLD_RADIUS = 470;
const REGIONS = {
  aurora: { id: 'aurora', name: 'Vale da Aurora', sub: 'Onde o sol nasce primeiro', center: [0, 80], r: 195, level: [1, 4], monsters: ['slime', 'wolf', 'goblin', 'bandido'], colors: ['#6fae52', '#9acb6d', '#4d7c49', '#d9c98a'], tree: 'sakura', trees: .20, rocks: .05, fog: '#c8e6ef', desc: 'Campos dourados, cerejeiras e a vila de Lumen sob a bênção da aurora.' },
  sussurro: { id: 'sussurro', name: 'Floresta dos Sussurros', sub: 'As folhas guardam segredos', center: [-235, -70], r: 180, level: [4, 8], monsters: ['wolf', 'goblin', 'spider', 'skeleton', 'bat', 'bandido'], colors: ['#2f5f4d', '#4f8263', '#243f47', '#8b9a72'], tree: 'pine', trees: .55, rocks: .08, fog: '#a8cdbb', desc: 'Uma floresta antiga onde cada tronco parece observar seus passos.' },
  cristal: { id: 'cristal', name: 'Pico de Cristal', sub: 'O frio guarda gigantes', center: [205, -135], r: 170, level: [8, 12], monsters: ['golem', 'ice_wisp', 'skeleton', 'wolf', 'espectro_gelo', 'bat'], colors: ['#8db4d9', '#cfe5f5', '#5f7eab', '#e9f4ff'], tree: 'frost', trees: .22, rocks: .14, fog: '#d5e8f5', desc: 'Planícies geladas sob montanhas colossais, onde cristais cantam ao vento.' },
  cinzas: { id: 'cinzas', name: 'Terras de Cinza', sub: 'O magma ainda respira', center: [150, 260], r: 175, level: [12, 16], monsters: ['scorpion', 'cultist', 'golem', 'dragon_whelp', 'golem_obsidiana'], colors: ['#8a5a3c', '#b47a4c', '#5b3a32', '#e0a56b'], tree: 'dead', trees: .07, rocks: .2, fog: '#e0b18d', desc: 'Dunas cinzentas e rios de lava sob um céu cor de ferrugem.' },
};
const VILLAGES = {
  lumen: { id: 'lumen', name: 'Vila Lumen', region: 'aurora', pos: [34, 92], guild: 'astral', shrine: [34, 110], roof: '#c95d4b', wall: '#eee2c8', trim: '#6e4a2f', plaza: '#c3b494', desc: 'A vila das cerejeiras e do santuário da aurora.' },
  sylva: { id: 'sylva', name: 'Vila Sylva', region: 'sussurro', pos: [-222, -32], guild: 'veu', shrine: [-222, -14], roof: '#3f7c62', wall: '#ddd3b3', trim: '#5b3f2c', plaza: '#9d9578', desc: 'Casas suspensas entre árvores antigas.' },
  glacier: { id: 'glacier', name: 'Vila Glacial', region: 'cristal', pos: [202, -92], guild: 'astral', shrine: [202, -74], roof: '#4d6d92', wall: '#e8ebf1', trim: '#3e4d68', plaza: '#c2cfdd', desc: 'Telhados nevados ao redor de uma chama eterna.' },
  ember: { id: 'ember', name: 'Vila Brasa', region: 'cinzas', pos: [126, 228], guild: 'ferro', shrine: [126, 246], roof: '#a54a35', wall: '#d9b68a', trim: '#5c3322', plaza: '#b48a62', desc: 'Ferraria e vidro vulcânico sob o céu alaranjado.' },
};
const POIS = {
  clareira: { id: 'clareira', name: 'Clareira Lunar', icon: '☾', pos: [-158, -112], r: 18, boss: 'lobo_alfa', level: 7, desc: 'Uma clareira banhada por luar onde um lobo colossal domina a matilha.' },
  ruinas: { id: 'ruinas', name: 'Ruínas do Eclipse', icon: '✧', pos: [32, -168], r: 20, boss: 'rei_espectro', level: 10, desc: 'Arcos quebrados e estátuas sem rosto cercam um altar que ainda murmura.' },
  altar: { id: 'altar', name: 'Altar de Cristal', icon: '❄', pos: [214, -206], r: 17, boss: 'guardiao_cristal', level: 12, desc: 'Um gigante de cristal dorme sob o altar, esperando quem ouse tocar a luz.' },
  caldeira: { id: 'caldeira', name: 'Caldeira de Cinzas', icon: '✹', pos: [190, 292], r: 19, boss: 'dragao_cinza', level: 16, desc: 'O chão racha e exala fumaça. Um dragão antigo guarda o coração do vulcão.' },
  covil: { id: 'covil', name: 'Covil da Tecelã', icon: '✺', pos: [-262, -166], r: 18, boss: 'rainha_aranha', level: 10, desc: 'Fios prateados cobrem as árvores retorcidas. Aracne tece armadilhas para os incautos.' },
  penhasco: { id: 'penhasco', name: 'Ninho da Tempestade', icon: '≋', pos: [126, -198], r: 18, boss: 'wyvern', level: 13, desc: 'Ventos uivam entre pináculos de gelo. Zephyros, a tempestade alada, guarda seu ninho.' },
  acampamento: { id: 'acampamento', name: 'Acampamento Goblin', icon: '⚑', pos: [-66, 26], r: 16, boss: 'goblin_chefe', level: 6, desc: 'Fogueiras, totens e gritos. O Chefe Goblin comanda a horda que desce sobre o vale.' },
  ninho_anciao: { id: 'ninho_anciao', name: 'Ninho do Dragão Ancião', icon: '⬟', pos: [298, 302], r: 20, boss: 'dragao_anciao', level: 18, desc: 'Ossos de gigantes cobrem a cratera. Um dragão que viu o primeiro eclipse ainda respira aqui.' },
};
const POI_COLORS = { dragao_cinza: '#ff8a4f', guardiao_cristal: '#8fe9ff', rainha_aranha: '#b08cff', wyvern: '#9fd8ff', lobo_alfa: '#c3b6ff', rei_espectro: '#c3b6ff', goblin_chefe: '#8fe0a8', dragao_anciao: '#ffcf6a' };
function poiColor(p) { return POI_COLORS[p.boss] || '#c3b6ff'; }
const POI_IDS = Object.keys(POIS);

// ---------- MONSTROS ----------
const MONSTERS = {
  slime: { key: 'slime', name: 'Slime Cristalino', model: 'slime', hp: 34, dmg: 6, speed: 2.7, range: 1.8, aggro: 11, atkCd: 1.5, xp: 12, gold: [2, 4], scale: .9, loot: [['slime_gel', .8, 1, 2]], color: '#58c97d' },
  wolf: { key: 'wolf', name: 'Lobo Faminto', model: 'wolf', hp: 48, dmg: 8, speed: 4.6, range: 2, aggro: 14, atkCd: 1.15, xp: 18, gold: [3, 6], scale: .95, loot: [['wolf_pelt', .65, 1, 1]], call: 'wolf', callChance: .25, fleeAt: .18, color: '#7b6a5a' },
  goblin: { key: 'goblin', name: 'Goblin Batedor', model: 'goblin', hp: 58, dmg: 9, speed: 3.6, range: 2.1, aggro: 13, atkCd: 1.25, xp: 22, gold: [4, 8], scale: .95, loot: [['presa_goblin', .7, 1, 1]], call: 'goblin', callChance: .3, color: '#7bab58' },
  spider: { key: 'spider', name: 'Aranha Sombria', model: 'spider', hp: 54, dmg: 9, speed: 5, range: 1.9, aggro: 13, atkCd: 1.05, xp: 24, gold: [4, 7], scale: .95, loot: [['seda_sombria', .7, 1, 1]], poison: true, color: '#584684' },
  skeleton: { key: 'skeleton', name: 'Esqueleto Errante', model: 'skeleton', hp: 68, dmg: 11, speed: 3.4, range: 2.2, aggro: 13, atkCd: 1.35, xp: 28, gold: [5, 9], scale: 1, loot: [['osso_antigo', .75, 1, 2]], undead: true, color: '#e9e5d6' },
  golem: { key: 'golem', name: 'Golem de Pedra', model: 'golem', hp: 150, dmg: 15, speed: 2.2, range: 2.8, aggro: 12, atkCd: 2, xp: 55, gold: [10, 18], scale: 1.3, loot: [['nucleo_de_pedra', .8, 1, 1], ['cristal_gelido', .2, 1, 1]], heavy: true, color: '#8b8f9c' },
  ice_wisp: { key: 'ice_wisp', name: 'Fada de Gelo', model: 'wisp', hp: 70, dmg: 12, speed: 3, range: 11, aggro: 16, atkCd: 2, xp: 45, gold: [8, 14], scale: 1, loot: [['cristal_gelido', .8, 1, 2]], floats: true, keepDist: 8, projectile: 'ice', element: 'ice', color: '#a9e8ff' },
  scorpion: { key: 'scorpion', name: 'Escorpião de Cinzas', model: 'scorpion', hp: 95, dmg: 14, speed: 4, range: 2.2, aggro: 13, atkCd: 1.3, xp: 48, gold: [8, 14], scale: 1.05, loot: [['ferrao_igneo', .65, 1, 1]], poison: true, color: '#b98a4a' },
  cultist: { key: 'cultist', name: 'Cultista da Chama', model: 'cultist', hp: 88, dmg: 14, speed: 3.5, range: 11, aggro: 16, atkCd: 2, xp: 55, gold: [10, 16], scale: 1.05, loot: [['brasa_cultista', .7, 1, 1], ['poeira_estelar', .1, 1, 1]], keepDist: 8, projectile: 'fire', element: 'fire', humanoid: true, color: '#7a3346' },
  dragon_whelp: { key: 'dragon_whelp', name: 'Dragãozinho de Cinzas', model: 'dragon', hp: 130, dmg: 17, speed: 4.2, range: 2.6, aggro: 15, atkCd: 1.6, xp: 75, gold: [14, 24], scale: 1.1, loot: [['escama_dragao', .5, 1, 1], ['brasa_cultista', .3, 1, 1]], heavy: true, color: '#c9643d' },
  bat: { key: 'bat', name: 'Morcego Sombrio', model: 'bat', hp: 44, dmg: 8, speed: 5.4, range: 1.9, aggro: 13, atkCd: .95, xp: 24, gold: [3, 7], scale: .95, loot: [['couro_bruto', .35, 1, 1], ['pena_tempestade', .35, 1, 1]], floats: true, floatHeight: 1.9, color: '#6e5a9e' },
  bandido: { key: 'bandido', name: 'Saqueador das Estradas', model: 'bandit', hp: 84, dmg: 12, speed: 4.3, range: 2.1, aggro: 14, atkCd: 1.25, xp: 40, gold: [10, 20], scale: 1, loot: [['couro_bruto', .7, 1, 2], ['chave_tesouro', .1, 1, 1]], humanoid: true, color: '#5a4636' },
  espectro_gelo: { key: 'espectro_gelo', name: 'Espectro Gélido', model: 'specter', hp: 92, dmg: 14, speed: 3.1, range: 11, aggro: 16, atkCd: 1.9, xp: 58, gold: [9, 16], scale: 1.05, loot: [['essencia_espectral', .4, 1, 1], ['cristal_gelido', .75, 1, 2]], floats: true, floatHeight: 1.4, keepDist: 8, projectile: 'ice', element: 'ice', color: '#bfe6ff' },
  golem_obsidiana: { key: 'golem_obsidiana', name: 'Golem de Obsidiana', model: 'obsidian', hp: 195, dmg: 19, speed: 2.4, range: 2.9, aggro: 13, atkCd: 1.9, xp: 76, gold: [14, 25], scale: 1.35, loot: [['nucleo_de_pedra', .75, 1, 2], ['brasa_cultista', .5, 1, 2]], heavy: true, color: '#3d3548' },
};
const BOSSES = {
  lobo_alfa: { key: 'lobo_alfa', name: 'Fenrir, o Alfa da Névoa', model: 'wolf', boss: true, hp: 520, dmg: 18, speed: 5, range: 2.6, aggro: 26, atkCd: 1.4, xp: 280, gold: [90, 120], scale: 1.9, loot: [['wolf_pelt', 1, 2, 3], ['poeira_estelar', .5, 1, 1]], patterns: ['charge', 'howl'], color: '#4f5f78', level: 7 },
  rei_espectro: { key: 'rei_espectro', name: 'Mordred, o Rei Esqueleto', model: 'skeleton', boss: true, hp: 760, dmg: 22, speed: 3.6, range: 12, aggro: 28, atkCd: 1.8, xp: 520, gold: [140, 190], scale: 1.9, loot: [['osso_antigo', 1, 2, 3], ['poeira_estelar', .7, 1, 2]], undead: true, floats: true, keepDist: 9, projectile: 'wraith', patterns: ['fan', 'teleport', 'summon'], summonType: 'skeleton', color: '#d8d2c2', level: 10 },
  guardiao_cristal: { key: 'guardiao_cristal', name: 'Aurelion, Guardião de Cristal', model: 'golem', boss: true, hp: 980, dmg: 26, speed: 2.8, range: 3.2, aggro: 28, atkCd: 1.9, xp: 760, gold: [200, 260], scale: 2.2, loot: [['cristal_gelido', 1, 2, 3], ['nucleo_de_pedra', 1, 1, 2]], heavy: true, patterns: ['slam', 'breath', 'summon'], summonType: 'ice_wisp', color: '#9fe8ff', level: 12 },
  dragao_cinza: { key: 'dragao_cinza', name: 'Vermithor, o Dragão de Cinzas', model: 'dragon', boss: true, hp: 1450, dmg: 32, speed: 4, range: 3.4, aggro: 30, atkCd: 1.8, xp: 1300, gold: [320, 420], scale: 2.3, loot: [['escama_dragao', 1, 2, 3], ['brasa_cultista', 1, 2, 2]], heavy: true, patterns: ['slam', 'breath', 'charge'], element: 'fire', color: '#b4472f', level: 16 },
  rainha_aranha: { key: 'rainha_aranha', name: 'Aracne, a Tecelã Sombria', model: 'spider_queen', boss: true, hp: 900, dmg: 23, speed: 4.4, range: 3.2, aggro: 28, atkCd: 1.5, xp: 660, gold: [170, 230], scale: 1.9, loot: [['seda_sombria', 1, 2, 3], ['essencia_espectral', .7, 1, 2], ['chave_tesouro', .35, 1, 1]], poison: true, patterns: ['web', 'summon', 'teleport'], summonType: 'spider', color: '#8a64c8', level: 10 },
  wyvern: { key: 'wyvern', name: 'Zephyros, a Tempestade Alada', model: 'wyvern', boss: true, hp: 1050, dmg: 25, speed: 5, range: 11, aggro: 30, atkCd: 1.7, xp: 820, gold: [210, 280], scale: 1.85, loot: [['pena_tempestade', 1, 2, 3], ['cristal_gelido', .8, 1, 3], ['chave_tesouro', .35, 1, 1]], floats: true, floatHeight: 2.8, keepDist: 8, projectile: 'ice', element: 'ice', patterns: ['fan', 'cyclone', 'charge'], color: '#9fd8ff', level: 13 },
  goblin_chefe: { key: 'goblin_chefe', name: 'Grubnak, o Chefe Goblin', model: 'goblin', boss: true, hp: 640, dmg: 20, speed: 4.4, range: 2.6, aggro: 28, atkCd: 1.3, xp: 380, gold: [120, 160], scale: 1.65, loot: [['presa_goblin', 1, 2, 3], ['couro_bruto', .8, 1, 2], ['lamina_goblin', .35, 1, 1], ['coroa_goblin', .3, 1, 1]], patterns: ['charge', 'summon', 'slam'], summonType: 'goblin', color: '#7bab58', level: 6 },
  dragao_anciao: { key: 'dragao_anciao', name: 'Eldrakor, o Dragão Ancião', model: 'dragon', boss: true, hp: 1900, dmg: 38, speed: 4.3, range: 3.6, aggro: 32, atkCd: 1.7, xp: 1900, gold: [440, 600], scale: 2.6, loot: [['escama_dragao', 1, 3, 4], ['brasa_cultista', 1, 2, 3], ['amuleto_anciao', .28, 1, 1]], heavy: true, patterns: ['slam', 'breath', 'charge', 'summon'], summonType: 'dragon_whelp', element: 'fire', color: '#ffcf6a', level: 18 },
};
function getMobDef(key) { return MONSTERS[key] || BOSSES[key]; }

// ---------- MISSÕES ----------
const QUEST_POOLS = {
  astral: {
    kill: [['slime', 6, 'Gosmas na Estrada', 'Slimes bloqueiam as rotas de Lumen. Limpe o caminho.'], ['goblin', 5, 'Pequenos Problemas', 'Goblins batedores foram vistos perto das ruínas.'], ['skeleton', 5, 'Ossos sem Descanso', 'Mortos-vivos saem de suas covas. Devolva-os ao silêncio.'], ['golem', 3, 'Pedra que Anda', 'Golems despertaram no Pico de Cristal. Desative-os.'], ['bandido', 4, 'Estradas Limpas', 'Saqueadores armam ciladas nas rotas. Proteja os viajantes.'], ['espectro_gelo', 3, 'Luzes Errôneas', 'Espectros gélidos vagam pelo Pico de Cristal. Devolva o silêncio à neve.']],
    collect: [['slime_gel', 4, 'Gel Precioso', 'Um alquimista paga bem por gel de slime fresco.'], ['osso_antigo', 4, 'Pó da Memória', 'Recolha ossos antigos para os rituais de despedida.'], ['cristal_gelido', 3, 'Cristais Resonantes', 'O altar precisa de cristais para manter a luz.']],
  },
  ferro: {
    kill: [['wolf', 6, 'Dentes na Estrada', 'Lobos famintos rondam as fazendas. Faça as estradas voltarem a ser seguras.'], ['scorpion', 5, 'Ferrões e Toxinas', 'Escorpiões de cinzas atacam os ferreiros. Abata-os.'], ['cultist', 4, 'Chamas Hereges', 'Cultistas da Chama profanam altares antigos.'], ['dragon_whelp', 3, 'Ninhos de Dragão', 'Dragõezinhos descem das cinzas. Proteja a vila.'], ['golem_obsidiana', 3, 'Corações de Obsidiana', 'Golems negros emergem da lava. Despedace-os antes que alcancem Brasa.']],
    collect: [['presa_goblin', 4, 'Troféus de Guerra', 'A Irmandade paga por presas de goblin.'], ['ferrao_igneo', 3, 'Ferrões de Aço', 'Os ferreiros querem estudar o veneno dos escorpiões.'], ['escama_dragao', 2, 'Escamas de Dragão', 'Escamas quentes para forjar armaduras.']],
  },
  veu: {
    kill: [['spider', 6, 'Fios de Seda Negra', 'Aranhas sombrias estão devorando os cristais da floresta.'], ['skeleton', 5, 'Sussurros no Breu', 'Os mortos caminham sob as árvores. Silencie-os.'], ['wolf', 5, 'A Matilha se Aproxima', 'A matilha de Fenrir ronda a vila. Reduza os lobos.'], ['ice_wisp', 4, 'Luzes Frias', 'Fadas de gelo estão atraindo viajantes para longe do caminho.'], ['bat', 5, 'Asas da Noite', 'Morcegos sombrios rasgam o dossel da floresta. Derrube-os.']],
    collect: [['seda_sombria', 4, 'Tecido do Véu', 'O Clã precisa de seda de aranha para novos mantos.'], ['poeira_estelar', 2, 'Poeira das Estrelas', 'Recolha poeira estelar para os rituais do eclipse.'], ['brasa_cultista', 3, 'Brasas da Heresia', 'Estude as brasas dos cultistas para rastrear seu líder.']],
  },
};
const QUEST_TYPES = { kill: 'Caçada', collect: 'Coleta', boss: 'Chefe', visit: 'Exploração' };
// ---------- MERCADORES VIAJANTES, BAÚS E CLIMA ----------
const TRAVELER_DATA = [
  { id: 'tobias', name: 'Tobias, o Mascate', title: 'Mercador Viajante', color: '#ffd27a', route: ['lumen', 'sylva', 'glacier', 'ember'], startIdx: 0, angleShift: 0, flavor: '“Estradas mudam, o lucro permanece. Tenho relíquias que nem as vilas sonham em ver.”' },
  { id: 'yara', name: 'Yara, a Boticária', title: 'Boticária Viajante', color: '#8fe0a8', route: ['ember', 'glacier', 'lumen', 'sylva'], startIdx: 2, angleShift: 1.15, flavor: '“Ervas raras, cristais e elixires. Viajo atrás do que a aurora deixa para trás.”' },
];
const TRAVELER_BASE_GOODS = ['chave_tesouro', 'pocao_maior', 'elixir', 'pena_tempestade', 'essencia_espectral'];
const TRAVELER_ROTATING = ['arma_cristal', 'armadura_cristal', 'anel_lunar', 'anel_igneo', 'pocao_vida', 'pocao_mana', 'armadura_ferro', 'arma_ferro'];

const CHEST_SPOTS = [
  { id: 'bau_lumen', name: 'Baú da Estrada de Lumen', region: 'aurora', pos: [64, 132], tier: 1, locked: false },
  { id: 'bau_aurora', name: 'Baú do Vale', region: 'aurora', pos: [-42, 146], tier: 1, locked: false },
  { id: 'bau_estrada', name: 'Baú Abandonado', region: 'aurora', pos: [2, -62], tier: 1, locked: false },
  { id: 'bau_sussurro_1', name: 'Baú entre Raízes', region: 'sussurro', pos: [-154, -28], tier: 2, locked: false },
  { id: 'bau_sussurro_2', name: 'Baú do Covil', region: 'sussurro', pos: [-306, -80], tier: 2, locked: true },
  { id: 'bau_cristal_1', name: 'Baú Glacial', region: 'cristal', pos: [252, -98], tier: 2, locked: false },
  { id: 'bau_cristal_2', name: 'Baú do Altar', region: 'cristal', pos: [164, -162], tier: 3, locked: true },
  { id: 'bau_cinzas_1', name: 'Baú das Dunas', region: 'cinzas', pos: [116, 316], tier: 3, locked: false },
  { id: 'bau_cinzas_2', name: 'Baú de Obsidiana', region: 'cinzas', pos: [232, 238], tier: 3, locked: true },
];
const CHEST_LOOT = {
  1: ['pocao_vida', 'pocao_mana', 'slime_gel', 'wolf_pelt', 'presa_goblin', 'couro_bruto'],
  2: ['pocao_maior', 'poeira_estelar', 'cristal_gelido', 'osso_antigo', 'pena_tempestade', 'chave_tesouro'],
  3: ['elixir', 'brasa_cultista', 'escama_dragao', 'essencia_espectral', 'poeira_estelar', 'chave_tesouro'],
};
const WEATHERS = {
  clear: { id: 'clear', name: 'Céu Limpo', icon: '☀', desc: 'A luz da aurora banha o continente.', rain: 0, light: 1, fog: [90, 520], color: '#c8e6ef' },
  cloudy: { id: 'cloudy', name: 'Nublado', icon: '☁', desc: 'Nuvens cinzentas cobrem o sol.', rain: 0, light: .86, fog: [80, 470], color: '#b8c5d2' },
  rain: { id: 'rain', name: 'Chuva', icon: '☂', desc: 'Gotas frias caem sobre Aurélia.', rain: 1, light: .72, fog: [70, 420], color: '#93a8ba' },
  storm: { id: 'storm', name: 'Tempestade', icon: '⚡', desc: 'Trovões rasgam o céu e a chuva castiga as estradas.', rain: 1.7, light: .56, fog: [55, 350], color: '#6f7f96' },
  fog: { id: 'fog', name: 'Névoa', icon: '≋', desc: 'Uma bruma densa esconde os caminhos.', rain: 0, light: .8, fog: [32, 280], color: '#c3cfd6' },
  ash: { id: 'ash', name: 'Cinzas no Ar', icon: '✹', desc: 'Poeira vulcânica dança ao vento.', rain: .7, light: .82, fog: [58, 370], color: '#d0a686' },
};
const WEATHER_IDS = Object.keys(WEATHERS);
const DAY_LENGTH = 240;
const TUTORIAL_STEPS = [
  { id: 'move', text: 'Mova-se pelo mundo', hint: 'WASD / analógico' },
  { id: 'attack', text: 'Ataque um monstro', hint: 'Clique / botão de ataque' },
  { id: 'skill', text: 'Use uma habilidade', hint: '1–4' },
  { id: 'talk', text: 'Converse com um NPC', hint: 'E / botão interagir' },
  { id: 'quest', text: 'Aceite uma missão', hint: 'Quadro de missões' },
];
const HELP_HTML = `<div class="help-list">
<p><b>Objetivo:</b> explore o continente, cace monstros, cumpra contratos e missões diárias, suba de nível, entre em uma guilda e derrote os chefes das regiões para descobrir a verdade do Eclipse.</p>
<p><b>Desktop:</b> <kbd>W A S D</kbd> mover · <kbd>Shift</kbd> correr · <kbd>Espaço</kbd> esquivar · <kbd>Clique</kbd> atacar · <kbd>1</kbd>–<kbd>3</kbd> habilidades · <kbd>4</kbd> Despertar · <kbd>E</kbd> interagir · <kbd>H</kbd> montaria · <kbd>Q</kbd> poção · <kbd>J</kbd> diário · <kbd>K</kbd> missões · <kbd>Tab</kbd> menu · <kbd>M</kbd> mapa.</p>
<p><b>Celular:</b> analógico à esquerda, arraste à direita para olhar, botões de ataque, esquiva, habilidades, interagir, montaria e poção. Ao voar, use os botões <b>↑</b>/<b>↓</b>.</p>
<p><b>Montarias:</b> compre cavalos, lobos ou o dragão voador no estabulário e aperte <kbd>H</kbd> para montar. No dragão, segure <kbd>Espaço</kbd> para subir, <kbd>C</kbd> ou <kbd>Shift</kbd> para descer e <kbd>Q</kbd> para cuspir fogo. Atacar desmonta automaticamente.</p>
<p><b>Diário (J):</b> três tarefas diárias variadas com recompensas próprias e um bônus por concluir todas. O diário também mostra clima, ciclo do dia, mercadores viajantes e baús.</p>
<p><b>Mercadores e baús:</b> mercadores viajantes percorrem as estradas entre as vilas com estoque rotativo. Baús espalhados pelo mapa rendem ouro e itens e renascem a cada dia; baús trancados pedem uma Chave de Tesouro.</p>
<p><b>Guildas e talentos:</b> entre em uma guilda para ganhar bônus e equipamentos exclusivos. Cada nível concede pontos de habilidade e talento no painel de Personagem.</p>
<p><b>Progresso:</b> o jogo salva automaticamente a cada 30 s. Use o menu para salvar manualmente.</p></div>`;
