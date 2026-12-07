import React, { useState, useEffect } from 'react';
import { CheckCircle2, Loader2, Printer, ShieldCheck } from 'lucide-react';

interface PrinterAnimationProps {
  jobCode: string;
  pickupPin: string;
  totalPages: number;
  onCompleted?: () => void;
}

export const PrinterAnimation: React.FC<PrinterAnimationProps> = ({ jobCode, pickupPin, totalPages, onCompleted }) => {
  const [step, setStep] = useState<number>(0);
  const steps = ['Preparing Document', 'Sending to Kiosk Hardware', 'Printing Pages', 'Finishing & Purging Binaries', 'PRINT COMPLETE'];

  useEffect(() => {
    const timer1 = setTimeout(() => setStep(1), 1000);
    const timer2 = setTimeout(() => setStep(2), 2200);
    const timer3 = setTimeout(() => setStep(3), 4000);
    const timer4 = setTimeout(() => {
      setStep(4);
      if (onCompleted) onCompleted();
    }, 5500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };
  }, [onCompleted]);

  return (
    <div className="bg-[#12161A] border border-gray-800 rounded-2xl p-8 text-center max-w-lg mx-auto shadow-2xl relative overflow-hidden">
      
      {/* Laser printer top status bar */}
      <div className="flex items-center justify-between border-b border-gray-800 pb-4 mb-6">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></div>
          <span className="text-xs font-mono text-gray-300">KIOSK HARDWARE ACTIVE</span>
        </div>
        <span className="text-xs font-mono text-blue-400 font-bold">{jobCode}</span>
      </div>

      {/* Printer Hardware Visual Emulation */}
      <div className="relative w-64 h-48 mx-auto mb-6 bg-gradient-to-b from-gray-900 to-gray-950 border border-gray-800 rounded-xl p-4 flex flex-col justify-between shadow-inner">
        {/* Paper feeder tray */}
        <div className="h-4 bg-gray-800 rounded flex items-center justify-center text-[9px] font-mono text-gray-500 uppercase">
          Paper Tray A4 ({totalPages} pages)
        </div>

        {/* Paper passing animation */}
        <div className="relative h-24 my-2 overflow-hidden bg-[#0A0C0E] rounded border border-gray-800 flex items-center justify-center">
          {step === 2 && (
            <div className="w-36 h-20 bg-white text-gray-900 text-[10px] font-mono p-2 shadow-lg animate-paper-print flex flex-col justify-between border border-gray-300">
              <div className="border-b border-gray-300 pb-1 font-bold text-center">PRINTNOVA DOCUMENT</div>
              <div className="space-y-1">
                <div className="h-1 bg-gray-300 rounded w-full"></div>
                <div className="h-1 bg-gray-300 rounded w-3/4"></div>
                <div className="h-1 bg-gray-300 rounded w-5/6"></div>
              </div>
              <div className="text-[8px] text-gray-500 text-right">Page 1 / {totalPages}</div>
            </div>
          )}

          {step < 2 && (
            <div className="flex items-center space-x-2 text-gray-500 text-xs font-mono">
              <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
              <span>Queueing job...</span>
            </div>
          )}

          {step >= 3 && (
            <div className="flex items-center space-x-2 text-emerald-400 font-bold text-xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              <span>Printed Successfully</span>
            </div>
          )}
        </div>

        {/* Output Tray */}
        <div className="h-5 bg-gray-800/80 rounded flex items-center justify-between px-3 text-[10px] text-gray-400 font-mono">
          <span>Pickup PIN: <strong className="text-white">{pickupPin}</strong></span>
          <span className="text-emerald-400 font-bold">{step === 4 ? 'READY' : 'BUSY'}</span>
        </div>
      </div>

      {/* Progress status label */}
      <h3 className="text-lg font-bold text-white mb-2">{steps[step]}</h3>
      <p className="text-xs text-gray-400 mb-6">
        {step < 4 ? 'Please stand by while paper moves through kiosk printing mechanism...' : 'Please collect your printed documents from the output tray.'}
      </p>

      {/* Secure document auto-deletion indicator */}
      {step === 4 && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl p-3 text-xs flex items-center justify-center space-x-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Source file securely purged from server storage.</span>
        </div>
      )}

    </div>
  );
};
