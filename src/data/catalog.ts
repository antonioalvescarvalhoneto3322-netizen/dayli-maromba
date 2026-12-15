/* Catálogo de exercícios — fonte única de dados (gerado a partir de prototype/catalog.js).
 * Para adicionar um exercício: acrescente uma linha E(...) no grupo certo. O id precisa ser único
 * (o carregamento falha se houver duplicata) e é também o nome do arquivo de capa: <id>.webp
 *
 * E(id, nome, grupos, local, equipamento, template, músculosDesenho(prim), músculosDesenho(sec),
 *   músculoPrincipal, músculosSecundários, dificuldade, equipamentoTexto, passos[], extras)
 *  - grupos: 'biceps,peito' (o primeiro é o principal; o exercício aparece nos dois filtros)
 *  - local: 'a' academia | 'c' casa | 'ac' ambos
 *  - passos[0] = posição inicial; demais = execução
 *  - Cardio (grupo 'cardio'): só tem cronômetro (sem séries, repetições nem carga); o tempo vai para o relatório de cardio.
 */
export type GroupId =
  | 'biceps' | 'triceps' | 'antebraco' | 'peito' | 'costas' | 'dorsais' | 'ombros'
  | 'quadriceps' | 'posterior' | 'gluteos' | 'panturrilha' | 'abdomen' | 'cardio';
export type GearCode = 'bb' | 'ez' | 'db' | 'cb' | 'mc' | 'sm' | 'bd' | 'mb' | 'pl' | 'gr' | 'bp' | 'bt' | 'bw' | 'cd';
export type Place = 'academia' | 'casa';
export type Group = { id: GroupId; name: string; future?: boolean };
export type Exercise = {
  id: string;
  name: string;
  groups: GroupId[];
  group: GroupId;
  loc: Place[];
  gear: GearCode;
  tpl: string;
  pk: string[];
  sk: string[];
  prim: string;
  sec: string;
  diff: string;
  equip: string;
  start: string;
  steps: string[];
  resp: string;
  err: string[];
  seg: string;
  nota: string;
  cal: boolean;
  image: string;
  custom?: boolean;
};
type Extra = { err?: string[]; resp?: string; seg?: string; nota?: string };

export const GROUPS: Group[] = [
  { id: 'biceps', name: 'Bíceps' },
  { id: 'triceps', name: 'Tríceps' },
  { id: 'antebraco', name: 'Antebraço' },
  { id: 'peito', name: 'Peito' },
  { id: 'costas', name: 'Costas' },
  { id: 'dorsais', name: 'Dorsais' },
  { id: 'ombros', name: 'Ombros' },
  { id: 'quadriceps', name: 'Quadríceps' },
  { id: 'posterior', name: 'Posterior de perna' },
  { id: 'gluteos', name: 'Glúteos' },
  { id: 'panturrilha', name: 'Panturrilha' },
  { id: 'abdomen', name: 'Abdômen' },
  { id: 'cardio', name: 'Cardio' },
];
export const GEAR: Record<GearCode, string> = {
  bb: 'Barra', ez: 'Barra W', db: 'Halteres', cb: 'Polia / cabo', mc: 'Máquina', sm: 'Smith', bd: 'Elástico',
  mb: 'Miniband', pl: 'Anilhas', gr: 'Hand grip (mola)', bp: 'Mochila', bt: 'Garrafas de água', bw: 'Peso corporal', cd: 'Aparelho de cardio',
};
/** Exercício de cardio: só cronômetro, sem séries, repetições nem carga. */
export const isCardio = (e?: Pick<Exercise, 'group'> | null) => e?.group === 'cardio';
export const DIFF: Record<'I' | 'M' | 'A', string> = { I: 'Iniciante', M: 'Intermediário', A: 'Avançado' };

const ERR: Record<string, string[]> = {
  biceps: ['Balançar o tronco para levantar o peso.', 'Afastar ou avançar os cotovelos durante a subida.', 'Usar carga acima da sua capacidade.', 'Soltar o peso rapidamente na descida.'],
  triceps: ['Abrir os cotovelos durante a extensão.', 'Mover o ombro junto com o braço.', 'Descer o peso sem controle.', 'Travar os cotovelos com impacto no final.'],
  posterior: ['Arredondar a lombar.', 'Tirar o quadril do apoio (nas máquinas).', 'Fazer o movimento rápido demais.', 'Usar impulso para voltar.'],
  quadriceps: ['Deixar os joelhos caírem para dentro.', 'Tirar os calcanhares do chão.', 'Arredondar a coluna.', 'Travar os joelhos bruscamente no topo.'],
  gluteos: ['Hiperestender a lombar no topo.', 'Não contrair os glúteos no final do movimento.', 'Usar impulso em vez de controle.', 'Deixar os joelhos caírem para dentro.'],
  panturrilha: ['Fazer só meio movimento (amplitude curta).', 'Quicar no fundo do movimento.', 'Dobrar os joelhos para ajudar (nas variações em pé).', 'Executar rápido demais.'],
  peito: ['Tirar as escápulas e os ombros do apoio.', 'Quicar o peso no peito.', 'Abrir os cotovelos a 90° do tronco.', 'Arquear exageradamente a lombar.'],
  costas: ['Arredondar a coluna.', 'Puxar só com os braços, sem aproximar as escápulas.', 'Usar impulso do tronco.', 'Encolher os ombros durante a puxada.'],
  ombros: ['Arquear a lombar para empurrar ou elevar o peso.', 'Subir os ombros em direção às orelhas.', 'Usar impulso do corpo.', 'Usar carga acima da sua capacidade.'],
  antebraco: ['Usar amplitude curta.', 'Mover o cotovelo ou o braço junto.', 'Fazer o movimento rápido demais.', 'Usar carga acima da capacidade.'],
  abdomen: ['Puxar o pescoço com as mãos.', 'Usar impulso.', 'Prender a respiração.', 'Arquear a lombar.'],
  dorsais: ['Puxar a barra atrás da nuca.', 'Inclinar demais o tronco para trás.', 'Balançar o corpo para subir.', 'Não estender os braços no retorno.'],
  cardio: ['Começar forte demais, sem aquecer.', 'Apoiar o peso do corpo nos apoios das mãos.', 'Curvar as costas.', 'Parar de repente, sem diminuir o ritmo.'],
};
const RESP: Record<string, string> = {
  biceps: 'Expire ao subir o peso e inspire ao descer.',
  triceps: 'Expire ao estender os cotovelos e inspire ao voltar.',
  posterior: 'Inspire antes de descer ou flexionar e expire ao voltar à posição inicial.',
  quadriceps: 'Inspire na descida e expire ao empurrar o chão (ou a plataforma) para subir.',
  gluteos: 'Expire ao elevar o quadril ou estender a perna e inspire ao retornar.',
  panturrilha: 'Expire ao subir os calcanhares e inspire ao descer.',
  peito: 'Inspire ao descer o peso e expire ao empurrar.',
  costas: 'Expire ao puxar e inspire ao retornar com controle.',
  dorsais: 'Expire ao puxar e inspire ao estender os braços.',
  ombros: 'Expire ao empurrar ou elevar o peso e inspire ao descer.',
  antebraco: 'Expire ao flexionar o punho ou apertar e inspire ao voltar. Nas sustentações, respire de forma contínua.',
  abdomen: 'Expire ao contrair o abdômen e inspire ao voltar.',
  cardio: 'Respire de forma ritmada. Se não conseguir falar frases curtas, diminua o ritmo.',
};
const SAFE_BASE = 'Escolha uma carga adequada à sua capacidade: não existe carga universal. Interrompa o exercício se sentir dor articular.';

export const EXERCISES: Exercise[] = [];
const ids = new Set<string>();
function E(
  id: string, name: string, groups: string, loc: string, gear: GearCode, tpl: string, pk: string, sk: string,
  prim: string, sec: string, diff: 'I' | 'M' | 'A', equip: string, steps: string[], x: Extra = {},
) {
  if (ids.has(id)) throw new Error('Exercício duplicado: ' + id);
  ids.add(id);
  const gs = groups.split(',') as GroupId[];
  EXERCISES.push({
    id, name, groups: gs, group: gs[0], loc: loc.split('').map((c) => (c === 'a' ? 'academia' : 'casa')) as Place[],
    gear, tpl, pk: pk ? pk.split(',') : [], sk: sk ? sk.split(',') : [], prim, sec, diff: DIFF[diff], equip,
    start: steps[0], steps: steps.slice(1), resp: x.resp || RESP[gs[0]], err: x.err || ERR[gs[0]],
    seg: x.seg ? x.seg + ' ' + SAFE_BASE : SAFE_BASE, nota: x.nota || '', cal: gear === 'bw', image: id + '.webp',
  });
}

// ============ BÍCEPS ============
E('rosca-direta-barra', 'Rosca direta com barra', 'biceps', 'a', 'bb', 'curl', 'biceps', 'forearm', 'Bíceps braquial', 'Braquial e braquiorradial', 'I', 'Barra reta',
  ['Em pé, segure a barra com as mãos na largura dos ombros e as palmas voltadas para cima, braços estendidos.', 'Mantenha os cotovelos próximos ao tronco.', 'Flexione os cotovelos, levando a barra em direção aos ombros.', 'Retorne lentamente à posição inicial.'],
  { err: ['Balançar o tronco para levantar a barra.', 'Movimentar excessivamente os cotovelos.', 'Utilizar carga acima da capacidade.', 'Soltar o peso rapidamente.'] });
E('rosca-direta-barra-w', 'Rosca direta com barra W', 'biceps', 'a', 'ez', 'curl', 'biceps', 'forearm', 'Bíceps braquial', 'Braquial e braquiorradial', 'I', 'Barra W',
  ['Em pé, segure a barra W nas posições anguladas, braços estendidos.', 'Mantenha os braços próximos ao corpo.', 'Flexione os cotovelos até aproximar a barra dos ombros.', 'Desça controladamente.'],
  { nota: 'A pegada angulada reduz a tensão nos punhos em relação à barra reta.' });
E('rosca-alternada-halteres', 'Rosca alternada com halteres', 'biceps', 'a', 'db', 'curl_alt', 'biceps', 'forearm', 'Bíceps braquial', 'Braquial e braquiorradial', 'I', 'Halteres',
  ['Em pé, segure um halter em cada mão com os braços estendidos ao lado do corpo.', 'Flexione um cotovelo de cada vez, girando a palma da mão para cima durante a subida.', 'Desça com controle.', 'Alterne os braços.']);
E('rosca-simultanea-halteres', 'Rosca simultânea com halteres', 'biceps', 'a', 'db', 'curl', 'biceps', 'forearm', 'Bíceps braquial', 'Braquial e braquiorradial', 'I', 'Halteres',
  ['Em pé, segure um halter em cada mão com os braços estendidos.', 'Flexione os dois cotovelos simultaneamente.', 'Leve os halteres em direção aos ombros.', 'Retorne lentamente.']);
E('rosca-martelo', 'Rosca martelo', 'biceps,antebraco', 'ac', 'db', 'curl', 'biceps,forearm', '', 'Braquial e braquiorradial', 'Bíceps braquial', 'I', 'Halteres',
  ['Em pé, segure os halteres com as palmas voltadas uma para a outra (pegada neutra).', 'Mantenha os cotovelos próximos ao tronco.', 'Flexione os braços sem girar os punhos.', 'Retorne controladamente.'],
  { nota: 'Cadastro único para "Rosca martelo" (academia) e "Rosca martelo com halteres" (casa). Também aparece em Antebraços.' });
E('rosca-concentrada', 'Rosca concentrada', 'biceps', 'ac', 'db', 'concentration', 'biceps', 'forearm', 'Bíceps braquial', 'Braquial', 'I', 'Halter e banco ou cadeira',
  ['Sente-se, incline o tronco e apoie o cotovelo na parte interna da coxa, segurando um halter.', 'Flexione o cotovelo levando o peso em direção ao ombro.', 'Contraia o bíceps no topo.', 'Desça lentamente até estender o braço.'],
  { nota: 'Cadastro único para "Rosca concentrada" (academia) e "Rosca concentrada sentado" (casa).' });
E('rosca-scott-maquina', 'Rosca Scott na máquina', 'biceps', 'a', 'mc', 'preacher', 'biceps', 'forearm', 'Bíceps braquial', 'Braquial', 'I', 'Máquina Scott',
  ['Sente-se e apoie a parte de trás dos braços no suporte inclinado, segurando as alças.', 'Flexione os cotovelos levando o peso para cima.', 'Contraia no topo sem tirar os braços do apoio.', 'Retorne sem deixar o peso despencar.']);
E('rosca-scott-barra-w', 'Rosca Scott com barra W', 'biceps', 'a', 'ez', 'preacher', 'biceps', 'forearm', 'Bíceps braquial', 'Braquial', 'M', 'Banco Scott e barra W',
  ['Sente-se no banco Scott, apoie os braços no suporte e segure a barra W.', 'Flexione os cotovelos.', 'Leve a barra até perto dos ombros.', 'Retorne lentamente, mantendo os braços apoiados.'],
  { seg: 'Não estenda os cotovelos de forma brusca no final da descida.' });
// id antigo mantido ('rosca-cabo') para não perder treinos e histórico de quem já usava o exercício
E('rosca-cabo', 'Rosca saco (na polia)', 'biceps', 'a', 'cb', 'curl', 'biceps', 'forearm', 'Bíceps braquial', 'Braquial e braquiorradial', 'I', 'Polia baixa com barra ou puxador',
  ['Em pé, de frente para a polia baixa, segure a barra ou o puxador com os braços estendidos.', 'Mantenha os cotovelos junto ao corpo.', 'Flexione os cotovelos levando o acessório em direção ao peito.', 'Retorne controladamente.'],
  { nota: 'Também chamada de rosca na polia ou rosca no cabo.' });
