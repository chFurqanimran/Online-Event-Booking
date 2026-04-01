import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Key, Lock, Eye, EyeOff, CheckCircle, Mail } from 'lucide-react';
import { useAuth } from '../../hooks/user/useAuth';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '../../components/ui/Card';
import { Toast } from '../../components/ui/Toast';
import api from '../../lib/api/api.ts';

const resetPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
  otp: z.string().min(6, 'OTP must be 6 characters').max(6, 'OTP must be 6 characters').regex(/^[a-zA-Z0-9]{6}$/, 'OTP must contain only letters and numbers'),
  new_password: z.string().min(8, 'Password must be at least 8 characters'),
  confirm_password: z.string().min(8, 'Password must be at least 8 characters'),
}).refine((data) => data.new_password === data.confirm_password, {
  message: "Passwords don't match",
  path: ["confirm_password"],
});

type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

const ResetPassword: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [passwordReset, setPasswordReset] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const watchedEmail = watch('email');
  const watchedOtp = watch('otp');

  // Set email from URL query parameter on component mount
  useEffect(() => {
    const emailFromUrl = searchParams.get('email');
    if (emailFromUrl) {
      setValue('email', emailFromUrl);
    }
  }, [searchParams, setValue]);

  // Auto-format OTP to 6 characters and convert to uppercase
  const handleOtpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();
    setValue('otp', value);
  };

  const onSubmit = async (data: ResetPasswordFormValues) => {
    setIsLoading(true);
    try {
      await api.post('/auth/reset-password', {
        email: data.email,
        otp: data.otp,
        new_password: data.new_password,
        confirm_password: data.confirm_password,
      });
      
      setPasswordReset(true);
      setToast({ 
        message: 'Password reset successfully! Redirecting to login...', 
        type: 'success' 
      });
      
      // Redirect to login page after 2 seconds
      setTimeout(() => {
        navigate('/auth/login');
      }, 2000);
      
    } catch (err: any) {
      setToast({ 
        message: err.response?.data?.detail || 'Failed to reset password. Please check your OTP and try again.', 
        type: 'error' 
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (passwordReset) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-12">
        <Card className="w-full max-w-md shadow-2xl">
          <CardContent className="text-center py-12">
            <div className="flex justify-center mb-6">
              <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-green-500" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Password Reset Successful!</h2>
            <p className="text-zinc-400 mb-6">
              Your password has been reset successfully. You can now login with your new password.
            </p>
            <div className="text-sm text-zinc-500">
              Redirecting to login page...
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-12">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold tracking-tight text-white">
            Reset Password
          </CardTitle>
          <p className="mt-2 text-sm text-zinc-400">
            Enter the OTP and your new password
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Email (Read-only) */}
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2">
                Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-500" />
                <input
                  type="email"
                  value={watchedEmail}
                  readOnly
                  className="w-full pl-10 pr-3 py-2 bg-zinc-800 border border-zinc-700 rounded-md text-zinc-300 cursor-not-allowed"
                  placeholder="your-email@example.com"
                />
              </div>
            </div>

            {/* OTP Input */}
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2">
                OTP Code
              </label>
              <div className="relative">
                <Key className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-500" />
                <input
                  type="text"
                  {...register('otp')}
                  onChange={handleOtpChange}
                  value={watchedOtp}
                  maxLength={6}
                  className="w-full pl-10 pr-3 py-2 bg-zinc-800 border border-zinc-700 rounded-md text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent uppercase tracking-widest"
                  placeholder="ABC123"
                  style={{ letterSpacing: '0.1em' }}
                />
              </div>
              {errors.otp && (
                <p className="mt-1 text-sm text-red-400">{errors.otp.message}</p>
              )}
              <p className="mt-1 text-xs text-zinc-500">
                Enter the 6-character code sent to your email (letters & numbers)
              </p>
            </div>

            {/* New Password */}
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2">
                New Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...register('new_password')}
                  className="w-full pl-10 pr-10 py-2 bg-zinc-800 border border-zinc-700 rounded-md text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Enter new password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.new_password && (
                <p className="mt-1 text-sm text-red-400">{errors.new_password.message}</p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-zinc-500" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  {...register('confirm_password')}
                  className="w-full pl-10 pr-10 py-2 bg-zinc-800 border border-zinc-700 rounded-md text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Confirm new password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.confirm_password && (
                <p className="mt-1 text-sm text-red-400">{errors.confirm_password.message}</p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full"
              isLoading={isLoading}
            >
              <Key className="mr-2 h-4 w-4" />
              Reset Password
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col space-y-4 text-center">
          <Link
            to="/auth/forgot-password"
            className="text-sm font-medium text-zinc-500 hover:text-indigo-400 transition-colors"
          >
            Request new OTP
          </Link>
          <Link
            to="/auth/login"
            className="flex items-center justify-center text-sm font-medium text-zinc-500 hover:text-indigo-400 transition-colors"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to login
          </Link>
        </CardFooter>
      </Card>

      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}
    </div>
  );
};

export default ResetPassword;
