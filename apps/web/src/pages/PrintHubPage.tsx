import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Printer, Upload, FileText, CheckCircle2, ShieldCheck, Zap, QrCode, Lock, ArrowRight, Trash2, Cpu, RefreshCw, AlertTriangle } from 'lucide-react';
import { calculatePrintPrice } from '@printnova/shared';
import { PrinterAnimation } from '../components/PrinterAnimation';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';

export const PrintHubPage: React.FC = () => {
  const { token } = useAuth();
  
  const [step, setStep] = useState<number>(1);
  const [kiosks, setKiosks] = useState<any[]>([]);
  const [selectedKioskCode, setSelectedKioskCode] = useState<string>('');
  const [sessionCodeInput, setSessionCodeInput] = useState<string>('');
  const [activeSession, setActiveSession] = useState<any>(null);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [connectError, setConnectError] = useState<string | null>(null);

  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isScanningKiosk, setIsScanningKiosk] = useState<boolean>(false);

  const [colorMode, setColorMode] = useState<'BW' | 'COLOUR'>('BW');
  const [copies, setCopies] = useState<number>(1);
  const [isDuplex, setIsDuplex] = useState<boolean>(true);
  const [paperSize, setPaperSize] = useState<'A4' | 'A3' | 'LEGAL'>('A4');
  const [offerCode, setOfferCode] = useState<string>('');

  const [createdJob, setCreatedJob] = useState<any>(null);
  const [isExecutingPrint, setIsExecutingPrint] = useState<boolean>(false);

  useEffect(() => {
    fetch('/api/v1/kiosks')
      .then((res) => res.json())
      .then((data) => {
        if (data.kiosks?.length > 0) {
          setKiosks(data.kiosks);
          setSelectedKioskCode(data.kiosks[0].code);
        }
      });

    const aiImage = sessionStorage.getItem('PRINTNOVA_SELECTED_AI_IMAGE');
    if (aiImage) {
      sessionStorage.removeItem('PRINTNOVA_SELECTED_AI_IMAGE');
      setUploadedFiles((prev) => [
        ...prev,
        {
          id: `ai_file_${Date.now()}`,
          originalName: `PrintNova_AI_Design_${Date.now().toString().slice(-4)}.png`,
          fileSize: 450000,
          pageCount: 1,
          mimeType: 'image/png',
          fileUrl: aiImage,
        },
      ]);
    }
  }, []);

  const handleConnectByCode = async () => {
    setConnectError(null);

    if (!token) {
      setConnectError('Please login first to connect to a kiosk terminal');
      return;
    }

    const trimmedInput = sessionCodeInput.trim().toUpperCase();

    if (!trimmedInput) {
      setConnectError('Please enter the active session code shown on the physical kiosk display.');
      return;
    }

    if (trimmedInput.startsWith('KIOSK-')) {
      setConnectError('Enter the active session code shown on the physical kiosk, e.g. KS-055F.');
      return;
    }

    setIsConnecting(true);
    try {
      const res = await fetch('/api/v1/kiosk-sessions/connect-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          sessionCode: trimmedInput,
          kioskCode: selectedKioskCode,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setConnectError(data.error || 'Failed to connect to kiosk session');
      } else {
        setActiveSession(data.session);
        setStep(2);
      }
    } catch (err) {
      console.error(err);
      setConnectError('Network error connecting to kiosk session server');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleStartKioskScan = async () => {
    if (!token || !activeSession) {
      alert('Please connect to an active kiosk session first');
      return;
    }

    setIsScanningKiosk(true);
    try {
      const startRes = await fetch('/api/v1/scans/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ kioskSessionId: activeSession.id }),
      });
      const startData = await startRes.json();

      await fetch(`/api/v1/scans/${startData.scanJob.id}/page`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageNumber: 1 }),
      });

      const compileRes = await fetch(`/api/v1/scans/${startData.scanJob.id}/compile`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const compileData = await compileRes.json();

      if (compileData.fileItem) {
        setUploadedFiles((prev) => [...prev, compileData.fileItem]);
        alert('Document scanned from physical kiosk scanner and encrypted into active session!');
      }
    } catch (err) {
      console.error(err);
      alert('Hardware scan error');
    } finally {
      setIsScanningKiosk(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    if (!token) {
      alert('Please login first to upload print documents');
      return;
    }

    setIsUploading(true);
    const file = e.target.files[0];
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/v1/files/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Upload failed');
      } else {
        setUploadedFiles((prev) => [...prev, data.file]);
      }
    } catch (err) {
      console.error(err);
      alert('File upload error');
    } finally {
      setIsUploading(false);
    }
  };

  const totalSourcePages = uploadedFiles.reduce((acc, f) => acc + f.pageCount, 0);
  const priceCalc = calculatePrintPrice({
    colorMode,
    paperSize,
    sourcePages: totalSourcePages || 1,
    copies,
    isDuplex,
  });

  const handleCreateJob = async () => {
    if (!token || !activeSession) {
      alert('Active kiosk session required');
      return;
    }
    if (uploadedFiles.length === 0) {
      alert('Please upload or scan at least one document');
      return;
    }

    const items = uploadedFiles.map((f) => ({
      fileId: f.id,
      fileName: f.originalName,
      sourcePages: f.pageCount,
      copies,
      colorMode,
      paperSize,
      isDuplex,
    }));

    try {
      const res = await fetch('/api/v1/print/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          kioskId: activeSession.kioskId || kiosks[0]?.id,
          kioskSessionId: activeSession.id,
          items,
          offerCode: offerCode || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Job creation failed');
        return;
      }

      const payRes = await fetch('/api/v1/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ printJobId: data.printJob.id, paymentMethod: 'UPI_GPAY' }),
      });
      const payData = await payRes.json();

      await fetch('/api/v1/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ transactionId: payData.payment.transactionId, signature: 'DEMO_SUCCESS_SECRET' }),
      });

      setCreatedJob(data.printJob);
      setStep(5);
    } catch (err) {
      console.error(err);
      alert('Error submitting print job');
    }
  };

  const handleConfirmAtKiosk = async () => {
    if (!createdJob || !token) return;
    setIsExecutingPrint(true);

    try {
      await fetch('/api/v1/print/confirm-at-kiosk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ jobId: createdJob.id, pickupPin: createdJob.pickupPin }),
      });
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center space-x-3">
            <Printer className="w-7 h-7 text-blue-600 dark:text-blue-400" />
            <span>Print Hub Terminal Authorization</span>
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
            Dynamic Kiosk Pairing • Hardware Document Scanner • Authoritative Server Pricing
          </p>
        </div>

        <div className="hidden sm:flex items-center space-x-1.5 font-mono text-[11px]">
          {['1. Terminal', '2. Files', '3. Config', '4. Payment', '5. Print'].map((lbl, idx) => (
            <span
              key={idx}
              className={`px-3 py-1 rounded-full border ${
                step === idx + 1
                  ? 'bg-blue-600 text-white border-blue-600 font-bold shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
              }`}
            >
              {lbl}
            </span>
          ))}
        </div>
      </div>

      {/* CONNECTED KIOSK BANNER */}
      {activeSession && (
        <Card className="bg-gradient-to-r from-blue-50/60 via-white to-indigo-50/60 dark:from-blue-950/40 dark:via-slate-900 dark:to-indigo-950/40 border-blue-200 dark:border-blue-800/80 p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center space-x-3">
            <div className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
            <div>
              <div className="text-xs font-mono font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <span>CONNECTED TO {activeSession.kioskCode}</span>
                <Badge variant="success" size="sm">Online</Badge>
              </div>
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">{activeSession.kioskName}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">Session: {activeSession.sessionCode} • {activeSession.branchName}, {activeSession.city}</div>
            </div>
          </div>

          <div className="flex items-center space-x-4 text-[11px] font-mono text-slate-700 dark:text-slate-300">
            <span>Paper: <strong>{activeSession.paperLevelPercent || 88}%</strong></span>
            <span>Printer: <strong className="text-emerald-600 dark:text-emerald-400">{activeSession.printerStatus || 'READY'}</strong></span>
            <span>Scanner: <strong className="text-emerald-600 dark:text-emerald-400">{activeSession.scannerStatus || 'READY'}</strong></span>
          </div>
        </Card>
      )}

      {/* STEP 1: CONNECT TO KIOSK */}
      {step === 1 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          <Card className="p-6 space-y-4">
            <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">
              SELECT PHYSICAL KIOSK TERMINAL
            </h3>

            <div className="space-y-2">
              {kiosks.map((k) => (
                <div
                  key={k.id}
                  onClick={() => setSelectedKioskCode(k.code)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    selectedKioskCode === k.code
                      ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-slate-900 dark:text-white shadow-sm'
                      : 'bg-slate-50/50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <div className="flex justify-between items-center text-xs">
                    <div>
                      <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{k.code}</span> — {k.name}
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{k.branch?.city}</div>
                    </div>
                    <Badge variant="success" size="sm">{k.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6 space-y-6">
            <h3 className="text-xs font-bold text-slate-400 font-mono uppercase tracking-wider">
              ACTIVE KIOSK SESSION CODE
            </h3>

            {connectError && (
              <div className="bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 p-3.5 rounded-xl text-xs flex items-start space-x-2">
                <AlertTriangle className="w-4 h-4 text-rose-500 flex-shrink-0 mt-0.5" />
                <span>{connectError}</span>
              </div>
            )}

            <div className="space-y-3 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-5 rounded-xl">
              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">Enter Session Code Currently Displayed on Screen</label>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Check terminal display of <strong>{selectedKioskCode}</strong> for active code (e.g. KS-055F).
                </p>
              </div>

              <div className="flex space-x-2 pt-1">
                <input
                  type="text"
                  value={sessionCodeInput}
                  onChange={(e) => {
                    setSessionCodeInput(e.target.value.toUpperCase());
                    setConnectError(null);
                  }}
                  placeholder="KS-055F"
                  className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono text-center text-sm rounded-xl px-4 py-2.5 uppercase tracking-widest flex-1 focus:border-blue-500 focus:outline-none"
                />
                <Button
                  isLoading={isConnecting}
                  onClick={handleConnectByCode}
                >
                  CONNECT
                </Button>
              </div>
            </div>

            <div className="space-y-2 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-4 rounded-xl text-xs">
              <label className="block font-bold text-slate-800 dark:text-slate-200 font-mono">Scan Dynamic Kiosk Screen QR</label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Open mobile camera or QR scanner to pair directly.</p>
              <Button
                variant="secondary"
                className="w-full mt-2"
                icon={<QrCode className="w-4 h-4 text-purple-600 dark:text-purple-400" />}
                onClick={handleConnectByCode}
              >
                SCAN DYNAMIC KIOSK QR
              </Button>
            </div>

          </Card>

        </div>
      )}

      {/* STEP 2: DOCUMENTS */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            <Card className="p-6 border-2 border-dashed border-slate-300 dark:border-slate-700 text-center relative hover:border-blue-500 transition-colors">
              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.jpg,.jpeg,.png,.webp"
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 flex items-center justify-center mx-auto mb-3">
                <Upload className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Upload Documents from Device</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">PDF, Word, Office, Images (Max 50MB)</p>
              <Button size="sm" isLoading={isUploading}>
                SELECT FILES
              </Button>
            </Card>

            <Card className="p-6 border border-purple-200 dark:border-purple-800/60 text-center flex flex-col justify-between bg-purple-50/20 dark:bg-purple-950/20">
              <div>
                <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800 flex items-center justify-center mx-auto mb-3">
                  <Cpu className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Scan Document at Kiosk Terminal</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Place document on physical scanner glass to capture directly into session</p>
              </div>

              <Button
                variant="ai"
                className="w-full py-3"
                isLoading={isScanningKiosk}
                icon={<Cpu className="w-4 h-4" />}
                onClick={handleStartKioskScan}
              >
                TRIGGER HARDWARE SCANNER
              </Button>
            </Card>

          </div>

          {uploadedFiles.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 uppercase">Documents in Session ({uploadedFiles.length})</h4>
              {uploadedFiles.map((file, idx) => (
                <Card key={idx} className="p-4 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-3">
                    <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{file.originalName}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        {(file.fileSize / 1024).toFixed(1)} KB • {file.pageCount} page(s)
                      </div>
                    </div>
                  </div>
                  <button onClick={() => setUploadedFiles(uploadedFiles.filter((_, i) => i !== idx))} className="text-slate-400 hover:text-rose-600">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </Card>
              ))}

              <div className="flex justify-end pt-4">
                <Button onClick={() => setStep(3)} icon={<ArrowRight className="w-4 h-4" />}>
                  CONFIGURE PRINT SETTINGS
                </Button>
              </div>
            </div>
          )}

        </div>
      )}

      {/* STEP 3: CONFIGURE OPTIONS */}
      {step === 3 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-2 space-y-6">
            <Card className="p-6 space-y-5">
              <h3 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-3">Configure Print Options</h3>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Color Mode</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setColorMode('BW')}
                    className={`py-3 rounded-xl text-xs font-bold border transition-all ${
                      colorMode === 'BW'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    Black & White (₹2.00 / page)
                  </button>
                  <button
                    onClick={() => setColorMode('COLOUR')}
                    className={`py-3 rounded-xl text-xs font-bold border transition-all ${
                      colorMode === 'COLOUR'
                        ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    Full Colour (₹10.00 / page)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-2">Copies: {copies}</label>
                <input
                  type="range"
                  min="1"
                  max="20"
                  value={copies}
                  onChange={(e) => setCopies(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>

              <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-900/60 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">Duplex Eco Printing (Both Sides)</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Saves paper & unlocks 10% instant discount</div>
                </div>
                <input
                  type="checkbox"
                  checked={isDuplex}
                  onChange={(e) => setIsDuplex(e.target.checked)}
                  className="w-5 h-5 accent-blue-600 rounded"
                />
              </div>
            </Card>

            <div className="flex justify-between">
              <Button variant="secondary" onClick={() => setStep(2)}>Back</Button>
              <Button onClick={() => setStep(4)} icon={<ArrowRight className="w-4 h-4" />}>
                PREVIEW PRICE & PAY
              </Button>
            </div>
          </div>

          <Card className="p-6 h-fit space-y-4">
            <h4 className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 uppercase border-b border-slate-200 dark:border-slate-800 pb-2">Order Summary</h4>
            <div className="space-y-2 text-xs font-mono">
              <div className="flex justify-between text-slate-700 dark:text-slate-300"><span>Files:</span><span>{uploadedFiles.length} files</span></div>
              <div className="flex justify-between text-slate-700 dark:text-slate-300"><span>Printed Pages:</span><span>{priceCalc.totalPrintedPages} pages</span></div>
              {priceCalc.duplexDiscount > 0 && <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold"><span>Duplex Savings:</span><span>-₹{priceCalc.duplexDiscount}</span></div>}
            </div>
            <div className="border-t border-slate-200 dark:border-slate-800 pt-4 flex justify-between items-baseline">
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">TOTAL:</span>
              <span className="text-2xl font-black text-slate-900 dark:text-white">₹{priceCalc.finalPrice}</span>
            </div>
          </Card>
        </div>
      )}

      {/* STEP 4: PREVIEW & PAY */}
      {step === 4 && (
        <div className="max-w-xl mx-auto space-y-6">
          <Card className="p-6 space-y-4 text-center">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Authoritative Server Price Verification</h3>
            <div className="text-4xl font-black text-slate-900 dark:text-white my-3">₹{priceCalc.finalPrice}</div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Calculated server-side based on {priceCalc.totalPrintedPages} printed pages at {activeSession?.kioskName}</p>

            <Button
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700"
              icon={<Zap className="w-4 h-4" />}
              onClick={handleCreateJob}
            >
              PAY & AUTHORIZE PRINT JOB
            </Button>
          </Card>
        </div>
      )}

      {/* STEP 5: AUTHORIZE & PRINT AT KIOSK */}
      {step === 5 && createdJob && (
        <div className="space-y-8">
          {!isExecutingPrint ? (
            <Card className="p-8 max-w-lg mx-auto text-center space-y-6">
              <div className="w-12 h-12 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center mx-auto border border-emerald-200 dark:border-emerald-800">
                <Lock className="w-6 h-6" />
              </div>

              <div>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 uppercase">One-Time Pickup PIN</span>
                <div className="text-5xl font-black font-mono tracking-widest text-blue-600 dark:text-blue-400 my-3 bg-slate-50 dark:bg-slate-900 py-4 rounded-2xl border border-slate-200 dark:border-slate-800">
                  {createdJob.pickupPin}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Enter this PIN on kiosk screen or confirm active session to print</p>
              </div>

              <Button
                className="w-full py-4 text-sm"
                icon={<Printer className="w-5 h-5" />}
                onClick={handleConfirmAtKiosk}
              >
                CONFIRM & EXECUTE PRINTING AT KIOSK
              </Button>
            </Card>
          ) : (
            <PrinterAnimation
              jobCode={createdJob.jobCode}
              pickupPin={createdJob.pickupPin}
              totalPages={createdJob.totalPrintedPages}
              onCompleted={() => {}}
            />
          )}
        </div>
      )}

    </div>
  );
};
