import 'server-only';
// Safaricom Daraja: Lipa na M-Pesa Online (STK Push) to the business Buy Goods till.
//
// This app shares its Daraja keys with AgentX (the bookkeeping agent). It ONLY uses:
//   1. OAuth token   2. STK Push   3. STK Push Query
// It must NEVER call C2B "Register URL" (or B2C / reversal): AgentX depends on its own settings.
//
// Without keys, in development, payments are SIMULATED (no money moves) so checkout can be tested.
import { siteConfig } from '@/lib/site';
import { StoreError } from './errors';

const env = () => ({
    mode: (process.env.MPESA_ENV ?? 'production') as 'production' | 'sandbox',
    key: process.env.MPESA_CONSUMER_KEY ?? '',
    secret: process.env.MPESA_CONSUMER_SECRET ?? '',
    passkey: process.env.MPESA_PASSKEY ?? '',
    shortcode: process.env.MPESA_SHORTCODE ?? '',
    till: process.env.MPESA_TILL_NUMBER ?? '',
    callbackSecret: process.env.MPESA_CALLBACK_SECRET ?? '',
    callbackBase: process.env.MPESA_CALLBACK_BASE_URL || siteConfig.url,
});

export function mpesaMode(): 'live' | 'simulated' {
    const e = env();
    if (e.key && e.secret && e.passkey && e.shortcode && e.till && e.callbackSecret) return 'live';
    if (process.env.NODE_ENV === 'production') throw new StoreError('Payments are not set up yet. Please contact us on WhatsApp to order.', 503);
    return 'simulated';
}

const baseUrl = () => (env().mode === 'sandbox' ? 'https://sandbox.safaricom.co.ke' : 'https://api.safaricom.co.ke');

// Secret, unguessable address Safaricom sends results to (no "mpesa"/"safaricom" in the path)
export function callbackUrl() {
    const e = env();
    return `${e.callbackBase.replace(/\/$/, '')}/api/payments/callback/${e.callbackSecret}`;
}

// Where results are sent, without the secret part (shown on the admin Payments page)
export function callbackOrigin() {
    try {
        return new URL(callbackUrl()).origin;
    } catch {
        return env().callbackBase;
    }
}

// Safaricom can only deliver results (receipt, amount, payer) to a public https address
export const callbackReachable = () => /^https:\/\//.test(callbackOrigin()) && !/localhost|127\.0\.0\.1/.test(callbackOrigin());

// ── Access token (cached until shortly before it expires) ──
let cachedToken: { value: string; expiresAt: number } | null = null;

