import React from 'react';
import { Users, Calendar, Ticket, TrendingUp } from 'lucide-react';
import { AdminStatistics } from '../../types/admin';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { formatCurrency } from '../../lib/utils';
import { Skeleton } from '../ui/Skeleton';

interface DashboardStatsProps {
  stats: AdminStatistics | undefined;
  isLoading: boolean;
}

/**
 * Dashboard statistics cards component
 */
export const DashboardStats: React.FC<DashboardStatsProps> = ({ stats, isLoading }) => {
  const statCards = [
    {
      title: 'Total Users',
      value: stats?.total_users || 0,
      icon: <Users className="text-blue-500" size={24} />,
      description: 'Registered accounts',
    },
    {
      title: 'Total Events',
      value: stats?.total_events || 0,
      icon: <Calendar className="text-indigo-500" size={24} />,
      description: 'Active and past events',
    },
    {
      title: 'Total Bookings',
      value: stats?.total_bookings || 0,
      icon: <Ticket className="text-emerald-500" size={24} />,
      description: 'Total tickets reserved',
    },
    {
      title: 'Total Revenue',
      value: formatCurrency(stats?.total_revenue || 0),
      icon: <TrendingUp className="text-amber-500" size={24} />,
      description: 'From confirmed bookings',
    },
  ];

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {isLoading ? (
        [...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 w-full" />)
      ) : (
        statCards.map((stat, i) => (
          <Card key={i} className="border-zinc-800 bg-zinc-900 shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-zinc-400 uppercase tracking-wider">
                {stat.title}
              </CardTitle>
              {stat.icon}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{stat.value}</div>
              <p className="text-xs text-zinc-500 mt-1">{stat.description}</p>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
};
