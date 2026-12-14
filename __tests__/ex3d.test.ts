/// <reference types="jest" />
/* Ilustrações 3D (assets/ex3d, feitas por tools/figura3d): todo exercício do catálogo tem capa e animação,
 * os exercícios criados pela pessoa têm a genérica do grupo, o mapa do app está em dia e o tamanho cabe no APK. */
import { EXERCISES, GROUPS } from '@/data/catalog';

declare const require: (m: string) => any;
declare const __dirname: string;
const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, '..', 'assets', 'ex3d');
const manifest: Record<string, { frames: number; periodMs: number; kb: number }> = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
const mapa: string = fs.readFileSync(path.join(__dirname, '..', 'src', 'figure', 'ex3d.generated.ts'), 'utf8');

describe('ilustrações 3D', () => {
  it('todo exercício do catálogo tem capa e animação', () => {
    const faltam = EXERCISES.filter((e) => !manifest[e.id]).map((e) => e.id);
    expect(faltam).toEqual([]);
    for (const id of Object.keys(manifest)) {
      for (const f of ['cover.webp', 'anim.webp']) expect([id, f, fs.existsSync(path.join(dir, id, f))]).toEqual([id, f, true]);
    }
  });
  it('exercícios criados pela pessoa têm a ilustração genérica do grupo', () => {
    for (const g of GROUPS) {
      const gears = g.id === 'cardio' ? ['cd'] : ['bw', 'db'];
      for (const gear of gears) expect(manifest).toHaveProperty([`_custom-${g.id}-${gear}`]);
    }
  });
  it('o mapa usado pelo app (ex3d.generated.ts) está em dia com o manifest', () => {
    const ids = [...mapa.matchAll(/^ {2}"([^"]+)": \{ cover:/gm)].map((m) => m[1]).sort();
    expect(ids).toEqual(Object.keys(manifest).sort());
  });
  it('cabem no APK (até 20 MB no total)', () => {
    let total = 0;
    for (const id of Object.keys(manifest)) for (const f of ['cover.webp', 'anim.webp']) total += fs.statSync(path.join(dir, id, f)).size;
    expect(total / 1048576).toBeLessThanOrEqual(20);
  });
});
