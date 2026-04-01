import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, Lock, LogIn, AlertCircle, UserPlus } from 'lucide-react';
import { useAuth } from '../../hooks/user/useAuth';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '../../components/ui/Card';
import { Toast } from '../../components/ui/Toast';

const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string().min(8, 'Confirm password must be at least 8 characters'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

type RegisterFormValues = z.infer<typeof registerSchema>;

const Register: React.FC = () => {
  const { registerMutation } = useAuth();
  const navigate = useNavigate();
  const [errorToast, setErrorToast] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = (data: RegisterFormValues) => {
    registerMutation.mutate(data, {
      onError: (err: any) => {
        setErrorToast(err.response?.data?.detail || 'Registration failed');
      },
    });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-12">
      <Card className="w-full max-w-md shadow-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold tracking-tight text-white">
            Create Account
          </CardTitle>
          <p className="mt-2 text-sm text-zinc-400">
            Join us today and book your favorite events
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
              />
              <Input
                label="Password"
                type="password"
                placeholder="••••••••"
                error={errors.password?.message}
                {...register('password')}
              />
              <Input
                label="Confirm Password"
                type="password"
                placeholder="••••••••"
                error={errors.confirmPassword?.message}
                {...register('confirmPassword')}
              />
            </div>

            <Button
              type="submit"
              className="w-full"
              isLoading={registerMutation.isPending}
            >
              <UserPlus className="mr-2 h-4 w-4" />
              Sign Up
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col space-y-4 text-center">
          <p className="text-sm text-zinc-400">
            Already have an account?{' '}
            <Link
              to="/auth/login"
              className="font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
            >
              Log in now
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

export default Register;
