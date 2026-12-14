// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  // tools/figura3d roda fora do app (Node e Chrome, para gerar as imagens 3D): não segue as regras do Expo
  { ignores: ['dist/*', 'prototype/*', 'src/figure/engine.js', 'tools/figura3d/**'] },
]);
