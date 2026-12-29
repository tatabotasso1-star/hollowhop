# Hollowhop (no portal: Below the Dark): pacote para o California Games

> **1.0.1 (29/12/2026):** corrige o erro `InvalidStateError` do `setPointerCapture` com o rato preso (apareceu no
> inspetor de QA do portal: cada clique durante o jogo gerava um erro e o resto do `pointerdown` não corria).
>
> **1.0.0 (29/12/2026):** primeiro porte para o californiagames.io (PlataformaSDK).

No portal o jogo chama-se **Below the Dark** (endereço `below-the-dark`, conta de desenvolvedor Tata Moura). O
projeto, a pasta e o zip continuam com o slug interno `hollowhop`.

## O que enviar

| Arquivo | Onde vai no portal |
|---|---|
| `hollowhop-californiagames-1.0.1.zip` (+ `.sha256`) | Aba **Build** do jogo (`index.html` na raiz do zip) |
| `ficha.json` / `ficha.md` (na central) | Textos pt-BR, en e es, categoria, tags, idiomas e dispositivos |
| `midias/` (na central, com cópia em `distribuicao/midias/`) | 5 screenshots e preview de 6 s capturados do jogo; thumb ("BTD" sobre o sorriso do Hollowhop no escuro), capa e capa mobile feitas no Grok Imagine a partir de quadros do jogo (`arte/grok/`, prompts em `arte/autoria.md`) |

A central é `em_tech/jogos/distribuicao/hollowhop/californiagames/` (build, ficha, mídias, roteiro e provas do QA,
`notas-doc.md`). Esta pasta guarda o build local: o zip e a pasta `hollowhop/` com o build aberto.

O zip é gerado por `npm run distribuir` na raiz do projeto: `tools/checar.mjs` (sintaxe e ganchos do portal) e
`tools/empacotar.mjs`, que monta o build a partir do `jogo.html`, grava o zip com o `.sha256` e copia os dois para a
central. Não precisa de rede.

## Sobre o build

- `index.html` (13 KB) carrega a SDK por caminho relativo (`/sdk/v1/plataforma-sdk.js`, fora do pacote), chama
  `init()` e `gameLoadingStart()` e só então puxa `jogo.js` (9,2 MB: o jogo inteiro, com modelos, músicas e imagens
  embutidos). Zip de 5,4 MB.
- Nenhum recurso de outro domínio: `vendor/three.module.min.js` (three.js 0.160) e `vendor/fontes/` (Big Shoulders
  Stencil Display e IBM Plex Mono). `LICENCAS.txt` traz as licenças (MIT e OFL). A CSP padrão dos builds basta.
- Uma chave de armazenamento: `hollowhop.gfx` (nível de gráficos).
- Sem microfone: o iframe do portal não libera. A mecânica da voz saiu deste alvo; passos, corrida e lanterna seguem
  valendo.
- Sem aceleração gráfica o jogo abre no nível Baixo.

## Checklist de QA

| Item | Como o jogo atende |
|---|---|
| SDK_INIT | `PlataformaSDK.init()` no `<head>`, antes do jogo carregar |
| LOADING_FINALIZADO | `gameLoadingStart()` no `<head>`; `gameLoadingFinished()` depois do primeiro quadro do menu |
| GAMEPLAY_APOS_LOADING | `gameplayStart()` só quando o jogador clica em "Entrar" (ou "Jogar de novo", "Continuar") |
| INTERVALO_COMERCIAL | `commercialBreak` quando a tela de fim aparece (derrota ou fim de capítulo) e ao sair da pausa para o início; nunca dois seguidos sem jogar |
| GAMEPLAY_STOP_ANTES_INTERVALO | `gameplayStop()` sempre que o jogo sai do modo de jogo (pausa, fim, menu) |
| GAMEPLAY_RETOMADO_APOS_INTERVALO | `gameplayStart()` no "Jogar de novo" ou "Entrar" seguinte |
| INTERVALO_RECOMPENSADO | Não tem |
| SEM_ERROS / SEM_AVISOS | Nenhum no inspetor do portal (build 2) nem no fluxo provado (menu → capítulo 3 → pausa → fim → intervalo → de novo → sair → intervalo → entrar) |
| PAUSA_RETOMADA | `pause` congela o jogo na tela de pausa e `resume` devolve; a pausa aberta pelo jogador não é desfeita |
| AUDIO_MUDO_ANUNCIO | `mute`/`unmute` e o início de cada anúncio zeram o último nó de áudio; o som volta sozinho |
| IDIOMA | **Só português (de Portugal).** A ficha marca só `pt-BR`; quem navega em inglês ou espanhol recebe o jogo em português |
| DESKTOP / CELULAR / TABLET | Teclado e mouse com trava do ponteiro; no toque, manípulo à esquerda, arrastar para olhar e 4 botões |

## Situação no portal

Submetido para revisão em 29/12/2026 (estreia aguardando a moderação): build nº 2 (v1.0.1) como atual, QA do inspetor
aprovado. Editor: https://developer.californiagames.io/games/4fd5982c-24fa-45c8-8f6e-929afb1b16c2

## Em aberto

- Conferir a origem e a licença das duas músicas embutidas e das 4 imagens dos capítulos (não estão documentadas).
- Decidir se o jogo vai só em português ou se ganha inglês e espanhol antes (todo o texto do jogo está no `jogo.html`).
- Regra 1 do portal ("Conteúdo para toda a família": sem sangue, violência realista nem terror intenso): o jogo tem
  sangue, violência e sustos fortes. A declaração "Regras de conteúdo" do QA é decisão do dono do jogo.
