import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Tag, Sparkles, CheckCircle2 } from 'lucide-react';

export const OffersPage: React.FC = () => {
  const { token } = useAuth();
  const [offers, setOffers] = useState<any[]>([]);

  useEffect(() => {
    if (!token) return;
    fetch('/api/v1/offers', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => res.json())
      .then((data) => setOffers(data.offers || []));
  }, [token]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="border-b border-gray-800 pb-4">
        <h1 className="text-2xl font-extrabold text-white flex items-center space-x-3">
          <Tag className="w-6 h-6 text-emerald-400" />
          <span>Offers & Student Discounts</span>
        </h1>
        <p className="text-xs text-gray-400 mt-1">Active promotional vouchers for print jobs and AI Studio</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {offers.map((off) => (
          <div key={off.id} className="paper-card rounded-2xl p-6 border border-emerald-500/20 relative space-y-4">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 bg-emerald-500/10 text-emerald-400 font-mono font-bold text-xs rounded-full border border-emerald-500/20">
                ACTIVE VOUCHER
              </span>
              <span className="text-xs text-gray-400 font-mono">Min Order: ₹{off.minAmount}</span>
            </div>

            <div>
              <h3 className="text-lg font-bold text-white mb-1">{off.name}</h3>
              <p className="text-xs text-gray-300">{off.description}</p>
            </div>

            <div className="bg-[#0A0C0E] border border-gray-800 rounded-xl p-3 flex items-center justify-between">
              <div>
                <div className="text-[10px] text-gray-400 font-mono">COUPON CODE</div>
                <div className="text-base font-extrabold font-mono text-emerald-400">{off.code}</div>
              </div>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(off.code);
                  alert(`Copied ${off.code} to clipboard!`);
                }}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg shadow"
              >
                COPY CODE
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
