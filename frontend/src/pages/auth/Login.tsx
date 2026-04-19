import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, LogIn, AlertCircle } from 'lucide-react';
import { useAuth } from '../../hooks/user/useAuth';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '../../components/ui/Card';
import { Toast } from '../../components/ui/Toast';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const Login: React.FC = () => {
  const { loginMutation } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [errorToast, setErrorToast] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormValues) => {
    try {
      await loginMutation.mutateAsync(data);
    } catch (err: any) {
      const status = err?.response?.status;
      const detail: string = err?.response?.data?.detail || err?.message || '';
      const isAuthError = status === 401 || /invalid|wrong/i.test(detail);
      if (isAuthError) {
        setErrorToast('Invalid email or password');
      } else {
        setErrorToast('Login failed. Please try again.');
      }
      // Do not redirect on auth errors. Stay on the login page.
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-12">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold tracking-tight text-white">
            Welcome Back
          </CardTitle>
          <p className="mt-2 text-sm text-zinc-400">
            Sign in to your account to book your next event
          </p>
        </CardHeader>
        <CardContent>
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
              <Input
                label="Password"
                type="password"
                placeholder="••••••••"
                error={errors.password?.message}
                {...register('password')}
                className="pl-3"
              />
            </div>

            <div className="flex items-center justify-end text-sm">
              <Link
                to="/auth/forgot-password"
                className="font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              className="w-full"
              isLoading={loginMutation.isPending}
            >
              <LogIn className="mr-2 h-4 w-4" />
              Sign In
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col space-y-4 text-center">
          <p className="text-sm text-zinc-400">
            Don't have an account?{' '}
            <Link
              to="/auth/register"
              className="font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              Sign up now
            </Link>
          </p>
          <Link to="/" className="text-sm font-medium text-zinc-500 hover:text-zinc-300 transition-colors">
            Back to Home
          </Link>
        </CardFooter>
      </Card>

      {errorToast && (
        <Toast 
          message={errorToast} 
          type="error" 
          onClose={() => setErrorToast(null)} 
        />
      )}
    </div>
  );
};

export default Login;
