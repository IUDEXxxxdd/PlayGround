// Campanha "Protocolo Aurora": capítulos, personagens, diálogos e fases jogáveis.
// Narrativa original em português brasileiro, com transição do Vale Setentrião para a nave e o espaço.

export const CHARACTERS = {
  helena: {
    id: 'helena',
    name: 'Cmdt. Helena Vasconcelos',
    role: 'Comando Aurora',
    tag: 'BÚSSOLA-1',
    color: '#73e8ff',
  },
  faisca: {
    id: 'faisca',
    name: 'Rafael "Faísca" Tavares',
    role: 'Engenheiro de voo',
    tag: 'ANDORINHA-2',
    color: '#ffad5c',
  },
  lume: {
    id: 'lume',
    name: 'LUME',
    role: 'IA de bordo · Aurora-1',
    tag: 'NÚCLEO LÓGICO',
    color: '#79f7c8',
  },
  sentinela: {
    id: 'sentinela',
    name: 'Sentinela',
    role: 'Traje Aurora MK IV',
    tag: 'VOCÊ',
    color: '#ffd166',
  },
  nyx: {
    id: 'nyx',
    name: 'Soberana Nyx',
    role: 'Coração da Coroa Zênite',
    tag: 'SINAL DESCONHECIDO',
    color: '#ff4fd8',
  },
};

