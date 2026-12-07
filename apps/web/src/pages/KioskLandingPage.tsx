import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { QrCode, Printer, CheckCircle2, ArrowRight } from 'lucide-react';

export const KioskLandingPage: React.FC = () => {
  const { kioskId } = useParams();
  const [kiosk, setKiosk] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    fetch(`/api/v1/kiosks/qr/${kioskId || 'KIOSK-HYD-001'}`)
      .then((res) => res.json())
      .then((data) => setKiosk(data.kiosk))
      .catch((e) => console.error(e))
      .finally(() => setIsLoading(false));
  }, [kioskId]);

  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center space-y-6">
      <div className="paper-card rounded-2xl p-8 border border-gray-800 space-y-6 shadow-2xl">
        <div className="w-14 h-14 bg-blue-600/10 border border-blue-500/20 text-blue-400 rounded-2xl flex items-center justify-center mx-auto">
          <QrCode className="w-7 h-7" />
        </div>

        {isLoading ? (
          <div className="text-xs text-gray-400 font-mono">Validating Kiosk QR Code...</div>
        ) : kiosk ? (
          <div className="space-y-4">
            <span className="inline-block px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full text-xs font-mono font-bold">
              PAIRED TO KIOSK: {kiosk.code}
            </span>
            <h2 className="text-xl font-extrabold text-white">{kiosk.name}</h2>
            <p className="text-xs text-gray-400">{kiosk.branchName}, {kiosk.city}</p>

            <div className="bg-[#0A0C0E] border border-gray-800 rounded-xl p-4 text-xs font-mono space-y-2 text-left">
              <div className="flex justify-between text-gray-300">
                <span>Printer Status:</span>
                <span className="text-emerald-400 font-bold">{kiosk.printerStatus}</span>
              </div>
              <div className="flex justify-between text-gray-300">
                <span>Paper Tray Level:</span>
                <span>{kiosk.paperLevelPercent}%</span>
              </div>
            </div>

            <Link
              to="/print"
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg flex items-center justify-center space-x-2"
            >
              <Printer className="w-4 h-4" />
              <span>START PRINTING ON THIS KIOSK</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="text-xs text-rose-400 font-mono">Invalid or Offline Kiosk QR Code</div>
        )}
      </div>
    </div>
  );
};
