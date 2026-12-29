#!/usr/bin/env node
// Checagem rápida do jogo.html antes de empacotar: sintaxe do módulo e os ganchos do portal no lugar.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fonte = readFileSync(join(RAIZ, 'jogo.html'), 'utf8');
const ini = fonte.indexOf('<script type="module">\n');
const fim = fonte.lastIndexOf('</script>');
if (ini < 0 || fim < ini) throw new Error('não achei o <script type="module"> do jogo.html');
const modulo = fonte.slice(ini + '<script type="module">\n'.length, fim);

const pasta = mkdtempSync(join(tmpdir(), 'hollowhop-'));
try {
  writeFileSync(join(pasta, 'jogo.mjs'), modulo);
  execFileSync(process.execPath, ['--check', join(pasta, 'jogo.mjs')], { stdio: 'inherit' });
} finally {
  rmSync(pasta, { recursive: true, force: true });
}

// Cada gancho do portal precisa existir uma vez: se uma edição o apagar, o jogo continua rodando e o QA reprova.
const GANCHOS = {
  'fim do carregamento': 'Portal.pronto()',
  'gameplay pelo setMode': 'Portal.modo(m)',
  'intervalo no fim da partida': "Portal.medir('capitulo', String(CH), win ? 'vitoria' : 'derrota'); Portal.intervalo();",
  'intervalo ao sair da pausa': 'if (sair) Portal.intervalo();',
  'sinais do portal': 'Portal.ligar();',
  'ciclo congelado': 'Portal.gelo || window.__manual',
  'som pelo último nó': 'connect(this.saida).connect(c.destination)',
};
let falhas = 0;
for (const [oQue, trecho] of Object.entries(GANCHOS)) {
  const n = modulo.split(trecho).length - 1;
  if (n !== 1) { console.error(`✘ ${oQue}: esperava 1 "${trecho}", achei ${n}`); falhas++; }
}
if (falhas) process.exit(1);
console.log(`jogo.html ok: módulo de ${(modulo.length / 1048576).toFixed(1)} MB sem erro de sintaxe, ${Object.keys(GANCHOS).length} ganchos do portal no lugar`);
