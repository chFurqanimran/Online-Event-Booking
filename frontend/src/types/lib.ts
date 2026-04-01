import { Event, EventStatus } from '../lib/types';

export interface AdminStatistics {
  total_users: number;
  total_events: number;
  total_bookings: number;
  total_revenue: number;
  pending_receipts: number;
  upcoming_events: Event[];
}

export interface EventFormData {
  name: string;
  description: string;
  date: string;
  time: string;
  venue: string;
  total_seats: number;
  price: number;
  category: string;
  status: 'upcoming' | 'live' | 'cancelled';
}

export interface EventListResponse {
  events: Event[];
  total_count: number;
  page: number;
  limit: number;
}

export interface FormErrors {
  [key: string]: string;
}

export type StatusVariant = 'default' | 'secondary' | 'destructive' | 'outline';

export interface StatusConfig {
  label: string;
  variant: StatusVariant;
}
