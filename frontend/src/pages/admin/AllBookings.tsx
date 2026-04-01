import React, { useState } from 'react';
import { useQuery } from "@tanstack/react-query";
import { Search, User, Calendar, ExternalLink, Loader2, AlertCircle, ChevronLeft, ChevronRight } from "lucide-react";
import api from "../../lib/api/api.ts";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, CardContent } from "../../components/ui/Card";
import { formatDateTime } from "../../lib/utils";
import { Input } from '../../components/ui/Input';
import { formatCurrency, formatDate } from '../../lib/utils';
import { useNavigate } from 'react-router-dom';
import { Booking } from '../../lib/types';

const AllBookings: React.FC = () => {
  const navigate = useNavigate();
  const [skip, setSkip] = useState(0);
  const limit = 10;
  const [status, setStatus] = useState<string>('');

  const { data: bookings, isLoading, isError } = useQuery({
    queryKey: ['all-bookings', skip, status],
    queryFn: async () => {
      const { data } = await api.get<Booking[]>('/admin/bookings/', {
        params: { skip, limit, status: status || undefined }
      });
      return data;
    },
  });

  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'confirmed': return 'success';
      case 'pending': return 'warning';
      case 'cancelled': return 'danger';
      default: return 'default';
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold text-white">All Bookings</h1>
        <p className="text-zinc-400">Monitor and manage all customer reservations across the platform.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-grow">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <Input placeholder="Search by booking ID or user ID..." className="pl-10" />
        </div>
        <select 
          className="flex h-10 w-full rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 sm:w-48"
          value={status}
          onChange={(e) => { setStatus(e.target.value); setSkip(0); }}
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Bookings List */}
      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-12 w-12 animate-spin text-indigo-500" />
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-8 text-center text-rose-200">
          <AlertCircle size={40} className="mx-auto mb-4" />
          <p>Failed to load bookings.</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/50">
            <table className="w-full text-left text-sm text-zinc-400">
              <thead className="bg-zinc-900 text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-6 py-4 font-medium">Booking ID</th>
                  <th className="px-6 py-4 font-medium">Event</th>
                  <th className="px-6 py-4 font-medium">User</th>
                  <th className="px-6 py-4 font-medium">Tickets</th>
                  <th className="px-6 py-4 font-medium">Total</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                  <th className="px-6 py-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {bookings?.map((booking) => (
                  <tr key={booking.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="px-6 py-4 font-mono text-zinc-300">#{booking.id}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-medium text-zinc-100 line-clamp-1">{booking.event.name}</span>
                        <span className="text-xs text-zinc-500 flex items-center">
                          <Calendar size={10} className="mr-1" /> {formatDate(booking.event.date)}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center text-zinc-300">
                        <User size={14} className="mr-2 text-zinc-500" /> {booking.user_id}
                      </div>
                    </td>
                    <td className="px-6 py-4">{booking.num_tickets}</td>
                    <td className="px-6 py-4 font-medium text-indigo-400">{formatCurrency(booking.total_price)}</td>
                    <td className="px-6 py-4">
                      <Badge variant={getStatusVariant(booking.status)}>
                        {booking.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-indigo-400 hover:text-indigo-300"
                        onClick={() => navigate(`/bookings/${booking.id}`)}
                      >
                        <ExternalLink size={16} />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between pt-4">
            <p className="text-sm text-zinc-500">
              Showing <span className="text-zinc-300">{bookings?.length || 0}</span> results
            </p>
            <div className="flex items-center space-x-2">
              <Button 
                variant="outline" 
                size="sm" 
                disabled={skip === 0}
                onClick={() => setSkip(Math.max(0, skip - limit))}
              >
                <ChevronLeft size={16} className="mr-1" /> Prev
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                disabled={bookings && bookings.length < limit}
                onClick={() => setSkip(skip + limit)}
              >
                Next <ChevronRight size={16} className="ml-1" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AllBookings;
