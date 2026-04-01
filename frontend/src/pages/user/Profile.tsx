import React, { useState } from 'react';
import { useAuth } from '../../hooks/user/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { User, Mail, Shield, Calendar, Loader2, CheckCircle } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { formatDate } from '../../lib/utils';
import { Toast } from '../../components/ui/Toast';

const Profile: React.FC = () => {
  const { user } = useAuth();
  const [isEditing, setIsModalOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold text-white">Account Settings</h1>
        <p className="text-zinc-400">Manage your profile and account preferences.</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Sidebar Info */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="border-zinc-800 bg-zinc-900 text-center p-8">
            <div className="mx-auto w-24 h-24 rounded-full bg-indigo-600 flex items-center justify-center text-3xl font-bold text-white mb-4">
              {user.email.charAt(0).toUpperCase()}
            </div>
            <h2 className="text-xl font-bold text-white">{user.email.split('@')[0]}</h2>
            <p className="text-sm text-zinc-500 mb-4">{user.email}</p>
            <Badge variant={user.verified ? "success" : "warning"} className="mb-6">
              {user.verified ? "Verified Account" : "Unverified"}
            </Badge>
            <div className="pt-6 border-t border-zinc-800 space-y-3">
              <div className="flex items-center text-xs text-zinc-500 justify-center">
                <Calendar size={12} className="mr-2" /> Joined {formatDate(user.created_at)}
              </div>
              <div className="flex items-center text-xs text-zinc-500 justify-center">
                <Shield size={12} className="mr-2" /> Role: {user.role.toUpperCase()}
              </div>
            </div>
          </Card>
        </div>

        {/* Form Area */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-zinc-800 bg-zinc-900/50">
            <CardHeader>
              <CardTitle className="text-xl">Profile Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-zinc-500">Email Address</label>
                  <div className="flex items-center space-x-2 text-zinc-200 bg-zinc-950 p-3 rounded-lg border border-zinc-800">
                    <Mail size={16} className="text-zinc-500" />
                    <span>{user.email}</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-zinc-500">Account ID</label>
                  <div className="flex items-center space-x-2 text-zinc-400 bg-zinc-950/50 p-3 rounded-lg border border-zinc-800/50">
                    <span className="font-mono text-xs">#{user.id}</span>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-zinc-800">
                <h3 className="text-lg font-semibold text-white mb-4">Security</h3>
                <div className="space-y-4">
                  <p className="text-sm text-zinc-400">
                    Keep your account secure by using a strong password.
                  </p>
                  <Button variant="outline">Change Password</Button>
                </div>
              </div>

              {!user.verified && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-4 flex items-start space-x-3">
                  <Loader2 className="text-amber-500 flex-shrink-0 mt-0.5" size={18} />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-amber-200">Email not verified</p>
                    <p className="text-xs text-amber-500/80">
                      Please check your inbox for the verification link to unlock all features.
                    </p>
                    <Button variant="ghost" size="sm" className="h-auto p-0 text-amber-400 hover:text-amber-300">
                      Resend verification email
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-zinc-800 bg-rose-500/5 border-dashed">
            <CardHeader>
              <CardTitle className="text-xl text-rose-200">Danger Zone</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-zinc-500 mb-4">
                Once you delete your account, there is no going back. Please be certain.
              </p>
              <Button variant="ghost" className="text-rose-500 hover:bg-rose-500/10">
                Delete Account
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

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

export default Profile;