E('rosca-martelo-corda', 'Rosca martelo na corda', 'biceps,antebraco', 'a', 'cb', 'curl', 'biceps,forearm', '', 'Braquial e braquiorradial', 'Bíceps braquial', 'I', 'Polia baixa com corda',
  ['Prenda a corda na polia baixa e segure suas extremidades com pegada neutra.', 'Mantenha os cotovelos junto ao tronco.', 'Flexione os cotovelos.', 'Retorne lentamente.']);
E('rosca-inversa-barra', 'Rosca inversa com barra', 'antebraco,biceps', 'a', 'bb', 'curl', 'forearm', 'biceps', 'Braquiorradial', 'Bíceps braquial e braquial', 'M', 'Barra reta ou W',
  ['Em pé, segure a barra com as palmas voltadas para baixo (pegada pronada).', 'Mantenha os cotovelos junto ao corpo.', 'Flexione os cotovelos.', 'Retorne à posição inicial com controle.'],
  { nota: 'Listado em Bíceps e em Antebraços: um só cadastro.' });
E('rosca-spider', 'Rosca spider', 'biceps', 'a', 'db', 'spider', 'biceps', '', 'Bíceps braquial', 'Braquial', 'M', 'Banco inclinado e halteres',
  ['Apoie o peito em um banco inclinado, com os braços apontados para o chão segurando os halteres.', 'Flexione os cotovelos levando os halteres para cima.', 'Mantenha os braços perpendiculares ao chão.', 'Desça controladamente.']);
E('rosca-direta-elastico', 'Rosca direta com elástico', 'biceps', 'c', 'bd', 'curl', 'biceps', 'forearm', 'Bíceps braquial', 'Braquial e braquiorradial', 'I', 'Elástico/faixa de resistência',
  ['Pise no centro do elástico e segure as pontas com as palmas para cima, braços estendidos.', 'Mantenha os cotovelos estáveis ao lado do tronco.', 'Flexione os cotovelos até a altura dos ombros.', 'Desça devagar sem deixar o elástico puxar você.']);
E('rosca-alternada-garrafas', 'Rosca alternada com garrafas de água', 'biceps', 'c', 'bt', 'curl_alt', 'biceps', 'forearm', 'Bíceps braquial', 'Braquial', 'I', 'Duas garrafas cheias (água ou areia)',
  ['Em pé, segure uma garrafa cheia em cada mão, braços ao lado do corpo.', 'Flexione um cotovelo de cada vez, girando a palma para cima.', 'Desça com controle.', 'Alterne os braços sem balançar o tronco.']);
E('rosca-isometrica-elastico', 'Rosca isométrica com elástico', 'biceps', 'c', 'bd', 'curl_iso', 'biceps', 'forearm', 'Bíceps braquial', 'Braquial', 'I', 'Elástico',
  ['Pise no elástico e segure as pontas com as palmas para cima.', 'Flexione os cotovelos até 90°.', 'Segure a posição pelo tempo definido (ex.: 20–40 s) sem mover os cotovelos.', 'Relaxe lentamente.'],
  { resp: 'Respire de forma contínua durante a sustentação; não prenda o ar.' });

// ============ TRÍCEPS ============
E('triceps-pulley-barra', 'Tríceps pulley com barra', 'triceps', 'a', 'cb', 'pushdown', 'triceps', '', 'Tríceps braquial', 'Ancôneo', 'I', 'Polia alta com barra',
  ['Fique de frente para a polia alta e segure a barra com as palmas voltadas para baixo.', 'Mantenha os cotovelos próximos ao tronco.', 'Estenda os cotovelos empurrando a barra para baixo.', 'Retorne lentamente.']);
E('triceps-pulley-corda', 'Tríceps pulley com corda', 'triceps', 'a', 'cb', 'pushdown', 'triceps', '', 'Tríceps braquial', 'Ancôneo', 'I', 'Polia alta com corda',
  ['De frente para a polia alta, segure as extremidades da corda.', 'Mantenha os cotovelos fixos.', 'Estenda os braços para baixo.', 'Afaste levemente as pontas da corda no final do movimento e retorne.']);
E('triceps-frances-unilateral', 'Tríceps francês unilateral', 'triceps', 'a', 'db', 'overhead_one', 'triceps', '', 'Tríceps braquial (cabeça longa)', 'Ancôneo', 'I', 'Halter',
  ['Segure um halter com uma mão acima da cabeça, braço estendido.', 'Flexione o cotovelo levando o peso atrás da cabeça.', 'Estenda novamente o braço.', 'Mantenha o cotovelo apontado para cima durante todo o movimento.']);
E('triceps-frances-halter', 'Tríceps francês com halter', 'triceps', 'ac', 'db', 'overhead', 'triceps', '', 'Tríceps braquial (cabeça longa)', 'Ancôneo', 'I', 'Halter',
  ['Segure um halter com as duas mãos acima da cabeça.', 'Flexione os cotovelos levando o peso atrás da cabeça.', 'Estenda os braços novamente.', 'Mantenha os cotovelos apontados para cima.'],
  { nota: 'Aparece na lista de academia e de casa: cadastrado uma única vez com os dois locais.' });
E('triceps-testa-barra-w', 'Tríceps testa com barra W', 'triceps', 'a', 'ez', 'skull', 'triceps', '', 'Tríceps braquial', 'Ancôneo', 'M', 'Banco reto e barra W',
  ['Deite-se em um banco e segure a barra acima do peito, braços estendidos.', 'Flexione os cotovelos levando a barra em direção à testa.', 'Mantenha os cotovelos apontados para o teto.', 'Estenda os braços novamente.'],
  { seg: 'Use carga moderada e controle total; a barra passa perto do rosto.' });
E('triceps-testa-halteres', 'Tríceps testa com halteres', 'triceps', 'a', 'db', 'skull', 'triceps', '', 'Tríceps braquial', 'Ancôneo', 'M', 'Banco reto e halteres',
  ['Deite-se no banco segurando dois halteres acima do peito.', 'Flexione os cotovelos levando os pesos ao lado da cabeça.', 'Mantenha os braços parados.', 'Estenda os braços.']);
E('mergulho-paralelas', 'Mergulho nas paralelas', 'triceps,peito', 'a', 'bw', 'dips', 'triceps', 'chest,delts', 'Tríceps braquial', 'Peitoral maior e deltoide anterior', 'M', 'Barras paralelas (ou máquina com assistência)',
  ['Apoie as mãos nas barras paralelas e mantenha o corpo suspenso, braços estendidos.', 'Flexione os cotovelos descendo controladamente.', 'Desça até cerca de 90° nos cotovelos.', 'Empurre o corpo para retornar.'],
  { seg: 'Utilize assistência (máquina ou elástico) caso necessário. Evite descer além do confortável para os ombros.' });
E('triceps-coice-halter', 'Tríceps coice com halter', 'triceps', 'ac', 'db', 'kickback', 'triceps', '', 'Tríceps braquial', 'Deltoide posterior', 'I', 'Halter(es)',
  ['Incline o tronco, mantendo a coluna neutra e o braço junto ao corpo, cotovelo a 90°.', 'Estenda o braço para trás.', 'Segure 1 segundo com o braço estendido.', 'Retorne lentamente.'],
  { nota: 'Cadastro único para "Tríceps coice com halter" (academia) e "com halteres" (casa).' });
E('triceps-maquina', 'Tríceps na máquina', 'triceps', 'a', 'mc', 'tri_machine', 'triceps', '', 'Tríceps braquial', 'Ancôneo', 'I', 'Máquina de tríceps',
  ['Sente-se e ajuste os braços nos apoios, segurando as alças.', 'Empurre as alças realizando a extensão dos cotovelos.', 'Segure brevemente no final.', 'Retorne controladamente.']);
E('triceps-supinado-polia', 'Tríceps supinado na polia', 'triceps', 'a', 'cb', 'pushdown', 'triceps', '', 'Tríceps braquial', 'Ancôneo', 'I', 'Polia alta com barra',
  ['De frente para a polia alta, segure a barra com as palmas voltadas para cima.', 'Mantenha os cotovelos próximos ao tronco.', 'Estenda os braços para baixo.', 'Retorne lentamente.']);
E('triceps-unilateral-polia', 'Tríceps unilateral na polia', 'triceps', 'a', 'cb', 'pushdown', 'triceps', '', 'Tríceps braquial', 'Ancôneo', 'I', 'Polia alta com puxador',
  ['Segure o puxador com uma mão, de frente para a polia alta.', 'Mantenha o cotovelo junto ao corpo.', 'Estenda o braço para baixo.', 'Retorne controladamente.']);
E('flexao-diamante', 'Flexão diamante', 'triceps,peito', 'c', 'bw', 'pushup', 'triceps', 'chest,delts', 'Tríceps braquial', 'Peitoral maior e deltoide anterior', 'M', 'Peso corporal',
  ['Posicione as mãos próximas uma da outra, formando um diamante com polegares e indicadores, corpo alinhado.', 'Flexione os cotovelos descendo o peito em direção às mãos.', 'Mantenha os cotovelos próximos ao corpo.', 'Empurre o chão para retornar.'],
  { nota: 'Listado em Tríceps e em Peito: um só cadastro, visível nos dois filtros.' });
E('triceps-banco', 'Tríceps banco', 'triceps', 'c', 'bw', 'benchdip', 'triceps', 'chest,delts', 'Tríceps braquial', 'Deltoide anterior e peitoral', 'I', 'Banco ou cadeira firme',
  ['Apoie as mãos em um banco firme atrás de você, com os pés apoiados no chão.', 'Flexione os cotovelos descendo o quadril.', 'Mantenha as costas próximas ao banco.', 'Empurre o banco para retornar.'],
  { seg: 'Use um apoio que não deslize. Se sentir desconforto no ombro, reduza a amplitude.' });
E('triceps-pulley-elastico', 'Tríceps pulley com elástico', 'triceps', 'c', 'bd', 'pushdown', 'triceps', '', 'Tríceps braquial', 'Ancôneo', 'I', 'Elástico preso em ponto alto e seguro',
  ['Prenda o elástico no alto (porta ou suporte firme) e segure as pontas.', 'Mantenha os cotovelos junto ao corpo.', 'Estenda os braços para baixo.', 'Retorne devagar.']);
E('flexao-fechada', 'Flexão fechada', 'triceps,peito', 'c', 'bw', 'pushup', 'triceps', 'chest', 'Tríceps braquial', 'Peitoral maior', 'M', 'Peso corporal',
  ['Apoie as mãos no chão um pouco mais estreitas que os ombros, corpo alinhado.', 'Desça mantendo os cotovelos colados ao corpo.', 'Aproxime o peito do chão.', 'Empurre para retornar.']);
E('triceps-frances-elastico', 'Tríceps francês com elástico', 'triceps', 'c', 'bd', 'overhead', 'triceps', '', 'Tríceps braquial (cabeça longa)', 'Ancôneo', 'I', 'Elástico',
  ['Pise na ponta do elástico e segure a outra ponta atrás da cabeça, cotovelos para cima.', 'Estenda os braços acima da cabeça.', 'Mantenha os cotovelos apontados para cima.', 'Retorne devagar.']);

// ============ POSTERIOR DE PERNA ============
E('mesa-flexora', 'Mesa flexora', 'posterior', 'a', 'mc', 'legcurl_prone', 'hams', 'calves', 'Isquiotibiais', 'Gastrocnêmio', 'I', 'Mesa flexora',
  ['Deite-se de bruços na máquina com os tornozelos posicionados sob o rolo.', 'Flexione os joelhos levando os calcanhares em direção aos glúteos.', 'Mantenha o quadril apoiado.', 'Retorne lentamente.']);
E('cadeira-flexora', 'Cadeira flexora', 'posterior', 'a', 'mc', 'legcurl_seated', 'hams', 'calves', 'Isquiotibiais', 'Gastrocnêmio', 'I', 'Cadeira flexora',
  ['Sente-se e ajuste o rolo próximo aos tornozelos, pernas estendidas.', 'Flexione os joelhos puxando o apoio para baixo.', 'Segure brevemente.', 'Retorne controladamente.']);
E('stiff-barra', 'Stiff com barra', 'posterior,gluteos', 'a', 'bb', 'hinge', 'hams', 'glutes,lowback', 'Isquiotibiais', 'Glúteo máximo e eretores da espinha', 'M', 'Barra',
  ['Fique em pé segurando a barra à frente das coxas, joelhos levemente flexionados.', 'Leve o quadril para trás enquanto inclina o tronco.', 'Desça a barra próxima às pernas, com a coluna neutra.', 'Retorne contraindo os glúteos.'],
  { seg: 'Mantenha a coluna neutra o tempo todo. Iniciantes devem aprender o movimento com supervisão.' });
E('stiff-halteres', 'Stiff com halteres', 'posterior,gluteos', 'ac', 'db', 'hinge', 'hams', 'glutes,lowback', 'Isquiotibiais', 'Glúteo máximo e eretores da espinha', 'I', 'Halteres',
  ['Em pé, segure os halteres à frente das coxas.', 'Leve o quadril para trás.', 'Incline o tronco mantendo a coluna neutra.', 'Retorne à posição inicial.'],
  { nota: 'Listado em academia e em casa: cadastro único com os dois locais.' });
E('levantamento-terra-romeno', 'Levantamento terra romeno', 'posterior,gluteos', 'a', 'bb', 'hinge', 'hams,glutes', 'lowback', 'Isquiotibiais e glúteo máximo', 'Eretores da espinha', 'M', 'Barra',
  ['Segure a barra com os pés afastados na largura do quadril.', 'Desloque o quadril para trás, com os joelhos levemente dobrados.', 'Desça a barra próxima às pernas até o meio da canela.', 'Estenda o quadril para retornar.'],
  { nota: 'Diferença do stiff: no romeno a ênfase é empurrar o quadril para trás e os joelhos flexionam um pouco mais.', seg: 'Exige técnica: aprenda com supervisão antes de aumentar a carga.' });
