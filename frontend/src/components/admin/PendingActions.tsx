import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Calendar, ArrowUpRight } from 'lucide-react';
import { AdminStatistics } from '../../types/admin';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';

interface PendingActionsProps {
  stats: AdminStatistics | undefined;
  onManageEventsClick: () => void;
}

/**
 * Pending actions component for quick admin actions
 */
export const PendingActions: React.FC<PendingActionsProps> = ({
  stats,
  onManageEventsClick
}) => {
  const navigate = useNavigate();

  return (
    <Card className="border-zinc-800 bg-zinc-900/50">
      <CardHeader>
        <CardTitle className="text-xl">Pending Actions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div 
          onClick={() => navigate('/admin/verify-receipts')}
          className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 p-4 transition-all hover:border-zinc-700 cursor-pointer group"
        >
          <div className="flex items-center space-x-4">
            <div className="rounded-lg bg-amber-500/10 p-2 text-amber-500 group-hover:bg-amber-500 group-hover:text-white transition-colors">
              <Clock size={20} />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-200">Unverified Receipts</p>
              <p className="text-xs text-zinc-500">{stats?.pending_receipts || 0} receipts need review</p>
            </div>
          </div>
          <ArrowUpRight size={18} className="text-zinc-600 group-hover:text-indigo-400 transition-colors" />
        </div>

        <div 
          onClick={onManageEventsClick}
          className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 p-4 transition-all hover:border-zinc-700 cursor-pointer group"
        >
          <div className="flex items-center space-x-4">
            <div className="rounded-lg bg-indigo-500/10 p-2 text-indigo-500 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
              <Calendar size={20} />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-200">Manage Events</p>
              <p className="text-xs text-zinc-500">Configure event schedule</p>
            </div>
          </div>
          <ArrowUpRight size={18} className="text-zinc-600 group-hover:text-indigo-400 transition-colors" />
        </div>
      </CardContent>
    </Card>
  );
};
