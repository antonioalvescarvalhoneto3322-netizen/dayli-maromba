/* Política de privacidade (mesmo texto da tela "Privacidade" e de docs/politica-de-privacidade.md;
 * o teste __tests__/legal.test.ts confere que os dois estão iguais). */
export const PRIVACY_UPDATED = '12 de dezembro de 2026';

export const PRIVACY_SECTIONS: { title: string; body: string }[] = [
  {
    title: 'Resumo',
    body: 'O Daily Maromba não coleta, não envia e não compartilha nenhum dado pessoal. Não há cadastro, login, anúncios, análise de uso nem servidores do app: tudo o que você registra fica salvo apenas no seu celular. Esta política segue a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018).',
  },
  {
    title: 'O que fica salvo no aparelho',
    body: 'Seu nome (para personalizar as mensagens), treinos montados, séries, cargas e repetições, tempo de cardio, dias de descanso, exercícios que você criou e suas preferências. Esses dados ficam no armazenamento interno do app e são apagados se você desinstalá-lo.',
  },
  {
    title: 'Dados sobre treinos e saúde',
    body: 'Cargas, repetições, tempo de cardio e frequência de treino podem dizer algo sobre a sua saúde e o seu condicionamento. Por isso o app nunca envia essas informações a servidores, anunciantes ou terceiros: elas só saem do aparelho se você mesmo fizer um backup e escolher onde guardá-lo.',
  },
  {
    title: 'Notificações',
    body: 'Os lembretes "Cadê você?" e o aviso de fim do descanso são notificações locais, agendadas pelo próprio celular. Nenhuma informação sai do aparelho para enviá-las. Você pode desativá-las nas configurações do sistema.',
  },
  {
    title: 'Backup',
    body: 'O backup só é criado quando você toca em "Fazer backup agora". O arquivo é entregue ao menu de compartilhar do celular e você escolhe onde guardá-lo (por exemplo, Google Drive ou e-mail). A partir daí, o arquivo segue as regras do serviço que você escolheu. O app não envia o backup para nenhum lugar por conta própria. Guarde o arquivo em um lugar seguro: ele contém o seu histórico de treinos.',
  },
  {
    title: 'Permissões',
    body: 'O app pede permissão apenas para mostrar notificações e usa a vibração para avisar o fim do descanso. Ele não acessa câmera, microfone, localização, contatos nem fotos.',
  },
  {
    title: 'Segurança',
    body: 'Os dados ficam no armazenamento interno do app, que o Android e o iOS isolam dos outros aplicativos. Manter o celular com bloqueio de tela e atualizado também protege as suas informações.',
  },
  {
    title: 'Seus direitos',
    body: 'A LGPD garante a você acessar, corrigir, levar e apagar os seus dados. No Daily Maromba você faz isso sozinho, a qualquer momento: vê e corrige tudo nas próprias telas do app, leva os dados com o backup e apaga tudo em Ajustes → "Apagar tudo e recomeçar" (ou desinstalando o app). Como o desenvolvedor não recebe nenhum dado seu, não existe cópia em outro lugar para pedir exclusão.',
  },
  {
    title: 'Crianças e adolescentes',
    body: 'O app não é direcionado a menores de 13 anos. Entre 13 e 17 anos, ele deve ser usado com autorização e acompanhamento dos pais ou responsáveis.',
  },
  {
    title: 'Saúde',
    body: 'As orientações de exercícios são informativas e não substituem a avaliação de um profissional de educação física ou de saúde. Veja mais nos Termos de uso.',
  },
  {
    title: 'Alterações e contato',
    body: 'Se esta política mudar, a nova versão aparecerá nesta tela, com a data de atualização no topo. Dúvidas podem ser enviadas pelo e-mail de contato do desenvolvedor informado na página do app na Google Play.',
  },
];
