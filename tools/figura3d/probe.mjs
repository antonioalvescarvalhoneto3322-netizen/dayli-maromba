// Diagnóstico: node probe.mjs <id> <k> [k...] -> posições de mãos/pés/quadril
import { openPage } from './shoot.mjs';
const [id, ...ks] = process.argv.slice(2);
const { page, close } = await openPage(8790);
for (const k of ks) console.log(id, k, JSON.stringify(await page.evaluate(([id, k]) => window.frameInfo(id, +k), [id, k])));
await close();