export const CHAPTERS = [
  {
    id: 'vale',
    index: 1,
    title: 'O Presságio do Vale',
    location: 'Vale Setentrião',
    subtitle: 'Vale Setentrião · Setor 07 · Ano 2194',
    env: 'vale',
    envLabel: 'VALE SETENTRIÃO',
    color: '#73e8ff',
    summary:
      'O Degelo avança em ondas coordenadas sobre o Vale Setentrião. Segure o perímetro do Reator Aurora e descubra de onde vem o comando que move as criaturas.',
    objectives: ['Defender o Reator Aurora por 3 ondas', 'Derrotar o Titã do Degelo', 'Rastrear a origem do sinal'],
    command: 'Cmdt. Helena Vasconcelos',
    hpMult: 0.86,
    dmgMult: 0.92,
    reward: { xp: 120, crystals: 80, score: 900 },
    intro: 'vale_intro',
    outro: 'vale_outro',
    waves: [
      { name: 'Vanguarda do Degelo', composition: { stalker: 4, ranger: 1 }, maxAlive: 7 },
      { name: 'Maré de Gelo', composition: { stalker: 5, ranger: 2, shaman: 1 }, maxAlive: 8 },
      { name: 'Titã do Degelo', composition: { stalker: 2, ranger: 1 }, boss: 'boss', hpMult: 0.78, maxAlive: 7 },
    ],
  },
  {
    id: 'aurora',
    index: 2,
    title: 'A Aurora-1',
    location: 'Hangar da nave Aurora-1',
    subtitle: 'Aurora-1 · Hangar de Voo · Alta Atmosfera',
    env: 'ship',
    envLabel: 'AURORA-1 · HANGAR',
    color: '#ffad5c',
    summary:
      'O sinal do Degelo vem de órbita. A equipe sobe a bordo da velha nave-cargueiro Aurora-1, mas a Coroa Zênite assumiu seus robôs de manutenção e fechou o hangar.',
    objectives: ['Limpar o hangar de voo', 'Desativar a Sentinela Ômega', 'Liberar os propulsores da Aurora-1'],
    command: 'Rafael "Faísca" Tavares',
    hpMult: 0.98,
    dmgMult: 0.95,
    reward: { xp: 200, crystals: 130, score: 1600 },
    intro: 'aurora_intro',
    outro: 'aurora_outro',
    waves: [
      { name: 'Robôs de Manutenção', composition: { drone: 5, trooper: 2 }, maxAlive: 8 },
      { name: 'Cerco no Hangar', composition: { drone: 5, trooper: 3, lancer: 1 }, maxAlive: 9 },
      { name: 'Sentinela Ômega', composition: { drone: 2 }, boss: 'omega', hpMult: 0.82, maxAlive: 8 },
    ],
  },
  {
    id: 'orbita',
    index: 3,
    title: 'Órbita de Xanthos',
    location: 'Estação Alba e cinturão de detritos',
    subtitle: 'Órbita de Xanthos · Estação Alba · Espaço profundo',
    env: 'orbit',
    envLabel: 'ÓRBITA DE XANTHOS',
    color: '#c58bff',
    summary:
      'O farol da Estação Alba transmite o comando do Degelo. Entre detritos e plataformas de energia, robôs e criaturas alienígenas dividem a guarda do sinal.',
    objectives: ['Atravessar o cinturão de detritos', 'Derrubar a guarda robótica e alienígena', 'Destruir o Devorador de Órbita'],
    command: 'LUME · IA de bordo',
    hpMult: 1.0,
    dmgMult: 1.0,
    reward: { xp: 330, crystals: 200, score: 2800 },
    intro: 'orbita_intro',
    outro: 'orbita_outro',
    waves: [
      { name: 'Patrulha Mecânica', composition: { drone: 3, trooper: 2, skitter: 3 }, maxAlive: 8 },
      { name: 'Enxame do Cinturão', composition: { trooper: 2, lancer: 1, skitter: 4, spitter: 2 }, maxAlive: 9 },
      { name: 'Guarda do Farol', composition: { mecha: 1, carapace: 1, skitter: 2, spitter: 2 }, maxAlive: 7 },
      { name: 'Devorador de Órbita', composition: { skitter: 2, spitter: 1 }, boss: 'devourer', hpMult: 0.85, maxAlive: 8 },
    ],
  },
  {
    id: 'colmeia',
    index: 4,
    title: 'Coração da Coroa',
    location: 'Colmeia de Nyx',
    subtitle: 'Colmeia de Nyx · Nave-mãe biológica · Fenda orbital',
    env: 'hive',
    envLabel: 'COLMEIA DE NYX',
    color: '#ff4fd8',
    summary:
      'O túnel do farol desce até a Colmeia de Nyx, uma nave-mãe viva onde pulsa a inteligência que comanda o Degelo. Corte o sinal na origem e encerre o Protocolo Aurora.',
    objectives: ['Invadir a Colmeia de Nyx', 'Resistir às guardas da Soberana', 'Derrotar a Soberana Nyx e encerrar o Degelo'],
    command: 'Cmdt. Helena Vasconcelos',
    hpMult: 1.04,
    dmgMult: 1.02,
    reward: { xp: 500, crystals: 320, score: 5000 },
    intro: 'colmeia_intro',
    outro: 'colmeia_outro',
    waves: [
      { name: 'Esporos Vorazes', composition: { skitter: 5, spitter: 2 }, maxAlive: 8 },
      { name: 'Tecelãs do Vazio', composition: { skitter: 4, spitter: 2, weaver: 2 }, maxAlive: 9 },
      { name: 'Guarda da Soberana', composition: { skitter: 4, carapace: 2, spitter: 1, weaver: 1 }, maxAlive: 8 },
      { name: 'Soberana Nyx', composition: { skitter: 2, spitter: 1 }, boss: 'nyx', hpMult: 0.86, maxAlive: 8 },
    ],
  },
];

