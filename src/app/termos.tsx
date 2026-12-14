import { TERMS_SECTIONS, TERMS_UPDATED } from '@/data/terms';
import { LegalPage } from '@/ui/LegalPage';

export default function Terms() {
  return (
    <LegalPage bar="Termos de uso" title="Termos de uso" updated={TERMS_UPDATED} sections={TERMS_SECTIONS}
      also={{ label: 'Ver a Política de privacidade', href: '/privacidade' }} />
  );
}