E('mesa-flexora-unilateral', 'Mesa flexora unilateral', 'posterior', 'a', 'mc', 'legcurl_prone', 'hams', 'calves', 'Isquiotibiais', 'Gastrocnêmio', 'I', 'Mesa flexora',
  ['Deite-se na máquina e posicione uma perna de cada vez sob o rolo.', 'Flexione o joelho levando o calcanhar em direção ao glúteo.', 'Mantenha o quadril apoiado.', 'Retorne lentamente e troque de perna.']);
E('good-morning-barra', 'Good morning com barra', 'posterior', 'a', 'bb', 'goodmorning', 'hams', 'glutes,lowback', 'Isquiotibiais', 'Glúteo máximo e eretores da espinha', 'A', 'Barra (rack)',
  ['Apoie a barra sobre a parte superior das costas, joelhos levemente flexionados.', 'Incline o tronco levando o quadril para trás.', 'Desça até sentir alongar a parte de trás das coxas.', 'Retorne mantendo a coluna neutra.'],
  { seg: 'Exercício avançado: comece com carga leve e com supervisão. Não arredonde a coluna.' });
E('pull-through-polia', 'Pull-through na polia', 'posterior,gluteos', 'a', 'cb', 'pullthrough', 'hams,glutes', 'lowback', 'Isquiotibiais e glúteo máximo', 'Eretores da espinha', 'I', 'Polia baixa com corda',
  ['Fique de costas para a polia baixa e passe a corda entre as pernas.', 'Flexione o quadril levando o tronco à frente.', 'Mantenha os braços estendidos.', 'Estenda o quadril para retornar, contraindo os glúteos.']);
E('flexora-em-pe', 'Flexora em pé na máquina', 'posterior', 'a', 'mc', 'legcurl_stand', 'hams', 'calves', 'Isquiotibiais', 'Gastrocnêmio', 'I', 'Flexora em pé',
  ['Posicione uma perna sob o rolo, apoiando as mãos na máquina.', 'Flexione o joelho levando o calcanhar para trás.', 'Mantenha a coxa parada.', 'Retorne controladamente.']);
E('stiff-mochila', 'Stiff com mochila', 'posterior,gluteos', 'c', 'bp', 'hinge', 'hams', 'glutes,lowback', 'Isquiotibiais', 'Glúteo máximo e eretores da espinha', 'I', 'Mochila com peso (livros, garrafas)',
  ['Em pé, segure a mochila com as duas mãos à frente das coxas.', 'Leve o quadril para trás com os joelhos levemente flexionados.', 'Desça a mochila próxima às pernas, coluna neutra.', 'Volte contraindo os glúteos.']);
E('ponte-calcanhares-afastados', 'Ponte de glúteos com calcanhares afastados', 'posterior,gluteos', 'c', 'bw', 'bridge_far', 'hams', 'glutes', 'Isquiotibiais', 'Glúteo máximo', 'I', 'Peso corporal',
  ['Deite-se de barriga para cima com os calcanhares apoiados longe do quadril.', 'Pressione os calcanhares no chão.', 'Eleve o quadril até alinhar tronco e coxas.', 'Desça devagar.'],
  { nota: 'Com os pés mais longe, a ênfase sai do glúteo e vai para os isquiotibiais.' });
E('flexao-nordica-assistida', 'Flexão nórdica assistida', 'posterior', 'c', 'bw', 'nordic', 'hams', 'glutes', 'Isquiotibiais', 'Glúteo máximo', 'A', 'Apoio firme para os pés (sofá, parceiro ou faixa) e almofada',
  ['Ajoelhe-se sobre uma almofada com os tornozelos presos sob um apoio firme.', 'Com o corpo alinhado dos joelhos à cabeça, incline-se lentamente à frente.', 'Desça o máximo que conseguir controlar e apoie as mãos no chão.', 'Empurre levemente com as mãos e use os posteriores para voltar.'],
  { seg: 'Exercício avançado e intenso: comece com poucas repetições e amplitude reduzida.' });
E('flexao-joelhos-toalha', 'Flexão de joelhos com toalha no chão', 'posterior', 'c', 'bw', 'towelcurl', 'hams', 'glutes', 'Isquiotibiais', 'Glúteo máximo', 'M', 'Toalha e piso liso',
  ['Deite-se de barriga para cima com os calcanhares sobre uma toalha em piso liso.', 'Eleve o quadril.', 'Puxe os calcanhares em direção aos glúteos, deslizando a toalha.', 'Estenda as pernas devagar mantendo o quadril elevado.']);
E('good-morning-sem-peso', 'Good morning sem peso', 'posterior', 'c', 'bw', 'goodmorning_bw', 'hams', 'glutes,lowback', 'Isquiotibiais', 'Glúteo máximo e eretores da espinha', 'I', 'Peso corporal',
  ['Em pé, mãos atrás da cabeça ou cruzadas no peito, joelhos levemente flexionados.', 'Leve o quadril para trás inclinando o tronco.', 'Mantenha a coluna neutra.', 'Retorne contraindo os glúteos.']);
E('flexao-joelho-elastico', 'Flexão de joelho com elástico', 'posterior', 'c', 'bd', 'legcurl_prone', 'hams', 'calves', 'Isquiotibiais', 'Gastrocnêmio', 'I', 'Elástico preso em ponto baixo',
  ['Deite-se de bruços com o elástico preso no tornozelo e num ponto fixo à frente dos pés.', 'Flexione o joelho levando o calcanhar ao glúteo.', 'Segure 1 segundo.', 'Retorne devagar.']);

// ============ QUADRÍCEPS ============
E('cadeira-extensora', 'Cadeira extensora', 'quadriceps', 'a', 'mc', 'legext', 'quads', '', 'Quadríceps', '—', 'I', 'Cadeira extensora',
  ['Sente-se e ajuste o rolo na região dos tornozelos.', 'Estenda os joelhos elevando o peso.', 'Segure 1 segundo no topo.', 'Retorne lentamente.']);
E('agachamento-livre-barra', 'Agachamento livre com barra', 'quadriceps,gluteos', 'a', 'bb', 'squat', 'quads', 'glutes,adductors,lowback', 'Quadríceps', 'Glúteo máximo, adutores e eretores da espinha', 'M', 'Barra e rack',
  ['Posicione a barra sobre a parte superior das costas, pés aproximadamente na largura dos ombros.', 'Flexione quadris e joelhos descendo controladamente.', 'Mantenha os joelhos alinhados com as pontas dos pés.', 'Empurre o chão para retornar.'],
  { seg: 'Use o rack com travas de segurança e, com cargas altas, um ajudante.' });
E('agachamento-smith', 'Agachamento no Smith', 'quadriceps,gluteos', 'a', 'sm', 'squat_smith', 'quads', 'glutes', 'Quadríceps', 'Glúteo máximo', 'I', 'Smith (barra guiada)',
  ['Posicione-se sob a barra guiada, pés em posição confortável.', 'Destrave a barra.', 'Flexione os joelhos e quadris.', 'Retorne estendendo as pernas.']);
E('leg-press-45', 'Leg press 45 graus', 'quadriceps,gluteos', 'a', 'mc', 'legpress', 'quads', 'glutes', 'Quadríceps', 'Glúteo máximo', 'I', 'Leg press 45°',
  ['Sente-se e posicione os pés na plataforma na largura do quadril.', 'Destrave o equipamento.', 'Flexione os joelhos trazendo a plataforma em direção ao corpo.', 'Empurre sem travar bruscamente os joelhos.'],
  { seg: 'Não deixe o quadril sair do encosto no fundo do movimento. Trave o aparelho ao terminar.' });
E('agachamento-hack', 'Agachamento hack', 'quadriceps', 'a', 'mc', 'hack', 'quads', 'glutes', 'Quadríceps', 'Glúteo máximo', 'I', 'Máquina hack',
  ['Posicione os ombros nos apoios e os pés na plataforma.', 'Destrave a máquina.', 'Flexione os joelhos descendo o corpo.', 'Empurre a plataforma para retornar.']);
E('agachamento-frontal', 'Agachamento frontal', 'quadriceps', 'a', 'bb', 'squat_front', 'quads', 'glutes,abs', 'Quadríceps', 'Glúteo máximo e core', 'A', 'Barra e rack',
  ['Posicione a barra na parte frontal dos ombros, cotovelos altos.', 'Mantenha o tronco ereto.', 'Flexione os joelhos e quadris.', 'Retorne à posição inicial.'],
  { seg: 'Exige mobilidade de punho e tornozelo; aprenda com supervisão e use o rack com travas.' });
E('afundo-halteres', 'Afundo com halteres', 'quadriceps,gluteos', 'a', 'db', 'lunge', 'quads', 'glutes', 'Quadríceps', 'Glúteo máximo', 'M', 'Halteres',
  ['Em pé, segure os halteres ao lado do corpo.', 'Dê um passo à frente.', 'Flexione os dois joelhos até a perna de trás quase tocar o chão.', 'Empurre o chão para retornar.']);
E('agachamento-bulgaro', 'Agachamento búlgaro', 'quadriceps,gluteos', 'ac', 'db', 'bulgarian', 'quads', 'glutes', 'Quadríceps', 'Glúteo máximo', 'M', 'Banco ou cadeira; halteres opcionais',
  ['Apoie o pé de trás em um banco e posicione o outro pé à frente.', 'Flexione o joelho da perna dianteira.', 'Desça até a coxa ficar quase paralela ao chão.', 'Empurre o chão para retornar.'],
  { nota: 'Aparece em Quadríceps e Glúteos, academia e casa: um só cadastro.' });
E('passada-smith', 'Passada no Smith', 'quadriceps,gluteos', 'a', 'sm', 'lunge_smith', 'quads', 'glutes', 'Quadríceps', 'Glúteo máximo', 'M', 'Smith',
  ['Posicione a barra do Smith nas costas.', 'Dê um passo à frente.', 'Flexione os joelhos.', 'Retorne à posição inicial.']);
E('agachamento-goblet', 'Agachamento goblet', 'quadriceps,gluteos', 'a', 'db', 'squat_goblet', 'quads', 'glutes,abs', 'Quadríceps', 'Glúteo máximo e core', 'I', 'Halter ou kettlebell',
  ['Segure um halter junto ao peito, pés afastados na largura confortável.', 'Flexione os joelhos descendo o quadril.', 'Mantenha o tronco ereto e o peso junto ao peito.', 'Retorne à posição inicial.']);
E('step-up', 'Step-up', 'quadriceps,gluteos', 'ac', 'db', 'stepup', 'quads', 'glutes', 'Quadríceps', 'Glúteo máximo', 'I', 'Plataforma firme; halteres opcionais',
  ['Fique diante de uma plataforma firme e apoie um pé inteiro sobre ela.', 'Suba estendendo a perna apoiada.', 'Evite dar impulso com a perna de baixo.', 'Desça controladamente.'],
  { nota: 'Cadastro único para "Step-up com halteres" (academia) e "Step-up em plataforma firme" (casa).', seg: 'Use uma superfície estável e que não deslize.' });
E('agachamento-livre', 'Agachamento livre', 'quadriceps,gluteos', 'c', 'bw', 'squat_air', 'quads', 'glutes', 'Quadríceps', 'Glúteo máximo', 'I', 'Peso corporal',
  ['Em pé, pés na largura dos ombros, braços à frente.', 'Flexione quadris e joelhos como se fosse sentar.', 'Desça até onde mantiver a coluna neutra.', 'Empurre o chão para subir.']);
E('agachamento-sumo', 'Agachamento sumô', 'gluteos,quadriceps', 'ac', 'db', 'sumo', 'glutes,adductors', 'quads', 'Glúteo máximo e adutores', 'Quadríceps', 'I', 'Peso corporal ou halter',
  ['Afaste bastante os pés, com as pontas levemente voltadas para fora.', 'Flexione os joelhos e o quadril, mantendo o tronco ereto.', 'Leve os joelhos na direção das pontas dos pés.', 'Retorne à posição inicial.'],
  { nota: 'Listado em Quadríceps (casa) e Glúteos (academia e casa): um só cadastro.' });
E('agachamento-salto', 'Agachamento com salto', 'quadriceps,gluteos', 'c', 'bw', 'squat_jump', 'quads', 'glutes,calves', 'Quadríceps', 'Glúteo máximo e panturrilha', 'M', 'Peso corporal',
  ['Comece na posição de agachamento.', 'Salte de forma explosiva, estendendo quadris e joelhos.', 'Aterrisse suavemente com os joelhos flexionados.', 'Emende na próxima repetição com controle.'],
  { seg: 'Exercício de impacto: evite se tiver dor no joelho e faça em piso firme.' });
E('agachamento-mochila', 'Agachamento com mochila', 'quadriceps,gluteos', 'c', 'bp', 'squat', 'quads', 'glutes', 'Quadríceps', 'Glúteo máximo', 'I', 'Mochila com peso',
  ['Coloque a mochila com peso nas costas, bem ajustada.', 'Flexione quadris e joelhos.', 'Desça mantendo o peito aberto.', 'Empurre o chão para subir.']);
E('afundo-alternado', 'Afundo alternado', 'quadriceps,gluteos', 'c', 'bw', 'lunge', 'quads', 'glutes', 'Quadríceps', 'Glúteo máximo', 'I', 'Peso corporal',
  ['Em pé, pés na largura do quadril.', 'Dê um passo à frente e flexione os dois joelhos.', 'Volte empurrando o chão com a perna da frente.', 'Alterne as pernas.']);
