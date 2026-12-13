// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import PrivacyPage from './privacidade/page';
import TermsPage from './termos/page';

vi.mock('next/navigation', () => ({ useRouter: () => ({ back: vi.fn() }) }));

describe.each([
  ['Termos de uso', TermsPage],
  ['Política de Privacidade', PrivacyPage],
])('página %s', (title, Page) => {
  it('mostra o texto com o contato e sem trechos por preencher', () => {
    const { container } = render(<Page />);

    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'contact@garnicgames.com' })[0]).toHaveAttribute('href', 'mailto:contact@garnicgames.com');
    expect(container.textContent).toContain('Leonardo Nogueira de Souza');
    expect(container.textContent).not.toMatch(/PREENCHER|Rascunho|\*\*/);
  });
});
