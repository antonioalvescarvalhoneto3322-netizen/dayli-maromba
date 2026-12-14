/// <reference types="jest" />
/* Termos de uso e Política de privacidade: o texto do app e o de docs/ (link público da loja) precisam ser iguais. */
import { PRIVACY_SECTIONS, PRIVACY_UPDATED } from '@/data/privacy';
import { TERMS_SECTIONS, TERMS_UPDATED } from '@/data/terms';

// o projeto não tem @types/node: só o que este teste usa do Node (Jest roda no Node)
declare const require: (m: string) => any;
declare const __dirname: string;
const fs = require('fs');
const path = require('path');

const doc = (f: string): string => fs.readFileSync(path.join(__dirname, '..', 'docs', f), 'utf8').replace(/\r\n/g, '\n');

describe.each([
  ['politica-de-privacidade.md', PRIVACY_UPDATED, PRIVACY_SECTIONS],
  ['termos-de-uso.md', TERMS_UPDATED, TERMS_SECTIONS],
])('%s', (file, updated, sections) => {
  it('tem a mesma data e as mesmas seções, na mesma ordem, com o mesmo texto do app', () => {
    const md = doc(file);
    expect(md).toContain(`Última atualização: ${updated}.`);
    const titles = [...md.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
    expect(titles).toEqual(sections.map((s) => s.title));
    for (const s of sections) expect(md).toContain(`## ${s.title}\n\n${s.body}\n`);
  });
  it('não tem seção vazia nem título repetido', () => {
    expect(new Set(sections.map((s) => s.title)).size).toBe(sections.length);
    for (const s of sections) expect(s.body.length).toBeGreaterThan(40);
  });
});

it('os termos lembram de procurar um médico e preservam os direitos do consumidor', () => {
  const all = TERMS_SECTIONS.map((s) => s.body).join(' ');
  expect(all).toMatch(/consulte um médico/);
  expect(all).toMatch(/Código de Defesa do Consumidor/);
  expect(PRIVACY_SECTIONS.map((s) => s.body).join(' ')).toMatch(/LGPD/);
});