E('agachamento-isometrico-parede', 'Agachamento isométrico na parede', 'quadriceps', 'c', 'bw', 'wallsit', 'quads', 'glutes', 'Quadríceps', 'Glúteo máximo', 'I', 'Parede',
  ['Encoste as costas na parede e desça até os joelhos ficarem a cerca de 90°.', 'Mantenha os joelhos sobre os tornozelos.', 'Segure a posição pelo tempo definido.', 'Suba deslizando pela parede.'],
  { resp: 'Respire de forma contínua durante a sustentação; não prenda o ar.' });
E('agachamento-pausa', 'Agachamento com pausa', 'quadriceps,gluteos', 'c', 'bw', 'squat_air', 'quads', 'glutes', 'Quadríceps', 'Glúteo máximo', 'I', 'Peso corporal',
  ['Em pé, pés na largura dos ombros.', 'Desça como no agachamento livre.', 'Pare 2 a 3 segundos no ponto mais baixo, sem relaxar.', 'Suba empurrando o chão.']);
E('avanco-alternado', 'Avanço alternado (caminhando)', 'quadriceps,gluteos', 'c', 'bw', 'lunge', 'quads', 'glutes', 'Quadríceps', 'Glúteo máximo', 'M', 'Peso corporal e espaço livre',
  ['Em pé, com espaço livre à frente.', 'Dê um passo longo e flexione os dois joelhos.', 'Em vez de voltar, traga a perna de trás para a frente no próximo passo.', 'Siga caminhando e alternando as pernas.'],
  { nota: 'Diferença do afundo alternado: aqui você se desloca para a frente a cada passo.' });
E('agachamento-elastico', 'Agachamento com elástico', 'quadriceps,gluteos', 'c', 'bd', 'squat_band', 'quads', 'glutes', 'Quadríceps', 'Glúteo máximo', 'I', 'Elástico',
  ['Pise no elástico e segure as pontas na altura dos ombros.', 'Flexione quadris e joelhos.', 'Desça mantendo o tronco firme.', 'Suba empurrando o chão contra a resistência.']);
E('pistol-squat', 'Pistol squat (agachamento unilateral)', 'quadriceps,gluteos', 'c', 'bw', 'pistol', 'quads', 'glutes,abs', 'Quadríceps', 'Glúteo máximo e core', 'A', 'Peso corporal',
  ['Em pé sobre uma perna, com a outra estendida à frente.', 'Desça lentamente sobre a perna de apoio.', 'Mantenha o calcanhar no chão e os braços à frente para equilíbrio.', 'Suba empurrando o chão.'],
  { seg: 'Exercício avançado de calistenia: comece segurando em um apoio ou sentando em um banco.', nota: 'Exercício extra de calistenia.' });

// ============ GLÚTEOS ============
E('hip-thrust-barra', 'Elevação pélvica com barra (hip thrust)', 'gluteos', 'a', 'bb', 'hipthrust', 'glutes', 'hams', 'Glúteo máximo', 'Isquiotibiais', 'M', 'Banco, barra e proteção para o quadril',
  ['Apoie a parte superior das costas em um banco, barra sobre o quadril com proteção e pés no chão.', 'Eleve o quadril até alinhar tronco e coxas.', 'Contraia os glúteos no topo.', 'Desça controladamente.'],
  { seg: 'Use proteção acolchoada na barra.' });
E('glute-bridge-barra', 'Glute bridge com barra', 'gluteos', 'a', 'bb', 'bridge', 'glutes', 'hams', 'Glúteo máximo', 'Isquiotibiais', 'I', 'Barra e proteção',
  ['Deite-se no chão com os joelhos flexionados e a barra sobre o quadril.', 'Eleve o quadril contraindo os glúteos.', 'Segure 1 segundo no topo.', 'Retorne lentamente.']);
E('cadeira-abdutora', 'Cadeira abdutora', 'gluteos', 'a', 'mc', 'abductor', 'abductors', '', 'Glúteo médio e mínimo', 'Tensor da fáscia lata', 'I', 'Cadeira abdutora',
  ['Sente-se na máquina com as pernas nos apoios.', 'Afaste os joelhos contra a resistência.', 'Segure brevemente na abertura máxima.', 'Retorne lentamente.']);
E('coice-polia', 'Coice na polia', 'gluteos', 'a', 'cb', 'kick_cable', 'glutes', 'hams', 'Glúteo máximo', 'Isquiotibiais', 'I', 'Polia baixa e tornozeleira',
  ['Prenda a tornozeleira na polia baixa e fique de frente para a máquina.', 'Leve uma perna para trás.', 'Contraia o glúteo no final.', 'Retorne sem movimentar excessivamente o tronco.']);
E('coice-maquina', 'Coice na máquina', 'gluteos', 'a', 'mc', 'kick_machine', 'glutes', 'hams', 'Glúteo máximo', 'Isquiotibiais', 'I', 'Máquina de glúteo',
  ['Posicione o corpo conforme o equipamento, com um pé na plataforma.', 'Empurre a plataforma para trás.', 'Contraia o glúteo no final.', 'Retorne controladamente.']);
E('abducao-quadril-polia', 'Abdução de quadril na polia', 'gluteos', 'a', 'cb', 'abd_cable', 'abductors', '', 'Glúteo médio', 'Glúteo mínimo e tensor da fáscia lata', 'I', 'Polia baixa e tornozeleira',
  ['Prenda a tornozeleira na polia baixa, de lado para a máquina.', 'Afaste a perna lateralmente.', 'Mantenha o tronco estável.', 'Retorne lentamente.']);
E('afundo-reverso', 'Afundo reverso', 'gluteos,quadriceps', 'ac', 'bw', 'lunge', 'glutes', 'quads', 'Glúteo máximo', 'Quadríceps', 'I', 'Peso corporal ou halteres',
  ['Em pé, pés na largura do quadril.', 'Dê um passo para trás.', 'Flexione os joelhos.', 'Empurre o chão com a perna da frente para retornar.'],
  { nota: 'Listado em academia e em casa: um só cadastro.' });
E('extensao-quadril-banco', 'Extensão de quadril no banco', 'gluteos', 'a', 'bw', 'backext', 'glutes', 'hams,lowback', 'Glúteo máximo', 'Isquiotibiais e eretores', 'I', 'Banco de extensão 45°',
  ['Apoie o tronco no banco apropriado, com o quadril livre para flexionar.', 'Flexione o quadril descendo o tronco.', 'Estenda o quadril contraindo os glúteos.', 'Retorne controladamente.'],
  { nota: 'Diferença da extensão lombar: a coluna fica neutra e o movimento vem do quadril.' });
E('passada-lateral-halteres', 'Passada lateral com halteres', 'gluteos,quadriceps', 'a', 'db', 'lat_lunge', 'glutes,adductors', 'quads', 'Glúteo máximo e adutores', 'Quadríceps', 'M', 'Halteres',
  ['Em pé, segure os halteres.', 'Dê um passo lateral amplo.', 'Flexione o joelho da perna que recebeu o passo, com a outra estendida.', 'Retorne e alterne os lados.']);
E('ponte-gluteos', 'Ponte de glúteos', 'gluteos', 'c', 'bw', 'bridge', 'glutes', 'hams', 'Glúteo máximo', 'Isquiotibiais', 'I', 'Peso corporal',
  ['Deite-se de barriga para cima, joelhos flexionados e pés apoiados.', 'Eleve o quadril contraindo os glúteos.', 'Alinhe joelhos, quadril e ombros.', 'Desça devagar.']);
E('ponte-gluteos-unilateral', 'Ponte de glúteos unilateral', 'gluteos,posterior', 'c', 'bw', 'bridge_uni', 'glutes', 'hams', 'Glúteo máximo', 'Isquiotibiais', 'M', 'Peso corporal',
  ['Deite-se de barriga para cima com um pé apoiado e a outra perna estendida.', 'Eleve o quadril com a força da perna apoiada.', 'Não deixe o quadril inclinar para o lado.', 'Desça devagar e troque de lado.'],
  { nota: 'Cadastro único para "Ponte de glúteos unilateral" (Glúteos) e "Elevação de quadril unilateral" (Posterior): é o mesmo exercício.' });
E('elevacao-pelvica-mochila', 'Elevação pélvica com mochila', 'gluteos', 'c', 'bp', 'hipthrust', 'glutes', 'hams', 'Glúteo máximo', 'Isquiotibiais', 'I', 'Sofá ou banco firme e mochila',
  ['Apoie as costas no sofá, mochila com peso sobre o quadril e pés no chão.', 'Eleve o quadril até alinhar tronco e coxas.', 'Contraia os glúteos.', 'Desça controladamente.']);
E('coice-quatro-apoios', 'Coice de glúteo em quatro apoios', 'gluteos', 'c', 'bw', 'donkey', 'glutes', 'hams', 'Glúteo máximo', 'Isquiotibiais', 'I', 'Peso corporal',
  ['Fique em quatro apoios: mãos sob os ombros e joelhos sob o quadril.', 'Eleve uma perna para trás e para cima, joelho flexionado.', 'Não arqueie a lombar.', 'Retorne e repita.']);
E('abducao-quadril-deitada', 'Abdução de quadril deitada', 'gluteos', 'c', 'bw', 'side_abd', 'abductors', '', 'Glúteo médio', 'Glúteo mínimo', 'I', 'Peso corporal',
  ['Deite-se de lado com as pernas estendidas e a cabeça apoiada no braço.', 'Eleve a perna de cima mantendo-a estendida.', 'Não gire o quadril para trás.', 'Desça devagar.']);
E('elevacao-lateral-perna', 'Elevação lateral de perna (em pé)', 'gluteos', 'c', 'bw', 'side_leg', 'abductors', '', 'Glúteo médio', 'Glúteo mínimo', 'I', 'Apoio para as mãos (parede ou cadeira)',
  ['Em pé, apoie uma mão em uma parede ou cadeira.', 'Afaste a perna lateralmente, mantendo-a estendida.', 'Mantenha o tronco reto.', 'Retorne devagar.'],
  { nota: 'Diferença da abdução deitada: feita em pé, exigindo mais equilíbrio.' });
E('fire-hydrant', 'Fire hydrant (abdução em quatro apoios)', 'gluteos', 'c', 'bw', 'fire_hydrant', 'abductors', 'glutes', 'Glúteo médio', 'Glúteo máximo', 'I', 'Peso corporal',
  ['Fique em quatro apoios.', 'Eleve uma perna para o lado com o joelho flexionado.', 'Mantenha o tronco parado.', 'Retorne e repita.']);
E('caminhada-lateral-miniband', 'Caminhada lateral com miniband', 'gluteos', 'c', 'mb', 'lat_walk', 'abductors', 'glutes', 'Glúteo médio', 'Glúteo máximo', 'I', 'Miniband',
  ['Coloque a miniband acima dos joelhos e fique em semiagachamento.', 'Dê passos laterais curtos mantendo a tensão.', 'Não junte os pés totalmente.', 'Volte para o outro lado.']);
E('ponte-gluteos-miniband', 'Ponte de glúteos com miniband', 'gluteos', 'c', 'mb', 'bridge', 'glutes,abductors', 'hams', 'Glúteo máximo e glúteo médio', 'Isquiotibiais', 'I', 'Miniband',
  ['Deite-se com a miniband acima dos joelhos e os pés apoiados.', 'Afaste levemente os joelhos contra o elástico.', 'Eleve o quadril.', 'Desça devagar mantendo a tensão.']);
E('donkey-kick-elastico', 'Donkey kick com elástico', 'gluteos', 'c', 'bd', 'donkey', 'glutes', 'hams', 'Glúteo máximo', 'Isquiotibiais', 'I', 'Elástico',
  ['Em quatro apoios, prenda o elástico no pé e segure as pontas sob as mãos.', 'Empurre o pé para cima e para trás.', 'Contraia o glúteo no topo.', 'Retorne devagar.'],
  { nota: 'Variação com resistência do coice em quatro apoios.' });

// ============ PANTURRILHA ============
E('panturrilha-em-pe-maquina', 'Panturrilha em pé na máquina', 'panturrilha', 'a', 'mc', 'calf_machine', 'calves', '', 'Gastrocnêmio', 'Sóleo', 'I', 'Máquina de panturrilha em pé',
  ['Posicione os ombros sob os apoios e a parte dianteira dos pés na plataforma.', 'Desça os calcanhares controladamente.', 'Eleve os calcanhares o máximo possível sem perder o equilíbrio.', 'Retorne devagar.']);
E('panturrilha-sentada', 'Panturrilha sentada', 'panturrilha', 'a', 'mc', 'calf_seated', 'calves', '', 'Sóleo', 'Gastrocnêmio', 'I', 'Máquina de panturrilha sentada',
  ['Sente-se na máquina com os joelhos sob os apoios.', 'Eleve os calcanhares.', 'Segure no topo.', 'Desça lentamente.']);
E('panturrilha-leg-press', 'Panturrilha no leg press', 'panturrilha', 'a', 'mc', 'calf_legpress', 'calves', '', 'Gastrocnêmio', 'Sóleo', 'I', 'Leg press',
  ['Posicione a ponta dos pés na parte inferior da plataforma, joelhos estendidos sem travar.', 'Empurre a plataforma com a ponta dos pés.', 'Segure no final.', 'Retorne alongando a panturrilha.'],
  { seg: 'Mantenha as travas de segurança acessíveis; os pés não podem escorregar da plataforma.' });
E('panturrilha-unilateral-em-pe', 'Panturrilha unilateral em pé', 'panturrilha', 'ac', 'bw', 'calf_stand', 'calves', '', 'Gastrocnêmio', 'Sóleo', 'I', 'Apoio para a mão; halter opcional',
  ['Apoie uma das mãos em um suporte e fique sobre um pé.', 'Eleve o calcanhar.', 'Segure no topo.', 'Desça lentamente.'],
  { nota: 'Cadastro único para "Panturrilha unilateral em pé" (academia) e "Elevação unilateral de panturrilha" (casa).' });
