// Baixa os arquivos CC0 do MakeHuman (malha base, esqueleto, pesos e "targets" de forma) usados pelo boneco 3D,
// cada um numa pasta própria em dl/, junto com os textos de licença do repositório oficial.
// São só dados: build-model.mjs lê esses arquivos como texto/JSON; nada daqui é executado.
// Fonte: https://github.com/makehumancommunity/makehuman (branch master) — ativos sob CC0 1.0 (ver LICENSE.md, seção C).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DL = path.join(HERE, 'dl');
const RAW = 'https://raw.githubusercontent.com/makehumancommunity/makehuman/master';
const D = `${RAW}/makehuman/data`;
const T = `${D}/targets`;

const FILES = [
  ['mh-license', 'LICENSE.md', `${RAW}/LICENSE.md`],
  ['mh-license', 'LICENSE.ASSETS.md', `${RAW}/LICENSE.ASSETS.md`],
  ['mh-base-obj', 'base.obj', `${D}/3dobjs/base.obj`],
  ['mh-skel', 'default.mhskel', `${D}/rigs/default.mhskel`],
  ['mh-weights', 'default_weights.mhw', `${D}/rigs/default_weights.mhw`],
];
const targets = [
  ...['caucasian-male-young', 'african-male-young', 'asian-male-young', 'universal-male-young-maxmuscle-averageweight',
    'universal-male-young-maxmuscle-minweight', 'universal-male-young-averagemuscle-minweight'].map((n) => [n, `macrodetails/${n}`]),
  ...['male-young-averagemuscle-averageweight', 'male-young-averagemuscle-minweight', 'male-young-maxmuscle-averageweight', 'male-young-maxmuscle-minweight']
    .map((n) => [`${n}-idealproportions`, `macrodetails/proportions/${n}-idealproportions`]),
  ...['torso-vshape-incr', 'torso-muscle-pectoral-incr', 'torso-muscle-dorsi-incr'].map((n) => [n, `torso/${n}`]),
  ...['measure-waist-circ-decr', 'measure-shoulder-dist-incr', 'measure-neck-circ-incr'].map((n) => [n, `measure/${n}`]),
  ...['l', 'r'].flatMap((s) => ['upperarm-muscle-incr', 'upperarm-shoulder-muscle-incr', 'lowerarm-muscle-incr', 'upperleg-muscle-incr', 'lowerleg-muscle-incr']
    .map((n) => [`${s}-${n}`, `armslegs/${s}-${n}`])),
];
for (const [n, p] of targets) FILES.push([`mh-t-${n}`, `${n}.target`, `${T}/${p}.target`]);

let ok = 0;
for (const [dir, name, url] of FILES) {
  const d = path.join(DL, dir), f = path.join(d, name);
  if (fs.existsSync(f) && fs.statSync(f).size > 0) { ok++; continue; }
  fs.mkdirSync(d, { recursive: true });
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  ok++;
}
// confere a licença: todo arquivo de dados do MakeHuman traz o aviso CC0 no cabeçalho
const bad = FILES.filter(([dir, name]) => !name.startsWith('LICENSE') && !fs.readFileSync(path.join(DL, dir, name), 'utf8').includes('CC0'));
if (bad.length) throw new Error('arquivos sem aviso CC0: ' + bad.map((b) => b[1]).join(', '));
console.log(`MakeHuman: ${ok} arquivos em ${DL} (todos com aviso CC0)`);
