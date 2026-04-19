import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  ArrowLeft, Calendar, MapPin, Ticket as TicketIcon, 
  Clock, Download, ExternalLink, AlertCircle, 
  CheckCircle2, Printer, Share2, ShieldCheck
} from 'lucide-react';
import { useBookings } from '../../../hooks/user/useBookings';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../../components/ui/Card';
import { Skeleton } from '../../../components/ui/Skeleton';
import { formatDate, formatCurrency, formatDateTime } from '../../../lib/utils';


const BookingDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { bookingDetailQuery } = useBookings();
  const { data: booking, isLoading, isError } = bookingDetailQuery(id || '');

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'confirmed': return 'success';
      case 'pending': return 'warning';
      case 'cancelled': return 'danger';
      case 'expired': return 'warning';
      case 'reserved': return 'secondary';
      default: return 'default';
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-8 py-8">
        <Skeleton className="h-10 w-32" />
        <div className="grid gap-8 md:grid-cols-3">
          <Skeleton className="md:col-span-2 h-[400px]" />
          <Skeleton className="h-[300px]" />
        </div>
      </div>
    );
  }

  if (isError || !booking) {
    return (
      <div className="flex h-screen flex-col items-center justify-center space-y-4">
        <AlertCircle size={48} className="text-rose-500" />
        <h2 className="text-2xl font-bold text-white">Booking not found</h2>
        <Button onClick={() => navigate('/bookings')}>Back to My Bookings</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Button 
            variant="ghost" 
            size="sm" 
            className="mb-2 -ml-2 text-zinc-400 hover:text-white"
            onClick={() => navigate('/bookings')}
          >
            <ArrowLeft size={16} className="mr-2" /> Back to My Bookings
          </Button>
          <div className="flex items-center space-x-3">
            <h1 className="text-3xl font-bold text-white">Booking Detail</h1>
            <Badge variant={getStatusVariant(booking.status as string)} className="text-sm">
              {(booking.status as string).toUpperCase()}
            </Badge>
          </div>
          <p className="text-sm text-zinc-500 font-mono">Reference: #{booking.id}</p>
        </div>

        <div className="flex items-center space-x-3">
          {(booking.status as string) === 'reserved' && !booking.payment_receipt_url && (
            <Button onClick={() => navigate(`/bookings/${booking.id}/receipt`)}>
              Upload Receipt
            </Button>
          )}
          {(booking.status as string) === 'expired' && (
            <div className="text-sm text-amber-400 bg-amber-500/10 px-3 py-2 rounded-lg border border-amber-500/30">
              This reservation has expired. Seats have been released.
            </div>
          )}
          {(booking.status as string) === 'cancelled' && (
            <div className="text-sm text-rose-400 bg-rose-500/10 px-3 py-2 rounded-lg border border-rose-500/30">
              This booking has been cancelled.
            </div>
          )}
          <Button variant="outline" size="icon">
            <Share2 size={18} />
          </Button>
          <Button variant="outline" size="icon" onClick={() => window.print()}>
            <Printer size={18} />
          </Button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main Section */}
        <div className="lg:col-span-2 space-y-8">
          {/* Event Summary Card */}
          <Card className="overflow-hidden border-zinc-800 bg-zinc-900/50">
            <div className="flex flex-col sm:flex-row">
              <div className="h-48 w-full sm:w-64 bg-zinc-800">
                <img 
                  src={`https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&q=80&w=600&h=400`}
                  alt={booking.event.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col justify-center p-6 space-y-4">
                <Link 
                  to={`/events/${String(booking.event.id)}`}
                  className="text-2xl font-bold text-white hover:text-indigo-400 transition-colors"
                >
                  {booking.event.name}
                </Link>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="flex items-center text-sm text-zinc-400">
                    <Calendar size={16} className="mr-2 text-indigo-500" />
                    {formatDate(booking.event.date)}
                  </div>
                  <div className="flex items-center text-sm text-zinc-400">
                    <MapPin size={16} className="mr-2 text-indigo-500" />
                    {booking.event.venue}
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Tickets Section */}
          <div className="space-y-4">
            <h3 className="text-xl font-bold text-white flex items-center">
              <TicketIcon className="mr-2 text-indigo-500" /> 
              Your Tickets ({booking.tickets.length})
            </h3>
            
            {(() => {
              switch (booking.status as string) {
                case 'confirmed':
                  return (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {booking.tickets.map((ticket) => (
                        <Card key={ticket.id} className="border-zinc-800 bg-zinc-900 shadow-lg border-l-4 border-l-emerald-500">
                          <CardContent className="p-6">
                            <div className="flex justify-between items-start mb-4">
                              <div className="space-y-1">
                                <p className="text-xs text-zinc-500 uppercase tracking-widest">Seat Number</p>
                                <p className="text-xl font-bold text-white">{ticket.seat_number}</p>
                              </div>
                              <Badge variant="success">Valid</Badge>
                            </div>
                            <div className="space-y-1 pt-4 border-t border-zinc-800">
                              <p className="text-xs text-zinc-500 uppercase tracking-widest">Ticket Code</p>
                              <p className="font-mono text-indigo-400 text-sm tracking-wider">{ticket.ticket_code}</p>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  );
                case 'expired':
                  return (
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/30 p-8 text-center space-y-4">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-500">
                        <Clock size={24} />
                      </div>
                      <div className="space-y-2">
                        <p className="text-lg font-semibold text-zinc-200">Reservation Expired</p>
                        <p className="text-sm text-zinc-500 max-w-md mx-auto">
                          This reservation has expired and seats have been released. 
                          Please create a new booking to continue.
                        </p>
                      </div>
                    </div>
                  );
                case 'cancelled':
                  return (
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/30 p-8 text-center space-y-4">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/10 text-rose-500">
                        <AlertCircle size={24} />
                      </div>
                      <div className="space-y-2">
                        <p className="text-lg font-semibold text-zinc-200">Booking Cancelled</p>
                        <p className="text-sm text-zinc-500 max-w-md mx-auto">
                          This booking has been cancelled and is no longer valid.
                        </p>
                      </div>
                    </div>
                  );
                default: // 'pending' or 'reserved'
                  return (
                    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/30 p-8 text-center space-y-4">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-500">
                        <Clock size={24} />
                      </div>
                      <div className="space-y-2">
                        <p className="text-lg font-semibold text-zinc-200">Payment Verification Required</p>
                        <p className="text-sm text-zinc-500 max-w-md mx-auto">
                          Your tickets will be generated once your payment is verified by the administrator. 
                          {booking.payment_receipt_url ? ' Verification is currently in progress.' : ' Please upload your receipt to start the process.'}
                        </p>
                      </div>
                      {!booking.payment_receipt_url && (
                        <Button size="sm" onClick={() => navigate(`/bookings/${booking.id}/receipt`)}>
                          Upload Receipt Now
                        </Button>
                      )}
                    </div>
                  );
              }
            })()}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card className="border-zinc-800 bg-zinc-900">
            <CardHeader>
              <CardTitle className="text-lg">Payment Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-zinc-400">Total Price</span>
                <span className="font-bold text-white">{formatCurrency(booking.total_price)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-400">Status</span>
                <span className={`font-semibold ${
                  (booking.status as string) === 'confirmed' ? 'text-emerald-400' : 'text-amber-400'
                }`}>
                  {booking.status.toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-zinc-400">Booking Date</span>
                <span className="text-zinc-200">{formatDate(booking.booking_date)}</span>
              </div>
              
              <div className="pt-4 border-t border-zinc-800">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-zinc-400">Receipt</span>
                  {booking.payment_receipt_url ? (
                    <Badge variant="success">Uploaded</Badge>
                  ) : (
                    <Badge variant="outline">Missing</Badge>
                  )}
                </div>
                {booking.payment_receipt_url && (
                  <a 
                    href={booking.payment_receipt_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
                  >
                    View uploaded file <ExternalLink size={12} className="ml-1" />
                  </a>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="rounded-2xl border border-zinc-800 bg-indigo-500/5 p-6 space-y-4">
            <div className="flex items-center space-x-2 text-indigo-400">
              <ShieldCheck size={20} />
              <span className="font-semibold">Buyer Protection</span>
            </div>
            <p className="text-xs leading-relaxed text-zinc-500">
              Your tickets are stored securely. If you have any issues with your booking, 
              please contact our support team with your booking reference.
            </p>
            <Button variant="ghost" size="sm" className="w-full text-zinc-400">
              Need Help?
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingDetail;