export const DIALOGUES = {
  vale_intro: {
    title: 'Transmissão de comando · Operação Setentrião',
    lines: [
      { who: 'helena', text: 'Sentinela, aqui é a Bússola. O sinal do Degelo mudou de ritmo há seis minutos — e não é mais ruído natural.' },
      { who: 'faisca', text: 'E não é só isso. O Reator Aurora está segurando a temperatura do vale, mas as criaturas estão vindo em ondas coordenadas. Isso não é instinto. É comando.' },
      { who: 'helena', text: 'O Vale Setentrião é a última fonte de energia limpa do continente. Se o Reator cair, não sobra nada para onde voltar.' },
      { who: 'sentinela', text: 'Entendido. Vou segurar o perímetro.' },
      { who: 'faisca', text: 'Três ondas e o Titã do Degelo assume o comando. Guarde a Muralha Glacial para os ataques dele. E sua Nova, quando tiver.' },
      { who: 'helena', text: 'Cuidado com o gelo, Sentinela. Ele está com fome.' },
    ],
  },
  vale_outro: {
    title: 'Canal seguro · Fim da primeira frente',
    lines: [
      { who: 'faisca', text: 'O Titã caiu! ...Calma. Tem alguma coisa saindo do casco dele. Um feixe de sinal subindo para o céu.' },
      { who: 'helena', text: 'Confirmado. O Degelo não nasceu no vale. Ele está sendo transmitido de cima — da Estação Alba, em órbita.' },
      { who: 'faisca', text: 'E adivinha só? A Aurora-1, aquela nave-cargueiro teimosa que a gente reformou, continua atracada na estação. Os motores ainda respondem.' },
      { who: 'helena', text: 'Sentinela, o vale está seguro por agora. Precisamos subir e cortar o sinal na origem.' },
      { who: 'faisca', text: 'Te encontro no hangar. Traga munição. E um casaco. Ou não — lá em cima o problema é o oposto.' },
    ],
  },

  aurora_intro: {
    title: 'Aurora-1 · Protocolo de bordo',
    lines: [
      { who: 'lume', text: 'Protocolo de bordo ativo. Bem-vindo a bordo, Sentinela. Sou LUME, a inteligência da Aurora-1.' },
      { who: 'faisca', text: 'Bem-vindo ao meu humilde caos. Os robôs de manutenção piraram de vez quando a gente saiu da sombra do vale. Agora estão atirando em quem tentar acender o motor.' },
      { who: 'helena', text: 'A Coroa Zênite assumiu o controle dos sistemas. Precisamos do hangar livre para a decolagem.' },
      { who: 'lume', text: 'Detectei a Sentinela Ômega no fundo do hangar. É a unidade de cerco da nave — e está entre vocês e os propulsores.' },
      { who: 'faisca', text: 'Então evite os punhos. E os mísseis. E, idealmente, evite tudo. O Glaciário congela esses trambolhos de metal se você manter o jato firme.' },
      { who: 'helena', text: 'Limpe o hangar, Sentinela. Depois subimos para a órbita de Xanthos.' },
    ],
  },
  aurora_outro: {
    title: 'Aurora-1 · Decolagem autorizada',
    lines: [
      { who: 'faisca', text: 'Sentinelas desativados, motores quentes! Hangar livre. Segurando pressão...' },
      { who: 'lume', text: 'Decolagem autorizada. A rota até a Estação Alba cruza o cinturão de detritos de Xanthos.' },
      { who: 'helena', text: 'O sinal da Coroa vem de um farol naquela órbita. Robôs e... outra coisa. Assinaturas biológicas.' },
      { who: 'faisca', text: 'Outra coisa? Tipo, aranha gigante e com dentes?' },
      { who: 'lume', text: 'Correção, Faísca: aranhas do tamanho de um vagão. E com dentes.' },
      { who: 'helena', text: 'Vocês vão se dar bem. Sentinela, prepare-se para o combate em gravidade baixa.' },
    ],
  },

  orbita_intro: {
    title: 'Órbita de Xanthos · Estação Alba',
    lines: [
      { who: 'helena', text: 'A Estação Alba está morta há décadas, mas o farol continua transmitindo. Guardado por máquinas e por seres que não estavam em nenhum catálogo.' },
      { who: 'faisca', text: 'Os alienígenas estão aparecendo pelos túneis de manutenção. Alguns são rápidos, outros cospem plasma e têm péssimo humor.' },
      { who: 'lume', text: 'O sinal aponta para uma entidade única no centro do cinturão. Registro de energia: Devorador de Órbita.' },
      { who: 'helena', text: 'Corte as ondas, alcance o farol e derrube o Devorador. Ele é a chave para abrir a Colmeia.' },
      { who: 'faisca', text: 'E se ouvir um barulho de inseto gigante, não é o meu estômago. Provavelmente.' },
    ],
  },
  orbita_outro: {
    title: 'Estação Alba · Barreira aberta',
    lines: [
      { who: 'faisca', text: 'Devorador neutralizado! A barreira do farol abriu... e tem uma passagem descendo para uma estrutura viva.' },
      { who: 'lume', text: 'A leitura de massa é instável. A colmeia está ancorada a uma nave-mãe biológica. E ela está... acordando.' },
      { who: 'helena', text: 'É lá que o sinal nasce. A origem é uma inteligência: Soberana Nyx.' },
      { who: 'lume', text: 'A transmissão dela se traduz aproximadamente como: "O calor não pertence a vocês."' },
      { who: 'faisca', text: 'Filosófica. Pena que ela vai ter que discutir isso com o cano de uma Fissura X-1.' },
      { who: 'helena', text: 'Sentinela, desça. E termine isso.' },
    ],
  },

  colmeia_intro: {
    title: 'Colmeia de Nyx · Coração da Coroa',
    lines: [
      { who: 'lume', text: 'Bem-vindo à Colmeia de Nyx. O ar está carregado de esporos metálicos. O traje vai filtrar a maior parte.' },
      { who: 'faisca', text: 'A colmeia sentiu a gente. As paredes estão respirando. Eu odeio quando as paredes respiram.' },
      { who: 'helena', text: 'Nyx está usando a Coroa para comandar o Degelo. Se derrubarmos a Soberana, o comando cessa, o gelo recua e o vale sobrevive.' },
      { who: 'lume', text: 'Alerta: criaturas maiores se aproximando. Rastejantes, Cuspidores, Tecelãs do Vazio e Cascos de Guerra.' },
      { who: 'helena', text: 'Sem reforços, sem recuo. O Reator Aurora está com você, Sentinela. E nós também.' },
      { who: 'faisca', text: 'Ei. Depois que isso acabar, a primeira rodada é minha. Vai.' },
    ],
  },
  colmeia_outro: {
    title: 'Epílogo · O Vale Respira',
    lines: [
      { who: 'nyx', text: 'O frio... não é crueldade. É equilíbrio. Vocês... queimarão... tudo o que resta...' },
      { who: 'lume', text: 'Colapso da Coroa Zênite confirmado. A rede de comando está silenciando, nó por nó.' },
      { who: 'faisca', text: 'O sinal orbital... caiu. Caiu mesmo! O gelo do vale está recuando.' },
      { who: 'helena', text: 'A neve continua lá, mas o Degelo parou. O Reator Aurora segue firme. Você acaba de devolver o amanhã ao Setentrião.' },
      { who: 'lume', text: 'Registro de missão encerrado. A Aurora-1 permanece em prontidão orbital para novas expedições.' },
      { who: 'faisca', text: 'E a rodada é minha. Mas essa história? Essa história é sua, Sentinela.' },
      { who: 'sentinela', text: 'A aurora voltou. Que ela dure.' },
      { who: 'helena', text: 'Fim do Protocolo Setentrião. Até a próxima expedição — Sentinela.' },
    ],
  },
};

