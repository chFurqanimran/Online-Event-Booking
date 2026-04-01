import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, User as UserIcon, LogOut, LayoutDashboard, Ticket } from 'lucide-react';
import { useAuth } from '../../hooks/user/useAuth';
import { Button } from '../ui/Button';

const Navbar: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logoutMutation } = useAuth();
  const navigate = useNavigate();

  return (
    <nav className="sticky top-0 z-40 w-full border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Logo */}
        <Link to="/" className="flex items-center space-x-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
            <Calendar className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-zinc-100">
            Event<span className="text-indigo-500">Book</span>
          </span>
        </Link>

        {/* Nav Links */}
        <div className="hidden md:flex md:items-center md:space-x-6">
          <Link to="/" className="text-sm font-medium text-zinc-400 transition-colors hover:text-zinc-100">
            Browse Events
          </Link>
          {isAuthenticated && (
            <Link to="/bookings" className="text-sm font-medium text-zinc-400 transition-colors hover:text-zinc-100">
              My Bookings
            </Link>
          )}
          {isAdmin && (
            <Link to="/admin/dashboard" className="flex items-center space-x-1 text-sm font-medium text-indigo-400 transition-colors hover:text-indigo-300">
              <LayoutDashboard size={16} />
              <span>Admin Panel</span>
            </Link>
          )}
        </div>

        {/* Auth Buttons */}
        <div className="flex items-center space-x-4">
          {isAuthenticated ? (
            <div className="flex items-center space-x-4">
              <Link to="/profile" className="flex items-center space-x-2 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1.5 transition-colors hover:border-zinc-700">
                <UserIcon size={18} className="text-zinc-400" />
                <span className="text-sm font-medium text-zinc-200">{user?.email.split('@')[0]}</span>
              </Link>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => logoutMutation.mutate()}
                className="text-zinc-400 hover:text-red-400"
              >
                <LogOut size={18} className="mr-2" />
                Logout
              </Button>
            </div>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate('/auth/login')}>
                Login
              </Button>
              <Button variant="primary" size="sm" onClick={() => navigate('/auth/register')}>
                Register
              </Button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
