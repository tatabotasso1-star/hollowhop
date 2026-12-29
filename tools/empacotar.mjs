#!/usr/bin/env node
// Gera o pacote do californiagames.io a partir do jogo.html (a fonte continua a ser o arquivo único):
//  - distribuicao/hollowhop/           build aberto: index.html, jogo.js, vendor/ (three.js e fontes) e LICENCAS.txt
//  - distribuicao/hollowhop-californiagames-<versao>.zip (+ .sha256), com o index.html na raiz
//  - cópia do zip na central jogos/distribuicao/hollowhop/californiagames/build/, quando ela existe
// O que muda em relação ao jogo.html: a tag da SDK e o arranque (init + gameLoadingStart) entram no <head>; o
// three.js e as fontes passam a vir de vendor/ (o portal não deixa carregar nada de outro domínio); o módulo sai
// para jogo.js, para o index.html abrir na hora; saem os <meta> do claude.ai e a capa embutida nas músicas.
// Rode por `npm run distribuir`. Não usa rede: vendor/ vem de tools/baixar-vendor.mjs.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const { version } = JSON.parse(readFileSync(join(RAIZ, 'package.json'), 'utf8'));
const DIST = join(RAIZ, 'distribuicao');
const BUILD = join(DIST, 'hollowhop');
const NOME = `hollowhop-californiagames-${version}.zip`;

/** Troca exatamente uma ocorrência; se a fonte mudou e o trecho sumiu, o build para em vez de sair errado. */
function trocar(texto, de, para, oQue) {
  const partes = texto.split(de);
  if (partes.length !== 2) throw new Error(`esperava 1 ocorrência de ${oQue} no jogo.html, achei ${partes.length - 1}`);
  return partes.join(para);
}

// ---------------------------------------------------------------- jogo.html → página + módulo
const fonte = readFileSync(join(RAIZ, 'jogo.html'), 'utf8');
const ABRE = '<script type="module">\n';
const ini = fonte.indexOf(ABRE);
const fim = fonte.lastIndexOf('</script>');
if (ini < 0 || fim < ini) throw new Error('não achei o <script type="module"> do jogo.html');
let pagina = fonte.slice(0, ini);
let modulo = fonte.slice(ini + ABRE.length, fim);
const resto = fonte.slice(fim + '</script>'.length);

// three.js local
modulo = trocar(modulo, "from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'",
  "from './vendor/three.module.min.js'", 'import do three.js');

// As músicas embutidas trazem um cabeçalho ID3 (numa delas, uma capa PNG de 1,5 MB) que o jogo não usa.
for (const nome of ['SONG', 'SONG2']) {
  const m = new RegExp(`const ${nome}='([A-Za-z0-9+/=]+)'`).exec(modulo);
  if (!m) throw new Error(`não achei a música ${nome}`);
  let mp3 = Buffer.from(m[1], 'base64');
  if (mp3.toString('latin1', 0, 3) === 'ID3') {
    const tam = ((mp3[6] & 127) << 21) | ((mp3[7] & 127) << 14) | ((mp3[8] & 127) << 7) | (mp3[9] & 127);
    mp3 = mp3.subarray(10 + tam);
  }
  if (mp3[0] !== 0xff || (mp3[1] & 0xe0) !== 0xe0) throw new Error(`${nome}: depois do ID3 não veio um quadro MP3`);
  modulo = modulo.replace(m[0], `const ${nome}='${mp3.toString('base64')}'`);
}

// <head>: título, SDK do portal (caminho relativo à origem dos jogos; a SDK não vai no build) e arranque
pagina = trocar(pagina, '<title>Hollowhop: O Salto Oco</title>\n', '', 'o <title>');
pagina = pagina.replace(/<meta name="claude:[^>]*>\n/g, '');
pagina = trocar(pagina, '</head>', [
  '<title>Hollowhop: O Salto Oco</title>',
  '<script src="/sdk/v1/plataforma-sdk.js"></script>',
  "<script>window.HH_ALVO='californiagames';if(window.PlataformaSDK){PlataformaSDK.init();PlataformaSDK.gameLoadingStart();}</script>",
  '</head>'].join('\n'), 'o </head>');

// fontes locais no lugar do Google Fonts
const css = readFileSync(join(RAIZ, 'vendor', 'fontes.css'), 'utf8').replaceAll('url(fontes/', 'url(vendor/fontes/');
pagina = pagina.replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, (t) => (t ? `<style>\n${css}</style>` : t));
if (!pagina.includes('@font-face')) throw new Error('não achei o <link> do Google Fonts');

