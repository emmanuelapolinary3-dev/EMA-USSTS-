import { FIELD_LIMITS } from '../types/models';

export const SMS_KEY_STORAGE = 'ema_ussts_sms_api_key';
export const SMS_URL_STORAGE = 'ema_ussts_sms_api_url';
export const SMS_SENDER_STORAGE = 'ema_ussts_sms_sender_id';

export interface LocalSmsConfig {
  apiUrl: string;
  apiKey: string;
  senderId: string;
}

export function loadLocalSmsConfig(): LocalSmsConfig {
  try {
    return {
      apiUrl: localStorage.getItem(SMS_URL_STORAGE) || '',
      apiKey: localStorage.getItem(SMS_KEY_STORAGE) || '',
      senderId: localStorage.getItem(SMS_SENDER_STORAGE) || '',
    };
  } catch {
    return { apiUrl: '', apiKey: '', senderId: '' };
  }
}

export function saveLocalSmsConfig(config: LocalSmsConfig): void {
  localStorage.setItem(SMS_URL_STORAGE, config.apiUrl.trim());
  localStorage.setItem(SMS_KEY_STORAGE, config.apiKey.trim());
  localStorage.setItem(SMS_SENDER_STORAGE, config.senderId.trim());
}

export function clearLocalSmsConfig(): void {
  localStorage.removeItem(SMS_URL_STORAGE);
  localStorage.removeItem(SMS_KEY_STORAGE);
  localStorage.removeItem(SMS_SENDER_STORAGE);
}

/**
 * Clean Tanzanian/international phone number for sms: links & API payloads.
 */
export function cleanPhoneNumber(raw: string): string {
  const trimmed = raw.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  return hasPlus ? `+${digits}` : digits;
}

/**
 * Build a pre-filled sms: URI that opens the native Messages app with recipient + body ready to send.
 */
export function buildSmsHref(phone: string, message: string): string {
  const clean = cleanPhoneNumber(phone);
  const clampedMsg = message.slice(0, FIELD_LIMITS.smsMessage);
  return `sms:${clean}?body=${encodeURIComponent(clampedMsg)}`;
}

/**
 * Trigger the native SIM SMS app with recipient & message pre-filled.
 */
export function openNativeSms(phone: string, message: string): boolean {
  const clean = cleanPhoneNumber(phone);
  if (!clean) return false;
  const href = buildSmsHref(clean, message);
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  return true;
}

export async function sendEhubSms(options: {
  apiUrl: string;
  apiKey: string;
  senderId: string;
  phone: string;
  message: string;
}): Promise<{ ok: boolean; error?: string }> {
  const url = options.apiUrl.trim();
  const key = options.apiKey.trim();
  const sender = (options.senderId || 'EMA').trim().slice(0, 15);
  const to = cleanPhoneNumber(options.phone);
  const body = options.message.trim().slice(0, FIELD_LIMITS.smsMessage);

  if (!url || !key) {
    return { ok: false, error: 'Missing eHub API URL or API Key.' };
  }
  if (!to) {
    return { ok: false, error: 'Invalid phone number.' };
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
        'x-api-key': key,
      },
      body: JSON.stringify({
        sender_id: sender,
        senderId: sender,
        from: sender,
        to,
        recipient: to,
        phone: to,
        message: body,
      }),
    });

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      return { ok: false, error: `HTTP ${response.status}${text ? `: ${text.slice(0, 120)}` : ''}` };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error sending SMS.',
    };
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}
