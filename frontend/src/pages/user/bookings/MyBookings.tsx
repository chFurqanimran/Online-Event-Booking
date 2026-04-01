import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Ticket, Calendar, MapPin, ChevronRight, Clock, AlertCircle } from 'lucide-react';
import { useBookings } from '../../../hooks/user/useBookings';
import { Card, CardContent } from '../../../components/ui/Card';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Skeleton } from '../../../components/ui/Skeleton';
import { formatDate, formatCurrency } from '../../../lib/utils';

const MyBookings: React.FC = () => {
  const navigate = useNavigate();
  const { userBookingsQuery } = useBookings();
  const { data: bookings, isLoading, isError } = userBookingsQuery;

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'confirmed': return 'success';
      case 'pending': return 'warning';
      case 'cancelled': return 'danger';
      default: return 'default';
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold text-white">My Bookings</h1>
        <p className="text-zinc-400">View and manage your event reservations and tickets.</p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : isError ? (
        <div className="flex h-64 flex-col items-center justify-center space-y-4 rounded-xl border border-rose-500/20 bg-rose-500/5 text-center">
          <AlertCircle size={40} className="text-rose-500" />
          <p className="text-lg font-medium text-rose-200">Failed to load your bookings</p>
          <Button onClick={() => userBookingsQuery.refetch()}>Try Again</Button>
        </div>
      ) : bookings?.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center space-y-6 rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 text-center">
          <div className="rounded-full bg-zinc-800 p-4 text-zinc-500">
            <Ticket size={32} />
          </div>
          <div className="space-y-2">
            <p className="text-xl font-semibold text-zinc-200">No bookings yet</p>
            <p className="text-zinc-500">You haven't made any event reservations yet.</p>
          </div>
          <Button onClick={() => navigate('/')}>Discover Events</Button>
        </div>
      ) : (
        <div className="grid gap-4">
          {bookings?.map((booking) => (
            <Card 
              key={booking.id} 
              className="group cursor-pointer hover:border-indigo-500/50 transition-all overflow-hidden"
              onClick={() => navigate(`/bookings/${booking.id}`)}
            >
              <CardContent className="p-0">
                <div className="flex flex-col sm:flex-row">
                  {/* Event Thumbnail */}
                  <div className="h-32 w-full sm:w-48 flex-shrink-0 bg-zinc-800">
                    <img 
                      src={`https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&q=80&w=400&h=300`}
                      alt={booking.event.name}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  {/* Info */}
                  <div className="flex flex-grow flex-col justify-between p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <h3 className="text-xl font-bold text-white group-hover:text-indigo-400 transition-colors">
                            {booking.event.name}
                          </h3>
                          <Badge variant={getStatusVariant(booking.status)}>
                            {booking.status}
                          </Badge>
                        </div>
                        <div className="flex items-center space-x-4 text-sm text-zinc-400">
                          <div className="flex items-center space-x-1">
                            <Calendar size={14} className="text-indigo-500" />
                            <span>{formatDate(booking.event.date)}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <MapPin size={14} className="text-indigo-500" />
                            <span>{booking.event.venue}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end space-y-1">
                        <span className="text-lg font-bold text-white">{formatCurrency(booking.total_price)}</span>
                        <span className="text-xs text-zinc-500">{booking.num_tickets} {booking.num_tickets === 1 ? 'Ticket' : 'Tickets'}</span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-zinc-800 pt-4">
                      <div className="flex items-center space-x-2 text-xs text-zinc-500">
                        <Clock size={12} />
                        <span>Booked on {formatDate(booking.booking_date)}</span>
                      </div>
                      <div className="flex items-center text-sm font-medium text-indigo-400 group-hover:text-indigo-300">
                        View Details <ChevronRight size={16} className="ml-1" />
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyBookings;
