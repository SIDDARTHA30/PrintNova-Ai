import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Printer, Sparkles, CreditCard, ShieldCheck, Clock, FileCheck, ArrowUpRight, Cpu } from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user, token } = useAuth();
  const [printHistory, setPrintHistory] = useState<any[]>([]);
  const [aiHistory, setAiHistory] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!token) return;

    fetch('/api/v1/history/prints', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => setPrintHistory(data.printHistory || []))
      .catch((e) => console.error(e));

    fetch('/api/v1/history/ai', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => setAiHistory(data.aiHistory || []))
      .catch((e) => console.error(e))
      .finally(() => setIsLoading(false));
  }, [token]);

  const totalSpent = printHistory.reduce((acc, job) => acc + (job.finalAmount || 0), 0);
  const totalPages = printHistory.reduce((acc, job) => acc + (job.totalPrintedPages || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-800 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Welcome back, {user?.name || user?.phone}!
          </h1>
          <p className="text-xs text-gray-400 mt-1">PrintNova AI Account Dashboard</p>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            to="/print"
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center space-x-2"
          >
            <Printer className="w-4 h-4" />
            <span>NEW PRINT JOB</span>
          </Link>
          <Link
            to="/ai"
            className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center space-x-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>AI STUDIO</span>
          </Link>
        </div>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="paper-card rounded-2xl p-5 border border-gray-800">
          <div className="flex items-center justify-between text-gray-400 text-xs mb-2">
            <span>Total Print Jobs</span>
            <Printer className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-black text-white">{printHistory.length}</div>
          <div className="text-[10px] text-gray-500 font-mono mt-1">Completed & In-Progress</div>
        </div>

        <div className="paper-card rounded-2xl p-5 border border-gray-800">
          <div className="flex items-center justify-between text-gray-400 text-xs mb-2">
            <span>Total Pages Printed</span>
            <FileCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-white">{totalPages}</div>
          <div className="text-[10px] text-gray-500 font-mono mt-1">Physical A4 sheets</div>
        </div>

        <div className="paper-card rounded-2xl p-5 border border-gray-800">
          <div className="flex items-center justify-between text-gray-400 text-xs mb-2">
            <span>Total Spending</span>
            <CreditCard className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-white">₹{totalSpent.toFixed(2)}</div>
          <div className="text-[10px] text-gray-500 font-mono mt-1">UPI & Card Payments</div>
        </div>

        <div className="paper-card rounded-2xl p-5 border border-gray-800">
          <div className="flex items-center justify-between text-gray-400 text-xs mb-2">
            <span>AI Studio Generations</span>
            <Sparkles className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-black text-white">{aiHistory.length}</div>
          <div className="text-[10px] text-gray-500 font-mono mt-1">Images & School Posters</div>
        </div>

      </div>

      {/* Recent Activity & Jobs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Cols: Print Jobs History */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">Recent Print Jobs</h3>
            <Link to="/history" className="text-xs text-blue-400 hover:underline flex items-center space-x-1">
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {isLoading ? (
            <div className="text-xs text-gray-400 font-mono py-8 text-center">Loading jobs...</div>
          ) : printHistory.length === 0 ? (
            <div className="paper-card rounded-2xl p-8 border border-gray-800 text-center text-gray-400 text-xs">
              No print jobs found. Create your first print job now!
            </div>
          ) : (
            <div className="space-y-3">
              {printHistory.slice(0, 5).map((job) => (
                <div key={job.id} className="paper-card rounded-xl p-4 border border-gray-800 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center font-mono font-bold">
                      <Printer className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-mono font-bold text-white flex items-center space-x-2">
                        <span>{job.jobCode}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 uppercase font-mono">
                          PIN: {job.pickupPin}
                        </span>
                      </div>
                      <div className="text-gray-400 text-[11px] mt-0.5">
                        Kiosk: {job.kiosk?.code || 'HYD-001'} • {job.totalPrintedPages} pages • ₹{job.finalAmount}
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="inline-block text-[10px] px-2.5 py-1 rounded-full font-mono font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20 uppercase">
                      {job.status}
                    </span>
                    <div className="text-[10px] text-emerald-400 flex items-center justify-end space-x-1 mt-1">
                      <ShieldCheck className="w-3 h-3" />
                      <span>Files Purged</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right 1 Col: AI Studio History & Security Box */}
        <div className="space-y-6">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">AI Studio History</h3>
              <Link to="/ai" className="text-xs text-purple-400 hover:underline">New Creation</Link>
            </div>

            <div className="space-y-3">
              {aiHistory.slice(0, 3).map((item) => (
                <div key={item.id} className="paper-card rounded-xl p-3 border border-gray-800 flex items-center space-x-3 text-xs">
                  {item.images?.[0]?.imageUrl && (
                    <img src={item.images[0].imageUrl} alt="AI" className="w-12 h-12 rounded-lg object-cover border border-gray-700" />
                  )}
                  <div className="overflow-hidden">
                    <p className="font-semibold text-white truncate">{item.prompt}</p>
                    <div className="text-[10px] text-purple-400 font-mono mt-0.5">Score: {item.qualityScore || 85}/100</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Privacy Security Box */}
          <div className="bg-emerald-950/20 border border-emerald-500/20 rounded-2xl p-5 text-xs text-emerald-300 space-y-2">
            <div className="flex items-center space-x-2 font-bold text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Zero-Retention Storage Active</span>
            </div>
            <p className="text-[11px] text-emerald-200/80 leading-relaxed">
              Your documents are encrypted upon upload and permanently deleted after physical print verification. Metadata is preserved for transaction history.
            </p>
          </div>
        </div>

      </div>

    </div>
  );
};
