// Renderiza capas e animações dos exercícios (Chrome headless + SwiftShader).
// Uso: node render.mjs covers|anims [ids separados por vírgula | grupo:<g> | all | custom] [--workers N]
//  covers -> out/covers/<id>.webp            (depois: python -I qa.py para as folhas de conferência)
//  anims  -> out/frames/<id>/fNN.png + anim.json (depois: python -I encode.py para assets/ex3d)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { openPage, saveDataUrl } from './shoot.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'out');
const args = process.argv.slice(2);
const mode = args[0];
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : def; };
const CAT = JSON.parse(fs.readFileSync(path.join(HERE, 'build', 'catalog.json'), 'utf8'));
const ENGINE_META = await import('./build/engine2d.js').then((E) => (id) => {
  const ex = CAT.find((e) => e.id === id);
  const T = E.TPL[ex.tpl];
  return { cycle: !!T.at, hold: !!T.hold, period: T.period || (T.at ? 1200 : T.hold ? 4600 : 3400), coverK: T.coverK ?? 0.5 };
});

function pickIds(sel) {
  if (!sel || sel === 'all') return CAT.map((e) => e.id);
  if (sel === 'custom') return CAT.filter((e) => e.custom).map((e) => e.id);
  if (sel.startsWith('grupo:')) return CAT.filter((e) => e.group === sel.slice(6)).map((e) => e.id);
  if (sel.startsWith('tpl:')) { const t = sel.slice(4).split(','); return CAT.filter((e) => t.includes(e.tpl)).map((e) => e.id); }
  return sel.split(',');
}

// mesmo tempo de src/figure/timing.ts, com menos passos (no máximo 20 quadros únicos por volta)
const AB_STEPS = 11, ENTER_STEPS = 6, HOLD_STEPS = 10, CYCLE_STEPS = 16;
export function schedule(meta) {
  const N = 480, seq = [];
  const q = (k, n) => Math.round(Math.max(0, Math.min(1, k)) * n) / n;
  for (let i = 0; i < N; i++) {
    const p = i / N;
    let f;
    if (meta.cycle) f = { k: Math.floor(p * CYCLE_STEPS) / CYCLE_STEPS, hold: null };
    else if (meta.hold) {
      if (p < 0.18) f = { k: q(p / 0.18, ENTER_STEPS), hold: null };
      else if (p < 0.82) f = { k: 1, hold: Math.ceil(((p - 0.18) / 0.64) * HOLD_STEPS) / HOLD_STEPS };
      else f = { k: q(1 - (p - 0.82) / 0.18, ENTER_STEPS), hold: null };
    } else if (p < 0.32) f = { k: q(p / 0.32, AB_STEPS), hold: null };
    else if (p < 0.44) f = { k: 1, hold: null };
    else if (p < 0.88) f = { k: q(1 - (p - 0.44) / 0.44, AB_STEPS), hold: null };
    else f = { k: 0, hold: null };
    if (f.hold === 0) f.hold = null;
    const last = seq[seq.length - 1], ms = meta.period / N;
    if (last && last.k === f.k && last.hold === f.hold) last.ms += ms;
    else seq.push(Object.assign(f, { ms }));
  }
  if (seq.length > 1 && seq[0].k === seq[seq.length - 1].k && seq[0].hold === seq[seq.length - 1].hold) seq[0].ms += seq.pop().ms;
  for (const s of seq) s.ms = Math.round(s.ms);
  return seq;
}

async function work(ids, port) {
  const { page, close } = await openPage(port);
  const t0 = Date.now();
  let n = 0;
  for (const id of ids) {
    const meta = ENGINE_META(id);
    try {
      if (mode === 'covers') {
        const [u] = await page.evaluate(([id, k]) => window.renderSet(id, [{ k, hold: null }], { fmt: 'image/webp', q: 0.8 }), [id, meta.cycle ? meta.coverK : 1]);
        saveDataUrl(u, path.join(OUT, 'covers', id + '.webp'));
      } else if (mode === 'anims') {
        const seq = schedule(meta);
        const key = (f) => `${f.k}|${f.hold}`;
        const uniq = [...new Map(seq.map((f) => [key(f), f])).values()].sort((a, b) => a.k - b.k || (a.hold ?? -1) - (b.hold ?? -1));
        const dir = path.join(OUT, 'frames', id);
        fs.rmSync(dir, { recursive: true, force: true });
        const urls = await page.evaluate(([id, fr]) => window.renderSet(id, fr, { fmt: 'image/png' }), [id, uniq.map((f) => ({ k: f.k, hold: f.hold }))]);
        const names = new Map();
        uniq.forEach((f, i) => { const nm = 'f' + String(i).padStart(2, '0'); names.set(key(f), nm); saveDataUrl(urls[i], path.join(dir, nm + '.png')); });
        const cover = await page.evaluate(([id, k]) => window.renderSet(id, [{ k, hold: null }], { fmt: 'image/webp', q: 0.8 }), [id, meta.cycle ? meta.coverK : 1]);
        saveDataUrl(cover[0], path.join(dir, 'cover.webp'));
        fs.writeFileSync(path.join(dir, 'anim.json'), JSON.stringify({ id, meta, unique: uniq.length, frames: seq.map((f) => ({ file: names.get(key(f)), k: f.k, hold: f.hold, ms: f.ms })) }, null, 1));
      }
      n++;
    } catch (e) {
      console.log('ERRO', id, String(e.message || e).slice(0, 300));
    }
    if (n % 10 === 0) console.log(`[${port}] ${n}/${ids.length} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  await close();
  console.log(`[${port}] pronto: ${n}/${ids.length} em ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const ids = pickIds(opt('ids', args[1] && !args[1].startsWith('--') ? args[1] : 'all'));
  const workers = +opt('workers', 1);
  const port = +opt("port", 8770);
  if (workers > 1) {
    const chunks = Array.from({ length: workers }, (_, i) => ids.filter((_, j) => j % workers === i));
    await Promise.all(chunks.map((c, i) => new Promise((ok) => {
      const p = spawn(process.execPath, [fileURLToPath(import.meta.url), mode, '--ids', c.join(','), '--port', String(port + 1 + i)], { stdio: 'inherit' });
      p.on('exit', ok);
    })));
  } else await work(ids, port);
}
