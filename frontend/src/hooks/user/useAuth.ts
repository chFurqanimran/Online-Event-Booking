import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '../../lib/api/api.ts';
import { AuthResponse, User } from '../../lib/types';
import { useAuthContext } from '../../context/AuthContext';

export const useAuth = () => {
  const { login, logout, user, isAuthenticated, isAdmin, isLoading } = useAuthContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const loginMutation = useMutation({
    mutationFn: async (credentials: any) => {
      // API expects form data for login
      const formData = new FormData();
      formData.append('username', credentials.email);
      formData.append('password', credentials.password);
      
      const response = await api.post<AuthResponse>('/auth/login', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      
      // Get user data /auth/me
      const userResponse = await api.get<User>('/auth/me', {
        headers: { Authorization: `Bearer ${response.data.access_token}` },
      });
      
      return { token: response.data.access_token, user: userResponse.data };
    },
    onSuccess: (data) => {
      login(data.token, data.user);
      navigate('/');
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (userData: any) => {
      const response = await api.post<User>('/auth/register', userData);
      return response.data;
    },
    onSuccess: () => {
      navigate('/auth/login', { state: { message: 'Registration successful! Please login.' } });
    },
  });

  const logoutMutation = {
    mutate: () => {
      logout();
      queryClient.clear();
      navigate('/auth/login');
    },
  };

  return {
    user,
    isAuthenticated,
    isAdmin,
    isLoading,
    loginMutation,
    registerMutation,
    logoutMutation,
  };
};
