import { useEffect, useState } from 'react';
import { useI18n } from '../lib/i18n';
import { formatDuration } from '../lib/format';

// Uptime yang terus berjalan tanpa memuat ulang info sistem. Tampilan
// beresolusi menit, jadi cukup diperbarui tiap 30 detik.
export function LiveUptime({ baseSec, since }: { baseSec: number; since: number }) {
  const { lang } = useI18n();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const elapsed = Math.max(0, (now - since) / 1000);
  return <>{formatDuration(baseSec + elapsed, lang)}</>;
}
