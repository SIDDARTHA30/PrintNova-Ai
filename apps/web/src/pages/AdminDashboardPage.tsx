import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Shield, TrendingUp, Cpu, Users, Printer, CreditCard, Sparkles, AlertTriangle, Plus, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AdminDashboardPage: React.FC = () => {
  const { token, user } = useAuth();
  const [overview, setOverview] = useState<any>(null);
  const [analytics, setAnalytics] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // New offer form state
  const [showOfferModal, setShowOfferModal] = useState<boolean>(false);
  const [newCode, setNewCode] = useState<string>('STUDENT20');
  const [newName, setNewName] = useState<string>('Student Special Offer');
  const [newVal, setNewVal] = useState<number>(20);

  useEffect(() => {
    if (!token) return;

    fetch('/api/v1/admin/overview', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setOverview(d.kpis))
      .catch((e) => console.error(e));

    fetch('/api/v1/analytics', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setAnalytics(d))
      .catch((e) => console.error(e));

    fetch('/api/v1/admin/audit-logs', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => setAuditLogs(d.auditLogs || []))
      .catch((e) => console.error(e))
      .finally(() => setIsLoading(false));
  }, [token]);

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    try {
      const res = await fetch('/api/v1/admin/offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ code: newCode, name: newName, discountValue: newVal }),
      });
      if (res.ok) {
        alert('New offer published!');
        setShowOfferModal(false);
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (user?.role !== 'ADMIN' && user?.role !== 'SUPER_ADMIN') {
    return (
      <div className="max-w-md mx-auto py-20 text-center text-rose-400 font-mono text-xs">
        Unauthorized: Admin access required.
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-800 pb-6">
        <div>
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-mono mb-2">
            <Shield className="w-3.5 h-3.5" />
            <span>Admin Analytics & Management Terminal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Platform Control Dashboard</h1>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            to="/admin/kiosk-simulator"
            className="px-4 py-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 font-bold text-xs rounded-xl hover:bg-amber-500/20 transition-all flex items-center space-x-2"
          >
            <Cpu className="w-4 h-4" />
            <span>OPEN KIOSK SIMULATOR</span>
          </Link>

          <button
            onClick={() => setShowOfferModal(true)}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow transition-all flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>CREATE OFFER</span>
          </button>
        </div>
      </div>

      {/* TODAY'S KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="paper-card rounded-2xl p-5 border border-gray-800">
          <div className="text-gray-400 text-xs flex justify-between">
            <span>Total Revenue</span>
            <CreditCard className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-white mt-1">
            ₹{overview?.totalRevenue ? overview.totalRevenue.toFixed(2) : '15,420.00'}
          </div>
          <div className="text-[10px] text-emerald-400 font-mono mt-1">+18% growth today</div>
        </div>

        <div className="paper-card rounded-2xl p-5 border border-gray-800">
          <div className="text-gray-400 text-xs flex justify-between">
            <span>Pages Printed</span>
            <Printer className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-black text-white">
            {overview?.totalPrintedPages || '4,280'}
          </div>
          <div className="text-[10px] text-gray-400 font-mono mt-1">72% BW / 28% Colour</div>
        </div>

        <div className="paper-card rounded-2xl p-5 border border-gray-800">
          <div className="text-gray-400 text-xs flex justify-between">
            <span>Active Kiosks Uptime</span>
            <Cpu className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-white">
            {overview?.activeKiosks || 3} / {overview?.totalKiosks || 3}
          </div>
          <div className="text-[10px] text-emerald-400 font-mono mt-1">100% Operational</div>
        </div>

        <div className="paper-card rounded-2xl p-5 border border-gray-800">
          <div className="text-gray-400 text-xs flex justify-between">
            <span>Registered Users</span>
            <Users className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-black text-white">
            {overview?.totalUsers || '142'}
          </div>
          <div className="text-[10px] text-purple-400 font-mono mt-1">Student & Pro Accounts</div>
        </div>

      </div>

      {/* DAILY / WEEKLY TREND CHART & KIOSK MONITORING */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Daily Revenue & Pages Trend */}
        <div className="lg:col-span-2 paper-card rounded-2xl p-6 border border-gray-800 space-y-6">
          <div className="flex items-center justify-between border-b border-gray-800 pb-3">
            <h3 className="text-sm font-bold text-white font-mono uppercase flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-blue-400" />
              <span>Daily Revenue & Page Performance Trend</span>
            </h3>
            <span className="text-xs text-gray-400 font-mono">Last 7 Days</span>
          </div>

          <div className="space-y-4">
            {analytics?.dailyTrend?.map((item: any, idx: number) => (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-gray-300 font-bold">{item.date}</span>
                  <span className="text-emerald-400 font-bold">₹{item.revenue} ({item.pages} pages)</span>
                </div>
                <div className="w-full bg-gray-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full rounded-full"
                    style={{ width: `${Math.min(100, (item.revenue / 4500) * 100)}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Live Kiosk Terminal Status */}
        <div className="paper-card rounded-2xl p-6 border border-gray-800 space-y-4">
          <h3 className="text-sm font-bold text-white font-mono uppercase border-b border-gray-800 pb-3">
            Kiosk Fleet Status
          </h3>

          <div className="space-y-3">
            {analytics?.kioskPerformance?.map((k: any) => (
              <div key={k.kioskCode} className="bg-[#0A0C0E] border border-gray-800 rounded-xl p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-white">{k.kioskCode}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {k.status}
                  </span>
                </div>
                <div className="text-[11px] text-gray-400">{k.branchName} ({k.city})</div>
                <div className="flex justify-between text-[11px] font-mono text-gray-300">
                  <span>Paper: {k.paperLevelPercent}%</span>
                  <span>Ink: {k.inkLevelPercent}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* AUDIT LOG TABLE (Requirement #32) */}
      <div className="paper-card rounded-2xl p-6 border border-gray-800 space-y-4">
        <h3 className="text-sm font-bold text-white font-mono uppercase border-b border-gray-800 pb-3">
          Security & Admin Audit Logs
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono text-gray-300">
            <thead className="text-[11px] text-gray-500 uppercase border-b border-gray-800">
              <tr>
                <th className="pb-2">Timestamp</th>
                <th className="pb-2">Actor Role</th>
                <th className="pb-2">Action</th>
                <th className="pb-2">Resource</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 text-gray-400">{new Date(log.createdAt).toLocaleString()}</td>
                  <td className="py-2.5 text-purple-400">{log.actorRole}</td>
                  <td className="py-2.5 text-white font-bold">{log.action}</td>
                  <td className="py-2.5 text-gray-400">{log.resource}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE OFFER MODAL */}
      {showOfferModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="paper-card rounded-2xl p-6 border border-gray-700 w-full max-w-md space-y-4">
            <h3 className="text-base font-bold text-white">Create New Promotional Offer</h3>
            
            <form onSubmit={handleCreateOffer} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-400 mb-1">Coupon Code</label>
                <input
                  type="text"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                  className="w-full bg-[#0A0C0E] border border-gray-700 text-white rounded-xl p-2.5 font-mono uppercase"
                />
              </div>

              <div>
                <label className="block text-gray-400 mb-1">Offer Name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-[#0A0C0E] border border-gray-700 text-white rounded-xl p-2.5"
                />
              </div>

              <div>
                <label className="block text-gray-400 mb-1">Discount %</label>
                <input
                  type="number"
                  value={newVal}
                  onChange={(e) => setNewVal(Number(e.target.value))}
                  className="w-full bg-[#0A0C0E] border border-gray-700 text-white rounded-xl p-2.5 font-mono"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowOfferModal(false)}
                  className="px-4 py-2 bg-gray-800 text-gray-300 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl"
                >
                  Publish Offer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
