import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Send, CheckCircle } from 'lucide-react';
import { useAuth } from '../../hooks/user/useAuth';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '../../components/ui/Card';
import { Toast } from '../../components/ui/Toast';
import api from '../../lib/api/api.ts';

const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;

const ForgotPassword: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [email, setEmail] = useState('');
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordFormValues) => {
    setIsLoading(true);
    try {
      await api.post('/auth/forgot-password', data);
      setEmail(data.email);
      setOtpSent(true);
      setToast({ 
        message: 'OTP sent to your email! Check your inbox (including spam folder).', 
        type: 'success' 
      });
      
      // Redirect to reset password page after 2 seconds
      setTimeout(() => {
        navigate(`/auth/reset-password?email=${encodeURIComponent(data.email)}`);
      }, 2000);
      
    } catch (err: any) {
      setToast({ 
        message: err.response?.data?.detail || 'Failed to send OTP. Please try again.', 
        type: 'error' 
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-12">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold tracking-tight text-white">
            Forgot Password
          </CardTitle>
          <p className="mt-2 text-sm text-zinc-400">
            Enter your email to receive a password reset OTP
          </p>
        </CardHeader>
        <CardContent>
          {!otpSent ? (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-4">
                <Input
                  label="Email"
                  type="email"
                  placeholder="you@example.com"
                  error={errors.email?.message}
                  {...register('email')}
                  className="pl-3"
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                isLoading={isLoading}
              >
                <Send className="mr-2 h-4 w-4" />
                Send OTP
              </Button>
            </form>
          ) : (
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-8 w-8 text-green-500" />
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">OTP Sent Successfully!</h3>
                <p className="text-sm text-zinc-400 mb-1">
                  We've sent a 6-digit OTP to:
                </p>
                <p className="text-sm font-medium text-indigo-400">
                  {email}
                </p>
              </div>
              <div className="text-xs text-zinc-500">
                <p>• Check your inbox (including spam folder)</p>
                <p>• OTP expires in 60 seconds</p>
                <p>• Redirecting to reset page...</p>
              </div>
            </div>
          )}
        </CardContent>
        <CardFooter className="flex flex-col space-y-4 text-center">
          {!otpSent && (
            <Link
              to="/auth/login"
              className="flex items-center justify-center text-sm font-medium text-zinc-500 hover:text-indigo-400 transition-colors"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to login
            </Link>
          )}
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

export default ForgotPassword;
