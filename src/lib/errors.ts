import { isAxiosError } from 'axios';

type Translate = (key: string, vars?: Record<string, string | number>) => string;

// Tipe kembalian publik apiErrorInfo (dipakai pemanggil dan tes).
export interface ApiErrorInfo {
  // status 0 = tidak ada respons (jaringan putus, server mati, timeout).
  status: number;
  // Kode stabil dari backend ({"error": "...", "code": "..."}).
  code: string | null;
  // Detik dari header Retry-After (429), bila ada.
  retryAfterSec: number | null;
}

export function apiErrorInfo(error: unknown): ApiErrorInfo {
  if (!isAxiosError(error)) return { status: 0, code: null, retryAfterSec: null };
  const response = error.response;
  if (!response) return { status: 0, code: null, retryAfterSec: null };
  const data: unknown = response.data;
  const code =
    data && typeof data === 'object' && 'code' in data && typeof data.code === 'string'
      ? data.code
      : null;
  const retryHeader = Number(response.headers?.['retry-after']);
  return {
    status: response.status,
    code,
    retryAfterSec: Number.isFinite(retryHeader) && retryHeader > 0 ? retryHeader : null,
  };
}

/**
 * Pesan error untuk operator, dalam bahasa UI.
 *
 * Teks "error" mentah dari server tidak pernah ditampilkan (ditulis untuk
 * log dan bisa memuat detail internal). Urutan pemetaan: kode spesifik
 * dari backend → kelas status (jaringan, 429, 403, 5xx) → fallback
 * kontekstual dari pemanggil.
 */
export function apiErrorMessage(
  error: unknown,
  t: Translate,
  has: (key: string) => boolean,
  fallbackKey: string,
): string {
  const { status, code, retryAfterSec } = apiErrorInfo(error);
  const seconds = retryAfterSec ?? 60;
  if (code && has(`error.${code}`)) return t(`error.${code}`, { seconds });
  if (status === 0) return t('error.network');
  if (status === 429) return t('error.rate_limited', { seconds });
  if (status === 403) return t('error.forbidden');
  if (status >= 500) return t('error.internal');
  return t(fallbackKey);
}