const html = `${pagina}<script type="module" src="jogo.js"></script>${resto}`;
for (const [nome, texto] of [['index.html', html], ['jogo.js', modulo]]) {
  const fora = /https?:\/\/(?!www\.w3\.org\/)[a-z0-9.-]+/i.exec(texto);
  if (fora) throw new Error(`${nome} ainda aponta para outro domínio: ${fora[0]}`);
}
if (html.includes('claude:')) throw new Error('sobrou um <meta> do claude.ai no index.html');

// ---------------------------------------------------------------- pasta do build
rmSync(BUILD, { recursive: true, force: true });
mkdirSync(join(BUILD, 'vendor', 'fontes'), { recursive: true });
writeFileSync(join(BUILD, 'index.html'), html);
writeFileSync(join(BUILD, 'jogo.js'), modulo);
copyFileSync(join(RAIZ, 'vendor', 'three.module.min.js'), join(BUILD, 'vendor', 'three.module.min.js'));
for (const f of readdirSync(join(RAIZ, 'vendor', 'fontes'))) {
  if (!f.endsWith('.woff2')) continue;
  if (!css.includes(f)) throw new Error(`fonte sem @font-face: ${f}`);
  cpSync(join(RAIZ, 'vendor', 'fontes', f), join(BUILD, 'vendor', 'fontes', f));
}

// ---------------------------------------------------------------- licenças de terceiros
const TERCEIROS = [
  ['three.js 0.160 (MIT): render 3D, em vendor/three.module.min.js', 'vendor/three.LICENSE'],
  ['Big Shoulders Stencil Display (SIL Open Font License 1.1): vendor/fontes/big-shoulders-*', 'vendor/fontes/big-shoulders.OFL.txt'],
  ['IBM Plex Mono (SIL Open Font License 1.1): vendor/fontes/ibm-plex-mono-*', 'vendor/fontes/ibm-plex-mono.OFL.txt'],
];
const partes = ['Hollowhop: O Salto Oco - licenças de terceiros incluídas no jogo', '='.repeat(64), ''];
for (const [titulo, arquivo] of TERCEIROS) {
  partes.push(titulo, '-'.repeat(titulo.length), readFileSync(join(RAIZ, arquivo), 'utf8').trim(), '', '');
}
writeFileSync(join(BUILD, 'LICENCAS.txt'), partes.join('\n'));

// ---------------------------------------------------------------- zip (index.html na raiz)
mkdirSync(DIST, { recursive: true });
const zip = join(DIST, NOME);
rmSync(zip, { force: true });
execFileSync('zip', ['-r', '-q', '-X', zip, '.', '-x', '*.DS_Store', '-x', '*.map'], { cwd: BUILD });
const bytes = readFileSync(zip);
const hash = createHash('sha256').update(bytes).digest('hex');
writeFileSync(`${zip.slice(0, -4)}.sha256`, `${hash}  ${NOME}\n`);
const mb = (n) => (n / 1048576).toFixed(1);
console.log(`${NOME} pronto (${mb(bytes.length)} MB; jogo.js ${mb(Buffer.byteLength(modulo))} MB; sha256 ${hash.slice(0, 12)}…)`);

// ---------------------------------------------------------------- cópia para a central de distribuição
const central = join(RAIZ, '..', 'distribuicao');
if (!existsSync(join(central, 'ferramentas', 'conferir.mjs'))) {
  console.log('central jogos/distribuicao não encontrada: o zip ficou só em distribuicao/');
} else {
  const destino = join(central, 'hollowhop', 'californiagames', 'build');
  mkdirSync(destino, { recursive: true });
  for (const f of readdirSync(destino)) if (/^hollowhop-californiagames-.*\.(zip|sha256)$/.test(f)) rmSync(join(destino, f));
  copyFileSync(zip, join(destino, NOME));
  copyFileSync(`${zip.slice(0, -4)}.sha256`, join(destino, NOME.replace(/\.zip$/, '.sha256')));
  console.log(`copiado para ${destino}`);
}
