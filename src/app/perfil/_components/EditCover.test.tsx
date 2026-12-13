// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { EditProfile } from './EditProfile';

const actions = vi.hoisted(() => ({ updateProfileAction: vi.fn(), deleteAccountAction: vi.fn() }));
vi.mock('../actions', () => actions);

beforeAll(() => {
  URL.createObjectURL = vi.fn(() => 'blob:capa');
  URL.revokeObjectURL = vi.fn();
});

const props = { name: 'Ana Souza', username: 'ana.souza', bio: '', coverPosition: 50, userId: 'u1', uploadMode: 'local' as const };
const image = () => new File(['x'], 'capa.png', { type: 'image/png' });

async function openEditor() {
  const user = userEvent.setup();
  render(<EditProfile {...props} />);
  await user.click(screen.getByRole('button', { name: 'Editar perfil' }));
  return user;
}

describe('capa em etapas: sobe, ajusta, confirma (C3)', () => {
  it('escolher a imagem abre "Ajustar capa"; Cancelar volta sem capa nova', async () => {
    const user = await openEditor();
    expect(screen.queryByRole('button', { name: 'Ajustar enquadramento' })).toBeNull();
    await user.upload(screen.getByLabelText('Trocar capa'), image());
    expect(await screen.findByRole('dialog', { name: 'Ajustar capa' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Enquadramento da capa: Topo/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(await screen.findByRole('dialog', { name: 'Editar perfil' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ajustar enquadramento' })).toBeNull();
  });

  it('Confirmar volta para Editar perfil com a capa parada e "Ajustar enquadramento"', async () => {
    const user = await openEditor();
    await user.upload(screen.getByLabelText('Trocar capa'), image());
    await user.click(await screen.findByRole('button', { name: /Enquadramento da capa: Base/ }));
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));
    expect(await screen.findByRole('dialog', { name: 'Editar perfil' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Enquadramento da capa/ })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Ajustar enquadramento' }));
    expect(await screen.findByRole('dialog', { name: 'Ajustar capa' })).toBeInTheDocument();
  });
});
