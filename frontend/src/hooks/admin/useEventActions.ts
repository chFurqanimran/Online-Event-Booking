import { useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../lib/api/adminApi';
import { EventFormData } from '../../types/lib';
import { Event } from '../../lib/types';

/**
 * Hook for event CRUD operations
 */
export const useEventActions = () => {
  const queryClient = useQueryClient();

  // Create event mutation
  const createEventMutation = useMutation({
    mutationFn: (eventData: EventFormData) => adminApi.createEvent(eventData),
    onSuccess: () => {
      // Invalidate both statistics and events queries
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      alert('Event created successfully!');
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to create event');
    },
  });

  // Update event mutation
  const updateEventMutation = useMutation({
    mutationFn: ({ id, eventData }: { id: string; eventData: EventFormData }) => 
      adminApi.updateEvent(id, eventData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      alert('Event updated successfully!');
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to update event');
    },
  });

  // Delete event mutation
  const deleteEventMutation = useMutation({
    mutationFn: (eventId: string) => adminApi.deleteEvent(eventId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      alert('Event deleted successfully!');
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to delete event');
    },
  });

  return {
    createEventMutation,
    updateEventMutation,
    deleteEventMutation,
  };
};
