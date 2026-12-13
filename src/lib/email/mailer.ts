import type { Db } from '@/lib/db/connect';
import { devEmails } from '@/lib/db/schema';

export interface Email {
  to: string;
  subject: string;
  text: string;
}

/**
 * A caixa de saída de desenvolvimento fica ligada fora de produção e onde `EMAIL_PROVIDER=dev`
 * (homologação, enquanto o Resend não está configurado).
 */
export const devMailboxEnabled = () => process.env.NODE_ENV !== 'production' || process.env.EMAIL_PROVIDER === 'dev';

/**
 * Envia um e-mail. Em desenvolvimento e onde `EMAIL_PROVIDER=dev`, não envia nada: grava na tabela `dev_emails`
 * (tela `/dev/emails`) e imprime no terminal. Em produção envia pelo Resend (`RESEND_API_KEY` e `EMAIL_FROM`).
 */
export async function sendEmail(db: Db, email: Email): Promise<void> {
  if (!devMailboxEnabled()) return sendWithResend(email);
  await db.insert(devEmails).values({ toEmail: email.to, subject: email.subject, body: email.text });
  console.log(`\n[e-mail de desenvolvimento] Para: ${email.to}\nAssunto: ${email.subject}\n${email.text}\n`);
}

/** API de envio do Resend (https://resend.com/docs/api-reference/emails/send-email). */
async function sendWithResend(email: Email): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!apiKey || !from) {
    throw new Error('O envio de e-mail não está configurado: defina RESEND_API_KEY e EMAIL_FROM.');
  }
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: [email.to], subject: email.subject, text: email.text }),
    signal: AbortSignal.timeout(10_000),
  });
  // Só o status vai para o erro: o corpo do e-mail (código e link) e a chave nunca entram no registro.
  if (!response.ok) throw new Error(`O Resend recusou o envio (HTTP ${response.status}).`);
}