E('panturrilha-smith', 'Panturrilha no Smith', 'panturrilha', 'a', 'sm', 'calf_smith', 'calves', '', 'Gastrocnêmio', 'Sóleo', 'I', 'Smith e plataforma',
  ['Posicione a barra sobre os ombros e a parte dianteira dos pés em uma plataforma.', 'Eleve os calcanhares.', 'Segure no topo.', 'Retorne controladamente.']);
E('panturrilha-hack', 'Panturrilha no hack', 'panturrilha', 'a', 'mc', 'calf_hack', 'calves', '', 'Gastrocnêmio', 'Sóleo', 'I', 'Máquina hack',
  ['Posicione os ombros nos apoios e as pontas dos pés na plataforma.', 'Eleve os calcanhares.', 'Abaixe os calcanhares devagar.', 'Repita mantendo os joelhos estendidos sem travar.']);
E('elevacao-panturrilha-em-pe', 'Elevação de panturrilha em pé', 'panturrilha', 'c', 'bw', 'calf_stand', 'calves', '', 'Gastrocnêmio', 'Sóleo', 'I', 'Peso corporal',
  ['Em pé, pés na largura do quadril.', 'Eleve os calcanhares o máximo possível.', 'Segure 1 segundo.', 'Desça devagar.']);
E('panturrilha-degrau', 'Panturrilha em degrau', 'panturrilha', 'c', 'bw', 'calf_step', 'calves', '', 'Gastrocnêmio', 'Sóleo', 'I', 'Degrau firme',
  ['Apoie a ponta dos pés na borda de um degrau, segurando no corrimão.', 'Deixe os calcanhares descerem abaixo do degrau.', 'Eleve os calcanhares o máximo possível.', 'Desça devagar.'],
  { seg: 'Segure em um corrimão ou parede para não cair.' });
E('panturrilha-sentada-mochila', 'Panturrilha sentada com mochila sobre os joelhos', 'panturrilha', 'c', 'bp', 'calf_seated', 'calves', '', 'Sóleo', 'Gastrocnêmio', 'I', 'Cadeira e mochila com peso',
  ['Sente-se com a mochila sobre os joelhos e os pés apoiados no chão.', 'Eleve os calcanhares.', 'Segure no topo.', 'Desça devagar.']);
E('elevacao-panturrilha-mochila', 'Elevação de panturrilha com mochila', 'panturrilha', 'c', 'bp', 'calf_stand', 'calves', '', 'Gastrocnêmio', 'Sóleo', 'I', 'Mochila com peso',
  ['Coloque a mochila com peso nas costas.', 'Eleve os calcanhares.', 'Segure 1 segundo.', 'Desça devagar.']);
E('panturrilha-joelhos-flexionados', 'Panturrilha com joelhos flexionados', 'panturrilha', 'c', 'bw', 'calf_bent', 'calves', '', 'Sóleo', 'Gastrocnêmio', 'I', 'Peso corporal',
  ['Em pé, flexione levemente os joelhos e mantenha essa flexão.', 'Eleve os calcanhares.', 'Segure no topo.', 'Desça devagar.']);
E('panturrilha-isometrica', 'Panturrilha isométrica na ponta dos pés', 'panturrilha', 'c', 'bw', 'calf_iso', 'calves', '', 'Gastrocnêmio', 'Sóleo', 'I', 'Peso corporal',
  ['Fique na ponta dos pés, com apoio leve nas mãos se precisar.', 'Mantenha os calcanhares elevados.', 'Segure pelo tempo definido.', 'Desça devagar.'],
  { resp: 'Respire de forma contínua durante a sustentação; não prenda o ar.' });

// ============ PEITO ============
E('supino-reto-barra', 'Supino reto com barra', 'peito', 'a', 'bb', 'bench', 'chest', 'triceps,delts', 'Peitoral maior', 'Tríceps e deltoide anterior', 'M', 'Banco reto e barra',
  ['Deite-se no banco e segure a barra com as mãos um pouco além da largura dos ombros.', 'Desça a barra em direção ao meio do peito.', 'Mantenha as escápulas apoiadas.', 'Empurre até estender os braços.'],
  { seg: 'Use um ajudante (spotter) ou travas de segurança com cargas altas.' });
E('supino-inclinado-barra', 'Supino inclinado com barra', 'peito', 'a', 'bb', 'bench_incline', 'chest', 'delts,triceps', 'Peitoral maior (porção clavicular)', 'Deltoide anterior e tríceps', 'M', 'Banco inclinado e barra',
  ['Ajuste o banco em uma inclinação moderada e segure a barra.', 'Desça em direção à parte superior do peito.', 'Mantenha os cotovelos levemente abaixo da linha dos ombros.', 'Empurre para retornar.'],
  { seg: 'Use um ajudante ou travas de segurança.' });
E('supino-declinado-barra', 'Supino declinado com barra', 'peito', 'a', 'bb', 'bench_decline', 'chest', 'triceps', 'Peitoral maior (porção inferior)', 'Tríceps', 'M', 'Banco declinado e barra',
  ['Deite-se no banco declinado com as pernas presas e segure a barra.', 'Desça em direção à parte inferior do peito.', 'Controle a descida.', 'Empurre até retornar.'],
  { seg: 'Use um ajudante: sair do banco declinado com a barra é difícil.' });
E('supino-reto-halteres', 'Supino reto com halteres', 'peito', 'a', 'db', 'bench', 'chest', 'triceps,delts', 'Peitoral maior', 'Tríceps e deltoide anterior', 'I', 'Banco reto e halteres',
  ['Deite-se no banco com um halter em cada mão, ao lado do peito.', 'Empurre os halteres para cima.', 'Aproxime-os no topo sem bater.', 'Desça controladamente.']);
E('supino-inclinado-halteres', 'Supino inclinado com halteres', 'peito', 'a', 'db', 'bench_incline', 'chest', 'delts,triceps', 'Peitoral maior (porção clavicular)', 'Deltoide anterior e tríceps', 'I', 'Banco inclinado e halteres',
  ['Ajuste o banco inclinado e segure os halteres ao lado do peito.', 'Empurre para cima.', 'Mantenha os punhos sobre os cotovelos.', 'Retorne lentamente.']);
E('crucifixo-reto-halteres', 'Crucifixo reto com halteres', 'peito', 'a', 'db', 'fly', 'chest', 'delts', 'Peitoral maior', 'Deltoide anterior', 'I', 'Banco reto e halteres',
  ['Deite-se no banco com os halteres acima do peito.', 'Abra os braços com os cotovelos levemente flexionados.', 'Desça até sentir alongar o peito, sem passar da linha dos ombros.', 'Retorne aproximando os halteres.'],
  { nota: 'Ilustração em vista de cima para mostrar a abertura dos braços.' });
E('crucifixo-inclinado', 'Crucifixo inclinado', 'peito', 'a', 'db', 'fly', 'chest', 'delts', 'Peitoral maior (porção clavicular)', 'Deltoide anterior', 'I', 'Banco inclinado e halteres',
  ['Ajuste o banco inclinado e segure os halteres acima do peito.', 'Abra os braços controladamente.', 'Mantenha os cotovelos levemente flexionados.', 'Retorne à posição inicial.']);
E('crossover-polia-alta', 'Crossover na polia alta', 'peito', 'a', 'cb', 'crossover_high', 'chest', 'delts', 'Peitoral maior (porção inferior)', 'Deltoide anterior', 'I', 'Crossover (polias altas)',
  ['Fique entre as polias altas segurando os puxadores, um pé à frente.', 'Leve as mãos à frente do corpo, aproximando-as.', 'Contraia o peito no final.', 'Retorne lentamente.']);
E('crossover-polia-baixa', 'Crossover na polia baixa', 'peito', 'a', 'cb', 'crossover_low', 'chest', 'delts', 'Peitoral maior (porção clavicular)', 'Deltoide anterior', 'I', 'Crossover (polias baixas)',
  ['Posicione os puxadores na parte inferior e segure as alças.', 'Leve os braços para cima e à frente.', 'Aproxime as mãos na altura do peito.', 'Retorne controladamente.']);
E('peck-deck', 'Peck deck', 'peito', 'a', 'mc', 'peckdeck', 'chest', 'delts', 'Peitoral maior', 'Deltoide anterior', 'I', 'Peck deck (apoio para os antebraços)',
  ['Sente-se na máquina e apoie os braços nos suportes.', 'Aproxime os braços à frente do peito.', 'Segure 1 segundo.', 'Retorne lentamente.'],
  { nota: 'Diferença do voador: no peck deck os antebraços ficam apoiados nas almofadas, com os cotovelos dobrados.' });
E('voador-maquina', 'Voador (crucifixo na máquina)', 'peito', 'a', 'mc', 'fly_machine', 'chest', 'delts', 'Peitoral maior', 'Deltoide anterior', 'I', 'Máquina voador (pec fly), com pegadores',
  ['Ajuste o banco para os pegadores ficarem na altura do peito e sente-se com as costas apoiadas.', 'Segure os pegadores com os braços abertos e os cotovelos levemente flexionados.', 'Feche os braços à frente do peito em arco, sem dobrar mais os cotovelos.', 'Volte devagar até sentir alongar o peito, sem passar da linha dos ombros.'],
  { nota: 'Diferença do peck deck: no voador as mãos seguram os pegadores, com os braços quase estendidos. A ilustração mostra a pessoa de frente.' });
E('chest-press-maquina', 'Chest press na máquina', 'peito', 'a', 'mc', 'chestpress', 'chest', 'triceps,delts', 'Peitoral maior', 'Tríceps e deltoide anterior', 'I', 'Máquina chest press',
  ['Sente-se com as costas apoiadas e segure as alças na altura do peito.', 'Empurre à frente.', 'Não trave os cotovelos.', 'Retorne sem deixar os pesos baterem.']);
E('flexao-tradicional', 'Flexão tradicional', 'peito', 'c', 'bw', 'pushup', 'chest', 'triceps,delts,abs', 'Peitoral maior', 'Tríceps, deltoide anterior e core', 'I', 'Peso corporal',
  ['Apoie as mãos no chão na largura dos ombros e mantenha o corpo alinhado.', 'Flexione os cotovelos descendo o peito.', 'Mantenha o abdômen contraído.', 'Empurre o chão para retornar.']);
E('flexao-inclinada', 'Flexão inclinada', 'peito', 'c', 'bw', 'pushup_incline', 'chest', 'triceps,delts', 'Peitoral maior (porção inferior)', 'Tríceps e deltoide anterior', 'I', 'Superfície firme elevada',
  ['Apoie as mãos em uma superfície firme elevada, corpo alinhado.', 'Flexione os cotovelos.', 'Aproxime o peito da superfície.', 'Empurre para retornar.'],
  { nota: 'Mais fácil que a flexão tradicional: boa para iniciantes.' });
E('flexao-declinada', 'Flexão declinada', 'peito', 'c', 'bw', 'pushup_decline', 'chest', 'delts,triceps', 'Peitoral maior (porção clavicular)', 'Deltoide anterior e tríceps', 'M', 'Superfície firme elevada para os pés',
  ['Apoie os pés em uma superfície firme elevada e as mãos no chão.', 'Desça o peito flexionando os cotovelos.', 'Mantenha o corpo alinhado.', 'Empurre para retornar.']);
E('flexao-aberta', 'Flexão aberta', 'peito', 'c', 'bw', 'pushup', 'chest', 'delts,triceps', 'Peitoral maior', 'Deltoide anterior e tríceps', 'I', 'Peso corporal',
  ['Posicione as mãos mais afastadas que os ombros.', 'Flexione os cotovelos.', 'Desça o peito.', 'Empurre o chão para retornar.']);
E('flexao-joelhos', 'Flexão com joelhos apoiados', 'peito', 'c', 'bw', 'pushup_knee', 'chest', 'triceps,delts', 'Peitoral maior', 'Tríceps e deltoide anterior', 'I', 'Peso corporal',
  ['Apoie os joelhos no chão, tronco alinhado aos joelhos.', 'Flexione os cotovelos.', 'Desça o peito.', 'Empurre para retornar.']);
E('crucifixo-chao', 'Crucifixo com halteres no chão', 'peito', 'c', 'db', 'fly_floor', 'chest', 'delts', 'Peitoral maior', 'Deltoide anterior', 'I', 'Halteres e colchonete',
  ['Deite-se no chão com os joelhos flexionados e os halteres acima do peito.', 'Abra os braços até os cotovelos tocarem levemente o chão.', 'Mantenha os cotovelos levemente flexionados.', 'Retorne aproximando os halteres.']);
E('supino-chao-halteres', 'Supino com halteres no chão', 'peito', 'c', 'db', 'floorpress', 'chest', 'triceps,delts', 'Peitoral maior', 'Tríceps e deltoide anterior', 'I', 'Halteres e colchonete',
  ['Deite-se no chão com os joelhos flexionados, halteres ao lado do peito.', 'Empurre os halteres para cima.', 'Desça até os cotovelos tocarem o chão de leve.', 'Repita.']);
E('crossover-elastico', 'Crossover com elástico', 'peito', 'c', 'bd', 'crossover_high', 'chest', 'delts', 'Peitoral maior', 'Deltoide anterior', 'I', 'Elástico preso em ponto firme',
  ['Prenda o elástico atrás de você na altura dos ombros e segure as pontas.', 'Leve as mãos à frente, aproximando-as.', 'Contraia o peito.', 'Retorne devagar.']);
