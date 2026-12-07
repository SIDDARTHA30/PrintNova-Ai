import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Phone, Lock, ShieldCheck, AlertCircle } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [phone, setPhone] = useState<string>('');
  const [otp, setOtp] = useState<string>('');
  const [step, setStep] = useState<'PHONE' | 'OTP'>('PHONE');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const handleSendOtp = async () => {
    if (!phone || phone.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/v1/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to send OTP');
      } else {
        setNotice(data.demoNotice || 'OTP dispatched to registered mobile number.');
        setStep('OTP');
      }
    } catch (err) {
      console.error(err);
      setError('Network error sending OTP');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp) {
      setError('Please enter OTP.');
      return;
    }
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/v1/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'OTP verification failed');
      } else {
        login(data.accessToken, data.user);
        navigate('/print');
      }
    } catch (err) {
      console.error(err);
      setError('Network error verifying OTP');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <Card className="p-8 space-y-6">
        
        {/* Header Logo */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center mx-auto shadow-md shadow-blue-500/20">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white">Secure OTP Login</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">PrintNova AI Network Access & Terminal Session Pairing</p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-mono">
            {notice}
          </div>
        )}

        {step === 'PHONE' ? (
          <div className="space-y-4">
            <Input
              label="Mobile Number"
              type="text"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter 10-digit mobile number"
              icon={<Phone className="w-4 h-4" />}
            />

            <Button
              className="w-full py-3"
              isLoading={isLoading}
              icon={<Phone className="w-4 h-4" />}
              onClick={handleSendOtp}
            >
              SEND OTP CODE
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <Input
              label="Enter 6-Digit OTP"
              type="text"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Enter OTP"
              className="text-center font-mono tracking-widest text-base"
            />

            <Button
              className="w-full py-3"
              variant="primary"
              isLoading={isLoading}
              icon={<ShieldCheck className="w-4 h-4" />}
              onClick={handleVerifyOtp}
            >
              VERIFY OTP & LOGIN
            </Button>

            <button
              type="button"
              onClick={() => setStep('PHONE')}
              className="w-full text-center text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white"
            >
              Change Mobile Number
            </button>
          </div>
        )}

      </Card>
    </div>
  );
};
