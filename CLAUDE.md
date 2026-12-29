# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## O que é

**Hollowhop: O Salto Oco** (`hollowhop`): terror 3D em primeira pessoa, em 4 capítulos, cada um com um labirinto e
uma criatura que ouve antes de ver (passos, corrida, lanterna e até a voz do jogador pelo microfone). O jogador
recolhe itens, esconde-se em armários, prende a respiração e sobrevive a puzzles de morte até ligar o elevador.

A fonte do jogo é **um único arquivo**, `jogo.html` (~11,7 MB, ~8.900 linhas), exportado de um artifact do claude.ai
(daí os `<meta name="claude:...">` e o `window.claude` no microfone). Abre direto no navegador. Não há
testes, e o jogo não usa o kit multiportal. O pacote do californiagames.io é gerado a partir dele (ver "Pacote do
portal"). Catálogo no cofre: `../Nettools Games/Jogos/hollowhop.md`.

Git: repositório público `github.com/tatabotasso1-star/hollowhop` (branch `main`), numa conta diferente da dos
outros jogos (`sabotageBR`). O `.git/config` local traz um `credential.helper` próprio, que pega o token dessa conta
com `gh auth token --user tatabotasso1-star`; por isso `git push` funciona seja qual for a conta ativa do `gh`. Num
clone novo é preciso refazer esse helper (ou `gh auth switch --user tatabotasso1-star`). Os commits usam o e-mail
`noreply` da conta (`user.name`/`user.email` locais). `distribuicao/hollowhop/` e o zip ficam fora do git.

Os comentários citam fontes que **não estão aqui**: `tools/hollow.py`, `tools/riptor.py`, `tools/bon.py` (scripts do
Blender que geraram as malhas) e `gfx.js` (o motor gráfico antes de ser colado no arquivo). Só existe o resultado
embutido; não dá para regerar os modelos a partir desta pasta.

## Cuidado: linhas gigantes

Oito linhas guardam base64 e somam quase todo o tamanho do arquivo. Nunca leia o arquivo inteiro nem deixe um
`grep`/`sed` imprimir essas linhas sem cortar:

| Linhas | Conteúdo |
|---|---|
| 133–135 | `SONG`, `SONG2` (MP3) e `CHIMG` (JPEGs dos botões de capítulo) |
| 8062–8066 | `Object.assign(BL, {...})`: malhas do Blender quantizadas |

- Sempre corte a saída: `grep -n '...' jogo.html | cut -c1-240`, `sed -n 'A,Bp' jogo.html | cut -c1-240`.
- Use o `Read` só com `offset`/`limit` em faixas que não toquem essas linhas.
- Os números de linha deste arquivo mudam a cada edição; o mapa de seções abaixo é a fonte confiável.

## Rodar e conferir

- Abrir `jogo.html` no navegador, ou servir a pasta: `python3 -m http.server 5960` → http://127.0.0.1:5960/jogo.html.
  Precisa de internet: o three.js 0.160 vem do jsDelivr e as fontes do Google Fonts (nada é vendorizado).
- Mapa de seções (cada bloco começa com `/* ---------- NOME ---------- */` ou `/* ===== NOME ===== */`):
  `grep -n -E '^/\* (-{3,}|={3,})' jogo.html | cut -c1-200`
- `npm run checar` depois de editar: sintaxe do módulo (`node --check`) e os ganchos do portal no lugar
  (`tools/checar.mjs`).
- `npm run distribuir`: checa e gera o pacote do portal. `npm run servir`: o mesmo servidor na porta 5960.

- Depuração no console ou por automação: `window.__hh` expõe estado e gatilhos (`G`, `P`, `AI`, `C4`, `mode`,
  `setChapter(n)`, `setDiff(k)`, `startKill`, `startElevator`, `startCage`, `startBoilerEnd`, `startBonEnd`,
  `c4EnterRoom`, `c4EnterYard`, `update`, `draw`...). Com `window.__manual = true` o ciclo para e dá para avançar
  quadro a quadro com `__hh.update(dt); __hh.draw(dt)`. Há Puppeteer em `../distribuicao/node_modules`.

## Pacote do portal (californiagames.io)

No portal o jogo chama-se **Below the Dark** (endereço `below-the-dark`, abreviado "BTD" na thumb); o slug interno,
a pasta e o zip continuam `hollowhop`. O menu do jogo mostra o nome do capítulo escolhido, não um título geral.
Thumb e capas vêm do Grok Imagine (`../distribuicao/ferramentas/grok.mjs`, opções em `arte/grok/` da central).

`npm run distribuir` roda `tools/empacotar.mjs`, sem rede, e grava:

- `distribuicao/hollowhop/`: build aberto (`index.html` de 13 KB, `jogo.js` com o módulo inteiro, `vendor/`,
  `LICENCAS.txt`);
- `distribuicao/hollowhop-californiagames-<versão>.zip` (+ `.sha256`); a versão vem do `package.json`;
- cópia do zip na central `../distribuicao/hollowhop/californiagames/build/`, onde ficam `ficha.json`, `roteiro.mjs`,
  `roteiro-midias.mjs`, `notas-doc.md`, `midias/` e `prova/`. Regras do portal: `../distribuicao/INTEGRACAO.md`.

O empacotador não reescreve o jogo: troca o import do three.js (jsDelivr) por `vendor/three.module.min.js`, o
`<link>` do Google Fonts pelo `vendor/fontes.css`, põe no `<head>` a tag `/sdk/v1/plataforma-sdk.js` e o arranque
(`window.HH_ALVO='californiagames'`, `init()`, `gameLoadingStart()`), tira os `<meta>` do claude.ai e o cabeçalho ID3
das músicas. Cada troca exige exatamente uma ocorrência e o build para se sobrar URL de outro domínio. `vendor/` é
baixado uma vez por `npm run vendor` (`tools/baixar-vendor.mjs`) e fica guardado no projeto.

A integração mora no próprio `jogo.html`, no objeto `Portal` (seção `PORTAL`), e não faz nada sem a SDK:

- `setMode()` chama `Portal.modo(m)`: só `play` é gameplay (`gameplayStart`/`gameplayStop`).
- `finish()` e o "Voltar ao início" da pausa chamam `Portal.intervalo()` (`commercialBreak`), nunca dois seguidos
  sem jogar. O intervalo é pedido quando a tela de fim aparece, e não no clique de "Jogar de novo", porque a trava
  do ponteiro precisa de um gesto recente.
- `Portal.aplicar()` trata `pause`/`resume`/`mute`/`unmute` e o anúncio: `Portal.gelo` para o ciclo (`frame()`), o
  som é cortado em `Snd.saida` (último nó de áudio). O `resume` só desfaz a pausa que o portal abriu.
- `SEM_MIC` (alvo californiagames) desliga o microfone e tira os botões, a tecla V, a linha do HUD e a frase do
  menu: o iframe do portal não libera `microphone`.

Prova, de `../distribuicao`: `node ferramentas/provar.mjs hollowhop` (e `--mobile`), depois
`node ferramentas/conferir.mjs hollowhop`. O Chrome da prova desenha por software: o jogo detecta e abre no nível
Baixo, e cada carga leva ~30 s.

## Arquitetura

Um módulo só, sem imports além do three.js. Tudo é global do módulo e a **ordem do arquivo importa**: primeiro vêm
as definições (áudio, texturas, materiais, criaturas, sistemas de jogo, capítulos, motor gráfico, malhas) e só perto
do fim (`CENA E PÓS-PROCESSAMENTO`) o renderer, a cena e o labirinto são criados; depois estado, IA, jogador, modos
e o ciclo. `gfxPatch()` altera os shaders do three.js e tem de rodar antes de qualquer material ser desenhado.

- **Capítulos**: `CH` (1 a 4) é global e `CHAPTERS` guarda nome, textos e itens de cada um. 1 = Riptor (hospital),
  2 = Bon (Wonderland, setor 04), 3 = Hollowhop (depósito), 4 = Hollowhop: Forma Queimada (Setor de Descarte).
  `HOS()` é verdadeiro nos capítulos 1 e 2, que dividem o labirinto "hospital". Não existe um módulo por capítulo:
  as diferenças são ramos `CH === n` espalhados por `newGame`, `buildWorld`, `play`, `update` e `setMode`. Ao mexer
  num comportamento comum, confira os quatro.
- **Criaturas**: classes `Hollowhop`, `Riptor` e `Bon extends Riptor`, instanciadas uma vez (`hollow`, `riptor`,
  `bon`). `beast = pickBeast()` aponta para a do capítulo atual e todo o resto usa a mesma interface: `place`,
  `animate`, `setVisible`, `headWorld`, `pos`, `yaw`, `look`, `clamp`, `rage`/`rageGoal`, `killDist`.
- **Modos**: `mode` é `menu | play | pause | viewer | end`, sempre trocado por `setMode()`. `viewer` é o palco para
  observar a criatura. `newGame()` recria `G` (estado da partida) e o mundo; `P` é o jogador.
- **IA**: `AI.state` é uma máquina de estados com nomes em português (`dorme`, `escuta`, `investiga`, `espreita`,
  `caca`, `revela`, `cerco`, `choque`, `furia`, `gate`, `armario`), alimentada pelo ruído do jogador (`G.noise`) e
  pela calma (`G.calm`).
- **Cenas**: `G.cine = { type }` com `kill`, `cage`, `elevator`, `boiler`, `bon` ou `c4`. Enquanto existe, o
  controle do jogador fica travado e as barras de cinema aparecem; Enter e o botão "Saltar cena" chamam `endCage`,
  `endElevator`, `endBoiler`, `endBon` e `c4Skip`. Cena nova precisa entrar nesses dois pontos.
- **Minijogos**: cada um tem um objeto de estado global e desvia o teclado no `keydown` antes do movimento:
  `Q` (escapar da morte), `PZ` (painéis), `Gt` (reforçar a grade do elevador), `K` (escalada da criatura),
  `CV` (câmeras), `SEC` (sala de segurança), `Pz2` (quadro de energia do Bon), `C4` (capítulo 4).
- **Capítulo 4 em camadas**: os blocos mais novos (`v32`, `v33`) **reatribuem funções antigas** no fim da seção,
  guardando a anterior em `_c4Xxx` e chamando-a (`const _c4SL = c4SceneLift; c4SceneLift = function ...`).
  `Snd.voice` é embrulhada do mesmo jeito duas vezes. Antes de editar uma função `c4*`, procure a última
  reatribuição: `grep -n -E '^c4Nome = function|function c4Nome' jogo.html | cut -c1-200`.
- **Motor gráfico**: classe `Gfx` (instância `GP`; `post = GP.comp`) faz AO, luz volumétrica, reflexos, bloom,
  desfoque e cor. Qualidades em `GFX_LV` (`low`, `medium`, `high`, `ultra`), salvas em `localStorage` na chave
  `hollowhop.gfx` (a única que o jogo grava; toda chave nova leva o prefixo `hollowhop.`). Sem preferência salva:
  `low` se o navegador desenha por software, `medium` no toque, `high` no resto. Em jogo, se a média de 90 quadros passa de 31 ms, o `update` reduz a
  resolução (`ratioK`) e depois o nível (`GP.lower()`).
- **Malhas**: `BL[nome]` guarda posições Int16 (centro `c`, meia-extensão `h`), normais Int8, dois canais assados
  `a`, índices Uint16 e UVs opcionais `u`; `blGeo(nome, uvK)` decodifica e guarda em cache.
- **Áudio**: `Snd` sintetiza tudo em WebAudio (HRTF, reverberação por convolução, `creatureVoice`). As únicas
  gravações são as duas músicas embutidas (`grace` e `lobo`).
- **Microfone** (`Voice`): no claude.ai usa `window.claude.use('dictation')`; fora dele mede só o volume com
  `getUserMedia`, sem gravar.
- **Dificuldade**: `DIFFS` (`facil`, `medio`, `dificil`, `sorte`) vira `DF`, lido por quase todos os sistemas.

## Regras

- Textos do jogo e comentários estão em **português de Portugal** (ecrã, rato, ficheiro, fôlego). Mantenha; não
  passe para pt-BR. O jogo tem um idioma só, sem i18n.
- Mantenha o jogo num arquivo único e edite por substituição pontual; não reescreva o arquivo inteiro.
- Nada específico do portal entra no `jogo.html` fora do objeto `Portal` e do `SEM_MIC`; o que é só do pacote
  (SDK, vendor) fica em `tools/empacotar.mjs`. O `jogo.html` tem de continuar abrindo sozinho no navegador.
- Não edite `distribuicao/hollowhop/` à mão: é saída do empacotador. Mudou o jogo, suba a versão no `package.json`.
- Origem e licença das duas músicas e das imagens `CHIMG` não estão documentadas: conferir antes de publicar em
  portal.
- Registrar atividade no cofre: linha em `Atividades/AAAA-MM-DD.md` e histórico em `Jogos/hollowhop.md`.
