import React from 'react';
import { Edit2, Trash2, Plus, Eye, Loader2 } from 'lucide-react';
import { Event, EventStatus } from '../../lib/types';
import { EventListResponse } from '../../types/admin';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Skeleton } from '../ui/Skeleton';
import { Badge } from '../ui/Badge';

interface EventsTableProps {
  eventsData: EventListResponse | undefined;
  isLoading: boolean;
  currentPage: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onEditEvent: (event: Event) => void;
  onDeleteEvent: (event: Event) => void;
  onCreateEvent: () => void;
  onViewEvent: (event: Event) => void;
}

/**
 * Events table component with pagination and actions
 */
export const EventsTable: React.FC<EventsTableProps> = ({
  eventsData,
  isLoading,
  currentPage,
  pageSize,
  onPageChange,
  onEditEvent,
  onDeleteEvent,
  onCreateEvent,
  onViewEvent
}) => {
  const getStatusBadge = (status: EventStatus) => {
    const variants: Record<EventStatus, { label: string; variant: 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'danger' | 'info' }> = {
      upcoming: { label: 'Upcoming', variant: 'secondary' },
      live: { label: 'Live', variant: 'success' },
      cancelled: { label: 'Cancelled', variant: 'danger' },
      ended: { label: 'Ended', variant: 'outline' },
      draft: { label: 'Draft', variant: 'info' },
    };
    const config = variants[status];
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <Card className="border-zinc-800 bg-zinc-900/50">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-xl">Manage Events</CardTitle>
        <button
          onClick={onCreateEvent}
          className="flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
        >
          <Plus size={16} className="mr-2" />
          Create New Event
        </button>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-800">
                  <th className="text-left p-3 font-medium text-zinc-400">Name</th>
                  <th className="text-left p-3 font-medium text-zinc-400">Date</th>
                  <th className="text-left p-3 font-medium text-zinc-400">Venue</th>
                  <th className="text-left p-3 font-medium text-zinc-400">Seats</th>
                  <th className="text-left p-3 font-medium text-zinc-400">Price</th>
                  <th className="text-left p-3 font-medium text-zinc-400">Status</th>
                  <th className="text-left p-3 font-medium text-zinc-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {eventsData?.events?.map((event: Event) => (
                  <tr key={event.id} className="border-b border-zinc-800/50">
                    <td className="p-3">
                      <div>
                        <p className="font-medium text-white">{event.name}</p>
                        <p className="text-xs text-zinc-500">{event.category}</p>
                      </div>
                    </td>
                    <td className="p-3 text-zinc-300">{formatDate(event.date)}</td>
                    <td className="p-3 text-zinc-300">{event.venue}</td>
                    <td className="p-3">
                      <div>
                        <p className="text-zinc-300">{event.available_seats}/{event.total_seats}</p>
                        <div className="w-20 h-1 bg-zinc-700 rounded-full mt-1">
                          <div 
                            className="h-full bg-indigo-500 rounded-full"
                            style={{ width: `${((event.total_seats - event.available_seats) / event.total_seats) * 100}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-zinc-300">{formatCurrency(event.price)}</td>
                    <td className="p-3">{getStatusBadge(event.status)}</td>
                    <td className="p-3">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => onViewEvent(event)}
                          className="p-1 border border-zinc-700 rounded hover:bg-zinc-800 transition-colors"
                          title="View Event"
                        >
                          <Eye size={14} className="text-indigo-400" />
                        </button>
                        <button
                          onClick={() => onEditEvent(event)}
                          className="p-1 border border-zinc-700 rounded hover:bg-zinc-800 transition-colors"
                          title="Edit"
                        >
                          <Edit2 size={14} className="text-zinc-400" />
                        </button>
                        <button
                          onClick={() => onDeleteEvent(event)}
                          className="p-1 border border-zinc-700 rounded hover:bg-zinc-800 transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={14} className="text-rose-400" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {eventsData?.total_count && eventsData.total_count > pageSize && (
              <div className="flex justify-between items-center mt-4">
                <p className="text-sm text-zinc-500">
                  Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, eventsData.total_count)} of {eventsData.total_count} events
                </p>
                <div className="flex space-x-2">
                  <button
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="px-3 py-1 border border-zinc-700 rounded hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage * pageSize >= (eventsData.total_count || 0)}
                    className="px-3 py-1 border border-zinc-700 rounded hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
