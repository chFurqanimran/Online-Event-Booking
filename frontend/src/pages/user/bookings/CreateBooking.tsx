import React, { useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ShieldCheck, Calendar, MapPin, Users, ArrowLeft, CreditCard } from 'lucide-react';
import { useEvents } from '../../../hooks/useEvents';
import { useBookings } from '../../../hooks/user/useBookings';
import { Button } from '../../../components/ui/Button';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '../../../components/ui/Card';
import { Toast } from '../../../components/ui/Toast';
import { formatDate, formatCurrency } from '../../../lib/utils';
import Navbar from '../../../components/layout/Navbar';
import Footer from '../../../components/layout/Footer';
import LoadingSpinner from '../../../components/common/LoadingSpinner';
import ErrorMessage from '../../../components/common/ErrorMessage';

const CreateBooking: React.FC = () => {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const initialTickets = parseInt(queryParams.get('tickets') || '1');

  const [numTickets, setNumTickets] = useState(initialTickets);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const { eventDetailQuery } = useEvents();
  const { createBookingMutation, uploadReceiptMutation } = useBookings();
  const { data: event, isLoading, isError, refetch } = eventDetailQuery(eventId || '');

  const handleBooking = () => {
    if (!eventId) {
      setToast({ message: 'Event ID is missing', type: 'error' });
      return;
    }

    // 🔍 DEBUG: Track booking creation payload
    const bookingPayload = {
      event_id: String(eventId), 
      num_tickets: numTickets 
    };
    
    console.log('=== BOOKING CREATION DEBUG ===');
    console.log('Event ID from URL:', eventId, typeof eventId);
    console.log('Number of tickets:', numTickets, typeof numTickets);
    console.log('Final booking payload:', bookingPayload);
    console.log('Event ID in payload:', bookingPayload.event_id, typeof bookingPayload.event_id);
    console.log('=== BOOKING CREATION DEBUG END ===');

    createBookingMutation.mutate(
      bookingPayload,
      {
        onSuccess: (booking) => {
          console.log('✅ Booking created successfully:', booking);
          setToast({ message: 'Booking reserved! Redirecting to receipt upload...', type: 'success' });
          // Navigate to receipt upload page with booking ID
          setTimeout(() => {
            navigate(`/bookings/${booking.id}/receipt`);
          }, 2000);
        },
        onError: (error: any) => {
          console.error('❌ Booking creation failed:', error);
          
          // Enhanced error handling
          let errorMessage = 'Failed to create booking. Please try again.';
          
          if (error.response?.data) {
            // Handle FastAPI 422 validation errors
            if (Array.isArray(error.response.data.detail)) {
              errorMessage = error.response.data.detail.map((err: any) => err.msg).join(', ');
            } else if (typeof error.response.data.detail === 'string') {
              errorMessage = error.response.data.detail;
            }
          } else if (error.message) {
            errorMessage = error.message;
          }
          
          setToast({ message: errorMessage, type: 'error' });
        }
      }
    );
  };

  const handleReceiptUpload = (file: File) => {
    // Get booking ID from the successful booking response
    const bookingId = createBookingMutation.data?.id;
    
    if (!bookingId) {
      setToast({ message: 'Please create a booking first', type: 'error' });
      return;
    }

    console.log('=== RECEIPT UPLOAD DEBUG ===');
    console.log('Booking ID:', bookingId);
    console.log('File:', file.name, file.size);
    console.log('=== RECEIPT UPLOAD DEBUG END ===');

    uploadReceiptMutation.mutate(
      { id: bookingId, file },
      {
        onSuccess: (receipt) => {
          console.log('✅ Receipt uploaded successfully:', receipt);
          setToast({ message: 'Receipt uploaded successfully!', type: 'success' });
        },
        onError: (error: any) => {
          console.error('❌ Receipt upload failed:', error);
          
          let errorMessage = 'Failed to upload receipt. Please try again.';
          
          if (error.response?.data) {
            if (Array.isArray(error.response.data.detail)) {
              errorMessage = error.response.data.detail.map((err: any) => err.msg).join(', ');
            } else if (typeof error.response.data.detail === 'string') {
              errorMessage = error.response.data.detail;
            }
          } else if (error.message) {
            errorMessage = error.message;
          }
          
          setToast({ message: errorMessage, type: 'error' });
        }
      }
    );
  };

  if (isLoading) return <LoadingSpinner fullPage label="Loading checkout details..." />;
  if (isError || !event) {
    return (
      <div className="flex min-h-screen flex-col bg-zinc-950">
        <Navbar />
        <ErrorMessage 
          fullPage 
          message="Could not find the event you are trying to book." 
          onRetry={() => refetch()} 
        />
        <Footer />
      </div>
    );
  }

  const totalPrice = event.price * numTickets;

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950">
      

      <main className="container mx-auto flex-grow px-4 py-8">
        <div className="mx-auto max-w-4xl">
          <Button 
            variant="ghost" 
            size="sm" 
            className="mb-6 text-zinc-400 hover:text-white"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft size={16} className="mr-2" /> Back to Event
          </Button>

          <h1 className="mb-8 text-3xl font-bold text-white">Checkout</h1>

          <div className="grid gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              {/* Order Summary */}
              <Card className="border-zinc-800 bg-zinc-900/50">
                <CardHeader>
                  <CardTitle>Event Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-start space-x-4">
                    <img 
                      src="https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&q=80&w=200&h=200" 
                      alt={event.name} 
                      className="h-24 w-24 rounded-lg object-cover"
                    />
                    <div>
                      <h3 className="text-xl font-bold text-white">{event.name}</h3>
                      <div className="mt-2 space-y-1 text-sm text-zinc-400">
                        <div className="flex items-center space-x-2">
                          <Calendar size={14} />
                          <span>{formatDate(event.date)}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <MapPin size={14} />
                          <span>{event.venue}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Tickets Selection */}
              <Card className="border-zinc-800 bg-zinc-900/50">
                <CardHeader>
                  <CardTitle>Ticket Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between rounded-xl bg-zinc-950 p-4 border border-zinc-800">
                    <div className="flex items-center space-x-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500/10 text-indigo-500">
                        <Users size={24} />
                      </div>
                      <div>
                        <p className="font-semibold text-white">General Admission</p>
                        <p className="text-sm text-zinc-400">{formatCurrency(event.price)} per ticket</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <button 
                        onClick={() => setNumTickets(Math.max(1, numTickets - 1))}
                        className="flex h-10 w-10 items-center justify-center rounded-md border border-zinc-800 hover:bg-zinc-800 text-white transition-colors"
                      >
                        -
                      </button>
                      <span className="w-4 text-center text-lg font-bold text-white">{numTickets}</span>
                      <button 
                        onClick={() => setNumTickets(Math.min(event.available_seats, numTickets + 1))}
                        className="flex h-10 w-10 items-center justify-center rounded-md border border-zinc-800 hover:bg-zinc-800 text-white transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Secure Info */}
              <div className="flex items-start space-x-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                <div className="rounded-full bg-emerald-500/10 p-2 text-emerald-500">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-emerald-100">Secure Checkout</p>
                  <p className="text-xs text-emerald-100/60">
                    Your payment information is encrypted and secure. You will need to upload a receipt 
                    to confirm your booking after reserving your seats.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-1">
              <Card className="sticky top-24 border-zinc-800 bg-zinc-900 shadow-2xl">
                <CardHeader>
                  <CardTitle>Price Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between text-zinc-400">
                    <span>{numTickets} x Ticket</span>
                    <span>{formatCurrency(totalPrice)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Service Fee</span>
                    <span>Free</span>
                  </div>
                  <div className="border-t border-zinc-800 pt-4">
                    <div className="flex justify-between text-xl font-bold text-white">
                      <span>Total</span>
                      <span className="text-indigo-500">{formatCurrency(totalPrice)}</span>
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button 
                    className="w-full py-6 text-lg" 
                    onClick={handleBooking}
                    isLoading={createBookingMutation.isPending}
                    disabled={event.available_seats === 0}
                  >
                    <CreditCard className="mr-2 h-5 w-5" />
                    Reserve Now
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </div>
        </div>
      </main>

      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}

      <Footer />
    </div>
  );
};

export default CreateBooking;
