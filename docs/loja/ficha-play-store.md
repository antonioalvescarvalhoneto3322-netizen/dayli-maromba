# Daily Maromba — material para a Play Store

Tudo o que a Play Console pede para publicar, já preenchido. Copie e cole nos campos indicados.

## Arquivos prontos (nesta pasta)

| Arquivo | Onde usar na Play Console |
| --- | --- |
| `icone-512.png` | Ficha da loja → Ícone do app (512×512) |
| `grafico-de-destaque-1024x500.png` | Ficha da loja → Gráfico de destaque |
| `capturas/01-inicio.png` … `07-treino.png` | Ficha da loja → Capturas de tela do telefone (1080×1920) |
| `daily-maromba-<n>.aab` (aba Actions → Artifacts) | Produção / Teste → Criar versão → enviar o pacote |

## Ficha da loja

**Nome do app** (até 30 caracteres)
> Daily Maromba: Seus Treinos

**Descrição curta** (até 80 caracteres)
> Monte seus treinos, cronometre o descanso e acompanhe sua evolução. Sem login.

**Descrição completa** (até 4000 caracteres)
> O Daily Maromba é o seu caderno de treinos no celular: simples, rápido e sem cadastro.
>
> CATÁLOGO COM 184 EXERCÍCIOS
> Bíceps, tríceps, antebraços, peito, costas, dorsais, ombros, quadríceps, posterior, glúteos, panturrilha, abdômen e cardio, para academia e para casa. Cada exercício tem animação com o músculo trabalhado em destaque, posição inicial, execução passo a passo, respiração, erros comuns e orientações de segurança. Filtre por grupo muscular, local, equipamento ou calistenia, e adicione seus próprios exercícios.
>
> TREINOS DO SEU JEITO
> Monte treinos com séries, repetições, carga e tempo de descanso. Durante o treino, o cronômetro marca o tempo total e o descanso começa sozinho quando você conclui uma série. O celular avisa quando o descanso acaba, mesmo com o app em segundo plano.
>
> SUA EVOLUÇÃO
> Relatórios de carga levantada por semana, frequência com calendário, sequência de dias e marcas pessoais em kg por exercício. O cardio tem um relatório só dele: tempo total, minutos por semana e tempo em cada aparelho.
>
> CARDIO E DESCANSO
> Esteira, bike, escada e corrida no lugar só com cronômetro: marque o tempo na tela do exercício ou dentro do treino. Também há cronômetro de descanso avulso.
>
> "CADÊ VOCÊ?"
> Marque seus dias de descanso. Se um dia de treino passar sem treino, o app te chama de volta.
>
> PRIVACIDADE DE VERDADE
> Sem login, sem anúncios, sem coleta de dados. Tudo fica salvo só no seu celular, e você pode fazer backup em arquivo quando quiser.
>
> As orientações são informativas e não substituem um profissional de educação física.

**Categoria:** Saúde e fitness
**Tags sugeridas:** Fitness, Academia, Treino
**E-mail de contato:** _(o seu e-mail de desenvolvedor — obrigatório)_
**Política de privacidade (URL):** https://github.com/antonioalvescarvalhoneto3322-netizen/dayli-maromba/blob/HEAD/docs/politica-de-privacidade.md
**Termos de uso (URL, se pedirem):** https://github.com/antonioalvescarvalhoneto3322-netizen/dayli-maromba/blob/HEAD/docs/termos-de-uso.md

Os dois links abrem a versão do branch principal, mesmo que o nome dele mude (`HEAD`). Funcionam porque o repositório é público.

## Segurança dos dados (formulário "Data safety")

| Pergunta | Resposta |
| --- | --- |
| O app coleta ou compartilha algum dos tipos de dados do usuário exigidos? | **Não** |
| Todos os dados do usuário coletados são criptografados em trânsito? | Não se aplica (nada é coletado nem transmitido) |
| Você oferece uma maneira de os usuários solicitarem a exclusão dos dados? | Não se aplica; os dados ficam só no aparelho e são apagados em Ajustes → "Apagar tudo" ou ao desinstalar |

Justificativa (se pedirem): os dados ficam apenas no armazenamento local do app; não há servidor, login, anúncios nem SDKs de análise. O backup é um arquivo que o próprio usuário decide onde salvar pelo menu de compartilhar do Android.

## Outras declarações da Play Console

| Item | Resposta |
| --- | --- |
| Anúncios | Não contém anúncios |
| Acesso ao app | Todo o app está disponível sem restrições (sem login) |
| Classificação de conteúdo (questionário IARC) | Categoria "Utilitário/Produtividade/Outros"; responder **Não** a violência, sexo, linguagem, drogas, apostas e interação entre usuários → resultado esperado: Livre |
| Público-alvo | 13 anos ou mais (não direcionado a crianças) |
| App de saúde | Fitness / acompanhamento de exercícios; não é dispositivo médico |
| App de notícias / governo / financeiro | Não |
| Permissões sensíveis | Nenhuma. Usa apenas notificações, vibração e alarmes de notificação (padrão) |

## Pendências que só você pode fazer

1. **Conta de desenvolvedor do Google Play** (play.google.com/console), com a taxa única de inscrição e verificação de identidade.
2. **Segredos da chave de assinatura no GitHub** (instruções no arquivo `LEIA-ME.txt` que acompanha a chave). Sem eles, o AAB sai assinado só para testes e a Play Console recusa.
3. **Política de privacidade em endereço público:** feito (link acima, no repositório público). Se um dia o repositório voltar a ser privado, publique o texto de `docs/politica-de-privacidade.md` em outro lugar (GitHub Pages, Google Sites ou site próprio).
4. **Teste fechado:** contas pessoais novas costumam precisar de um período de teste fechado com testadores antes de liberar a produção. Use a faixa "Teste fechado" com o mesmo AAB.
5. Na primeira versão, manter o **Play App Signing** ativado (padrão).
