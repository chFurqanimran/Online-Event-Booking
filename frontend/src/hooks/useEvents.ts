import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api/api.ts';
import { Event } from '../lib/types';

export const useEvents = (params?: { category?: string; search?: string; skip?: number; limit?: number }) => {
  const queryClient = useQueryClient();

  const eventsQuery = useQuery({
    queryKey: ['events', params],
    queryFn: async () => {
      const { data } = await api.get<Event[]>('/events', { params });
      return data;
    },
  });

  const eventDetailQuery = (id: string | number) =>
    useQuery({
      queryKey: ['event', id],
      queryFn: async () => {
        // 🔍 DEBUG: Track ID processing in useEvents hook
        console.log('=== USE EVENTS HOOK DEBUG ===');
        console.log('Raw ID received:', id);
        console.log('Type of raw ID:', typeof id);
        console.log('JSON.stringify of raw ID:', JSON.stringify(id));
        
        // ✅ FIXED: Always convert to string and validate
        const eventId = String(id || '').trim();
        console.log('String converted ID:', eventId);
        console.log('Type of string ID:', typeof eventId);
        console.log('JSON.stringify of string ID:', JSON.stringify(eventId));
        
        // Validate UUID format
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(eventId)) {
          console.error('❌ ERROR: Invalid UUID format in useEvents hook:', eventId);
          throw new Error(`Invalid event ID format: ${eventId}`);
        }
        
        // Double-check we're not sending an object
        if (typeof eventId !== 'string' || eventId.includes('[object Object]')) {
          console.error('❌ CRITICAL ERROR: Event ID is not a proper string in useEvents hook:', eventId);
          throw new Error(`Critical error: Event ID is not a proper string: ${eventId}`);
        }
        
        console.log('✅ useEvents hook: Making API call to:', `/events/${eventId}`);
        
        try {
          const { data } = await api.get<Event>(`/events/${eventId}`);
          console.log('✅ useEvents hook: Event detail fetched successfully:', data);
          console.log('=== USE EVENTS HOOK DEBUG END ===');
          return data;
        } catch (error: any) {
          console.error('❌ useEvents hook: Error fetching event detail:', {
            status: error.response?.status,
            data: error.response?.data,
            url: error.config?.url
          });
          throw error;
        }
      },
      enabled: !!id,
      retry: (failureCount, error: any) => {
        // Don't retry if it's a 404 (event not found) or 422 (validation error)
        if (error.response?.status === 404 || error.response?.status === 422) {
          return false;
        }
        return failureCount < 3;
      },
    });

  const createEventMutation = useMutation({
    mutationFn: async (eventData: Partial<Event>) => {
      const { data } = await api.post<Event>('/admin/events', eventData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });

  const updateEventMutation = useMutation({
    mutationFn: async ({ id, ...eventData }: Partial<Event> & { id: number }) => {
      const { data } = await api.put<Event>(`/admin/events/${id}`, eventData);
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['event', variables.id] });
    },
  });

  return {
    eventsQuery,
    eventDetailQuery,
    createEventMutation,
    updateEventMutation,
  };
};
