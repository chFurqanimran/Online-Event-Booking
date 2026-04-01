import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../lib/api/api.ts';
import { Booking, PaymentReceipt } from '../../lib/types';

export const useBookings = (params?: { skip?: number; limit?: number }) => {
  const queryClient = useQueryClient();

  const userBookingsQuery = useQuery({
    queryKey: ['bookings', 'user', params],
    queryFn: async () => {
      const { data } = await api.get<Booking[]>('/bookings/', { params });
      return data;
    },
  });

  const allBookingsQuery = useQuery({
    queryKey: ['bookings', 'admin', params],
    queryFn: async () => {
      const { data } = await api.get<Booking[]>('/admin/bookings/', { params });
      return data;
    },
  });

  const bookingDetailQuery = (id: string | number) =>
    useQuery({
      queryKey: ['booking', id],
      queryFn: async () => {
        const { data } = await api.get<Booking>(`/bookings/${id}`);
        return data;
      },
      enabled: !!id,
    });

  const createBookingMutation = useMutation({
    mutationFn: async (bookingData: { event_id: string; num_tickets: number }) => {
      try {
        const { data } = await api.post<Booking>('/bookings', bookingData);
        console.log('✅ Booking created successfully:', data);
        return data;
      } catch (error: any) {
        console.error('❌ Booking creation failed:', error);
        
        // Enhanced error logging
        if (error.response) {
          console.error('Error Response:', error.response.data);
          console.error('Error Status:', error.response.status);
          console.error('Error Headers:', error.response.headers);
        } else if (error.request) {
          console.error('Error Request:', error.request);
        } else {
          console.error('Error Message:', error.message);
        }
        
        // Re-throw for component error handling
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });

  const uploadReceiptMutation = useMutation({
    mutationFn: async ({ id, file }: { id: string; file: File }) => {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.put<PaymentReceipt>(`/bookings/${id}/receipt`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['booking', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });

  const verifyReceiptMutation = useMutation({
    mutationFn: async (receiptId: string) => {
      const { data } = await api.put<PaymentReceipt>(`/admin/receipts/${receiptId}/verify`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });

  return {
    userBookingsQuery,
    allBookingsQuery,
    bookingDetailQuery,
    createBookingMutation,
    uploadReceiptMutation,
    verifyReceiptMutation,
  };
};
