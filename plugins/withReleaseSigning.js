/* Plugin de configuração: assina o build de release com a chave própria do app ("upload key").
 *
 * A chave NÃO fica no repositório. Na compilação (GitHub Actions), ela vem das variáveis:
 *   DM_UPLOAD_STORE_FILE, DM_UPLOAD_STORE_PASSWORD, DM_UPLOAD_KEY_ALIAS, DM_UPLOAD_KEY_PASSWORD
 * Sem essas variáveis, o release continua assinado com a chave de teste (debug), como antes,
 * para que compilações locais e de teste continuem funcionando. */
const { withAppBuildGradle } = require('expo/config-plugins');

const RELEASE_SIGNING = `
        release {
            // Daily Maromba: chave própria, lida do ambiente da compilação
            if (System.getenv('DM_UPLOAD_STORE_FILE')) {
                storeFile file(System.getenv('DM_UPLOAD_STORE_FILE'))
                storePassword System.getenv('DM_UPLOAD_STORE_PASSWORD')
                keyAlias System.getenv('DM_UPLOAD_KEY_ALIAS')
                keyPassword System.getenv('DM_UPLOAD_KEY_PASSWORD')
            }
        }`;

function applySigning(gradle) {
  if (gradle.includes('Daily Maromba: chave própria')) return gradle;
  // 1) declara a configuração "release" dentro de signingConfigs { ... }
  if (!/signingConfigs\s*\{/.test(gradle)) throw new Error('withReleaseSigning: bloco signingConfigs não encontrado no build.gradle');
  let out = gradle.replace(/signingConfigs\s*\{/, (m) => m + RELEASE_SIGNING);
  // 2) no buildType release, usa a chave própria quando ela existir
  const re = /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/;
  if (!re.test(out)) throw new Error('withReleaseSigning: signingConfig do buildType release não encontrado');
  out = out.replace(re, "$1signingConfig(System.getenv('DM_UPLOAD_STORE_FILE') ? signingConfigs.release : signingConfigs.debug)");
  return out;
}

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    cfg.modResults.contents = applySigning(cfg.modResults.contents);
    return cfg;
  });
};
module.exports.applySigning = applySigning;
