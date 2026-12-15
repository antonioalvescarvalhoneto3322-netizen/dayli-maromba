# Daily Maromba

Aplicativo de rotina de treinos para **Android e iOS**. Funciona sem login e sem internet: todos os dados ficam salvos só no celular da pessoa.

Feito com **Expo (React Native) + TypeScript**: um único código gera o app para os dois sistemas.

## O que o app faz

- **Tela inicial com o nome da pessoa.** O nome aparece nos relatórios ("Parabéns, Antonio! Você evoluiu.") e no resumo de cada treino.
- **Catálogo com 184 exercícios.** Abrange Bíceps, Tríceps, Antebraços, Peito, Costas, Dorsais, Ombros, Quadríceps, Posterior, Glúteos, Panturrilha, Abdômen e Cardio, sem duplicatas, mais extras de calistenia. A busca aceita as palavras em qualquer ordem e sem acento ("remada maquina" acha "Remada na máquina") e também olha o equipamento; há filtros por grupo, local (academia ou casa), equipamento e "Calistenia". Cada exercício traz animação, músculos principal e secundários, posição inicial, execução, respiração, erros comuns e orientações de segurança.
- **Animações em 3D.** Um atleta 3D realista mostra cada exercício (ver "Ilustrações em 3D" abaixo). Todos se mexem: os de força vão e voltam (esforço mais rápido, volta mais lenta), os isométricos entram na posição e seguram com um cronômetro no canto, e o cardio anda em ciclo contínuo (esteira, bike e escada com o aparelho em movimento, e a corrida no lugar). A animação para sozinha quando a tela sai de foco e respeita o "reduzir movimento" do celular.
- **Cardio só com cronômetro.** No Catálogo, a categoria Cardio tem Esteira, Bike, Escada e Correr parado (corrida no lugar, sem aparelho). Eles não têm séries, repetições nem carga: só o cronômetro, na tela do aparelho, dentro do treino ou na aba Timer. Enquanto o cronômetro roda, uma barra lembra disso nas abas.
- **Adicionar exercício.** Se o exercício não está no catálogo, a pessoa informa o nome e a categoria e ele passa a fazer parte do catálogo, dos treinos e dos relatórios. O app bloqueia nomes repetidos.
- **Treinos.** Para cada exercício a pessoa define séries, repetições, carga e tempo de descanso.
- **Treino em andamento.**
  - Cronômetro do tempo total.
  - O descanso começa sozinho quando a pessoa marca uma série como feita. Com o app em segundo plano, o celular avisa quando o descanso acaba.
  - A tela não apaga durante o treino.
  - Se o app for fechado no meio do treino, o treino continua de onde parou.
- **Cronômetro de cardio** (Esteira, Bike, Escada, corrida etc.) e **cronômetro de descanso avulso**.
- **Relatórios**, em duas partes:
  - Musculação: carga levantada por semana; frequência, com calendário de 8 semanas e sequência de dias; marcas pessoais em kg.
  - Cardio: tempo total, minutos na semana (comparando com a anterior), sessões, maior sessão, tempo por aparelho, minutos por semana e últimas sessões.
- **Dias de descanso**, fixos na semana ou marcados só para hoje.
- **Backup.** Em Ajustes, "Fazer backup agora" gera um arquivo e abre o menu de compartilhar (Google Drive, WhatsApp, e-mail…). "Restaurar de um arquivo" traz tudo de volta, por exemplo num celular novo.
- **Privacidade e termos de uso.** Sem login, anúncios ou coleta de dados. A Política de privacidade (com a LGPD) e os Termos de uso (com os cuidados de saúde) estão em Ajustes, são citados na tela de boas-vindas e ficam também em `docs/politica-de-privacidade.md` e `docs/termos-de-uso.md`, que servem de link público para a loja.
- **Notificação "Cadê você?"** No horário escolhido (padrão 20h), em cada dia de treino sem treino registrado, o celular avisa. É uma notificação local: funciona sem internet e com o app fechado, e não dispara em dias de descanso. Ao abrir o app depois de um dia de treino perdido, aparece também um aviso dentro do app.

## Instalar no celular (Android)

Cada envio de código ao GitHub gera um APK novo automaticamente (GitHub Actions, arquivo `.github/workflows/apk.yml`) e o publica na página **Releases** do repositório. Link direto, sempre da versão mais recente:

https://github.com/antonioalvescarvalhoneto3322-netizen/dayli-maromba/releases/latest/download/daily-maromba.apk

Como o repositório é privado, é preciso estar logado no GitHub no navegador do celular. Abra o link, abra o arquivo baixado e permita "instalar apps desta fonte". Para atualizar, instale a versão nova por cima: os dados são mantidos.

Também dá para gerar um APK manualmente em **Actions → Gerar APK Android → Run workflow**.

## Publicar na Play Store

A mesma compilação gera o **AAB** (formato exigido pela Play Store), disponível em **Actions → execução → Artifacts**. Para ele ser aceito:

