import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import api from '../../lib/api/api.ts';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Toast } from '../../components/ui/Toast';

const VerifyEmail: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialEmail = searchParams.get('email') || '';
  const initialToken = searchParams.get('token') || '';
  const [email] = useState(initialEmail);
  const [token, setToken] = useState(
    initialToken || (initialEmail ? sessionStorage.getItem(`signup_otp_token:${initialEmail}`) || '' : '')
  );
  const [otp, setOtp] = useState('');
  const [timeLeft, setTimeLeft] = useState(100);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  useEffect(() => {
    if (!email) {
      setToast({ message: 'Missing email', type: 'error' });
    } else if (!token) {
      setToast({ message: 'Missing verification token', type: 'error' });
    }
  }, [email, token]);

  useEffect(() => {
    if (timeLeft <= 0) return;
    const id = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(id);
  }, [timeLeft]);

  const formattedTime = useMemo(() => {
    const m = Math.floor(timeLeft / 60).toString().padStart(2, '0');
    const s = Math.max(0, timeLeft % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }, [timeLeft]);

  const canVerify = email && token && otp.length === 6;

  const handleVerify = async () => {
    if (!canVerify) {
      setToast({ message: 'Please enter the 6-digit OTP', type: 'error' });
      return;
    }
    setIsVerifying(true);
    try {
      await api.post('/auth/verify-signup-otp', { email, otp, token });
      setToast({ message: 'Email verified successfully', type: 'success' });
      setTimeout(() => navigate('/auth/login'), 1200);
    } catch (err: any) {
      const msg = err?.response?.data?.detail || err?.message || 'OTP verification failed';
      setToast({ message: msg, type: 'error' });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      setToast({ message: 'Missing email', type: 'error' });
      return;
    }
    setIsResending(true);
    try {
      const { data } = await api.post('/auth/register', { email, password: 'Tmp#Resend1234' });
      const newToken = data?.token || '';
      const expiresIn = data?.expires_in || 100;
      if (newToken) {
        setToken(newToken);
        sessionStorage.setItem(`signup_otp_token:${email}`, newToken);
      }
      setOtp('');
      setTimeLeft(expiresIn);
      setToast({ message: 'A new OTP has been sent to your email', type: 'info' });
    } catch (err: any) {
      const msg = err?.response?.data?.detail || err?.message || 'Failed to resend OTP';
      setToast({ message: msg, type: 'error' });
    } finally {
      setIsResending(false);
    }
  };

  const disabledResend = timeLeft > 0 || isResending;

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-12">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold tracking-tight text-white">Verify Your Email</CardTitle>
          <p className="mt-2 text-sm text-zinc-400">Enter the 6-digit code sent to your email</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <Input label="Email" type="email" value={email} readOnly disabled className="pl-3" />
          <div className="space-y-2">
            <Input
              label="One-Time Password (OTP)"
              type="text"
              placeholder="Enter 6-digit code"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="pl-3 tracking-[0.3em] text-center font-mono text-lg"
            />
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-400">Code expires in</span>
              <span className={`font-semibold ${timeLeft > 0 ? 'text-indigo-400' : 'text-rose-400'}`}>{formattedTime}</span>
            </div>
          </div>
          <Button className="w-full" onClick={handleVerify} isLoading={isVerifying} disabled={!canVerify || isVerifying}>
            Verify OTP
          </Button>
        </CardContent>
        <CardFooter className="flex flex-col space-y-2 text-center">
          <Button variant="outline" className="w-full" onClick={handleResend} isLoading={isResending} disabled={disabledResend}>
            Resend OTP
          </Button>
          <Link to="/" className="text-sm font-medium text-zinc-500 hover:text-zinc-300 transition-colors">Back to Home</Link>
        </CardFooter>
      </Card>
      {toast && <div className="fixed bottom-6 left-1/2 -translate-x-1/2"><Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} /></div>}
    </div>
  );
};

export default VerifyEmail;
