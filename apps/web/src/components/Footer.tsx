import React from 'react';
import { Link } from 'react-router-dom';
import { Printer, Shield, Cpu, Smartphone } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white dark:bg-[#0B1220] border-t border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-sm py-12 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
        
        <div>
          <div className="flex items-center space-x-2 text-slate-900 dark:text-white font-bold text-lg mb-3">
            <Printer className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span>PrintNova AI</span>
          </div>
          <p className="text-xs leading-relaxed mb-4">
            India's premiere network of self-service printing kiosks. Combining high-speed document printing, secure temporary storage, and AI-assisted creation.
          </p>
          <div className="text-[11px] font-mono text-slate-400">
            © 2026 PrintNova AI Technologies Ltd. All rights reserved.
          </div>
        </div>

        <div>
          <h4 className="text-slate-900 dark:text-white font-semibold text-xs tracking-wider uppercase mb-3">Services</h4>
          <ul className="space-y-2 text-xs">
            <li><Link to="/print" className="hover:text-slate-900 dark:hover:text-white transition-colors">B&W & Colour Printing</Link></li>
            <li><Link to="/print" className="hover:text-slate-900 dark:hover:text-white transition-colors">Bulk PDF Xerox</Link></li>
            <li><Link to="/ai" className="hover:text-slate-900 dark:hover:text-white transition-colors">AI Print Studio</Link></li>
            <li><Link to="/offers" className="hover:text-slate-900 dark:hover:text-white transition-colors">Student Discounts</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-slate-900 dark:text-white font-semibold text-xs tracking-wider uppercase mb-3">Architecture & Security</h4>
          <ul className="space-y-2 text-xs">
            <li>
              <span className="flex items-center space-x-1.5">
                <Cpu className="w-3.5 h-3.5 text-amber-500" />
                <span>Kiosk Hardware Daemon</span>
              </span>
            </li>
            <li>
              <span className="flex items-center space-x-1.5">
                <Smartphone className="w-3.5 h-3.5 text-purple-500" />
                <span>Dynamic QR Pairing</span>
              </span>
            </li>
            <li>
              <span className="flex items-center space-x-1.5">
                <Shield className="w-3.5 h-3.5 text-emerald-500" />
                <span>Zero-Retention Document Storage</span>
              </span>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-slate-900 dark:text-white font-semibold text-xs tracking-wider uppercase mb-3">Kiosk Network</h4>
          <p className="text-xs mb-2">Active Locations:</p>
          <div className="space-y-1 text-xs font-mono text-slate-700 dark:text-slate-300">
            <div>• KIOSK-HYD-001 (Cyber Towers)</div>
            <div>• KIOSK-HYD-002 (Madhapur Metro)</div>
            <div>• KIOSK-BLR-001 (Indiranagar)</div>
          </div>
        </div>

      </div>
    </footer>
  );
};
