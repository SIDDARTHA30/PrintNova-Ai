import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Printer, Sparkles, ShieldCheck, Zap, QrCode, Cpu, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="space-y-16 py-10">
      
      {/* Hero Section */}
      <section className="max-w-6xl mx-auto px-4 text-center space-y-8">
        
        <div className="inline-flex items-center space-x-2">
          <Badge variant="info">
            <Sparkles className="w-3.5 h-3.5 mr-1" />
            <span>PRINTNOVA AI COMMERCIAL PLATFORM</span>
          </Badge>
        </div>

        <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-slate-900 dark:text-white max-w-4xl mx-auto leading-tight">
          Smart Printing Infrastructure for the Modern World
        </h1>

        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Instant dynamic QR pairing, hardware document scanner isolation, PrintNova AI visual creation, and strict zero-retention privacy.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
          <Button
            size="lg"
            variant="primary"
            icon={<Printer className="w-5 h-5" />}
            onClick={() => navigate('/print')}
          >
            START PRINTING
          </Button>

          <Button
            size="lg"
            variant="secondary"
            icon={<Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400" />}
            onClick={() => navigate('/ai')}
          >
            EXPLORE AI STUDIO
          </Button>
        </div>

        {/* Live Network Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto pt-8">
          <Card className="text-center p-4">
            <div className="text-2xl font-black font-mono text-blue-600 dark:text-blue-400">99.9%</div>
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">Network Uptime</div>
          </Card>
          <Card className="text-center p-4">
            <div className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">&lt; 15s</div>
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">Kiosk Spooling</div>
          </Card>
          <Card className="text-center p-4">
            <div className="text-2xl font-black font-mono text-purple-600 dark:text-purple-400">HTTP 410</div>
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">Zero Retention</div>
          </Card>
          <Card className="text-center p-4">
            <div className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400">256-bit</div>
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">KMS Encryption</div>
          </Card>
        </div>

      </section>

      {/* Feature Architecture Section */}
      <section className="max-w-6xl mx-auto px-4 space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">Enterprise Kiosk Architecture</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Designed for physical campus hubs, IT parks, and retail terminals</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="space-y-4 p-6">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200 dark:border-blue-800">
              <QrCode className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Dynamic Session Pairing</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Short-lived 6-character session codes and dynamic QR codes pair your browser directly to physical kiosk terminals without exposing permanent hardware credentials.
            </p>
          </Card>

          <Card className="space-y-4 p-6">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-200 dark:border-purple-800">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">PrintNova AI Studio</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Generate educational STEM diagrams, high-resolution visual posters, and custom graphics powered by PrintNova AI with real-time prompt coaching.
            </p>
          </Card>

          <Card className="space-y-4 p-6">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-200 dark:border-emerald-800">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Zero-Retention File Purging</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Immediately following physical document pickup at the terminal, document binaries are permanently deleted. Subsequent download requests return HTTP 410 GONE.
            </p>
          </Card>
        </div>
      </section>

    </div>
  );
};
