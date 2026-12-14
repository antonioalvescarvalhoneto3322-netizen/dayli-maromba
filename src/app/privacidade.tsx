import { PRIVACY_SECTIONS, PRIVACY_UPDATED } from '@/data/privacy';
import { LegalPage } from '@/ui/LegalPage';

export default function Privacy() {
  return (
    <LegalPage bar="Privacidade" title="Política de privacidade" updated={PRIVACY_UPDATED} sections={PRIVACY_SECTIONS}
      also={{ label: 'Ver os Termos de uso', href: '/termos' }} />
  );
}
