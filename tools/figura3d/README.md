# figura3d — ilustrações 3D dos exercícios

Pipeline **offline** que gera, para cada exercício do catálogo, uma capa e uma animação 3D (atleta realista de camiseta
azul, short escuro e tênis, em estúdio claro). O resultado vai para `assets/ex3d/` e é usado pelo app como imagem
(WebP); nada daqui roda dentro do app.

As poses vêm dos **mesmos templates 2D do app** (`src/figure/engine.js`): o pipeline resolve o template com as medidas
do corpo 3D, leva as juntas para 3D e posiciona o esqueleto com IK. Mudou um template no app → renderize de novo.

## Saída (`assets/ex3d/`)

- `<id>/cover.webp` — 360×360, posição final (no cardio, o meio da passada).
- `<id>/anim.webp` — WebP animado em loop, com o tempo de `src/figure/timing.ts` (vai e volta com as pausas;
  isométricos com o cronômetro no canto; cardio em ciclo contínuo). No máximo 20 quadros diferentes por volta.
- `_custom-<grupo>-<bw|db|cd>/` — ilustrações genéricas dos exercícios criados pela pessoa (`TPL_BY_GROUP`).
- `manifest.json` — `{ "<id>": { "frames": quadros únicos, "periodMs": duração da volta, "kb": capa + animação } }`.

## Requisitos

- Node 24+ (`npm install` nesta pasta: three e playwright-core com versões fixas).
- Google Chrome instalado (o Playwright abre o Chrome sem janela, com WebGL por software — SwiftShader).
- Python 3 com Pillow (`pip install pillow`) para montar os WebP animados e as folhas de conferência.

## Como rodar

```bash
npm install
node run-all.mjs                 # tudo: baixa o MakeHuman, monta o modelo, capas, animações e assets/ex3d
```

Passo a passo (e para refazer só o que mudou):

```bash
node baixar-makehuman.mjs        # baixa os arquivos CC0 do MakeHuman para dl/ (uma pasta por arquivo + licença)
node sync-engine.mjs             # copia engine.js e o catálogo do app para build/
node build-model.mjs             # monta o atleta (malha + formas + esqueleto) em build/model.json
node render.mjs covers all --workers 4         # capas em out/covers/  (~3 min)
python -I qa.py covers                          # folhas de conferência qa/<grupo>.png
node render.mjs anims all --workers 4          # quadros em out/frames/<id>/ (~15 min)
python -I qa.py strips <ids>                    # tiras de quadros qa/tiras-NN.png
python -I encode.py --q 72                      # grava assets/ex3d (+ manifest)
```

Seleção de exercícios em `render.mjs`: `all`, `custom`, `grupo:peito`, `tpl:curl,bench`, ou ids separados por
vírgula. Para refazer um exercício: `node render.mjs anims rosca-direta-barra && python -I encode.py --q 72 rosca-direta-barra`.

## Onde ajustar

- `web/templates/<família>.js` — dicas 3D por template e por exercício (afastamento de mãos e pés, pegada, câmera,
  aparelho próprio, versão 3D de templates de vista frontal). Famílias: bíceps/tríceps, peito, costas, pernas,
  glúteos/panturrilha, ombros/antebraço, abdômen, cardio e vistas frontais.
- `web/props.js` — aparelhos: props 2D do template extrudados automaticamente + equipamento pelo código do catálogo
  (bb, ez, db, cb, mc, sm, bd, mb, pl, gr, bp, bt, cd) + modelos próprios (esteira, bike, escada, leg press, hack,
  smith, polias, máquinas articuladas).
- `web/retarget.js` (2D → 3D), `web/rig.js` (esqueleto e skinning), `web/outfit.js` (roupa, tênis, cabelo, cor dos
  músculos), `web/studio.js` (luz, sombras, câmera), `web/app.js` (página de renderização).
  O retarget não deixa o pé (com os dedos) atravessar o chão ou o colchonete: se atravessar, sobe o tornozelo o que
  faltar. Para desligar num exercício, use a dica `footFloor: false`.
- `probe.mjs <id> <k>` mostra a posição de mãos e pés de um quadro (útil para acertar contato com o aparelho).

## Licenças

- **Corpo do atleta:** malha base, esqueleto, pesos e *targets* de forma do **MakeHuman**
  (https://github.com/makehumancommunity/makehuman), liberados como **CC0 1.0** (domínio público): ver
  `LICENSE.md` (seção C: *"The assets ... have been released under CC0 1.0 Universal"*) e `LICENSE.ASSETS.md`, que o
  script salva em `dl/mh-license/`; cada arquivo de dados traz o aviso CC0 no cabeçalho, e o script confere isso.
  CC0 permite uso comercial e redistribuição sem atribuição. Só os **dados** são usados; nenhum código do
  MakeHuman (AGPL) entra aqui nem no app.
- **Feito aqui:** roupa, tênis, cabelo, olhos, cores dos músculos, aparelhos, luz e câmera (procedurais).
- **Ferramentas de build:** three.js (MIT) e playwright-core (Apache-2.0); não vão para o app.
- Nenhum modelo, textura, imagem ou animação de outros apps ou jogos é usado.
