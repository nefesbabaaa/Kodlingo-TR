import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, MonitorDown, X } from 'lucide-react';
import { normalizeShortcutUrl } from '../utils/shortcut';

interface ShortcutModalProps {
  open: boolean;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  onInstallApp: () => Promise<boolean>;
  onClose: () => void;
}

export function ShortcutModal({
  open,
  isInstallable,
  isInstalled,
  isIOS,
  onInstallApp,
  onClose,
}: ShortcutModalProps) {
  const [copied, setCopied] = useState(false);
  const [installDone, setInstallDone] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setCopied(false);
      setInstallDone(false);
      setErrorMsg(null);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const appUrl = (() => {
    try {
      return normalizeShortcutUrl(window.location.href);
    } catch {
      return window.location.origin;
    }
  })();

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg('Bağlantı otomatik kopyalanamadı. Aşağıdaki adresi seçip kopyalayabilirsin.');
    }
  };

  const handleInstall = async () => {
    const ok = await onInstallApp();
    if (ok) {
      setInstallDone(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcut-modal-title"
        className="w-full max-w-md rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={`${import.meta.env.BASE_URL}pwa-192x192.png`}
              alt="KodLingo"
              className="h-10 w-10 shrink-0 rounded-lg border border-[var(--kl-border)] object-cover"
            />
            <div>
              <h2
                id="shortcut-modal-title"
                className="font-display text-lg font-bold text-[#F1F5F9]"
              >
                Masaüstüne Ekle
              </h2>
              <p className="text-xs text-[#94A3B8]">
                KodLingo’yu uygulama olarak kur veya doğrudan aç.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="rounded-lg p-1.5 text-[#94A3B8] transition-colors hover:bg-[var(--kl-surface-alt)] hover:text-[#F1F5F9]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {!isInstalled && isInstallable && (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4">
              <p className="text-sm font-semibold text-[#F1F5F9]">
                Uygulama Olarak Yükle
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                Masaüstüne ve Başlat menüsüne KodLingo simgesini ekler, ayrı pencerede açılır.
              </p>
              <button
                type="button"
                onClick={handleInstall}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-[#052E16] transition-colors hover:bg-emerald-400"
              >
                <MonitorDown className="h-4 w-4" aria-hidden="true" />
                <span>{installDone ? 'Kuruldu' : 'Masaüstüne Yükle'}</span>
              </button>
            </div>
          )}

          <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#CBD5E1]">
                Uygulama Bağlantısı
              </span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-emerald-400 transition-colors hover:bg-emerald-500/10"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Kopyalandı</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Kopyala</span>
                  </>
                )}
              </button>
            </div>
            <p className="mt-1.5 truncate rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-2.5 py-1.5 font-mono text-[11px] text-[#94A3B8]">
              {appUrl}
            </p>
            <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-[#64748B]">
              <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
              <span>
                {isIOS
                  ? 'iPhone / iPad için Safari’de Paylaş → Ana Ekrana Ekle seçeneğini kullan.'
                  : 'Chrome veya Edge’de sağ üstteki ⋮ menüsünden Uygulamayı yükle / Kısayol oluştur yolunu kullanabilirsin.'}
              </span>
            </p>
          </div>

          <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-4 text-xs leading-relaxed text-[#94A3B8]">
            <p className="font-semibold text-[#E2E8F0]">Masaüstü Kurulum Paketleri</p>
            <p className="mt-1">
              Windows için <span className="font-mono text-[#CBD5E1]">.exe</span> / <span className="font-mono text-[#CBD5E1]">.msi</span> ve Linux için <span className="font-mono text-[#CBD5E1]">.deb</span> paketleme dosyaları projede hazır.
            </p>
          </div>

          {errorMsg && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              {errorMsg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
