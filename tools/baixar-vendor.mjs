#!/usr/bin/env node
// Baixa para vendor/ o que o jogo.html carrega de fora (three.js do jsDelivr e as fontes do Google Fonts), para o
// pacote do portal não depender de outro domínio. Só precisa rodar de novo se a versão do three ou as fontes mudarem:
// os arquivos de vendor/ ficam guardados no projeto e o empacotador trabalha sem rede.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const VENDOR = join(RAIZ, 'vendor');
const THREE = '0.160.0';
const FONTES = 'https://fonts.googleapis.com/css2?family=Big+Shoulders+Stencil+Display:wght@800&family=IBM+Plex+Mono:wght@400;600&display=swap';
// O jogo só tem texto em português: latim, latim estendido e os símbolos de caixa bastam.
const SUBCONJUNTOS = new Set(['latin', 'latin-ext', 'symbols2']);
const NAVEGADOR = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

async function baixar(url, comoTexto = false) {
  const r = await fetch(url, { headers: { 'User-Agent': NAVEGADOR } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return comoTexto ? r.text() : Buffer.from(await r.arrayBuffer());
}

mkdirSync(join(VENDOR, 'fontes'), { recursive: true });
writeFileSync(join(VENDOR, 'three.module.min.js'), await baixar(`https://cdn.jsdelivr.net/npm/three@${THREE}/build/three.module.min.js`));
writeFileSync(join(VENDOR, 'three.LICENSE'), await baixar(`https://cdn.jsdelivr.net/npm/three@${THREE}/LICENSE`));
writeFileSync(join(VENDOR, 'fontes', 'big-shoulders.OFL.txt'), await baixar('https://raw.githubusercontent.com/google/fonts/main/ofl/bigshouldersstencil/OFL.txt'));
writeFileSync(join(VENDOR, 'fontes', 'ibm-plex-mono.OFL.txt'), await baixar('https://raw.githubusercontent.com/google/fonts/main/ofl/ibmplexmono/OFL.txt'));

// O CSS do Google vem em blocos "/* subconjunto */ @font-face {...}": ficam os subconjuntos úteis, com a URL trocada
// por um arquivo local de nome legível.
const css = await baixar(FONTES, true);
const blocos = [...css.matchAll(/\/\* ([a-z0-9-]+) \*\/\s*(@font-face \{[^}]+\})/g)];
let local = '';
for (const [, sub, bloco] of blocos) {
  if (!SUBCONJUNTOS.has(sub)) continue;
  const familia = /font-family: '([^']+)'/.exec(bloco)[1];
  const peso = /font-weight: (\d+)/.exec(bloco)[1];
  const url = /url\((https:[^)]+)\)/.exec(bloco)[1];
  const nome = `${familia.toLowerCase().replace(/ /g, '-')}-${peso}-${sub}.woff2`;
  writeFileSync(join(VENDOR, 'fontes', nome), await baixar(url));
  local += bloco.replace(url, `fontes/${nome}`).replace(/\n\s*/g, ' ') + '\n';
  console.log(nome);
}
if (!local) throw new Error('o CSS do Google Fonts veio sem blocos @font-face');
writeFileSync(join(VENDOR, 'fontes.css'), local);
console.log(`three ${THREE} e ${local.trim().split('\n').length} fontes em ${VENDOR}`);
