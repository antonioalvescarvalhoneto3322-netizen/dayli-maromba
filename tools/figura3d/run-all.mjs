// Roda o pipeline inteiro: baixa o MakeHuman (CC0), copia o motor 2D e o catálogo, monta o modelo,
// renderiza capas e animações e grava assets/ex3d. Uso: node run-all.mjs [ids|grupo:x|tpl:a,b|all] [--workers N]
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const sel = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'all';
// no Linux o Python costuma se chamar python3; PYTHON escolhe outro
const PY = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
const wi = process.argv.indexOf('--workers');
const workers = wi > 0 ? process.argv[wi + 1] : '4';
const run = (cmd, args) => execFileSync(cmd === 'python' ? PY : cmd, args, { cwd: HERE, stdio: 'inherit' });
const node = (...a) => run(process.execPath, a);
node('baixar-makehuman.mjs');
node('sync-engine.mjs');
node('build-model.mjs');
node('render.mjs', 'covers', sel, '--workers', workers);
run('python', ['-I', 'qa.py', 'covers']);
node('render.mjs', 'anims', sel, '--workers', workers);
run('python', ['-I', 'encode.py', '--q', '72']);
