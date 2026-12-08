/* Configuração dinâmica (complementa o app.json):
 * - versionCode do Android vem da compilação (ANDROID_VERSION_CODE = número da execução no GitHub),
 *   porque cada envio à Play Store precisa de um número maior que o anterior;
 * - plugin que assina o release com a chave própria do app (ver plugins/withReleaseSigning.js). */
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    versionCode: Number(process.env.ANDROID_VERSION_CODE) || 1,
  },
  plugins: [...(config.plugins ?? []), './plugins/withReleaseSigning'],
});
