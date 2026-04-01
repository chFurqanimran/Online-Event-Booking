import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { Event } from '../../lib/types';
import { useNavigate } from 'react-router-dom';
import { AdminHeader } from '../../components/admin/AdminHeader';
import { DashboardStats } from '../../components/admin/DashboardStats';
import { PendingActions } from '../../components/admin/PendingActions';
import { UpcomingEvents } from '../../components/events/UpcomingEvents';
import { EventsTable } from '../../components/admin/EventsTable';
import { EventModal } from '../../components/events/EventModal';
import { DeleteConfirmationModal } from '../../components/admin/DeleteConfirmationModal';
import { useAdminStatistics } from '../../hooks/admin/useAdminStatistics';
import { useEvents } from '../../hooks/admin/useEvents';
import { useEventActions } from '../../hooks/admin/useEventActions';

/**
 * Admin Dashboard - Main container component
 * Coordinates all admin functionality through custom hooks and components
 */
const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  
  // State management
  const [currentPage, setCurrentPage] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  
  const pageSize = 10;

  // Custom hooks for data fetching and actions
  const { stats, statsLoading, statsError } = useAdminStatistics();
  const { eventsData, eventsLoading } = useEvents(currentPage, pageSize);
  const { createEventMutation, updateEventMutation, deleteEventMutation } = useEventActions();

  // Event handlers
  const handleCreateEvent = () => {
    setShowCreateModal(true);
  };

  const handleViewEvent = (event: Event) => {
    navigate(`/events/${String(event.id)}`);
  };

  const handleEditEvent = (event: Event) => {
    setSelectedEvent(event);
    setShowEditModal(true);
  };

  const handleDeleteEvent = (event: Event) => {
    setSelectedEvent(event);
    setShowDeleteModal(true);
  };

  const handleCreateEventSubmit = (eventData: any) => {
    createEventMutation.mutate(eventData);
    setShowCreateModal(false);
  };

  const handleEditEventSubmit = (eventData: any) => {
    if (selectedEvent) {
      updateEventMutation.mutate({ id: selectedEvent.id, eventData });
      setShowEditModal(false);
      setSelectedEvent(null);
    }
  };

  const handleDeleteConfirm = () => {
    if (selectedEvent) {
      deleteEventMutation.mutate(selectedEvent.id);
      setShowDeleteModal(false);
      setSelectedEvent(null);
    }
  };

  const handleModalClose = () => {
    setShowCreateModal(false);
    setShowEditModal(false);
    setShowDeleteModal(false);
    setSelectedEvent(null);
  };

  const scrollToEvents = () => {
    document.getElementById('manage-events')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // Error state
  if (statsError) {
    return (
      <div className="flex h-64 flex-col items-center justify-center space-y-4 text-center">
        <AlertCircle size={40} className="text-rose-500" />
        <p className="text-lg font-medium text-rose-200">Failed to load admin statistics</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <AdminHeader 
        title="Admin Dashboard"
        description="Overview of the platform performance and activity."
      />

      {/* Statistics Cards */}
      <DashboardStats stats={stats} isLoading={statsLoading} />

      {/* Quick Actions and Upcoming Events */}
      <div className="grid gap-6 lg:grid-cols-3">
        <PendingActions 
          stats={stats} 
          onManageEventsClick={scrollToEvents}
        />
        <UpcomingEvents 
          stats={stats} 
          isLoading={statsLoading}
          onViewAllClick={scrollToEvents}
          onViewEvent={handleViewEvent}
        />
      </div>

      {/* Events Table */}
      <div id="manage-events">
        <EventsTable
          eventsData={eventsData}
          isLoading={eventsLoading}
          currentPage={currentPage}
          pageSize={pageSize}
          onPageChange={handlePageChange}
          onEditEvent={handleEditEvent}
          onDeleteEvent={handleDeleteEvent}
          onCreateEvent={handleCreateEvent}
          onViewEvent={handleViewEvent}
        />
      </div>

      {/* Create Event Modal */}
      <EventModal
        isOpen={showCreateModal}
        onClose={handleModalClose}
        onSubmit={handleCreateEventSubmit}
        isLoading={createEventMutation.isPending}
        title="Create New Event"
      />

      {/* Edit Event Modal */}
      <EventModal
        isOpen={showEditModal}
        onClose={handleModalClose}
        onSubmit={handleEditEventSubmit}
        isLoading={updateEventMutation.isPending}
        event={selectedEvent || undefined}
        title="Edit Event"
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmationModal
        isOpen={showDeleteModal}
        onClose={handleModalClose}
        onConfirm={handleDeleteConfirm}
        isLoading={deleteEventMutation.isPending}
        event={selectedEvent}
      />
    </div>
  );
};

export default AdminDashboard;