async function accessToken() {
    if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken.value;
    const e = env();
    const res = await fetch(`${baseUrl()}/oauth/v1/generate?grant_type=client_credentials`, {
        headers: { Authorization: `Basic ${Buffer.from(`${e.key}:${e.secret}`).toString('base64')}` },
        cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.access_token) {
        console.error('[mpesa] token request failed', res.status, data?.errorMessage ?? '');
        throw new StoreError('M-Pesa is not responding right now. Please try again in a moment.', 502);
    }
    cachedToken = { value: data.access_token, expiresAt: Date.now() + (Number(data.expires_in ?? 3599) - 120) * 1000 };
    return cachedToken.value;
}

// Daraja wants a timestamp in Kenyan time (EAT, UTC+3) as YYYYMMDDHHmmss
function timestamp() {
    const d = new Date(Date.now() + 3 * 60 * 60 * 1000);
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
}

function password(ts: string) {
    const e = env();
    return Buffer.from(`${e.shortcode}${e.passkey}${ts}`).toString('base64');
}

async function daraja(path: string, body: unknown) {
    const res = await fetch(`${baseUrl()}${path}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store',
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) cachedToken = null; // token expired early; next call gets a new one
    return { ok: res.ok, status: res.status, data };
}

// ── Simulated payments (development only) ──
type SimResult = { resultCode: number; resultDesc: string; receipt?: string };
const simulated: Map<string, { createdAt: number; result: SimResult }> = ((globalThis as any).__matchellaSimPayments ??= new Map());

export type StkStart = { merchantRequestId: string; checkoutRequestId: string; customerMessage: string };

/** Sends the "enter your M-Pesa PIN" prompt to the customer's phone. phone must be 2547XXXXXXXX / 2541XXXXXXXX. */
export async function stkPush(opts: { phone: string; amount: number; reference: string; description?: string }): Promise<StkStart> {
    const amount = Math.round(opts.amount);
    if (!Number.isInteger(amount) || amount < 1) throw new StoreError('Invalid payment amount');

    if (mpesaMode() === 'simulated') {
        const id = `ws_SIM_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        // phone numbers ending in 0 simulate "cancelled", ending in 9 simulate "wrong PIN"; others succeed
        const result: SimResult = opts.phone.endsWith('0')
            ? { resultCode: 1032, resultDesc: 'Request cancelled by user' }
            : opts.phone.endsWith('9')
            ? { resultCode: 2001, resultDesc: 'The initiator information is invalid.' }
            : { resultCode: 0, resultDesc: 'The service request is processed successfully.', receipt: `SIM${Math.random().toString(36).slice(2, 9).toUpperCase()}` };
        simulated.set(id, { createdAt: Date.now(), result });
        console.log(`[mpesa:simulated] STK to ${opts.phone} for KES ${amount} (${opts.reference}) → will report "${result.resultDesc}" in ~6s`);
        return { merchantRequestId: `SIM-${opts.reference}`, checkoutRequestId: id, customerMessage: 'Simulated payment (no money moves)' };
    }

    const e = env();
    const ts = timestamp();
    const { ok, data } = await daraja('/mpesa/stkpush/v1/processrequest', {
        BusinessShortCode: e.shortcode,
        Password: password(ts),
        Timestamp: ts,
        TransactionType: 'CustomerBuyGoodsOnline',
        Amount: amount,
        PartyA: opts.phone,
        PartyB: e.till,
        PhoneNumber: opts.phone,
        CallBackURL: callbackUrl(),
        AccountReference: opts.reference.slice(0, 12),
        TransactionDesc: (opts.description ?? 'Matchella').slice(0, 13),
    });
    if (!ok || data.ResponseCode !== '0' || !data.CheckoutRequestID) {
        console.error('[mpesa] STK push rejected', data?.errorCode ?? data?.ResponseCode, data?.errorMessage ?? data?.ResponseDescription);
        throw new StoreError("We couldn't send the M-Pesa prompt. Check the number and try again.", 502);
    }
    return { merchantRequestId: data.MerchantRequestID, checkoutRequestId: data.CheckoutRequestID, customerMessage: data.CustomerMessage };
}

export type StkQueryResult = { state: 'pending' } | { state: 'done'; resultCode: number; resultDesc: string; receipt?: string };

/** Asks Safaricom for the result of a prompt (used when the callback is slow or never arrives). */
export async function stkQuery(checkoutRequestId: string): Promise<StkQueryResult> {
    if (checkoutRequestId.startsWith('ws_SIM_')) {
        const sim = simulated.get(checkoutRequestId);
        if (!sim) return { state: 'done', resultCode: 1037, resultDesc: 'Simulated prompt not found' };
        if (Date.now() - sim.createdAt < 6000) return { state: 'pending' };
        return { state: 'done', ...sim.result };
    }
    const e = env();
    const ts = timestamp();
    const { data } = await daraja('/mpesa/stkpushquery/v1/query', {
        BusinessShortCode: e.shortcode,
        Password: password(ts),
        Timestamp: ts,
        CheckoutRequestID: checkoutRequestId,
    });
    // While the customer hasn't finished, Daraja answers with an error like "The transaction is being processed"
    if (data?.ResultCode === undefined) return { state: 'pending' };
    return { state: 'done', resultCode: Number(data.ResultCode), resultDesc: String(data.ResultDesc ?? '') };
}

export type StkCallback = {
    merchantRequestId: string;
    checkoutRequestId: string;
    resultCode: number;
    resultDesc: string;
    amount?: number;
    receipt?: string;
    phone?: string;
    transactionDate?: string;
};

/** Reads the JSON Safaricom posts to our callback URL. */
export function parseCallback(body: any): StkCallback | null {
    const cb = body?.Body?.stkCallback;
    if (!cb?.CheckoutRequestID) return null;
    const items: { Name: string; Value?: unknown }[] = cb.CallbackMetadata?.Item ?? [];
    const get = (name: string) => items.find((i) => i.Name === name)?.Value;
    return {
        merchantRequestId: String(cb.MerchantRequestID ?? ''),
        checkoutRequestId: String(cb.CheckoutRequestID),
        resultCode: Number(cb.ResultCode),
        resultDesc: String(cb.ResultDesc ?? ''),
        amount: get('Amount') !== undefined ? Number(get('Amount')) : undefined,
        receipt: get('MpesaReceiptNumber') ? String(get('MpesaReceiptNumber')) : undefined,
        phone: get('PhoneNumber') ? String(get('PhoneNumber')) : undefined,
        transactionDate: get('TransactionDate') ? String(get('TransactionDate')) : undefined,
    };
}

// Customer-friendly explanation of M-Pesa result codes
export function friendlyResult(code: number, fallback: string) {
    const messages: Record<number, string> = {
        0: 'Payment received. Thank you!',
        1: "Your M-Pesa balance wasn't enough for this payment.",
        1001: 'Another M-Pesa payment is in progress on this number. Please wait a minute and try again.',
        1019: 'The payment request expired. Please try again.',
        1025: "We couldn't send the prompt. Please try again.",
        1032: 'You cancelled the payment on your phone.',
        1037: "We couldn't reach your phone. Make sure it's on and has network, then try again.",
        2001: 'The M-Pesa PIN was wrong. Please try again.',
    };
    return messages[code] ?? (fallback || 'The payment did not go through. Please try again.');
}
