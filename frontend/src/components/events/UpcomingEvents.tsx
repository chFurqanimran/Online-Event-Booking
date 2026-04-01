import React from 'react';
import { ArrowUpRight, Eye } from 'lucide-react';
import { AdminStatistics } from '../../types/lib';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { formatDate } from '../../lib/utils';
import { Skeleton } from '../ui/Skeleton';
import { Badge } from '../ui/Badge';
import { Event } from '../../lib/types';

interface UpcomingEventsProps {
  stats: AdminStatistics | undefined;
  isLoading: boolean;
  onViewAllClick: () => void;
  onViewEvent?: (event: Event) => void;
}

/**
 * Upcoming events list component
 */
export const UpcomingEvents: React.FC<UpcomingEventsProps> = ({
  stats,
  isLoading,
  onViewAllClick,
  onViewEvent
}) => {
  return (
    <Card className="border-zinc-800 bg-zinc-900/50">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-xl">Upcoming Events</CardTitle>
        <button 
          onClick={onViewAllClick}
          className="text-xs font-medium text-indigo-400 hover:text-indigo-300 transition-colors"
        >
          View All
        </button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
          </div>
        ) : stats?.upcoming_events.length === 0 ? (
          <div className="flex h-32 flex-col items-center justify-center text-center">
            <p className="text-sm text-zinc-500 italic">No upcoming events found.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {stats?.upcoming_events.map((event) => (
              <div 
                key={event.id}
                className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950 p-4"
              >
                <div className="flex items-center space-x-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 text-indigo-500 font-bold text-xs">
                    {new Date(event.date).getDate()}
                    <br/>
                    {new Date(event.date).toLocaleString('default', { month: 'short' })}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">{event.name}</p>
                    <p className="text-xs text-zinc-500">{event.venue}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="text-right">
                    <Badge variant="outline" className="mb-1">
                      {event.available_seats} / {event.total_seats} Left
                    </Badge>
                    <p className="text-xs text-zinc-500">{formatDate(event.date)}</p>
                  </div>
                  {onViewEvent && (
                    <button
                      onClick={() => onViewEvent(event)}
                      className="p-2 border border-zinc-700 rounded hover:bg-zinc-800 transition-colors"
                      title="View Event"
                    >
                      <Eye size={14} className="text-indigo-400" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
