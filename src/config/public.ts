// VITE_ values are public and embedded at build time. Never put secrets here.
function httpUrl(value: string | undefined): string | undefined {
  if (!value?.trim()) return undefined;
  try {
    const url = new URL(value.trim());
    return ['https:', 'http:'].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

const username = import.meta.env.VITE_TELEGRAM_BOT_USERNAME?.trim().replace(
  /^@/,
  '',
);
export const telegramBotUsername =
  username && /^[a-zA-Z0-9_]{5,32}$/.test(username) ? username : undefined;
export const telegramBotUrl = telegramBotUsername
  ? `https://t.me/${telegramBotUsername}`
  : undefined;
export function telegramConnectUrl(code: string | null | undefined) {
  return telegramBotUrl && code
    ? `${telegramBotUrl}?start=${encodeURIComponent(code)}`
    : undefined;
}

const umamiScriptUrl = httpUrl(import.meta.env.VITE_UMAMI_SCRIPT_URL);
const umamiWebsiteId = import.meta.env.VITE_UMAMI_WEBSITE_ID?.trim();
export const analyticsScripts =
  import.meta.env.PROD && umamiScriptUrl && umamiWebsiteId
    ? [{ src: umamiScriptUrl, 'data-website-id': umamiWebsiteId, defer: true }]
    : [];
