import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { History, FileText, ShieldCheck, Search, Filter, RefreshCw } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';

export const HistoryPage: React.FC = () => {
  const { token } = useAuth();
  const [jobs, setJobs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }

    fetch('/api/v1/history', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setJobs(data.jobs || []);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setIsLoading(false);
      });
  }, [token]);

  const filteredJobs = jobs.filter((job) => {
    const matchesSearch =
      job.jobCode?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.pickupPin?.includes(searchQuery);
    const matchesStatus = statusFilter === 'ALL' || job.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200 dark:border-blue-800/60">
              <History className="w-5 h-5" />
            </div>
            <span>Print Job History & Retention Audit</span>
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
            Real-time Print Authorization Tracking • Zero-Retention Binary Purging Log
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="w-full sm:w-80">
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Job Code or PIN..."
            icon={<Search className="w-4 h-4 text-slate-400" />}
          />
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs font-bold rounded-xl px-3 py-2.5 focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="PRINT_AUTHORIZED">PRINT_AUTHORIZED</option>
            <option value="PAID">PAID</option>
            <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
          </select>
        </div>
      </div>

      {/* Jobs Table/Cards */}
      <div className="space-y-4">
        {isLoading ? (
          <Card className="p-12 text-center text-xs text-slate-500 dark:text-slate-400">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-600" />
            <span>Loading job audit history...</span>
          </Card>
        ) : filteredJobs.length > 0 ? (
          filteredJobs.map((job) => (
            <Card key={job.id} className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center font-mono font-bold text-xs border border-blue-200 dark:border-blue-800">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-mono font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                      <span>{job.jobCode}</span>
                      <span className="text-[10px] text-slate-400">({new Date(job.createdAt).toLocaleString()})</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Pickup PIN: <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{job.pickupPin}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3 text-xs">
                  <Badge variant={job.status === 'COMPLETED' ? 'success' : job.status === 'PRINT_AUTHORIZED' ? 'info' : 'warning'}>
                    {job.status}
                  </Badge>

                  <span className="font-mono font-black text-slate-900 dark:text-white text-sm">₹{job.finalAmount}</span>
                </div>
              </div>

              {/* Retention Log Footer */}
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-1">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  <span>Zero-Retention Audit: Document binary unlinked post-pickup</span>
                </div>

                {job.isDeletedContent && (
                  <Badge variant="danger">PURGED (HTTP 410 GONE)</Badge>
                )}
              </div>
            </Card>
          ))
        ) : (
          <Card className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">No Print Jobs Found</div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Complete your first print order in the Print Hub to see history records.</p>
          </Card>
        )}
      </div>

    </div>
  );
};
