# ECLIPSE — O Despertar dos Mundos

Um RPG 3D de mundo aberto jogável no navegador, feito com HTML, CSS, JavaScript e Three.js. Explore Aurélia, enfrente criaturas em combate em tempo real, aceite contratos, evolua seu herói, ingresse em uma guilda e domine montarias.

<!-- omgithub:readme:start -->
## 🚀 Build, play, and remix with OMGithub

**Created using [OMGithub.com](https://go.ondev.store/).**

[![OMGithub](https://img.shields.io/badge/OMGithub-Open%20project-orange?style=for-the-badge)](https://go.ondev.store/2rddmd9cc7-hash/PlayGround)
[![GitHub](https://img.shields.io/badge/GitHub-Source-181717?logo=github&style=for-the-badge)](https://github.com/2rddmd9cc7-hash/PlayGround)

- 🎮 [Open the project](https://go.ondev.store/2rddmd9cc7-hash/PlayGround).
- ✨ [Remix this project](https://go.ondev.store/2rddmd9cc7-hash/PlayGround?remix=1).
- 💻 [Explore the source](https://github.com/2rddmd9cc7-hash/PlayGround).
- 🛠️ [Check build runs](https://github.com/2rddmd9cc7-hash/PlayGround/actions).
- 🐛 [Report an issue](https://github.com/2rddmd9cc7-hash/PlayGround/issues).
- 👤 [Explore the creator's projects](https://go.ondev.store/2rddmd9cc7-hash).
- 🌍 [Create with OMGithub](https://go.ondev.store/).
<!-- omgithub:readme:end -->

## Jogar

O jogo é entregue como um único `index.html` autossuficiente (exceto o Three.js, carregado via CDN).

```bash
node build.mjs          # gera index.html e test/game.mjs a partir de src/
python3 -m http.server  # sirva a pasta e abra http://localhost:8000
```

Você também pode abrir `index.html` diretamente no navegador.

## Controles

| Ação | Tecla |
| --- | --- |
| Mover | `W` `A` `S` `D` |
| Correr | `Shift` |
| Atacar / combo | Clique esquerdo |
| Esquivar | `Espaço` |
| Habilidades | `1` `2` `3` |
| Despertar (ultimate) | `4` |
| Poção de vida | `Q` |
| Interagir | `E` |
| Montaria | `H` |
| Personagem | `C` |
| Inventário | `I` |
| Diário | `J` |
| Missões | `K` |
| Mapa | `M` |
| Guilda | `G` |
| Ajuda | `F1` |
| Menu / opções | `Esc` / `Tab` |

Câmera: mova o mouse com o ponteiro travado ou arraste com o botão direito. Use a roda para ajustar a distância. Em dispositivos touch, há joystick, área de câmera e botões de ação na tela.

### Controle (Gamepad)

Conecte um controle compatível com o padrão Gamepad API (Xbox, PlayStation, Switch etc.). O jogo detecta automaticamente e avisa na tela.

| Ação | Botão |
| --- | --- |
| Mover / câmera | Analógico esquerdo / direito |
| Correr | `L3` (pressionar analógico esquerdo) |
| Atacar / baforada no dragão | `RT` |
| Esquivar | `B` |
| Habilidades 1–4 | `X` `Y` `LB` `RB` |
| Poção | `LT` ou `D-pad ↑` |
| Interagir | `A` |
| Montaria | `D-pad ↓` |
| Diário / Mapa / Missões | `D-pad ←` / `D-pad →` / `Back` |
| Menu / opções | `Start` |
| Voar (dragão) | Segurar `A` para subir, `B` para descer |
| Menus | `D-pad`/analógico navega, `A` confirma, `B` fecha |

## Conteúdo

- **4 classes** com estilos de combate e habilidades próprias: Espadachim, Arcanista, Arqueira e Clériga.
- **Mundo aberto** com 4 regiões, vilas, santuários, NPCs, quadro de contratos e pontos de interesse.
- **Combate em tempo real** com combos, esquiva com invulnerabilidade, projéteis, efeitos e números de dano.
- **14 criaturas**, incluindo 4 chefes com barra de vida e padrões de ataque.
- **Progressão** por nível, equipamentos, forja, mercado e inventário.
- **Missões** de caçada, coleta e chefes, com XP, ouro e reputação.
- **3 guildas** com bônus permanentes e equipamentos exclusivos.
- **3 montarias** compráveis no estabulário, com velocidade e modelos próprios.
- **Save/load** automático em `localStorage` e tela de vitória ao derrotar todos os chefes.

## Estrutura

```text
src/
  shell.html       Estrutura HTML base
  style.css        HUD, menus, título e controles touch
  js/
    utils.js       Utilidades, texturas procedurais, ícones e áudio
    data.js        Classes, itens, mundo, monstros, guildas e missões
    engine.js      Renderizador, câmera, input, efeitos e projéteis
    models.js      Modelos procedurais e animações
    world.js       Terreno, regiões, vilas, NPCs e interação
    player.js      Movimento, combate, habilidades e progressão
    enemies.js     IA, chefes, spawns e loot
    systems.js     Missões, guildas, lojas, forja, montarias e save
    ui.js          HUD, tela inicial e núcleo da interface
    ui2.js         Menus de personagem, inventário, missões e guilda
    ui3.js         Mercado, forja, estábulo, diálogos e eventos
    ui4.js         Minimapa, mapa-múndi, rótulos, chefe e vitória
    main.js        Estado global, loop principal e boot
build.mjs          Concatena tudo em index.html
```

## Créditos

Three.js (MIT). Todo o restante — modelos, texturas, ícones, interface e áudio procedural — é gerado em tempo de execução pelo próprio jogo.
