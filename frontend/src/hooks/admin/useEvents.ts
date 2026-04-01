import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../lib/api/adminApi';
import { EventListResponse } from '../../types/lib';
import { Event } from '../../lib/types';

/**
 * Hook for fetching and managing events with pagination
 */
export const useEvents = (currentPage: number = 1, pageSize: number = 10) => {
  const {
    data: eventsData,
    isLoading: eventsLoading,
    isError: eventsError,
    refetch: refetchEvents
  } = useQuery({
    queryKey: ['admin-events', currentPage],
    queryFn: () => adminApi.getEvents(currentPage, pageSize),
    staleTime: 2 * 60 * 1000, // 2 minutes
    retry: 2
  });

  return {
    eventsData,
    eventsLoading,
    eventsError,
    refetchEvents
  };
};