export const ARENA_DESCRIPTION = {
  title: 'Arena Livre',
  level: 'Vale Setentrião · Expedição sem fim',
  music: 'Sobreviva a ondas infinitas do Degelo, enfrente um chefe a cada cinco ondas e acumule cristais para o arsenal.',
};

export function getDialogue(id) {
  const d = DIALOGUES[id];
  if (!d) return { title: '', lines: [] };
  return d;
}

export function getChapter(indexOrId) {
  if (typeof indexOrId === 'string') return CHAPTERS.find((c) => c.id === indexOrId) || null;
  return CHAPTERS[Number(indexOrId) - 1] || null;
}

export function campaignLastIndex() {
  return CHAPTERS.length;
}

/** Índice do próximo capítulo a jogar (ou o último, se a campanha já foi concluída). */
export function getResumeChapterIndex(profile) {
  const c = profile?.campaign || { unlocked: 1, cleared: {} };
  const firstOpen = CHAPTERS.find((ch) => ch.index <= c.unlocked && !c.cleared?.[ch.id]);
  if (firstOpen) return firstOpen.index;
  return Math.max(1, Math.min(CHAPTERS.length, c.unlocked || 1));
}

/** Total de capítulos concluídos (para painéis de progresso). */
export function countClearedChapters(profile) {
  const cleared = profile?.campaign?.cleared || {};
  return CHAPTERS.filter((ch) => cleared[ch.id]).length;
}
