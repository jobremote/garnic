import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Db } from '@/lib/db/connect';
import { sendEmail } from './mailer';

const email = { to: 'pessoa@exemplo.com', subject: 'Assunto', text: 'Código 123456' };
const noDb = {} as Db; // em produção o envio não toca no banco

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function production(env: Record<string, string>) {
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('EMAIL_PROVIDER', '');
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

const configured = { RESEND_API_KEY: 'chave-de-teste', EMAIL_FROM: 'Garnic <nao-responda@exemplo.com>' };

describe('envio de e-mail em produção (Resend)', () => {
  it('envia para o Resend com remetente, destinatário, assunto e texto', async () => {
    const fetchMock = production(configured);

    await sendEmail(noDb, email);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    expect(init.headers.Authorization).toBe('Bearer chave-de-teste');
    expect(JSON.parse(init.body)).toEqual({ from: configured.EMAIL_FROM, to: [email.to], subject: email.subject, text: email.text });
  });

  it('falha sem chamar o Resend quando falta a configuração', async () => {
    const fetchMock = production({ RESEND_API_KEY: '', EMAIL_FROM: '' });

    await expect(sendEmail(noDb, email)).rejects.toThrow('RESEND_API_KEY');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('falha quando o Resend recusa, sem expor o conteúdo no erro', async () => {
    const fetchMock = production(configured);
    fetchMock.mockResolvedValue(new Response('{"message":"x"}', { status: 422 }));

    await expect(sendEmail(noDb, email)).rejects.toThrow('O Resend recusou o envio (HTTP 422).');
  });
});
