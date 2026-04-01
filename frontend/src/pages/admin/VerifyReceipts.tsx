import React, { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { CheckCircle, XCircle, ExternalLink, AlertCircle, Loader2 } from "lucide-react";
import api from "../../lib/api/api.ts";
import { useBookings } from "../../hooks/user/useBookings";
import { Card, CardContent } from "../../components/ui/Card";
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Toast } from '../../components/ui/Toast';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Booking } from '../../lib/types';

const VerifyReceipts: React.FC = () => {
  const queryClient = useQueryClient();
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Fetch only bookings with pending (unverified) receipts
  const { data: bookings, isLoading, isError } = useQuery({
    queryKey: ['pending-receipts'],
    queryFn: async () => {
      const { data } = await api.get<Booking[]>('/admin/receipts/pending/');
      return data;
    },
  });

  const { verifyReceiptMutation } = useBookings();

  // Reject receipt mutation
  const rejectReceiptMutation = useMutation({
    mutationFn: async (receiptId: string) => {
      // Use the same verify endpoint but send status as rejected
      const { data } = await api.put(`/admin/receipts/${receiptId}/verify`, {
        status: 'rejected'
      });
      return data;
    },
    onSuccess: () => {
      setToast({ message: 'Receipt rejected and booking cancelled!', type: 'success' });
      queryClient.invalidateQueries({ queryKey: ['pending-receipts'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
    onError: (err: any) => {
      const errorMessage = err?.response?.data?.detail || err?.message || 'Rejection failed';
      setToast({ message: errorMessage, type: 'error' });
    },
  });

  const handleVerify = (booking: Booking) => {
    if (!booking.receipt?.id) {
      setToast({ message: 'Receipt ID not found', type: 'error' });
      return;
    }

    verifyReceiptMutation.mutate(booking.receipt.id, {
      onSuccess: () => {
        setToast({ message: 'Receipt verified and booking confirmed!', type: 'success' });
        queryClient.invalidateQueries({ queryKey: ['pending-receipts'] });
        queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      },
      onError: (err: any) => {
        const errorMessage = err?.response?.data?.detail || err?.message || 'Verification failed';
        setToast({ message: errorMessage, type: 'error' });
      },
    });
  };

  const handleReject = (booking: Booking) => {
    if (!booking.receipt?.id) {
      setToast({ message: 'Receipt ID not found', type: 'error' });
      return;
    }

    // Show confirmation dialog
    const confirmed = window.confirm('Are you sure you want to reject this receipt? This will cancel the booking.');
    if (!confirmed) return;

    rejectReceiptMutation.mutate(booking.receipt.id);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold text-white">Verify Receipts</h1>
        <p className="text-zinc-400">Review and approve customer payment proofs.</p>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-12 w-12 animate-spin text-indigo-500" />
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-8 text-center">
          <AlertCircle size={40} className="mx-auto text-rose-500 mb-4" />
          <p className="text-rose-200">Failed to load pending receipts.</p>
        </div>
      ) : bookings?.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 mb-4">
            <CheckCircle size={24} />
          </div>
          <p className="text-xl font-semibold text-zinc-200">All caught up!</p>
          <p className="text-zinc-500">No pending receipts waiting for verification.</p>
        </div>
      ) : (
        <div className="grid gap-6">
          {bookings?.map((booking) => (
            <Card key={booking.id} className="border-zinc-800 bg-zinc-900 overflow-hidden">
              <CardContent className="p-0">
                <div className="flex flex-col lg:flex-row">
                  {/* Receipt Preview/Link */}
                  <div className="lg:w-1/3 bg-zinc-950 p-6 flex flex-col items-center justify-center border-b lg:border-b-0 lg:border-r border-zinc-800">
                    <div className="w-full aspect-[3/4] rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-4 relative group">
                      {booking.payment_receipt_url?.endsWith('.pdf') ? (
                        <div className="flex flex-col items-center text-zinc-500">
                          <ExternalLink size={48} className="mb-2" />
                          <span className="text-sm">PDF Document</span>
                        </div>
                      ) : (
                        <img 
                          src={booking.payment_receipt_url} 
                          alt="Receipt" 
                          className="h-full w-full object-contain p-2"
                        />
                      )}
                      <a 
                        href={booking.payment_receipt_url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-medium"
                      >
                        View Full Screen <ExternalLink size={16} className="ml-2" />
                      </a>
                    </div>
                    <p className="text-xs text-zinc-500">Uploaded on {formatDate(booking.receipt?.uploaded_at || '')}</p>
                  </div>

                  {/* Booking Info */}
                  <div className="flex-grow p-6 flex flex-col justify-between">
                    <div className="space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div>
                          <h3 className="text-xl font-bold text-white mb-1">{booking.event.name}</h3>
                          <div className="flex items-center space-x-2 text-sm text-zinc-400">
                            <span>User: {booking.user_id}</span>
                            <span>•</span>
                            <span className="font-mono">ID: #{booking.id}</span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-indigo-400">{formatCurrency(booking.total_price)}</p>
                          <p className="text-xs text-zinc-500">{booking.num_tickets} Tickets</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 rounded-xl bg-zinc-950 p-4 border border-zinc-800">
                        <div className="space-y-1">
                          <p className="text-[10px] uppercase tracking-wider text-zinc-500">Event Date</p>
                          <p className="text-sm font-medium text-zinc-200">{formatDate(booking.event.date)}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[10px] uppercase tracking-wider text-zinc-500">Booking Date</p>
                          <p className="text-sm font-medium text-zinc-200">{formatDate(booking.booking_date)}</p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-8 flex items-center justify-end space-x-3">
                      <Button 
                        variant="outline" 
                        className="text-rose-400 border-rose-500/20 hover:bg-rose-500/10"
                        onClick={() => handleReject(booking)}
                        disabled={rejectReceiptMutation.isPending || verifyReceiptMutation.isPending}
                      >
                        {rejectReceiptMutation.isPending ? (
                          <>
                            <Loader2 size={18} className="mr-2 animate-spin" /> Rejecting...
                          </>
                        ) : (
                          <>
                            <XCircle size={18} className="mr-2" /> Reject
                          </>
                        )}
                      </Button>
                      <Button 
                        className="bg-emerald-600 hover:bg-emerald-700 text-white"
                        onClick={() => handleVerify(booking)}
                        disabled={!booking.receipt?.id || verifyReceiptMutation.isPending || rejectReceiptMutation.isPending}
                      >
                        {verifyReceiptMutation.isPending ? (
                          <>
                            <Loader2 size={18} className="mr-2 animate-spin" /> Verifying...
                          </>
                        ) : (
                          <>
                            <CheckCircle size={18} className="mr-2" /> Approve & Confirm
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}
    </div>
  );
};

export default VerifyReceipts;
