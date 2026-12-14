// Copia o motor 2D do app (só leitura) para build/engine2d.js, expondo as funções internas (solve, mix, poseAt, L...),
// e extrai do catálogo os campos usados pelo pipeline 3D para build/catalog.json.
// Também gera as entradas genéricas dos exercícios criados pela pessoa (_custom-<grupo>-<equip>), a partir de
// TPL_BY_GROUP / PK_BY_GROUP de src/store/model.ts.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '..', '..');
const OUT = path.join(HERE, 'build');
fs.mkdirSync(OUT, { recursive: true });

let src = fs.readFileSync(path.join(REPO, 'src/figure/engine.js'), 'utf8');
const EXPORT = 'export { render, frame, meta, TPL };';
if (!src.includes(EXPORT)) throw new Error('engine.js: a linha de export mudou');
src = src.replace(EXPORT, 'export { render, frame, meta, TPL, solve, mix, poseAt, ik, L, FLOOR, ease, clamp01, frac, vec, ang, stridePos, BK, pedalAt, STP, stairFoot, BELT, TM_F, TM_B };');
fs.writeFileSync(path.join(OUT, 'engine2d.js'), src);

// catálogo: E('id', 'nome', 'grupos', 'local', 'equip', 'template', 'pk', 'sk', ...  (aspas simples ou duplas)
const cat = fs.readFileSync(path.join(REPO, 'src/data/catalog.ts'), 'utf8');
const S = `(?:'([^']*)'|"([^"]*)")`;
const re = new RegExp('^E\\(\\s*' + Array(8).fill(S).join(',\\s*'), 'gm');
const split = (s) => (s ? s.split(',').map((x) => x.trim()).filter(Boolean) : []);
const list = [];
let m;
while ((m = re.exec(cat))) {
  const f = (i) => m[2 * i - 1] ?? m[2 * i];
  list.push({ id: f(1), name: f(2), groups: split(f(3)), group: split(f(3))[0], gear: f(5), tpl: f(6), pk: split(f(7)), sk: split(f(8)) });
}
const nE = (cat.match(/^E\(/gm) || []).length;
if (nE !== list.length) throw new Error(`catálogo: ${nE} linhas E( mas só ${list.length} lidas`);

// exercícios da pessoa: um genérico por grupo (peso corporal e com carga; cardio só 'cd')
const model = fs.readFileSync(path.join(REPO, 'src/store/model.ts'), 'utf8');
const rec = (name) => {
  const body = model.match(new RegExp(`const ${name}[^=]*=\\s*\\{([\\s\\S]*?)\\};`))[1];
  return Object.fromEntries([...body.matchAll(/(\w+):\s*'([^']*)'/g)].map((x) => [x[1], x[2]]));
};
const TPL_BY_GROUP = rec('TPL_BY_GROUP'), PK_BY_GROUP = rec('PK_BY_GROUP');
for (const [g, tpl] of Object.entries(TPL_BY_GROUP)) {
  for (const gear of g === 'cardio' ? ['cd'] : ['bw', 'db']) {
    list.push({ id: `_custom-${g}-${gear}`, name: `Genérico ${g} (${gear})`, groups: [g], group: g, gear, tpl, pk: [PK_BY_GROUP[g]], sk: [], custom: true });
  }
}
fs.writeFileSync(path.join(OUT, 'catalog.json'), JSON.stringify(list, null, 1));
console.log('motor copiado; catálogo:', nE, 'exercícios +', list.length - nE, 'genéricos; templates:', new Set(list.map((e) => e.tpl)).size);
