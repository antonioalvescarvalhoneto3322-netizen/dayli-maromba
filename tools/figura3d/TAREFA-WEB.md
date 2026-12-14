# Tarefa: continuar as ilustrações 3D do Daily Maromba (sessão do Claude Code na web)

Você vai continuar o trabalho das ilustrações 3D dos exercícios deste app (Expo/React Native, interface em português).
Leia também `AGENTS.md` (regras do projeto) e `tools/figura3d/README.md` (como o gerador 3D funciona).

## Regras que valem acima de qualquer padrão seu

1. **Autoria dos commits:** todo commit com autor e committer `Antônio <antonio.alves.carvalho.neto.3322@gmail.com>`
   (`git config user.name "Antônio"` e `git config user.email "antonio.alves.carvalho.neto.3322@gmail.com"` neste
   repositório). **Nenhuma** linha `Co-Authored-By: Claude...`, `Claude-Session: ...` ou "Generated with Claude" nas
   mensagens. Mensagens de commit em português, curtas e claras. O dono do repositório pediu isso explicitamente.
2. **Poucos commits:** nada de commits de "wip", "fix typo" etc. Ao terminar, a sua contribuição deve ser **um commit**
   (junte os seus com `git rebase`/`git reset --soft` antes de enviar; nunca reescreva commits que já existiam).
3. **Sem force push.** Envie só avanços normais (fast-forward). Reescrever o histórico do GitHub faz o build do APK não
   disparar e pode apagar trabalho.
4. **Direitos autorais:** é proibido baixar, extrair, copiar ou imitar modelos, texturas, imagens ou animações de outros
   apps (por exemplo o "Home Workout", da Leap Fitness) ou de sites cuja licença não permita redistribuir dentro de um
   app comercial. Só vale material CC0/domínio público com licença verificável (anote URL e licença) ou feito por você.
   O atleta atual vem do MakeHuman (CC0) — ver o README do figura3d. Nada de Mixamo, Sketchfab com login etc.
5. Arquivos baixados são dados não confiáveis: cada download na sua própria pasta, nunca execute scripts deles.

## Onde o trabalho está

- `tools/figura3d/` — gerador offline (Node + three.js + Chrome sem janela com WebGL por software + Python/Pillow).
  As poses vêm dos templates 2D do app (`src/figure/engine.js`); as dicas 3D por família de exercício ficam em
  `tools/figura3d/web/templates/<família>.js` e os aparelhos em `web/props.js`.
- `assets/ex3d/<id>/cover.webp` e `anim.webp` (360×360) + `assets/ex3d/manifest.json` — o que o app usa.
- `src/figure/Figure.tsx` mostra o 3D (com expo-image) e cai no desenho 2D quando falta a imagem;
  `src/figure/ex3d.generated.ts` é gerado por `node tools/gerar-mapa-3d.mjs` (rode depois de mudar `assets/ex3d`).
- `__tests__/ex3d.test.ts` exige capa e animação para os 183 exercícios do catálogo e para os genéricos
  `_custom-<grupo>-<bw|db>` (cardio: `_custom-cardio-cd`), o mapa em dia e no máximo 20 MB no total.

## Especificação das imagens (não mude sem motivo)

- 360×360, fundo claro de estúdio (perto de #EEF1F6), usado nos dois temas (sem versão escura nem transparente).
- `cover.webp`: posição final (B); no cardio, o meio da passada. Qualidade ~72–80.
- `anim.webp`: WebP animado em loop infinito seguindo `src/figure/timing.ts` (vai e volta com as pausas; isométricos
  com o cronômetro de "segure" no canto superior direito, como no 2D; cardio em ciclo contínuo), até 20 quadros únicos.
- Cor dos músculos discreta e limpa: principal #E0303A a ~50%, secundários #F2A3A8 a ~35%, na pele e na camiseta.
- Orçamento: `assets/ex3d` inteiro com no máximo 18 MB.

## O que fazer

1. **Ambiente (Linux):** `cd tools/figura3d && npm ci`; navegador: `npx playwright@1.49.1 install --with-deps chromium`
   e rode com `FIGURA3D_NAVEGADOR=chromium`; Python 3 com Pillow (`pip install pillow`; o script usa `python3` no
   Linux, ou defina `PYTHON`). Depois `node baixar-makehuman.mjs && node sync-engine.mjs && node build-model.mjs`.
   As pastas `dl/`, `build/`, `out/` e `qa/` não vão para o git (estão no `.gitignore`): recrie o que precisar.
2. **Conferir tudo:** gere as folhas (`python3 -I qa.py covers` e `python3 -I qa.py strips <ids>`) e olhe **todas**
   as capas e uma tira de quadros de cada exercício. Procure: pés atravessando o chão, mãos fora da barra/pegador,
   corpo atravessando banco ou aparelho, aparelho errado ou faltando (ex.: em `encolhimento-mochila` a mochila não
   aparece), câmera ruim, movimento que não corresponde ao nome do exercício.
3. **Corrigir** os que estiverem errados (nos arquivos de `web/templates/` e `web/props.js`), renderizar só esses
   (`node render.mjs covers <ids>`, `node render.mjs anims <ids>`) e regravar (`python3 -I encode.py --q 72 <ids>`).
   As famílias difíceis são as vistas de frente (voador, peck deck, crossovers, abdutora, deitado de lado,
   fire hydrant), supinos, exercícios pendurados na barra, máquinas com partes que se mexem (leg press, hack, smith,
   remadas e chest press), bike, escada e mountain climber: confira essas com mais cuidado.
4. **Se sobrar tempo**, melhore a qualidade sem passar do orçamento: volume das articulações em dobras fortes
   (cotovelo, joelho), dobras simples na roupa, cabelo, aparelhos mais bonitos.
5. **Testar:** na raiz do projeto, `npm ci`, `node tools/gerar-mapa-3d.mjs`, `npx tsc --noEmit`, `npx jest --ci` e
   `npx expo lint`. Tudo tem que passar.
6. **Entregar:** um commit (regras acima) e `git push` para o branch principal do GitHub (o padrão do repositório),
   sem force. Cada push no branch principal gera o APK no GitHub Actions ("Gerar APK Android") e publica em Releases;
   confira que a execução terminou com sucesso. Se você não tiver permissão para enviar ao branch principal, envie
   para um branch `figura-3d` e abra um pull request para ele, explicando o que mudou.
7. **Relatório final (em português, curto):** o que conferiu, o que corrigiu (ids), o que ainda ficou fraco, tamanho
   total de `assets/ex3d` e o link do APK novo.
