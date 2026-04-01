import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Edit2, Trash2, Search, Calendar, MapPin, Loader2, AlertCircle } from "lucide-react"; 
import api from "../../lib/api/api.ts";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Toast } from '../../components/ui/Toast';
import { formatCurrency, formatDate } from '../../lib/utils';
import { Event } from '../../lib/types';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const eventSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().min(1, 'Description is required'),
  date: z.string().min(1, 'Date is required'),
  venue: z.string().min(1, 'Venue is required'),
  total_seats: z.coerce.number().int().positive('Total seats must be a positive integer'),
  price: z.coerce.number().nonnegative('Price must be 0 or greater'),
  category: z.string().min(1, 'Category is required'),
  status: z.enum(['draft', 'upcoming', 'live', 'ended', 'cancelled']),
});

type EventFormValues = z.infer<typeof eventSchema>;

const ManageEvents: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const { data: events, isLoading, isError } = useQuery({
    queryKey: ['admin-events', searchTerm],
    queryFn: async () => {
      const { data } = await api.get<Event[]>('/events', { params: { search: searchTerm || undefined } });
      return data;
    },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema) as any,
    defaultValues: { status: 'draft' },
  });

  const createMutation = useMutation({
    mutationFn: (data: EventFormValues) => api.post('/admin/events', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      setIsModalOpen(false);
      reset();
      setToast({ message: 'Event created successfully!', type: 'success' });
    },
    onError: (err: any) => setToast({ message: err.response?.data?.detail || 'Failed to create event', type: 'error' }),
  });

  const updateMutation = useMutation({
    mutationFn: (data: EventFormValues) => api.put(`/admin/events/${String(editingEvent?.id || '')}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      setIsModalOpen(false);
      setEditingEvent(null);
      reset();
      setToast({ message: 'Event updated successfully!', type: 'success' });
    },
    onError: (err: any) => setToast({ message: err.response?.data?.detail || 'Failed to update event', type: 'error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/events/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-events'] });
      setToast({ message: 'Event deleted or cancelled.', type: 'success' });
    },
    onError: (err: any) => setToast({ message: err.response?.data?.detail || 'Failed to delete event', type: 'error' }),
  });

  const openEditModal = (event: Event) => {
    setEditingEvent(event);
    reset({
      name: event.name,
      description: event.description,
      date: new Date(event.date).toISOString().slice(0, 16),
      venue: event.venue,
      total_seats: event.total_seats,
      price: event.price,
      category: event.category,
      status: event.status,
    });
    setIsModalOpen(true);
  };

  const onSubmit = (data: EventFormValues) => {
    if (editingEvent) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold text-white">Manage Events</h1>
          <p className="text-zinc-400">Create, edit, and monitor your platform events.</p>
        </div>
        <Button onClick={() => { setEditingEvent(null); reset({ status: 'draft' }); setIsModalOpen(true); }}>
          <Plus size={18} className="mr-2" /> Create New Event
        </Button>
      </div>

      {/* Search Filter */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <Input 
          placeholder="Search by name or venue..." 
          className="pl-10"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Events Table/Grid */}
      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-12 w-12 animate-spin text-indigo-500" />
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-8 text-center text-rose-200">
          <AlertCircle size={40} className="mx-auto mb-4" />
          <p>Failed to load events.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/50">
          <table className="w-full text-left text-sm text-zinc-400">
            <thead className="bg-zinc-900 text-xs uppercase text-zinc-500">
              <tr>
                <th className="px-6 py-4 font-medium">Event</th>
                <th className="px-6 py-4 font-medium">Date & Venue</th>
                <th className="px-6 py-4 font-medium">Pricing</th>
                <th className="px-6 py-4 font-medium">Availability</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {events?.map((event) => (
                <tr key={event.id} className="hover:bg-zinc-800/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-semibold text-zinc-100">{event.name}</span>
                      <span className="text-xs text-zinc-500">{event.category}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="flex items-center text-zinc-200">
                        <Calendar size={12} className="mr-1 text-indigo-500" /> {formatDate(event.date)}
                      </span>
                      <span className="flex items-center text-zinc-500 text-xs">
                        <MapPin size={12} className="mr-1" /> {event.venue}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 font-medium text-zinc-200">{formatCurrency(event.price)}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-zinc-200 font-medium">{event.available_seats} / {event.total_seats}</span>
                      <div className="w-24 h-1.5 bg-zinc-800 rounded-full mt-1 overflow-hidden">
                        <div 
                          className="h-full bg-indigo-500" 
                          style={{ width: `${(event.available_seats / event.total_seats) * 100}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <Badge variant={event.status === 'live' ? 'success' : event.status === 'upcoming' ? 'info' : 'secondary'}>
                      {event.status}
                    </Badge>
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <Button variant="ghost" size="icon" onClick={() => openEditModal(event)} className="text-zinc-400 hover:text-indigo-400">
                      <Edit2 size={16} />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => { if(confirm('Delete event?')) deleteMutation.mutate(event.id); }} className="text-zinc-400 hover:text-rose-400">
                      <Trash2 size={16} />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        title={editingEvent ? 'Edit Event' : 'Create New Event'}
        className="max-w-2xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
          <Input label="Event Name" {...register('name')} error={errors.name?.message} className="sm:col-span-2" />
          <div className="sm:col-span-2">
            <label className="text-sm font-medium text-zinc-300">Description</label>
            <textarea 
              className="mt-1.5 flex min-h-[80px] w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              {...register('description')}
            />
            {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description.message}</p>}
          </div>
          <Input label="Date & Time" type="datetime-local" {...register('date')} error={errors.date?.message} />
          <Input label="Venue" {...register('venue')} error={errors.venue?.message} />
          <Input label="Total Seats" type="number" {...register('total_seats')} error={errors.total_seats?.message} />
          <Input label="Price" type="number" step="0.01" {...register('price')} error={errors.price?.message} />
          <Input label="Category" {...register('category')} error={errors.category?.message} />
          <div className="flex flex-col space-y-1.5">
            <label className="text-sm font-medium text-zinc-300">Status</label>
            <select 
              className="flex h-10 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              {...register('status')}
            >
              <option value="draft">Draft</option>
              <option value="upcoming">Upcoming</option>
              <option value="live">Live</option>
              <option value="ended">Ended</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          
          <div className="sm:col-span-2 flex justify-end space-x-3 pt-4 border-t border-zinc-800">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={createMutation.isPending || updateMutation.isPending}>
              {editingEvent ? 'Update Event' : 'Create Event'}
            </Button>
          </div>
        </form>
      </Modal>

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

export default ManageEvents;