1. **Chave de assinatura.** Cadastre em **Settings → Secrets and variables → Actions** os segredos `DM_UPLOAD_KEYSTORE_BASE64`, `DM_UPLOAD_STORE_PASSWORD`, `DM_UPLOAD_KEY_ALIAS` e `DM_UPLOAD_KEY_PASSWORD`. A chave **não** fica no repositório. O plugin `plugins/withReleaseSigning.js` a usa quando os segredos existem; sem eles, o app continua assinado só para testes.
2. **Número da versão.** É automático: `versionCode` = número da execução no GitHub (ver `app.config.js`). Para mudar a versão visível (ex.: 1.1.0), altere `version` no `app.json`.
3. **Ficha da loja.** Textos, respostas de segurança dos dados, classificação, ícone, gráfico de destaque e capturas estão em `docs/loja/`.

Para o **iPhone** (TestFlight e App Store) é necessária uma conta Apple Developer, que é paga. O caminho mais simples é o EAS da Expo: `npx eas-cli@latest build --platform ios --profile production`.

## Rodar no computador (desenvolvimento)

Você precisa do [Node.js](https://nodejs.org) (versão LTS).

```bash
git clone https://github.com/antonioalvescarvalhoneto3322-netizen/dayli-maromba.git
```

```bash
cd dayli-maromba
```

```bash
npm install
```

```bash
npx expo start
```

Leia o QR code com o app **Expo Go** (mesma rede Wi-Fi) ou aperte `w` para abrir no navegador. O Expo Go tem limites com notificações; para testar tudo, use o APK.

## Para quem desenvolve

| Comando | O que faz |
|---|---|
| `npm start` | servidor de desenvolvimento (Expo) |
| `npm test` | testes das regras do app (Jest) |
| `npm run typecheck` | checagem de tipos (TypeScript) |
| `npm run lint` | lint (ESLint) |
| `npx expo export --platform web` | versão web estática, útil para revisar telas no navegador |

### Estrutura

| Pasta/arquivo | Conteúdo |
|---|---|
| `src/app/` | Telas, uma por arquivo (Expo Router). `(tabs)/` são as 5 abas. |
| `src/data/catalog.ts` | Catálogo de exercícios. Para incluir um exercício, acrescente uma linha `E(...)`. O `id` também é o nome do arquivo de capa (`<id>.webp`). |
| `src/figure/engine.js` | Motor 2D: boneco articulado com IK, com o músculo principal em vermelho e os secundários em rosa. Cada movimento é um template (poses A e B, ciclo contínuo ou isométrico). É a fonte das poses do 3D, o diagrama "Início e fim" e a reserva quando falta a imagem 3D. |
| `src/figure/Figure.tsx`, `src/figure/timing.ts` | Mostra a ilustração: o 3D pré-renderizado (expo-image) ou o desenho 2D, no ritmo de cada exercício. |
| `assets/ex3d/`, `src/figure/ex3d.generated.ts` | Ilustrações 3D (capa e animação WebP de cada exercício) e o mapa que o app usa, gerado por `node tools/gerar-mapa-3d.mjs`. |
| `tools/figura3d/` | Gerador das ilustrações 3D (fora do app). Ver o README de lá e `TAREFA-WEB.md` para continuar no Claude Code na web. |
| `src/ui/cardio.tsx`, `src/ui/CardioReport.tsx` | Cronômetro de cardio e a parte de Cardio dos relatórios. |
| `src/store/model.ts` | Regras puras e testadas: dias de treino, descanso e falta, sequência, lembretes, recordes, relatórios e criação de exercício. |
| `src/store/store.tsx` | Estado do app, salvamento automático, lembretes e descanso. |
| `src/store/storage.ts` | Salvamento no aparelho com SQLite (`expo-sqlite/kv-store`). Na versão web usa `localStorage`. |
| `src/notifications.ts` | Notificações locais ("Cadê você?" e fim do descanso). |
| `__tests__/` | Testes. |
| `src/backup.ts` | Backup: gera o arquivo e abre o compartilhamento; restaura a partir de um arquivo (versão web em `backup.web.ts`). |
| `src/store/restNotifier.ts` | Notificação de fim do descanso sem avisos residuais (toques rápidos em "Pular"). |
| `app.config.js`, `plugins/` | Número de versão automático e assinatura do app com a chave própria. |
| `.github/workflows/apk.yml` | Compila APK e AAB a cada envio e publica o APK em Releases. |
| `docs/` | Política de privacidade e material da Play Store (`docs/loja/`). |
| `prototype/` | Protótipo HTML aprovado (referência visual). |

## Ilustrações em 3D

Todos os exercícios (e os criados pela pessoa, com uma figura genérica do grupo) têm um atleta 3D realista: capa
nas listas e animação em loop na tela do exercício. As imagens são feitas fora do app por `tools/figura3d/`
(three.js + Chrome sem janela) e vão para `assets/ex3d/` (cerca de 13 MB, WebP 360×360). O corpo vem do MakeHuman,
liberado em **CC0** (uso comercial livre, sem atribuição); roupa, tênis, cabelo e aparelhos são próprios. Nenhum
modelo, textura ou imagem de outros apps é usado.

As poses saem dos mesmos templates do motor 2D: ao mudar um template, renderize de novo os exercícios afetados (ver
`tools/figura3d/README.md`), rode `node tools/gerar-mapa-3d.mjs` e os testes. O teste `__tests__/ex3d.test.ts`
garante que todo exercício do catálogo tem capa e animação e que o total cabe no APK.

## Próximos passos sugeridos

- Refinar as animações 3D mais fracas (roteiro pronto em `tools/figura3d/TAREFA-WEB.md`).
- Versão para iPhone (TestFlight).