E('flexao-archer', 'Flexão archer', 'peito', 'c', 'bw', 'pushup', 'chest', 'triceps,delts', 'Peitoral maior', 'Tríceps e deltoide anterior', 'A', 'Peso corporal',
  ['Em posição de flexão com as mãos bem afastadas.', 'Desça o corpo em direção a uma das mãos, estendendo o outro braço.', 'Empurre de volta ao centro.', 'Alterne os lados.'],
  { nota: 'Exercício extra de calistenia: progressão para a flexão com um braço.' });
E('flexao-explosiva', 'Flexão explosiva (com palmas)', 'peito', 'c', 'bw', 'pushup', 'chest', 'triceps,delts', 'Peitoral maior', 'Tríceps e deltoide anterior', 'A', 'Peso corporal',
  ['Em posição de flexão, corpo alinhado.', 'Desça com controle.', 'Empurre com força para as mãos saírem do chão.', 'Aterrisse com os cotovelos levemente flexionados.'],
  { nota: 'Exercício extra de calistenia.', seg: 'Exercício de impacto para punhos: domine a flexão tradicional antes.' });

// ============ COSTAS ============
E('remada-curvada-barra', 'Remada curvada com barra', 'costas,dorsais', 'a', 'bb', 'row_bent', 'midback,lats', 'biceps,lowback', 'Romboides, trapézio médio e latíssimo do dorso', 'Bíceps e eretores da espinha', 'M', 'Barra',
  ['Segure a barra e incline o tronco mantendo a coluna neutra.', 'Puxe a barra em direção ao abdômen.', 'Aproxime as escápulas no final.', 'Desça controladamente.'],
  { seg: 'Mantenha a coluna neutra; com carga alta, a lombar sofre muito se arredondar.' });
E('remada-curvada-halteres', 'Remada curvada com halteres', 'costas,dorsais', 'ac', 'db', 'row_bent', 'midback,lats', 'biceps,lowback', 'Romboides, trapézio médio e latíssimo do dorso', 'Bíceps e eretores da espinha', 'I', 'Halteres',
  ['Segure os halteres e incline o tronco.', 'Puxe os pesos em direção ao quadril.', 'Aproxime as escápulas.', 'Retorne lentamente.'],
  { nota: 'Listado em academia e em casa: um só cadastro.' });
E('remada-baixa-polia', 'Remada baixa na polia', 'costas,dorsais', 'a', 'cb', 'row_seated', 'midback,lats', 'biceps', 'Romboides, trapézio médio e latíssimo do dorso', 'Bíceps e deltoide posterior', 'I', 'Polia baixa (remada sentada)',
  ['Sente-se com as pernas apoiadas e segure o puxador.', 'Puxe em direção ao abdômen.', 'Mantenha o tronco firme, sem balançar.', 'Retorne estendendo os braços.']);
// id antigo mantido ('remada-cavalinho') para não perder treinos e histórico
E('remada-cavalinho', 'Remada cavalinho com barra (T-bar)', 'costas,dorsais', 'a', 'bb', 'row_tbar', 'midback,lats', 'biceps,lowback', 'Romboides, trapézio médio e latíssimo do dorso', 'Bíceps e eretores da espinha', 'M', 'Barra apoiada no canto (landmine) e puxador triângulo',
  ['Prenda uma ponta da barra no canto (ou no suporte landmine), coloque as anilhas na outra ponta e fique com uma perna de cada lado da barra.', 'Segure o puxador sob as anilhas e incline o tronco com a coluna neutra e os joelhos levemente flexionados.', 'Puxe a barra em direção ao abdômen, aproximando as escápulas.', 'Desça controladamente até estender os braços.'],
  { nota: 'Também chamada de remada T. Diferença da versão com halter: a barra fica apoiada no chão e guia o movimento.', seg: 'Mantenha a coluna neutra o tempo todo; com carga alta, a lombar sofre muito se arredondar.' });
E('remada-cavalinho-halter', 'Remada cavalinho com halter', 'costas,dorsais', 'ac', 'db', 'row_tbar_db', 'midback,lats', 'biceps,lowback', 'Romboides, trapézio médio e latíssimo do dorso', 'Bíceps e eretores da espinha', 'I', 'Um halter',
  ['Fique com os pés afastados e um halter em pé entre eles; segure-o com as duas mãos pela cabeça de cima.', 'Incline o tronco à frente com a coluna neutra e os joelhos levemente flexionados, braços estendidos.', 'Puxe o halter em direção ao abdômen, levando os cotovelos para trás e aproximando as escápulas.', 'Desça devagar até estender os braços.'],
  { nota: 'Versão do cavalinho sem a barra: dá para fazer com um halter só, na academia ou em casa.', seg: 'Mantenha a coluna neutra e segure o halter com firmeza.' });
E('remada-unilateral-halter', 'Remada unilateral com halter', 'costas,dorsais', 'a', 'db', 'row_one', 'lats,midback', 'biceps', 'Latíssimo do dorso e romboides', 'Bíceps e deltoide posterior', 'I', 'Banco e halter',
  ['Apoie uma mão e um joelho no banco e segure o halter com a outra mão.', 'Puxe em direção ao quadril.', 'Mantenha o tronco paralelo ao chão.', 'Desça lentamente.']);
E('remada-maquina', 'Remada na máquina', 'costas,dorsais', 'a', 'mc', 'row_machine_chest', 'midback,lats', 'biceps', 'Romboides, trapézio médio e latíssimo do dorso', 'Bíceps e deltoide posterior', 'I', 'Máquina de remada sentada, com apoio para o peito',
  ['Ajuste o banco para os pegadores ficarem na altura do peito, sente-se e apoie o peito no encosto.', 'Puxe os pegadores em direção ao tronco, levando os cotovelos para trás.', 'Aproxime as escápulas no final, sem tirar o peito do apoio.', 'Volte devagar até estender os braços.'],
  { nota: 'Diferença da remada articulada: aqui o peso vem da pilha de placas (cabo e roldana); na articulada, de anilhas presas nas alavancas.' });
E('remada-articulada', 'Remada articulada na máquina', 'costas,dorsais', 'a', 'mc', 'row_machine', 'midback,lats', 'biceps', 'Romboides, trapézio médio e latíssimo do dorso', 'Bíceps', 'I', 'Remada articulada (com anilhas)',
  ['Ajuste o assento e segure as alças.', 'Puxe em direção ao tronco.', 'Aproxime as escápulas.', 'Retorne controladamente.']);
E('puxada-alta-maquina', 'Puxada alta na máquina', 'costas,dorsais', 'a', 'mc', 'pulldown_machine', 'lats,midback', 'biceps', 'Latíssimo do dorso', 'Bíceps, redondo maior e romboides', 'I', 'Máquina de puxada alta (com pegadores)',
  ['Ajuste o banco para as coxas ficarem firmes sob o apoio e segure os pegadores acima da cabeça, braços estendidos.', 'Puxe os pegadores para baixo, levando os cotovelos em direção às costelas.', 'Pare com as mãos na altura do peito, aproximando as escápulas.', 'Volte devagar até estender os braços, sem soltar o peso de uma vez.'],
  { nota: 'Diferença da puxada frontal no pulley: os pegadores seguem o trilho da máquina, então o movimento é mais guiado.' });
E('remada-invertida', 'Remada invertida', 'costas,dorsais', 'ac', 'bw', 'inverted_row', 'midback,lats', 'biceps,abs', 'Romboides, trapézio médio e latíssimo do dorso', 'Bíceps e core', 'I', 'Barra fixa baixa (Smith, rack ou barra própria)',
  ['Posicione-se sob uma barra fixa baixa e segure-a, corpo alinhado com os calcanhares no chão.', 'Puxe o peito em direção à barra.', 'Mantenha o quadril alinhado.', 'Desça controladamente.'],
  { nota: 'Cadastro único para "Remada invertida" (academia) e "Remada invertida em barra própria" (casa).', seg: 'Confirme que a barra está bem presa antes de pendurar o peso do corpo.' });
E('face-pull', 'Face pull', 'ombros,costas', 'a', 'cb', 'facepull', 'midback,delts', 'traps', 'Deltoide posterior e romboides', 'Trapézio e manguito rotador', 'I', 'Polia com corda',
  ['Ajuste a polia na altura do rosto e segure a corda.', 'Puxe em direção ao rosto, afastando as mãos.', 'Mantenha os cotovelos altos.', 'Retorne lentamente.'],
  { nota: 'Listado em Costas e em Ombros: um só cadastro, visível nos dois filtros.' });
E('encolhimento-halteres', 'Encolhimento com halteres', 'costas', 'a', 'db', 'shrug', 'traps', 'forearm', 'Trapézio superior', 'Levantador da escápula', 'I', 'Halteres',
  ['Em pé, segure os halteres ao lado do corpo.', 'Eleve os ombros em direção às orelhas.', 'Segure 1 segundo.', 'Desça controladamente.'],
  { err: ['Girar os ombros em círculos.', 'Dobrar os cotovelos para ajudar.', 'Projetar a cabeça para a frente.', 'Fazer o movimento rápido.'] });
E('extensao-lombar-banco', 'Extensão lombar no banco', 'costas', 'a', 'bw', 'backext', 'lowback', 'glutes,hams', 'Eretores da espinha', 'Glúteo máximo e isquiotibiais', 'I', 'Banco de extensão 45°',
  ['Posicione o quadril no apoio e mantenha os pés fixos.', 'Incline o tronco para baixo.', 'Eleve o tronco até alinhar com as pernas.', 'Não hiperestenda a coluna no topo.']);
E('remada-unilateral-mochila', 'Remada unilateral com mochila', 'costas,dorsais', 'c', 'bp', 'row_one', 'lats,midback', 'biceps', 'Latíssimo do dorso e romboides', 'Bíceps', 'I', 'Mochila com peso e cadeira',
  ['Apoie uma mão em uma cadeira firme e segure a mochila com a outra.', 'Puxe a mochila em direção ao quadril.', 'Mantenha a coluna neutra.', 'Desça devagar.'],
  { nota: 'Listado em Costas e em Dorsais: um só cadastro.' });
E('remada-elastico', 'Remada com elástico', 'costas,dorsais', 'c', 'bd', 'row_seated', 'midback,lats', 'biceps', 'Romboides, trapézio médio e latíssimo do dorso', 'Bíceps', 'I', 'Elástico',
  ['Sente-se com as pernas estendidas e o elástico passado nos pés.', 'Puxe as pontas em direção ao abdômen.', 'Aproxime as escápulas.', 'Retorne devagar.'],
  { nota: 'Listado em Costas e em Dorsais: um só cadastro.' });
E('superman', 'Superman', 'costas', 'c', 'bw', 'superman', 'lowback', 'glutes,midback', 'Eretores da espinha', 'Glúteo máximo e romboides', 'I', 'Colchonete',
  ['Deite-se de bruços com os braços estendidos à frente.', 'Eleve braços, peito e pernas ao mesmo tempo.', 'Segure 2 segundos olhando para o chão.', 'Desça devagar.']);
E('bird-dog', 'Bird dog', 'costas', 'c', 'bw', 'birddog', 'lowback', 'glutes,abs', 'Eretores da espinha', 'Glúteo máximo e core', 'I', 'Colchonete',
  ['Fique em quatro apoios.', 'Estenda um braço à frente e a perna oposta para trás.', 'Mantenha o quadril nivelado e a coluna neutra.', 'Retorne e alterne os lados.']);
E('encolhimento-mochila', 'Encolhimento com mochila', 'costas', 'c', 'bp', 'shrug', 'traps', '', 'Trapézio superior', 'Levantador da escápula', 'I', 'Mochila com peso',
  ['Em pé, segure a mochila pelas alças com os braços estendidos.', 'Eleve os ombros em direção às orelhas.', 'Segure 1 segundo.', 'Desça devagar.']);

// ============ DORSAIS ============
E('puxada-frontal-aberta', 'Puxada frontal aberta', 'dorsais', 'a', 'cb', 'pulldown', 'lats', 'biceps,midback', 'Latíssimo do dorso', 'Bíceps, redondo maior e romboides', 'I', 'Pulley alto com barra longa',
  ['Sente-se na máquina e segure a barra com pegada aberta.', 'Puxe a barra em direção à parte superior do peito.', 'Leve os cotovelos para baixo e para trás.', 'Retorne lentamente.']);
E('puxada-frontal-fechada', 'Puxada frontal fechada', 'dorsais', 'a', 'cb', 'pulldown', 'lats', 'biceps', 'Latíssimo do dorso', 'Bíceps e redondo maior', 'I', 'Pulley alto com triângulo',
  ['Sente-se e segure o puxador com pegada fechada.', 'Puxe em direção ao peito.', 'Mantenha o peito aberto.', 'Retorne estendendo os braços.']);
E('puxada-supinada', 'Puxada supinada', 'dorsais', 'a', 'cb', 'pulldown', 'lats', 'biceps', 'Latíssimo do dorso', 'Bíceps braquial', 'I', 'Pulley alto com barra',
  ['Sente-se e segure a barra com as palmas voltadas para você.', 'Puxe em direção ao peito.', 'Mantenha os cotovelos próximos ao corpo.', 'Retorne controladamente.']);
E('barra-fixa-pronada', 'Barra fixa pronada', 'dorsais', 'ac', 'bw', 'pullup', 'lats', 'biceps,midback', 'Latíssimo do dorso', 'Bíceps, redondo maior e romboides', 'M', 'Barra fixa',
  ['Segure a barra com as palmas voltadas para frente e parta com os braços estendidos.', 'Puxe o corpo para cima até aproximar o peito da barra.', 'Evite balançar.', 'Desça controladamente.'],
  { nota: 'Cadastro único para "Barra fixa pronada" (academia) e "Barra fixa" (casa).', seg: 'Use elástico de assistência ou a máquina graviton se ainda não consegue completar as repetições.' });
