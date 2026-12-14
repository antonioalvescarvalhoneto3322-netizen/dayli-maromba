// Gera src/figure/ex3d.generated.ts a partir de assets/ex3d/manifest.json (as ilustrações 3D feitas por tools/figura3d).
// O Metro só empacota imagens pedidas com require() literal, por isso o mapa é gerado em vez de montado em tempo de execução.
// uso (na raiz do projeto): node tools/gerar-mapa-3d.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = path.join(root, 'assets', 'ex3d', 'manifest.json');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
const ids = Object.keys(manifest).sort();
const missing = [];
const lines = ids.map((id) => {
  for (const f of ['cover.webp', 'anim.webp']) if (!fs.existsSync(path.join(root, 'assets', 'ex3d', id, f))) missing.push(`${id}/${f}`);
  const p = (f) => `require('../../assets/ex3d/${id}/${f}')`;
  return `  ${JSON.stringify(id)}: { cover: ${p('cover.webp')}, anim: ${p('anim.webp')} },`;
});
if (missing.length) {
  console.error('Arquivos que o manifest cita e não existem:\n' + missing.join('\n'));
  process.exit(1);
}
const out = `/* Gerado por tools/gerar-mapa-3d.mjs a partir de assets/ex3d/manifest.json: não edite à mão.
 * Para cada exercício, a capa 3D (posição final) e a animação (WebP animado). */
export const EX3D: Record<string, { cover: number; anim: number }> = {
${lines.join('\n')}
};
`;
fs.writeFileSync(path.join(root, 'src', 'figure', 'ex3d.generated.ts'), out);
console.log(`${ids.length} ilustrações 3D no mapa`);
