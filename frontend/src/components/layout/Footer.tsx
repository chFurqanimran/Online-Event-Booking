import React from 'react';
import { Calendar, Share2, Globe, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';

const Footer: React.FC = () => {
  return (
    <footer className="w-full border-t border-zinc-800 bg-zinc-950 px-4 py-12">
      <div className="container mx-auto grid gap-12 sm:grid-cols-2 lg:grid-cols-4">
        {/* Logo & About */}
        <div className="flex flex-col space-y-4">
          <Link to="/" className="flex items-center space-x-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600">
              <Calendar className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-zinc-100">
              Event<span className="text-indigo-500">Book</span>
            </span>
          </Link>
          <p className="max-w-xs text-sm leading-relaxed text-zinc-400">
            A modern, high-concurrency event booking system built with FastAPI and React. 
            Book your next event with ease.
          </p>
        </div>

        {/* Quick Links */}
        <div className="flex flex-col space-y-4">
          <h4 className="text-sm font-semibold uppercase tracking-wider text-zinc-100">Quick Links</h4>
          <nav className="flex flex-col space-y-2 text-sm text-zinc-400">
            <Link to="/" className="transition-colors hover:text-indigo-400">Explore Events</Link>
            <Link to="/bookings" className="transition-colors hover:text-indigo-400">My Bookings</Link>
            <Link to="/profile" className="transition-colors hover:text-indigo-400">Account Profile</Link>
          </nav>
        </div>

        {/* Categories */}
        <div className="flex flex-col space-y-4">
          <h4 className="text-sm font-semibold uppercase tracking-wider text-zinc-100">Categories</h4>
          <nav className="flex flex-col space-y-2 text-sm text-zinc-400">
            <span className="cursor-pointer transition-colors hover:text-indigo-400">Tech & Networking</span>
            <span className="cursor-pointer transition-colors hover:text-indigo-400">Music & Art</span>
            <span className="cursor-pointer transition-colors hover:text-indigo-400">Business & Growth</span>
            <span className="cursor-pointer transition-colors hover:text-indigo-400">Education & Workshops</span>
          </nav>
        </div>

        {/* Connect */}
        <div className="flex flex-col space-y-4">
          <h4 className="text-sm font-semibold uppercase tracking-wider text-zinc-100">Connect</h4>
          <div className="flex space-x-4">
            <span className="rounded-full bg-zinc-900 p-2 text-zinc-400 transition-colors hover:bg-indigo-600 hover:text-white">
              <Share2 size={18} />
            </span>
            <span className="rounded-full bg-zinc-900 p-2 text-zinc-400 transition-colors hover:bg-indigo-600 hover:text-white">
              <Globe size={18} />
            </span>
            <span className="rounded-full bg-zinc-900 p-2 text-zinc-400 transition-colors hover:bg-indigo-600 hover:text-white">
              <Mail size={18} />
            </span>
          </div>
          <p className="text-xs text-zinc-500">© 2026 EventBook System. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
