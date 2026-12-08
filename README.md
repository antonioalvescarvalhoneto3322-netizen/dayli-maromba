# Daily Maromba

Aplicativo de rotina de treinos para **Android e iOS**. Funciona sem login e sem internet: todos os dados ficam salvos só no celular da pessoa.

Feito com **Expo (React Native) + TypeScript**: um único código gera o app para os dois sistemas.

## O que o app faz

- **Tela inicial com o nome da pessoa.** O nome aparece nos relatórios ("Parabéns, Antonio! Você evoluiu.") e no resumo de cada treino.
- **Catálogo com 166 exercícios.** Abrange Bíceps, Tríceps, Antebraços, Peito, Costas, Dorsais, Ombros, Quadríceps, Posterior, Glúteos e Panturrilha, sem duplicatas, mais extras de calistenia. Tem busca e filtros por grupo, local (academia ou casa), equipamento e "Calistenia". Cada exercício traz ilustração animada, músculos principal e secundários, posição inicial, execução, respiração, erros comuns e orientações de segurança.
- **Adicionar exercício.** Se o exercício não está no catálogo, a pessoa informa o nome e a categoria e ele passa a fazer parte do catálogo, dos treinos e dos relatórios. O app bloqueia nomes repetidos.
- **Treinos.** Para cada exercício a pessoa define séries, repetições, carga e tempo de descanso.
- **Treino em andamento.**
  - Cronômetro do tempo total.
  - O descanso começa sozinho quando a pessoa marca uma série como feita. Com o app em segundo plano, o celular avisa quando o descanso acaba.
  - A tela não apaga durante o treino.
  - Se o app for fechado no meio do treino, o treino continua de onde parou.
- **Cronômetro de cardio** (esteira, bicicleta, corrida etc.) e **cronômetro de descanso avulso**.
- **Relatórios:**
  - carga levantada por semana;
  - frequência, com calendário de 8 semanas e sequência de dias;
  - marcas pessoais em kg;
  - cardio por semana.
- **Dias de descanso**, fixos na semana ou marcados só para hoje.
- **Notificação "Cadê você?"** No horário escolhido (padrão 20h), em cada dia de treino sem treino registrado, o celular avisa. É uma notificação local: funciona sem internet e com o app fechado, e não dispara em dias de descanso. Ao abrir o app depois de um dia de treino perdido, aparece também um aviso dentro do app.

## Como testar no celular

Você precisa do [Node.js](https://nodejs.org) (versão LTS) no computador.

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

Instale o app **Expo Go** no celular (Play Store ou App Store) e leia o QR code que aparece no terminal. O celular e o computador precisam estar na mesma rede Wi-Fi.

O Expo Go é a forma mais rápida de ver o app, mas tem limites com notificações. Para testar tudo como no app final, gere o APK abaixo.

## Gerar o app instalável (APK para Android)

É preciso uma conta gratuita em [expo.dev](https://expo.dev). A compilação é feita na nuvem da Expo, sem Android Studio:

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest build --platform android --profile preview
```

No fim, a Expo mostra um link para baixar o APK e instalar no celular.

Para publicar na **Play Store**, troque `preview` por `production`. Para o **iPhone** (TestFlight e App Store) é necessária uma conta Apple Developer, que é paga; o comando é o mesmo, com `--platform ios --profile production`.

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
| `src/figure/engine.js` | Motor das ilustrações: boneco articulado com IK, com o músculo principal em vermelho e os secundários em rosa. |
| `src/store/model.ts` | Regras puras e testadas: dias de treino, descanso e falta, sequência, lembretes, recordes, relatórios e criação de exercício. |
| `src/store/store.tsx` | Estado do app, salvamento automático, lembretes e descanso. |
| `src/store/storage.ts` | Salvamento no aparelho com SQLite (`expo-sqlite/kv-store`). Na versão web usa `localStorage`. |
| `src/notifications.ts` | Notificações locais ("Cadê você?" e fim do descanso). |
| `__tests__/` | Testes. |
| `prototype/` | Protótipo HTML aprovado (referência visual). |

## Ilustrações em 3D (opções)

As capas atuais são desenhadas pelo próprio app. Para trocar por 3D, basta gerar uma imagem por exercício com o nome `<id>.webp`:

1. **Imagens geradas por IA** a partir do prompt padrão da especificação. É a opção mais rápida, mas cada imagem precisa ser revisada (pegada, equipamento, ângulos).
2. **Biblioteca 3D licenciada**, como Gymvisual ou ExerciseDB. Tem custo e nem todo exercício existe lá.
3. **Personagem 3D próprio no Blender**, com animações exportadas como imagem e vídeo curto. Dá a melhor qualidade e é a opção com mais trabalho.

## Próximos passos sugeridos

- Backup: exportar e importar os dados em arquivo, para trocar de celular sem perder o histórico.
- Capas 3D.
- Categoria Abdômen com exercícios do catálogo.
