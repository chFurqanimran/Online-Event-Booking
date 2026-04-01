import React, { useState } from 'react';
import { useQuery } from "@tanstack/react-query";
import { 
  History, User, Tag, Clock, 
  Search, AlertCircle, Loader2, Info
} from 'lucide-react';
import api from "../../lib/api/api.ts";
import { BookingLog } from '../../lib/types';
import { Card, CardContent } from "../../components/ui/Card";
import { formatDateTime } from "../../lib/utils";

const BookingLogs: React.FC = () => {
  const [skip, setSkip] = useState(0);
  const limit = 20;

  const { data: logs, isLoading, isError } = useQuery({
    queryKey: ['booking-logs', skip],
    queryFn: async () => {
      const { data } = await api.get<BookingLog[]>('/admin/logs', {
        params: { skip, limit }
      });
      return data;
    },
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col space-y-2">
        <h1 className="text-3xl font-bold text-white">System Logs</h1>
        <p className="text-zinc-400">Track all booking activities and status changes across the platform.</p>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-12 w-12 animate-spin text-indigo-500" />
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-8 text-center text-rose-200">
          <AlertCircle size={40} className="mx-auto mb-4" />
          <p>Failed to load logs.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {logs?.map((log) => (
            <Card key={log.id} className="border-zinc-800 bg-zinc-900/50 hover:bg-zinc-900 transition-colors">
              <CardContent className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start space-x-4">
                    <div className="rounded-full bg-zinc-800 p-2 text-indigo-400 mt-1">
                      <History size={18} />
                    </div>
                    <div className="space-y-1">
                      <p className="text-zinc-100 font-medium">
                        {log.action.replace('_', ' ')}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                        <span className="flex items-center">
                          <Tag size={12} className="mr-1" /> Booking #{log.booking_id}
                        </span>
                        <span className="flex items-center">
                          <User size={12} className="mr-1" /> User #{log.user_id}
                        </span>
                        <span className="flex items-center">
                          <Clock size={12} className="mr-1" /> {formatDateTime(log.timestamp)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3 sm:text-right">
                    {log.old_status && (
                      <span className="px-2 py-1 rounded bg-zinc-800 text-zinc-500 text-[10px] uppercase font-bold">
                        {log.old_status}
                      </span>
                    )}
                    {log.old_status && <span className="text-zinc-700">→</span>}
                    <span className={`px-2 py-1 rounded text-[10px] uppercase font-bold ${
                      log.new_status === 'confirmed' ? 'bg-emerald-500/10 text-emerald-500' : 
                      log.new_status === 'cancelled' ? 'bg-rose-500/10 text-rose-500' :
                      'bg-indigo-500/10 text-indigo-500'
                    }`}>
                      {log.new_status || log.action}
                    </span>
                  </div>
                </div>
                
                {log.details && Object.keys(log.details).length > 0 && (
                  <div className="mt-4 pt-4 border-t border-zinc-800/50">
                    <div className="flex items-start space-x-2 text-xs text-zinc-500 bg-zinc-950/50 p-3 rounded-lg">
                      <Info size={14} className="flex-shrink-0 mt-0.5" />
                      <pre className="whitespace-pre-wrap font-mono overflow-x-auto">
                        {JSON.stringify(log.details, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default BookingLogs;
