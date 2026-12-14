// Registro das dicas 3D por template (um arquivo por família) e por exercício (variações do mesmo template).
// Cada dica diz o que o template 2D não diz: afastamento lateral de mãos e pés, tipo de pegada, câmera,
// equipamento próprio (props3d), troca da pose por uma versão 3D (use/handPath) etc. Ver retarget.js.
import bicepsTriceps from './biceps-triceps.js';
import chest from './chest.js';
import back from './back.js';
import legs from './legs.js';
import glutesCalves from './glutes-calves.js';
import shouldersForearms from './shoulders-forearms.js';
import abs from './abs.js';
import cardio from './cardio.js';
import frontViews from './front-views.js';

const FAMILIES = { bicepsTriceps, chest, back, legs, glutesCalves, shouldersForearms, abs, cardio, frontViews };
export const TEMPLATES = {};
export const BY_ID = {};
for (const f of Object.values(FAMILIES)) {
  Object.assign(TEMPLATES, f.templates || {});
  Object.assign(BY_ID, f.byId || {});
}

const BACK = ['lats', 'midback', 'traps', 'lowback', 'glutes', 'hams'];
/** dicas padrão derivadas do equipamento, dos músculos e da vista do template */
function defaults(tplName, ex, TPL) {
  const tpl = TPL[tplName] || {};
  const A = tpl.A || (tpl.at ? tpl.at(0) : {});
  const front = A.view === 'front';
  const g = ex.gear;
  const h = { hand: 'auto', palm: 'neutral' };
  if (g === 'bb' || g === 'ez' || g === 'sm') Object.assign(h, { gripAuto: 'grip', palm: 'pro', handZ: 17, elbowZ: 19 });
  else if (g === 'db') Object.assign(h, { gripAuto: 'grip', palm: 'neutral', handZ: 19, elbowZ: 20 });
  else if (g === 'cb' || g === 'bd' || g === 'mc' || g === 'pl' || g === 'gr' || g === 'bt' || g === 'bp') Object.assign(h, { gripAuto: g === 'pl' ? 'pinch' : 'grip', palm: 'neutral' });
  const back = (ex.pk || []).some((m) => BACK.includes(m));
  h.cam = front ? { yaw: 58, pitch: 9 } : { yaw: back ? -40 : 34, pitch: 9 };
  // deitado no chão sem aparelho: colchonete
  const lying = !front && Math.abs(((A.t ?? 180) % 180) - 90) < 40 && (A.y ?? 100) > 140 && !(tpl.props || []).length && !tpl.noFloor;
  if (lying) h.mat = { len: 150, width: 56, x: (A.x ?? 100) - 100 };
  return h;
}

const cache = new Map();
/** dicas finais de um exercício (padrão < template < exercício), com cache (guarda o "prepare" de cada uma) */
export function hintsFor(tplName, ex = {}, TPL = {}) {
  const key = tplName + '|' + (ex.id || '') + '|' + (ex.gear || '');
  if (cache.has(key)) return cache.get(key);
  const t = TEMPLATES[tplName] || {};
  const byGear = (t.gears && t.gears[ex.gear]) || {};
  const id = BY_ID[ex.id] || {};
  const h = Object.assign(defaults(tplName, ex, TPL), t, byGear, id);
  delete h.gears;
  if (t.cam || id.cam || byGear.cam) h.cam = Object.assign({}, defaults(tplName, ex, TPL).cam, t.cam, byGear.cam, id.cam);
  cache.set(key, h);
  return h;
}
/** template usado no 3D (um exercício pode ser desenhado com outro template mais fiel) */
export function tplFor(ex) { return (BY_ID[ex.id] && BY_ID[ex.id].tplAs) || ex.tpl; }