E('barra-fixa-supinada', 'Barra fixa supinada', 'dorsais,biceps', 'ac', 'bw', 'pullup', 'lats', 'biceps', 'Latíssimo do dorso', 'Bíceps braquial', 'M', 'Barra fixa',
  ['Segure a barra com as palmas voltadas para você, braços estendidos.', 'Flexione os cotovelos elevando o corpo.', 'Aproxime o queixo da barra.', 'Retorne lentamente.'],
  { nota: 'Cadastro único para a versão de academia e "Barra fixa com pegada supinada" (casa).' });
E('barra-negativa', 'Barra fixa negativa (excêntrica)', 'dorsais', 'ac', 'bw', 'pullup', 'lats', 'biceps', 'Latíssimo do dorso', 'Bíceps', 'I', 'Barra fixa e banco para subir',
  ['Suba com ajuda de um banco até ficar com o queixo acima da barra.', 'Tire os pés do apoio.', 'Desça o mais devagar possível (3–5 segundos).', 'Suba de novo com o banco e repita.'],
  { nota: 'Exercício extra de calistenia: progressão para a primeira barra fixa.' });
E('pulldown-bracos-estendidos', 'Pulldown com braços estendidos', 'dorsais', 'a', 'cb', 'straight_pd', 'lats', 'triceps', 'Latíssimo do dorso', 'Redondo maior e cabeça longa do tríceps', 'I', 'Polia alta com barra reta',
  ['Fique de frente para a polia alta e segure a barra com os braços estendidos.', 'Puxe em direção às coxas, mantendo os cotovelos quase estendidos.', 'Contraia as costas no final.', 'Retorne controladamente.']);
E('pullover-polia', 'Pullover na polia', 'dorsais', 'a', 'cb', 'straight_pd', 'lats', 'chest,triceps', 'Latíssimo do dorso', 'Peitoral maior e redondo maior', 'I', 'Polia alta com corda',
  ['Fique de frente para a polia alta segurando a corda, tronco levemente inclinado.', 'Leve os braços à frente e para baixo em direção às coxas.', 'Afaste as pontas da corda no final.', 'Retorne lentamente até os braços ficarem acima da cabeça.'],
  { nota: 'Diferença do pulldown com braços estendidos: usa corda e parte de uma amplitude maior, com os braços acima da cabeça.' });
E('pullover-halter', 'Pullover com halter', 'dorsais,peito', 'ac', 'db', 'pullover', 'lats', 'chest,triceps', 'Latíssimo do dorso', 'Peitoral maior e tríceps', 'M', 'Banco e halter',
  ['Deite-se em um banco segurando um halter acima do peito com as duas mãos.', 'Leve o peso para trás da cabeça com os cotovelos levemente flexionados.', 'Desça até sentir o alongamento.', 'Retorne acima do peito.'],
  { nota: 'Listado em academia e em casa: um só cadastro.' });
E('remada-unilateral-polia', 'Remada unilateral na polia', 'dorsais', 'a', 'cb', 'row_cable_one', 'lats', 'biceps,midback', 'Latíssimo do dorso', 'Bíceps e romboides', 'I', 'Polia com puxador',
  ['Posicione-se diante da polia e segure o puxador com uma mão.', 'Puxe em direção ao quadril.', 'Leve o cotovelo para trás junto ao corpo.', 'Retorne lentamente.']);
E('remada-baixa-neutra', 'Remada baixa com pegada neutra', 'dorsais,costas', 'a', 'cb', 'row_seated', 'lats', 'midback,biceps', 'Latíssimo do dorso', 'Romboides e bíceps', 'I', 'Polia baixa com triângulo',
  ['Sente-se na máquina e segure o puxador com as palmas voltadas uma para a outra.', 'Puxe em direção ao abdômen.', 'Mantenha os cotovelos próximos ao corpo.', 'Retorne controladamente.']);
E('puxada-articulada-unilateral', 'Puxada articulada unilateral', 'dorsais', 'a', 'mc', 'pulldown', 'lats', 'biceps', 'Latíssimo do dorso', 'Bíceps e redondo maior', 'I', 'Puxada articulada',
  ['Ajuste o equipamento e segure uma alça.', 'Puxe o cotovelo em direção ao quadril.', 'Contraia as costas no final.', 'Retorne lentamente.']);
E('pulldown-elastico', 'Pulldown com elástico', 'dorsais', 'c', 'bd', 'pulldown_kneel', 'lats', 'biceps', 'Latíssimo do dorso', 'Bíceps e redondo maior', 'I', 'Elástico preso em ponto alto e seguro',
  ['Prenda o elástico em um ponto alto e seguro, ajoelhe-se e segure as pontas.', 'Puxe os cotovelos para baixo em direção às costelas.', 'Mantenha o peito aberto.', 'Retorne devagar.']);

// ============ OMBROS ============
E('desenvolvimento-barra', 'Desenvolvimento com barra', 'ombros', 'a', 'bb', 'press', 'delts', 'triceps,traps', 'Deltoide anterior e medial', 'Tríceps e trapézio superior', 'M', 'Barra e banco com encosto (ou rack, em pé)',
  ['Sentado com as costas apoiadas (ou em pé), segure a barra na altura dos ombros com as mãos um pouco além da largura deles.', 'Empurre a barra para cima até estender os braços.', 'Mantenha o abdômen firme e a lombar sem arquear.', 'Desça controladamente até a altura do queixo.'],
  { seg: 'Use o rack ou peça ajuda para tirar e devolver a barra. Se sentir dor no ombro, reduza a amplitude.' });
E('desenvolvimento-halteres', 'Desenvolvimento com halteres', 'ombros', 'ac', 'db', 'press', 'delts', 'triceps,traps', 'Deltoide anterior e medial', 'Tríceps e trapézio superior', 'I', 'Halteres e banco com encosto (ou cadeira)',
  ['Sentado com as costas apoiadas, segure os halteres na altura dos ombros, palmas para frente.', 'Empurre os halteres para cima até quase se tocarem.', 'Não trave os cotovelos no topo.', 'Desça controladamente até a altura das orelhas.']);
E('desenvolvimento-arnold', 'Desenvolvimento Arnold', 'ombros', 'ac', 'db', 'press_arnold', 'delts', 'triceps', 'Deltoide anterior e medial', 'Tríceps e deltoide posterior', 'M', 'Halteres e banco com encosto',
  ['Sentado, segure os halteres à frente do rosto com as palmas voltadas para você e cotovelos à frente.', 'Empurre para cima girando os punhos até as palmas ficarem para frente.', 'Estenda os braços acima da cabeça.', 'Desça fazendo o giro de volta.'],
  { nota: 'Diferença do desenvolvimento com halteres: o giro dos punhos aumenta o trabalho do deltoide anterior.' });
E('elevacao-lateral-halteres', 'Elevação lateral com halteres', 'ombros', 'ac', 'db', 'lat_raise', 'delts', 'traps', 'Deltoide medial', 'Trapézio superior e supraespinhal', 'I', 'Halteres',
  ['Em pé, segure os halteres ao lado do corpo com os cotovelos levemente flexionados.', 'Eleve os braços para os lados até a altura dos ombros.', 'Mantenha os cotovelos um pouco acima dos punhos.', 'Desça devagar.'],
  { err: ['Subir os halteres acima da linha dos ombros.', 'Encolher os ombros durante a subida.', 'Balançar o tronco para ganhar impulso.', 'Usar halteres pesados demais.'] });
E('elevacao-lateral-polia', 'Elevação lateral na polia', 'ombros', 'a', 'cb', 'lat_raise_cable', 'delts', 'traps', 'Deltoide medial', 'Trapézio superior e supraespinhal', 'I', 'Polia baixa com puxador',
  ['De lado para a polia baixa, segure o puxador com a mão mais distante da máquina, cabo passando à frente do corpo.', 'Eleve o braço para o lado até a altura do ombro.', 'Mantenha o tronco parado.', 'Desça devagar e troque de lado.'],
  { nota: 'A polia mantém tensão no início do movimento, onde o halter quase não pesa.' });
E('elevacao-frontal-halteres', 'Elevação frontal com halteres', 'ombros', 'ac', 'db', 'front_raise', 'delts', 'chest', 'Deltoide anterior', 'Peitoral maior (porção clavicular)', 'I', 'Halteres',
  ['Em pé, segure os halteres à frente das coxas.', 'Eleve os braços à frente até a altura dos ombros (juntos ou alternados).', 'Mantenha os cotovelos levemente flexionados.', 'Desça devagar.']);
E('elevacao-frontal-barra', 'Elevação frontal com barra', 'ombros', 'a', 'bb', 'front_raise', 'delts', 'chest', 'Deltoide anterior', 'Peitoral maior (porção clavicular)', 'I', 'Barra reta ou W (ou anilha)',
  ['Em pé, segure a barra à frente das coxas com pegada pronada, mãos na largura dos ombros.', 'Eleve a barra à frente até a altura dos ombros.', 'Não jogue o tronco para trás.', 'Desça devagar.']);
E('crucifixo-inverso', 'Crucifixo inverso', 'ombros,costas', 'ac', 'db', 'rev_fly', 'delts', 'midback', 'Deltoide posterior', 'Romboides e trapézio médio', 'I', 'Halteres leves',
  ['Incline o tronco à frente com a coluna neutra, halteres pendurados abaixo do peito.', 'Abra os braços para os lados com os cotovelos levemente flexionados.', 'Aproxime as escápulas no topo.', 'Desça devagar.'],
  { nota: 'A ilustração mostra o tronco de lado; os braços abrem para os lados, na direção de quem olha.' });
E('crucifixo-inverso-maquina', 'Crucifixo inverso na máquina', 'ombros,costas', 'a', 'mc', 'rev_fly_machine', 'delts', 'midback', 'Deltoide posterior', 'Romboides e trapézio médio', 'I', 'Peck deck (modo inverso)',
  ['Sente-se de frente para o encosto do peck deck, peito apoiado, segurando as alças à frente.', 'Abra os braços para trás em arco.', 'Mantenha os cotovelos levemente flexionados.', 'Retorne lentamente.']);
E('remada-alta', 'Remada alta', 'ombros', 'a', 'bb', 'upright_row', 'delts,traps', 'biceps', 'Deltoide medial e trapézio superior', 'Bíceps e braquial', 'M', 'Barra reta ou W (ou polia)',
  ['Em pé, segure a barra à frente das coxas com pegada pronada, mãos um pouco além da largura dos ombros.', 'Puxe a barra para cima, próxima ao corpo, levando os cotovelos para os lados.', 'Pare com a barra na altura do peito.', 'Desça controladamente.'],
  { seg: 'Evite pegada muito fechada e não suba a barra acima do peito: isso aperta a articulação do ombro. Se sentir dor, troque pela elevação lateral.' });
E('desenvolvimento-maquina', 'Desenvolvimento na máquina', 'ombros', 'a', 'mc', 'press', 'delts', 'triceps', 'Deltoide anterior e medial', 'Tríceps', 'I', 'Máquina de desenvolvimento',
  ['Ajuste o banco para as alças ficarem na altura dos ombros e sente-se com as costas apoiadas.', 'Empurre as alças para cima.', 'Não trave os cotovelos.', 'Desça controladamente.']);

// ============ ANTEBRAÇOS ============
E('rosca-punho-barra', 'Rosca de punho com barra', 'antebraco', 'a', 'bb', 'wrist_curl', 'forearm', '', 'Flexores do punho', 'Flexores dos dedos', 'I', 'Barra e banco',
  ['Sentado, apoie os antebraços nas coxas com os punhos para fora dos joelhos, segurando a barra com as palmas para cima.', 'Deixe o punho descer, abrindo levemente os dedos.', 'Flexione os punhos levando a barra para cima.', 'Desça devagar.']);
E('rosca-punho-inversa', 'Rosca de punho inversa', 'antebraco', 'a', 'bb', 'wrist_curl_rev', 'forearm', '', 'Extensores do punho', 'Braquiorradial', 'I', 'Barra e banco',
  ['Sentado, apoie os antebraços nas coxas e segure a barra com as palmas para baixo.', 'Deixe os punhos descerem.', 'Estenda os punhos levando a barra para cima.', 'Desça devagar.'],
  { nota: 'Use menos carga que na rosca de punho: os extensores são mais fracos.' });
E('rosca-punho-halteres', 'Rosca de punho com halteres', 'antebraco', 'ac', 'db', 'wrist_curl', 'forearm', '', 'Flexores do punho', 'Flexores dos dedos', 'I', 'Halteres e banco',
  ['Sentado, apoie os antebraços nas coxas segurando um halter em cada mão, palmas para cima.', 'Deixe os punhos descerem.', 'Flexione os punhos para cima.', 'Desça devagar.'],
  { nota: 'Variação com halteres da rosca de punho: permite trabalhar um lado de cada vez.' });
E('farmers-walk', "Farmer's walk (caminhada do fazendeiro)", 'antebraco', 'ac', 'db', 'farmer', 'forearm', 'traps,abs,calves', 'Flexores dos dedos e do punho (pegada)', 'Trapézio, core e panturrilha', 'I', 'Halteres pesados (ou galões/sacolas em casa)',
  ['Em pé, segure um halter pesado em cada mão ao lado do corpo, ombros para trás.', 'Caminhe com passos curtos e firmes.', 'Mantenha o tronco ereto e o abdômen firme.', 'Percorra a distância ou o tempo definido e apoie os pesos com cuidado.'],
  { resp: 'Respire de forma contínua durante a caminhada; não prenda o ar.', seg: 'Faça em um espaço livre e sem obstáculos. Abaixe os pesos agachando, sem arredondar a coluna.' });
