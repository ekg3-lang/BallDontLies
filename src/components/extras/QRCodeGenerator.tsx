import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';

export function QRCodeGenerator({ url, arenaName }: { url: string; arenaName: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (ref.current && url) {
      QRCode.toCanvas(
        ref.current,
        url,
        {
          width: 180,
          margin: 2,
          color: { dark: '#0f172a', light: '#ffffff' },
        },
        (err) => {
          if (!err) setReady(true);
        }
      );
    }
  }, [url]);

  const downloadQR = () => {
    if (!ref.current) return;
    const link = document.createElement('a');
    link.download = `${arenaName.replace(/\s+/g, '-').toLowerCase()}-qr.png`;
    link.href = ref.current.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="p-2 bg-white rounded-xl border border-slate-200">
        <canvas ref={ref} className="block rounded-lg" />
      </div>
      {ready && (
        <button type="button" onClick={downloadQR} className="btn-secondary text-xs px-3 py-2">
          <Download className="w-3.5 h-3.5" />
          Download QR
        </button>
      )}
    </div>
  );
}
