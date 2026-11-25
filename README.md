# Daily Maromba

Aplicativo de rotina de treinos para Android e iOS. Funciona sem login e sem internet: todos os dados ficam salvos só no celular da pessoa.

## Status: protótipo para aprovação

A pasta `prototype/` tem um protótipo navegável (HTML puro). Para testar, abra `prototype/index.html` no navegador; no celular, ele ocupa a tela toda.

| Arquivo | O que tem |
|---|---|
| `prototype/catalog.js` | Catálogo com 166 exercícios (todos os da especificação, inclusive Ombros e Antebraços, sem duplicatas, e alguns extras de calistenia). Cada um tem grupos, local, equipamento, músculo principal e secundários, dificuldade, posição inicial, execução, respiração, erros comuns, segurança e nome de arquivo da capa (`<id>.webp`). |
| `prototype/figure.js` | Motor de ilustração 2D: um boneco articulado com IK, com o músculo principal em vermelho e os secundários em rosa. Mostra a posição inicial e a final, a trajetória do movimento e uma animação. |
| `prototype/app.js` | Telas: boas-vindas com nome, início, treinos, sessão com séries e descanso automático, catálogo com filtros, cronômetros de cardio e descanso, relatórios, ajustes e a notificação "Cadê você?". |

## Funcionalidades cobertas

- Tela inicial pedindo o nome, que aparece nos relatórios ("Parabéns, Nome! Você evoluiu.").
- Imagem de cada exercício, com animação na página de detalhe.
- Quantidade de séries, repetições, carga e tempo de descanso por exercício do treino.
- Cronômetro de descanso, que começa sozinho ao marcar uma série como feita, e cronômetro avulso.
- Cronômetro do tempo total de treino.
- Relatório semanal de carga levantada (kg × repetições).
- Relatório de frequência: calendário de 8 semanas, sequência de dias e média semanal.
- Relatório de marcas pessoais em kg por exercício, com evolução desde o início.
- Cronômetro de cardio por atividade, com histórico e relatório semanal.
- Dias de descanso fixos na semana, mais a opção "marcar hoje como descanso".
- Exercícios de calistenia: filtro próprio.
- "Adicionar exercício": se um exercício não está no catálogo, a pessoa informa o nome e a categoria e ele passa a fazer parte do catálogo, dos treinos e dos relatórios. O app bloqueia nomes duplicados.
- Notificação "Cadê você?" quando a pessoa passa um dia sem treinar e esse dia não é de descanso.

## Plano para o app real (depois da aprovação)

- **Expo (React Native) + TypeScript**: um único código gera o app Android e o iOS.
- **expo-sqlite**: banco local no aparelho. Sem servidor e sem login. Backup por exportação de arquivo.
- **expo-notifications**: notificações locais, sem internet. O app deixa agendado o aviso "Cadê você?" para os próximos dias de treino no horário escolhido e cancela o aviso do dia assim que um treino é registrado. Assim funciona mesmo com o app fechado.
- **react-native-svg**: o mesmo `figure.js` passa a desenhar as ilustrações no app.
- `catalog.js` vira um JSON versionado. Para incluir exercícios novos (por exemplo, Abdômen), basta acrescentar linhas.

## Opções para ilustrações 3D

1. **Imagens geradas por IA** a partir do prompt padrão da especificação (por exemplo GPT-Image, Midjourney, Leonardo ou Stable Diffusion). É a opção mais rápida e a mais fiel ao estilo pedido. Para manter a consistência, use uma imagem de referência de estilo e o mesmo personagem em todas. Cada imagem precisa ser revisada: a IA costuma errar pegada, equipamento e ângulo das articulações. O arquivo final é `<id>.webp`, que o app já espera.
2. **Biblioteca 3D licenciada**: pacotes prontos de exercícios em 3D animado (por exemplo Gymvisual) ou APIs como a ExerciseDB, com GIFs de mais de mil exercícios. O visual sai consistente e profissional, mas tem custo de licença e nem todos os exercícios do catálogo existem lá.
3. **3D próprio no Blender**: um personagem (por exemplo do Mixamo, gratuito) animado em cada exercício, com os músculos coloridos por textura. Depois, exportar imagens `.webp` e vídeos curtos em loop. Dá o maior controle e a melhor qualidade, e é também a opção com mais trabalho.
4. **3D em tempo real no app** (modelo `.glb` com react-three-fiber): a pessoa pode girar o boneco. É bonito, mas pesa no app e exige animar cada exercício.

Recomendação: manter o 2D animado como "como executar" e usar a opção 1 (ou a 2) para as capas.
