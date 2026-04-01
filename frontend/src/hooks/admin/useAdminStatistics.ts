import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../lib/api/adminApi';
import { AdminStatistics } from '../../lib/types';

/**
 * Hook for fetching and managing admin statistics
 */
export const useAdminStatistics = () => {
  const {
    data: stats,
    isLoading: statsLoading,
    isError: statsError,
    refetch: refetchStats
  } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: () => adminApi.getStatistics(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2
  });

  return {
    stats,
    statsLoading,
    statsError,
    refetchStats
  };
};
