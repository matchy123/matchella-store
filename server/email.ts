import 'server-only';
// Sends emails. The provider is picked from .env:
//   ZEPTOMAIL_API_KEY set → ZeptoMail (pay-as-you-go credits)
//   otherwise RESEND_API_KEY set → Resend (free up to 100 emails/day)
//   neither (development only) → printed to the server log so codes can still be tested
// EMAIL_FROM is the sender, e.g. "Matchella <noreply@auth.matchella.co.ke>".
import { StoreError } from './errors';

type Email = { to: string; subject: string; text: string; html: string };
type Provider = 'zeptomail' | 'resend' | 'log';

function provider(): Provider {
    if (process.env.EMAIL_FROM && process.env.ZEPTOMAIL_API_KEY) return 'zeptomail';
    if (process.env.EMAIL_FROM && process.env.RESEND_API_KEY) return 'resend';
    return 'log';
}

export const emailConfigured = () => provider() !== 'log';

// "Matchella <noreply@x.co.ke>" → { name: "Matchella", address: "noreply@x.co.ke" }
function parseFrom(from: string) {
    const m = from.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
    return m ? { name: m[1] || 'Matchella', address: m[2] } : { name: 'Matchella', address: from.trim() };
}

const sendFailed = () => new StoreError('We could not send the email right now. Please try again in a moment.', 502);

async function sendWithResend(email: Email) {
    const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [email.to], subject: email.subject, text: email.text, html: email.html }),
    });
    if (!res.ok) {
        console.error('[email] Resend error', res.status, await res.text().catch(() => ''));
        throw sendFailed();
    }
}

async function sendWithZeptoMail(email: Email) {
    const from = parseFrom(process.env.EMAIL_FROM!);
    // ZEPTOMAIL_API_KEY is the "Send Mail token" from ZeptoMail (starts with "Zoho-enczapikey")
    const key = process.env.ZEPTOMAIL_API_KEY!.trim();
    const res = await fetch(process.env.ZEPTOMAIL_API_URL || 'https://api.zeptomail.com/v1.1/email', {
        method: 'POST',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            Authorization: key.startsWith('Zoho-enczapikey') ? key : `Zoho-enczapikey ${key}`,
        },
        body: JSON.stringify({
            from: { address: from.address, name: from.name },
            to: [{ email_address: { address: email.to } }],
            subject: email.subject,
            htmlbody: email.html,
            textbody: email.text,
        }),
    });
    if (!res.ok) {
        console.error('[email] ZeptoMail error', res.status, await res.text().catch(() => ''));
        throw sendFailed();
    }
}

export async function sendEmail(email: Email) {
    const p = provider();
    if (p === 'zeptomail') return sendWithZeptoMail(email);
    if (p === 'resend') return sendWithResend(email);
    if (process.env.NODE_ENV === 'production') {
        console.error('[email] no email provider set (ZEPTOMAIL_API_KEY or RESEND_API_KEY, plus EMAIL_FROM); could not send:', email.subject);
        throw new StoreError('We could not send the email right now. Please try again later or contact us on WhatsApp.', 503);
    }
    console.log(`\n[email:dev] To: ${email.to}\n[email:dev] Subject: ${email.subject}\n[email:dev] ${email.text}\n`);
}

// Simple branded email with a big code
export function codeEmail(opts: { heading: string; intro: string; code: string; footer: string }) {
    const html = `<!doctype html><html><body style="margin:0;background:#FFFBF0;font-family:Arial,Helvetica,sans-serif;color:#3E2723">
<div style="max-width:480px;margin:0 auto;padding:32px 24px">
  <p style="font-size:22px;font-family:Georgia,serif;margin:0 0 24px">Matchella</p>
  <h1 style="font-size:20px;margin:0 0 12px">${opts.heading}</h1>
  <p style="font-size:15px;line-height:1.5;margin:0 0 24px">${opts.intro}</p>
  <p style="font-size:34px;letter-spacing:8px;font-weight:bold;background:#FFEDA2;border-radius:12px;padding:16px;text-align:center;margin:0 0 24px">${opts.code}</p>
  <p style="font-size:13px;line-height:1.5;color:#77665D;margin:0">${opts.footer}</p>
</div></body></html>`;
    const text = `${opts.heading}\n\n${opts.intro}\n\nYour code: ${opts.code}\n\n${opts.footer}`;
    return { html, text };
}
