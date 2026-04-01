import React from 'react';
import { Trash2, Loader2 } from 'lucide-react';
import { Event } from '../../lib/types';

interface DeleteConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isLoading: boolean;
  event: Event | null;
}

/**
 * Delete confirmation modal component
 */
export const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  isLoading,
  event
}) => {
  if (!isOpen || !event) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-md border border-zinc-800 bg-zinc-900 rounded-lg">
        <div className="p-6 border-b border-zinc-800">
          <h2 className="text-xl font-semibold text-rose-500">Delete Event</h2>
        </div>
        <div className="p-6">
          <p className="text-zinc-300 mb-4">
            Are you sure you want to delete <strong>{event.name}</strong>? This action cannot be undone.
          </p>
          <div className="flex justify-end space-x-2">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-zinc-700 rounded-md hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              disabled={isLoading}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {isLoading ? (
                <Loader2 size={16} className="mr-2 animate-spin" />
              ) : (
                <Trash2 size={16} className="mr-2" />
              )}
              Delete Event
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
