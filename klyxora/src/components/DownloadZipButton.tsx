import { Check, Download, Loader2 } from 'lucide-react';
import { useState } from 'react';

interface DownloadZipButtonProps {
  variant?: 'primary' | 'subtle' | 'compact';
  label?: string;
  className?: string;
  onNotify?: (msg: string, tone?: 'info' | 'success' | 'error') => void;
}

export function DownloadZipButton({
  variant = 'subtle',
  label = 'Download ZIP',
  className = '',
  onNotify,
}: DownloadZipButtonProps) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'done'>('idle');

  const handleDownload = async () => {
    if (status === 'loading') return;
    setStatus('loading');
    try {
      const res = await fetch('/api/download-zip', { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`Archive request failed (${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'klyxora-source.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setStatus('done');
      onNotify?.('Source code ZIP downloaded!', 'success');
      setTimeout(() => setStatus('idle'), 2400);
    } catch (err) {
      setStatus('idle');
      const message = err instanceof Error ? err.message : 'Unable to download ZIP';
      onNotify?.(message, 'error');
    }
  };

  const base =
    variant === 'primary'
      ? 'kx-btn-primary rounded-xl px-4 py-2.5 text-sm inline-flex items-center justify-center gap-2 cursor-pointer'
      : variant === 'compact'
        ? 'rounded-lg px-2.5 py-1.5 text-xs font-medium bg-white/8 hover:bg-white/15 border border-white/12 text-slate-100 inline-flex items-center gap-1.5 transition cursor-pointer'
        : 'rounded-xl px-3.5 py-2 text-xs font-semibold bg-white/8 hover:bg-white/14 border border-white/12 text-slate-100 inline-flex items-center gap-2 transition cursor-pointer';

  return (
    <button
      type="button"
      onClick={() => void handleDownload()}
      disabled={status === 'loading'}
      aria-label="Download project source code as ZIP"
      data-testid="download-zip-button"
      className={`${base} ${className}`}
    >
      {status === 'loading' ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : status === 'done' ? (
        <Check className="w-4 h-4 text-emerald-400 shrink-0" />
      ) : (
        <Download className="w-4 h-4 shrink-0" />
      )}
      <span>{status === 'loading' ? 'Packing…' : status === 'done' ? 'Downloaded' : label}</span>
    </button>
  );
}
