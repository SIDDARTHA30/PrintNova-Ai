import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Cpu, QrCode, RefreshCw } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

export const KioskSimulatorPage: React.FC = () => {
  const { token } = useAuth();
  
  const [kiosks, setKiosks] = useState<any[]>([]);
  const [selectedKioskCode, setSelectedKioskCode] = useState<string>('KIOSK-HYD-001');
  const [activeSession, setActiveSession] = useState<any>(null);
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(false);
  const [pickupPin, setPickupPin] = useState<string>('');
  
  // Simulator state controls
  const [status, setStatus] = useState<string>('AVAILABLE');
  const [printerStatus, setPrinterStatus] = useState<string>('READY');
  const [scannerStatus, setScannerStatus] = useState<string>('READY');
  const [paperLevel, setPaperLevel] = useState<number>(88);
  const [inkLevel, setInkLevel] = useState<number>(90);

  const [activeJobMessage, setActiveJobMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/kiosks')
      .then((res) => res.json())
      .then((data) => setKiosks(data.kiosks || []));
  }, []);

  const loadActiveSession = async (code: string) => {
    setIsLoadingSession(true);
    try {
      const res = await fetch(`/api/v1/kiosk-sessions/active/${code}`);
      const data = await res.json();
      if (data.session) {
        setActiveSession(data.session);
        setStatus(data.session.status || 'AVAILABLE');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingSession(false);
    }
  };

  useEffect(() => {
    loadActiveSession(selectedKioskCode);
  }, [selectedKioskCode]);

  const handleForceGenerateSession = async () => {
    setIsLoadingSession(true);
    try {
      const res = await fetch('/api/v1/kiosk-sessions/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kioskCode: selectedKioskCode }),
      });
      const data = await res.json();
      if (data.session) {
        setActiveSession(data.session);
        setStatus('AVAILABLE');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingSession(false);
    }
  };

  const handleUpdateSimulatorState = async () => {
    if (!token) {
      alert('Please log in to update kiosk hardware state');
      return;
    }

    const kioskObj = kiosks.find((k) => k.code === selectedKioskCode);
    if (!kioskObj) return;

    try {
      const res = await fetch('/api/v1/kiosk-sessions/simulator/update-state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          kioskId: kioskObj.id,
          status,
          printerStatus,
          paperLevelPercent: paperLevel,
          inkLevelPercent: inkLevel,
        }),
      });

      if (res.ok) {
        alert(`Kiosk ${selectedKioskCode} telemetry updated!`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSimulatePinAuth = () => {
    if (!pickupPin || pickupPin.length !== 4) {
      alert('Please enter a 4-digit pickup PIN');
      return;
    }

    setActiveJobMessage(`Pickup PIN [${pickupPin}] Authenticated! Spooling job to physical CUPS daemon...`);
    setStatus('PRINTING');

    setTimeout(() => {
      setActiveJobMessage(`Job completed successfully at ${selectedKioskCode}! Paper ejected. Files purged.`);
      setStatus('AVAILABLE');
      setPaperLevel((prev) => Math.max(10, prev - 4));
      setPickupPin('');
    }, 4000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-200 dark:border-amber-800/60">
              <Cpu className="w-5 h-5" />
            </div>
            <span>Physical Terminal Touchscreen Simulator</span>
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
            Real Hardware Telemetry Console • Dynamic QR Code & Session Code DB Integration
          </p>
        </div>

        <Button
          variant="ai"
          isLoading={isLoadingSession}
          icon={<RefreshCw className="w-4 h-4" />}
          onClick={handleForceGenerateSession}
        >
          Rotate Session Code
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Admin Controls */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="p-6 space-y-5">
            <h3 className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Control Console Settings
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Target Kiosk Terminal</label>
              <select
                value={selectedKioskCode}
                onChange={(e) => setSelectedKioskCode(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-mono text-xs rounded-xl p-3 focus:outline-none"
              >
                {kiosks.map((k) => (
                  <option key={k.code} value={k.code}>
                    {k.code} — {k.name} ({k.branch?.city})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Operational State</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs font-mono rounded-xl p-2.5"
                >
                  <option value="AVAILABLE">AVAILABLE (Online & Ready)</option>
                  <option value="USER_SESSION">USER_SESSION (Active Session)</option>
                  <option value="PRINTING">PRINTING (Paper Feed Active)</option>
                  <option value="SCANNING">SCANNING (Hardware Scanner Active)</option>
                  <option value="MAINTENANCE">MAINTENANCE (Tech Service)</option>
                  <option value="OFFLINE">OFFLINE (Network Disconnected)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Printer Health</label>
                <select
                  value={printerStatus}
                  onChange={(e) => setPrinterStatus(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-[#0B1220] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs font-mono rounded-xl p-2.5"
                >
                  <option value="READY">READY</option>
                  <option value="LOW_PAPER">LOW_PAPER</option>
                  <option value="PAPER_JAM">PAPER_JAM</option>
                  <option value="ERROR">ERROR</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  <span>Paper Level: {paperLevel}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={paperLevel}
                  onChange={(e) => setPaperLevel(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
              </div>
            </div>

            <Button
              className="w-full py-3 bg-amber-600 hover:bg-amber-700"
              icon={<RefreshCw className="w-4 h-4" />}
              onClick={handleUpdateSimulatorState}
            >
              PUSH TELEMETRY TO BACKEND
            </Button>

          </Card>
        </div>

        {/* Right Column: Touchscreen Simulation */}
        <div className="lg:col-span-7">
          <div className="kiosk-device-frame p-6 sm:p-8 space-y-6">
            
            {/* Status Bar */}
            <div className="flex items-center justify-between border-b border-slate-700/60 pb-3 text-white">
              <div className="flex items-center space-x-3">
                <div className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
                <span className="font-mono text-xs font-bold tracking-widest">{selectedKioskCode} TERMINAL</span>
              </div>
              <Badge variant="info">{status}</Badge>
            </div>

            {/* Screen Area */}
            <div className="bg-[#0F172A] border border-slate-700/80 rounded-2xl p-6 text-center space-y-6 min-h-[340px] flex flex-col justify-between text-white">
              
              <div>
                <h3 className="text-xl font-black tracking-tight">PRINTNOVA AI SMART KIOSK</h3>
                <p className="text-xs text-slate-400 mt-1">Scan Dynamic QR Code or enter active Session Code on web/mobile</p>
              </div>

              {/* Session Box */}
              {isLoadingSession ? (
                <div className="py-8 text-xs font-mono text-slate-400 animate-pulse flex items-center justify-center space-x-2">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Loading dynamic session...</span>
                </div>
              ) : activeSession ? (
                <div className="bg-slate-900/90 border border-slate-700/80 rounded-2xl p-5 max-w-sm mx-auto space-y-3">
                  <div className="flex justify-center">
                    <div className="p-3 bg-white rounded-xl shadow-lg">
                      <QrCode className="w-24 h-24 text-slate-900" />
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] text-slate-400 font-mono">DYNAMIC KIOSK SESSION CODE</div>
                    <div className="text-3xl font-black font-mono text-amber-400 tracking-widest my-1">
                      {activeSession.sessionCode}
                    </div>
                    <div className="text-[10px] text-emerald-400 font-mono">DB Session Active</div>
                  </div>
                </div>
              ) : null}

              {/* PIN Box */}
              <div className="max-w-xs mx-auto space-y-2">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    maxLength={4}
                    value={pickupPin}
                    onChange={(e) => setPickupPin(e.target.value)}
                    placeholder="ENTER 4-DIGIT PIN"
                    className="w-full bg-slate-900 border border-slate-700 text-white text-center text-sm font-mono tracking-widest py-2.5 rounded-xl focus:border-amber-400 focus:outline-none"
                  />
                  <Button
                    size="sm"
                    className="bg-emerald-600 hover:bg-emerald-500"
                    onClick={handleSimulatePinAuth}
                  >
                    PRINT
                  </Button>
                </div>
              </div>

              {/* Telemetry Strip */}
              <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 border-t border-slate-800 pt-3">
                <span>Paper Tray: <strong className="text-white">{paperLevel}%</strong></span>
                <span>Printer: <strong className="text-emerald-400">{printerStatus}</strong></span>
                <span>Scanner: <strong className="text-emerald-400">{scannerStatus}</strong></span>
              </div>

            </div>

          </div>
        </div>

      </div>

    </div>
  );
};
