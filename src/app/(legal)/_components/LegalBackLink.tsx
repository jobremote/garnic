'use client';

import { useRouter } from 'next/navigation';
import { Link } from 'nogasds';

/**
 * "Voltar" de Termos e Privacidade (C11, 30/11/2026): volta para a página de onde a pessoa veio (o cadastro ou o rodapé
 * do feed). Aberta direto pelo endereço, vai para o início, que leva ao login quem não entrou.
 */
export function LegalBackLink() {
  const router = useRouter();
  return (
    <Link
      href="/"
      onClick={(event) => {
        const cameFromGarnic = typeof document !== 'undefined' && document.referrer.startsWith(window.location.origin);
        if (cameFromGarnic && window.history.length > 1) {
          event.preventDefault();
          router.back();
        }
      }}
    >
      Voltar
    </Link>
  );
}
