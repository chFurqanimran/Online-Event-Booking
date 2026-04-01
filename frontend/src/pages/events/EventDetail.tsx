import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, Users, Clock, ArrowLeft, ShieldCheck, Share2, Info, AlertTriangle, RefreshCw, XCircle } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '../../lib/api/api.ts';
import { useBookings } from '../../hooks/user/useBookings';
import { useAuth } from '../../hooks/user/useAuth';
import { Event } from '../../lib/types';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Toast } from '../../components/ui/Toast';
import { formatDate, formatCurrency } from '../../lib/utils';
import Navbar from '../../components/layout/Navbar';
import Footer from '../../components/layout/Footer';

const EventDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [numTickets, setNumTickets] = useState(1);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Fetch event details using React Query directly
  const {
    data: event,
    isLoading,
    isError,
    error,
    refetch
  } = useQuery({
    queryKey: ['event', id],
    queryFn: async () => {
      // 🔍 COMPREHENSIVE DEBUGGING: Track every step of ID processing
      console.log('=== EVENT DETAIL DEBUG START ===');
      console.log('1. Raw ID from useParams:', id);
      console.log('2. Type of raw ID:', typeof id);
      console.log('3. JSON.stringify of raw ID:', JSON.stringify(id));
      
      // ✅ FIXED: Extract ID as plain string and ensure it's not an object
      const rawId = id;
      const eventId = String(rawId || '').trim();
      
      console.log('4. String converted ID:', eventId);
      console.log('5. Type of string converted ID:', typeof eventId);
      console.log('6. JSON.stringify of string ID:', JSON.stringify(eventId));
      
      // Validate that we have a proper UUID string
      if (!eventId) {
        console.error('❌ ERROR: Event ID is empty or undefined');
        throw new Error('Event ID is required');
      }
      
      // Validate UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(eventId)) {
        console.error('❌ ERROR: Invalid UUID format:', eventId);
        throw new Error(`Invalid event ID format: ${eventId}`);
      }
      
      // ✅ FIXED: Ensure we're sending a plain string, not an object
      const apiId = eventId;
      console.log('7. Final API ID:', apiId);
      console.log('8. Type of final API ID:', typeof apiId);
      console.log('9. JSON.stringify of final API ID:', JSON.stringify(apiId));
      console.log('10. API URL will be:', `/events/${apiId}`);
      
      // Double-check that we're not sending an object
      if (typeof apiId !== 'string' || apiId.includes('[object Object]')) {
        console.error('❌ CRITICAL ERROR: API ID is not a proper string:', apiId);
        throw new Error(`Critical error: API ID is not a proper string: ${apiId}`);
      }
      
      console.log('✅ All checks passed, making API call...');
      
      // Make API call with clean string ID
      try {
        const response = await api.get<Event>(`/events/${apiId}`);
        console.log('✅ API Response Status:', response.status);
        console.log('✅ API Response Data:', response.data);
        console.log('=== EVENT DETAIL DEBUG END ===');
        
        return response.data;
      } catch (error: any) {
        console.error('❌ API ERROR DETAILS:', {
          url: error.config?.url,
          method: error.config?.method,
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          requestId: error.response?.headers?.['x-request-id']
        });
        
        // Handle specific error cases
        if (error.response?.status === 422) {
          const errorDetail = error.response?.data?.detail || 
                             error.response?.data?.message || 
                             error.response?.data?.error || 
                             'Unknown validation error';
          throw new Error(`Invalid event ID format: ${errorDetail}`);
        } else if (error.response?.status === 404) {
          throw new Error('Event not found');
        } else if (error.response?.status === 400) {
          throw new Error('Invalid request format');
        }
        
        throw error;
      }
    },
    enabled: !!id,
    retry: (failureCount, error: any) => {
      // Don't retry on validation errors
      if (error.response?.status === 422 || 
          error.response?.status === 400 || 
          error.response?.status === 404) {
        return false;
      }
      return failureCount < 2;
    },
  });

  const { createBookingMutation } = useBookings();

  const availableSeats = event?.available_seats;

  const handleBooking = () => {
    if (!isAuthenticated) {
      navigate('/auth/login', { state: { from: `/events/${id}` } });
      return;
    }

    if (!id) return;

    navigate(`/bookings/create/${id}?tickets=${numTickets}`);
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-zinc-950">
        <Navbar />
        <div className="flex flex-grow items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent"></div>
            <p className="mt-4 text-zinc-400">Loading event details...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  // Error states
  if (isError || !event) {
    const isValidationError = (error as any)?.response?.status === 422;
    const isNotFound = (error as any)?.response?.status === 404;
    const isBadRequest = (error as any)?.response?.status === 400;
    
    return (
      <div className="flex min-h-screen flex-col bg-zinc-950">
        <Navbar />
        <div className="flex flex-grow flex-col items-center justify-center space-y-4 px-4 text-center">
          {isValidationError || isBadRequest ? (
            <>
              <XCircle size={48} className="text-rose-500" />
              <h2 className="text-2xl font-bold text-white">Invalid Event ID</h2>
              <p className="text-zinc-400">
                The event ID format is invalid or the event could not be processed.
              </p>
              <div className="text-left bg-zinc-900 p-4 rounded-lg mt-4">
                <p className="text-sm font-medium text-zinc-300 mb-2">Debug Information:</p>
                <p className="text-xs text-zinc-500">Raw ID: {JSON.stringify(id)}</p>
                <p className="text-xs text-zinc-500">Type: {typeof id}</p>
                <p className="text-xs text-zinc-500">Error: {(error as any)?.message}</p>
              </div>
              {(error as any)?.response?.data && (
                <details className="mt-2 text-left">
                  <summary className="cursor-pointer text-xs text-zinc-500 hover:text-zinc-400">
                    Server Response Details
                  </summary>
                  <pre className="text-xs text-zinc-600 mt-2 whitespace-pre-wrap">
                    {JSON.stringify((error as any).response.data, null, 2)}
                  </pre>
                </details>
              )}
            </>
          ) : isNotFound ? (
            <>
              <AlertTriangle size={48} className="text-rose-500" />
              <h2 className="text-2xl font-bold text-white">Event not found</h2>
              <p className="text-zinc-400">The event you are looking for doesn't exist or has been removed.</p>
              <p className="text-sm text-zinc-500">Event ID: {id}</p>
            </>
          ) : (
            <>
              <AlertTriangle size={48} className="text-rose-500" />
              <h2 className="text-2xl font-bold text-white">Error loading event</h2>
              <p className="text-zinc-400">
                {(error as any)?.message || 'Failed to load event details. Please try again.'}
              </p>
              <div className="text-left bg-zinc-900 p-4 rounded-lg mt-4">
                <p className="text-sm font-medium text-zinc-300 mb-2">Debug Information:</p>
                <p className="text-xs text-zinc-500">Raw ID: {JSON.stringify(id)}</p>
                <p className="text-xs text-zinc-500">Type: {typeof id}</p>
                <p className="text-xs text-zinc-500">Error: {(error as any)?.message}</p>
              </div>
            </>
          )}
          
          <div className="flex flex-col space-y-2">
            <div className="flex space-x-4">
              <Button onClick={() => refetch()} disabled={isLoading}>
                <RefreshCw size={16} className={`mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                Try Again
              </Button>
              <Button variant="outline" onClick={() => navigate('/')}>
                Browse Events
              </Button>
            </div>
            <Button variant="ghost" onClick={() => navigate(-1)}>
              Go Back
            </Button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-zinc-950">
      <Navbar />
      
      <main className="container mx-auto flex-grow px-4 py-8">
        <Button 
          variant="ghost" 
          size="sm" 
          className="mb-6 text-zinc-400 hover:text-white"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={16} className="mr-2" /> Back
        </Button>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Main Info */}
          <div className="lg:col-span-2 space-y-8">
            <div className="relative h-[400px] w-full overflow-hidden rounded-2xl bg-zinc-800">
              <img 
                src={`https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&q=80&w=1200&h=600`}
                alt={event.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent" />
              <div className="absolute bottom-6 left-6 right-6">
                <Badge className="mb-4" variant="info">{event.category}</Badge>
                <h1 className="text-4xl font-bold text-white sm:text-5xl">{event.name}</h1>
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="flex items-start space-x-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <div className="rounded-lg bg-indigo-500/10 p-3 text-indigo-500">
                  <Calendar size={24} />
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-400">Date & Time</p>
                  <p className="font-semibold text-zinc-100">{formatDate(event.date)}</p>
                  <p className="text-xs text-zinc-500">Starts at {new Date(event.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                </div>
              </div>

              <div className="flex items-start space-x-4 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                <div className="rounded-lg bg-indigo-500/10 p-3 text-indigo-500">
                  <MapPin size={24} />
                </div>
                <div>
                  <p className="text-sm font-medium text-zinc-400">Venue</p>
                  <p className="font-semibold text-zinc-100">{event.venue}</p>
                  <p className="text-xs text-zinc-500 underline cursor-pointer hover:text-indigo-400">View on Map</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-2xl font-bold text-white">About the Event</h3>
              <p className="leading-relaxed text-zinc-400">{event.description}</p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/30 p-6">
              <div className="flex items-center space-x-2 text-indigo-400 mb-4">
                <ShieldCheck size={20} />
                <span className="font-semibold">Organizer Verified</span>
              </div>
              <p className="text-sm text-zinc-500">
                This event is protected by our Buyer Guarantee. Your purchase is secure and the event 
                has been verified by our team for authenticity.
              </p>
            </div>
          </div>

          {/* Booking Card */}
          <div className="lg:col-span-1">
            <Card className="sticky top-24 border-zinc-800 bg-zinc-900 shadow-2xl">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl">Reserve Tickets</CardTitle>
                  <div className="text-2xl font-bold text-indigo-500">
                    {formatCurrency(event.price)}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between rounded-lg bg-zinc-950 p-4">
                  <div className="flex items-center space-x-3">
                    <Users className="text-zinc-500" size={20} />
                    <span className="text-sm text-zinc-300">Tickets</span>
                  </div>
                  <div className="flex items-center space-x-4">
                    <button 
                      onClick={() => setNumTickets(Math.max(1, numTickets - 1))}
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-800 hover:bg-zinc-800 transition-colors"
                    >
                      -
                    </button>
                    <span className="w-4 text-center font-bold">{numTickets}</span>
                    <button 
                      onClick={() => setNumTickets(Math.min(availableSeats || 10, numTickets + 1))}
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-zinc-800 hover:bg-zinc-800 transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-zinc-400">Total Price</span>
                    <span className="font-bold text-white">{formatCurrency(event.price * numTickets)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-zinc-400">Available Seats</span>
                    <div className="flex items-center space-x-1 font-medium text-emerald-400">
                      <span className="animate-pulse h-2 w-2 rounded-full bg-emerald-400" />
                      <span>{availableSeats} left</span>
                    </div>
                  </div>
                </div>

                <Button 
                  className="w-full" 
                  size="lg" 
                  onClick={handleBooking}
                  disabled={createBookingMutation.isPending || availableSeats === 0}
                >
                  {availableSeats === 0 ? 'Sold Out' : 'Continue to Checkout'}
                </Button>

                <p className="text-center text-xs text-zinc-500">
                  By clicking continue, you agree to our Terms of Service.
                </p>
              </CardContent>
            </Card>

            <div className="mt-6 flex flex-col space-y-4">
              <div className="flex items-center space-x-2 text-sm text-zinc-400">
                <Clock size={16} />
                <span>Instant confirmation</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-zinc-400">
                <Ticket size={16} />
                <span>Mobile tickets available</span>
              </div>
              <div className="flex items-center space-x-2 text-sm text-zinc-400">
                <Share2 size={16} />
                <span className="cursor-pointer hover:text-white">Share event</span>
              </div>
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

export default EventDetail;
