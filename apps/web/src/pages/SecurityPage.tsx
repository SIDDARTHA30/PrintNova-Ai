import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { User as UserIcon, Monitor, LogOut, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

export const SecurityPage: React.FC = () => {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }

    fetch('/api/v1/auth/sessions', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((data) => {
        setSessions(data.sessions || []);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setIsLoading(false);
      });
  }, [token]);

  const handleLogoutAll = async () => {
    if (!token) return;
    try {
      await fetch('/api/v1/auth/logout-all', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      logout();
      navigate('/login');
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-200 dark:border-blue-800/60">
              <UserIcon className="w-5 h-5" />
            </div>
            <span>User Account & Security Dashboard</span>
          </h1>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
            Active JWT Device Sessions • RBAC Security Controls • Zero-Retention Deletion Audit
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* User Profile Card */}
        <Card className="p-6 space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-blue-600 text-white font-black text-xl flex items-center justify-center mx-auto shadow-md shadow-blue-500/20">
            {user?.name ? user.name[0].toUpperCase() : 'U'}
          </div>

          <div className="text-center">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{user?.name || 'User Profile'}</h3>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">+91 {user?.phone}</p>
            <div className="mt-2">
              <Badge variant="info">Role: {user?.role || 'USER'}</Badge>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <Button
              variant="danger"
              className="w-full"
              icon={<LogOut className="w-4 h-4" />}
              onClick={handleLogoutAll}
            >
              LOGOUT ALL DEVICES
            </Button>
          </div>
        </Card>

        {/* Sessions List */}
        <div className="md:col-span-2 space-y-4">
          <h3 className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Active JWT Device Sessions ({sessions.length})
          </h3>

          <div className="space-y-3">
            {isLoading ? (
              <Card className="p-8 text-center text-xs text-slate-400">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
                <span>Loading active sessions...</span>
              </Card>
            ) : sessions.length > 0 ? (
              sessions.map((sess) => (
                <Card key={sess.id} className="p-4 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-3">
                    <Monitor className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{sess.userAgent}</div>
                      <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        IP: {sess.ipAddress} • Connected {new Date(sess.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  <Badge variant="success">Active</Badge>
                </Card>
              ))
            ) : (
              <Card className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                Current active session connected.
              </Card>
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