E('pinca-anilhas', 'Pinça com anilhas', 'antebraco', 'a', 'pl', 'plate_pinch', 'forearm', '', 'Flexores dos dedos (pinça do polegar)', 'Flexores do punho', 'I', 'Duas anilhas lisas',
  ['Junte duas anilhas com o lado liso para fora.', 'Segure-as pela borda só com os dedos e o polegar (pinça), braço estendido ao lado do corpo.', 'Mantenha a pegada pelo tempo definido.', 'Apoie as anilhas no chão com cuidado.'],
  { resp: 'Respire de forma contínua durante a sustentação; não prenda o ar.', seg: 'Mantenha os pés longe da área onde as anilhas podem cair.' });
E('suspensao-barra', 'Suspensão na barra fixa', 'antebraco,dorsais', 'ac', 'bw', 'dead_hang', 'forearm', 'lats', 'Flexores dos dedos e do punho', 'Latíssimo do dorso e estabilizadores do ombro', 'I', 'Barra fixa',
  ['Segure a barra fixa com pegada pronada, mãos na largura dos ombros.', 'Tire os pés do chão e fique pendurado com os braços estendidos.', 'Mantenha os ombros levemente ativos (sem afundar a cabeça entre eles).', 'Segure pelo tempo definido e desça com cuidado.'],
  { resp: 'Respire de forma contínua durante a sustentação; não prenda o ar.', nota: 'Também é um exercício de calistenia.' });
E('flexao-dedos-mola', 'Flexão de dedos com mola', 'antebraco', 'ac', 'gr', 'gripper', 'forearm', '', 'Flexores dos dedos', 'Flexores do punho', 'I', 'Hand grip (mola)',
  ['Segure o hand grip com a mola entre a palma e os dedos.', 'Aperte até as hastes se encostarem.', 'Segure 1 segundo.', 'Solte devagar.']);
E('extensao-punho-halteres', 'Extensão de punhos com halteres', 'antebraco', 'ac', 'db', 'wrist_curl_rev', 'forearm', '', 'Extensores do punho', 'Braquiorradial', 'I', 'Halteres leves e banco',
  ['Sentado, apoie os antebraços nas coxas segurando halteres leves com as palmas para baixo.', 'Deixe os punhos descerem.', 'Estenda os punhos para cima.', 'Desça devagar.'],
  { nota: 'Variação com halteres da rosca de punho inversa: permite trabalhar um lado de cada vez.' });

// ============ ABDÔMEN ============
E('prancha', 'Prancha', 'abdomen', 'ac', 'bw', 'plank', 'abs', 'delts,glutes', 'Reto e transverso do abdômen', 'Oblíquos, deltoides e glúteos', 'I', 'Peso corporal e colchonete',
  ['Apoie os antebraços no chão, cotovelos sob os ombros, e as pontas dos pés atrás.', 'Eleve o corpo formando uma linha reta da cabeça aos calcanhares.', 'Contraia o abdômen e os glúteos, sem deixar o quadril cair ou subir.', 'Segure pelo tempo definido e apoie os joelhos para descansar.'],
  { resp: 'Respire de forma contínua e controlada durante a sustentação; não prenda o ar.', err: ['Deixar o quadril cair e arquear a lombar.', 'Elevar demais o quadril.', 'Prender a respiração.', 'Afundar a cabeça entre os ombros.'] });
E('abdominal-supra', 'Abdominal supra (crunch)', 'abdomen', 'ac', 'bw', 'crunch', 'abs', '', 'Reto do abdômen', 'Oblíquos', 'I', 'Colchonete',
  ['Deite-se de barriga para cima com os joelhos flexionados e os pés apoiados.', 'Eleve a cabeça e os ombros do chão, aproximando as costelas do quadril.', 'Mantenha a lombar apoiada no chão.', 'Desça devagar sem relaxar totalmente.']);
E('abdominal-infra', 'Abdominal infra (elevação de pernas deitado)', 'abdomen', 'ac', 'bw', 'leg_raise', 'abs', 'quads', 'Reto do abdômen (porção inferior)', 'Flexores do quadril', 'I', 'Colchonete',
  ['Deite-se de barriga para cima, pernas estendidas e mãos ao lado do corpo.', 'Eleve as pernas até ficarem perpendiculares ao chão.', 'Desça devagar sem encostar os pés no chão.', 'Mantenha a lombar apoiada o tempo todo.'],
  { seg: 'Se a lombar sair do chão, flexione os joelhos ou reduza a amplitude.' });
E('elevacao-pernas-barra', 'Elevação de pernas na barra', 'abdomen', 'ac', 'bw', 'hanging_raise', 'abs', 'forearm,quads', 'Reto do abdômen', 'Flexores do quadril e do antebraço (pegada)', 'A', 'Barra fixa',
  ['Pendure-se na barra com os braços estendidos e o corpo parado.', 'Eleve as pernas estendidas (ou os joelhos) até a altura do quadril.', 'Evite balançar o corpo.', 'Desça devagar e com controle.'],
  { seg: 'Exige pegada e controle do corpo; comece elevando os joelhos flexionados.' });
E('abdominal-bicicleta', 'Abdominal bicicleta', 'abdomen', 'ac', 'bw', 'bicycle', 'abs', '', 'Oblíquos e reto do abdômen', 'Flexores do quadril', 'M', 'Colchonete',
  ['Deite-se de barriga para cima com as mãos atrás da cabeça e os ombros um pouco elevados.', 'Leve um joelho em direção ao peito enquanto estende a outra perna.', 'Gire o tronco aproximando o cotovelo oposto do joelho.', 'Alterne os lados de forma contínua e controlada.'],
  { err: ['Puxar o pescoço com as mãos.', 'Fazer o movimento rápido, sem girar o tronco.', 'Deixar a lombar sair do chão.', 'Prender a respiração.'] });
E('mountain-climber', 'Mountain climber (escalador)', 'abdomen', 'ac', 'bw', 'mountain', 'abs', 'delts,quads', 'Reto e transverso do abdômen', 'Ombros, flexores do quadril e quadríceps', 'M', 'Peso corporal',
  ['Fique em posição de prancha alta, mãos sob os ombros e corpo alinhado.', 'Leve um joelho em direção ao peito.', 'Volte a perna e leve o outro joelho, alternando.', 'Mantenha o quadril estável durante todo o exercício.'],
  { resp: 'Respire de forma ritmada, sem prender o ar.', seg: 'Exercício de ritmo alto: comece devagar e aumente a velocidade só mantendo a postura.' });
E('abdominal-polia', 'Abdominal na polia (ajoelhado)', 'abdomen', 'a', 'cb', 'cable_crunch', 'abs', '', 'Reto do abdômen', 'Oblíquos', 'M', 'Polia alta com corda',
  ['Ajoelhe-se de frente para a polia alta segurando a corda ao lado da cabeça.', 'Flexione o tronco levando os cotovelos em direção às coxas.', 'Mantenha o quadril parado: o movimento vem do abdômen.', 'Volte devagar até o tronco ficar ereto.'],
  { err: ['Sentar sobre os calcanhares para usar o peso do corpo.', 'Puxar com os braços.', 'Usar carga excessiva.', 'Voltar rápido demais.'] });
E('dead-bug', 'Dead bug', 'abdomen', 'ac', 'bw', 'dead_bug', 'abs', '', 'Transverso e reto do abdômen', 'Oblíquos', 'I', 'Colchonete',
  ['Deite-se de barriga para cima com os braços estendidos para o teto e os joelhos dobrados a 90°.', 'Estenda um braço para trás e a perna oposta para frente, sem tocar o chão.', 'Mantenha a lombar colada no chão.', 'Volte e alterne os lados.'],
  { resp: 'Expire ao estender braço e perna e inspire ao voltar.' });
E('elevacao-pernas-banco-inclinado', 'Elevação de pernas no banco inclinado', 'abdomen', 'a', 'bw', 'leg_raise_incline', 'abs', 'quads', 'Reto do abdômen (porção inferior)', 'Flexores do quadril', 'M', 'Banco inclinado (cabeça na parte alta)',
  ['Deite-se de barriga para cima no banco inclinado, com a cabeça na parte alta e as pernas para baixo; segure o banco atrás da cabeça.', 'Com as pernas estendidas (ou levemente flexionadas), eleve-as até passarem um pouco da linha do quadril.', 'No alto, contraia o abdômen tirando levemente o quadril do banco.', 'Desça as pernas devagar, sem deixá-las cair.'],
  { err: ['Descer as pernas rápido demais.', 'Arquear a lombar no fim da descida.', 'Usar impulso das pernas.', 'Prender a respiração.'], seg: 'Quanto mais inclinado o banco, mais difícil. Se a lombar sair do banco ou doer, flexione os joelhos.' });
E('abdominal-banco-declinado', 'Abdominal no banco declinado', 'abdomen', 'a', 'bw', 'situp_decline', 'abs', 'quads', 'Reto do abdômen', 'Oblíquos e flexores do quadril', 'M', 'Banco declinado (pés presos na parte alta)',
  ['Sente-se no banco declinado, prenda os pés sob os rolos da parte alta e deite-se com a cabeça na parte baixa, mãos cruzadas no peito.', 'Contraia o abdômen e suba o tronco, enrolando a coluna, até ficar quase sentado.', 'Segure 1 segundo no alto.', 'Desça devagar até as costas quase encostarem no banco.'],
  { nota: 'É o contrário da elevação de pernas no banco inclinado: aqui a cabeça fica na parte baixa e quem sobe é o tronco.', seg: 'Comece com o banco pouco inclinado. Não puxe o pescoço com as mãos.' });

// ============ CARDIO ============
// Só cronômetro: no treino e no catálogo, marcam tempo (sem séries, repetições nem carga). O tempo vai para o relatório de cardio.
E('esteira', 'Esteira', 'cardio', 'a', 'cd', 'treadmill', 'quads,glutes', 'calves,hams', 'Condicionamento cardiorrespiratório', 'Quadríceps, glúteos, posteriores e panturrilhas', 'I', 'Esteira ergométrica',
  ['Suba na esteira parada, com um pé de cada lado da lona, e prenda a chave de segurança na roupa.', 'Ligue em velocidade baixa e comece a caminhar pelo meio da lona.', 'Aumente a velocidade ou a inclinação aos poucos, com o tronco ereto e os braços soltos.', 'Nos minutos finais, diminua a velocidade antes de parar.'],
  { err: ['Segurar com força nos apoios (tira o trabalho das pernas).', 'Olhar para os pés.', 'Andar na ponta da lona, colado no painel.', 'Descer com a esteira em movimento.'], seg: 'Use a chave de segurança e comece devagar. Pare se sentir tontura, dor no peito ou falta de ar fora do normal.' });
E('bike', 'Bike', 'cardio', 'a', 'cd', 'bike', 'quads,glutes', 'hams,calves', 'Condicionamento cardiorrespiratório', 'Quadríceps, glúteos, posteriores e panturrilhas', 'I', 'Bicicleta ergométrica',
  ['Ajuste o banco: com o pedal embaixo, o joelho fica só levemente dobrado.', 'Sente-se, apoie as mãos no guidão e encaixe os pés nos pedais.', 'Pedale em ritmo constante, com o tronco firme e os ombros relaxados.', 'Ajuste a carga (resistência) para manter o ritmo do treino e reduza nos minutos finais.'],
  { err: ['Banco baixo demais (joelho muito dobrado).', 'Balançar o quadril no banco.', 'Pedalar sem carga nenhuma, com as pernas girando soltas.', 'Curvar demais as costas.'], seg: 'Comece devagar. Pare se sentir tontura, dor no peito ou falta de ar fora do normal.' });
E('escada', 'Escada', 'cardio', 'a', 'cd', 'stairs', 'glutes,quads', 'calves,hams', 'Condicionamento cardiorrespiratório', 'Glúteos, quadríceps, panturrilhas e posteriores', 'M', 'Simulador de escada',
  ['Suba no aparelho parado e segure de leve nos apoios laterais.', 'Ligue em velocidade baixa e suba os degraus apoiando o pé inteiro.', 'Mantenha o tronco ereto, sem se debruçar sobre o painel.', 'Aumente a velocidade aos poucos e reduza nos minutos finais antes de parar.'],
  { err: ['Debruçar o corpo nos apoios.', 'Pisar só com a ponta dos pés.', 'Dar passos curtos demais.', 'Descer do aparelho com os degraus em movimento.'], seg: 'É o mais puxado dos aparelhos de cardio: comece devagar e segure nos apoios se perder o equilíbrio.' });
E('correr-parado', 'Correr parado (corrida no lugar)', 'cardio', 'ac', 'cd', 'jog', 'quads,calves', 'glutes,hams', 'Condicionamento cardiorrespiratório', 'Quadríceps, panturrilhas, glúteos e posteriores', 'I', 'Nenhum (só o peso do corpo)',
  ['Em pé, com os pés na largura do quadril, o tronco ereto e os cotovelos dobrados perto do corpo.', 'Corra sem sair do lugar, subindo um joelho de cada vez.', 'Pise com a parte da frente do pé e deixe o calcanhar encostar de leve no chão.', 'Balance os braços junto com as pernas, alternados: o braço direito vai à frente quando sobe o joelho esquerdo.', 'Mantenha um ritmo que dê para sustentar e diminua nos minutos finais antes de parar.'],
  { err: ['Bater os pés com força no chão.', 'Inclinar o tronco para trás.', 'Deixar os joelhos caírem para dentro ao pisar.', 'Prender a respiração.'], nota: 'Não precisa de aparelho nem de espaço: dá para fazer em casa. Para deixar mais puxado, suba mais os joelhos ou acelere o ritmo.', seg: 'Use tênis com amortecimento e um piso firme, que não escorregue. Pare se sentir tontura, dor no peito ou falta de ar fora do normal.' });
