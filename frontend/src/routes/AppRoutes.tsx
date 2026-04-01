import React, { Suspense, lazy } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'

// Layouts & Guards
import ProtectedRoute from '../components/layout/ProtectedRoute'
import AdminGuard from '../components/layout/AdminGuard'
import LoadingSpinner from '../components/common/LoadingSpinner'

// Auth Pages
import Login from '../pages/auth/Login'
import Register from '../pages/auth/Register'
import VerifyEmail from '../pages/auth/VerifyEmail'
import ForgotPassword from '../pages/auth/ForgotPassword'
import ResetPassword from '../pages/auth/ResetPassword'

// Admin Pages
import AdminDashboard from '../pages/admin/AdminDashboard'
import AllBookings from '../pages/admin/AllBookings'
import BookingLogs from '../pages/admin/BookingLogs'
import ManageEvents from '../pages/admin/ManageEvents'
import VerifyReceipts from '../pages/admin/VerifyReceipts'

// Event Pages
import EventsList from '../pages/events/EventsList'
import EventDetail from '../pages/events/EventDetail'

// User Pages
import Profile from '../pages/user/Profile'
import MyBookings from '../pages/user/bookings/MyBookings'
import BookingDetail from '../pages/user/bookings/BookingDetail'
import CreateBooking from '../pages/user/bookings/CreateBooking'
import UploadReceipt from '../pages/user/bookings/UploadReceipt'
import ReceiptDetail from '../pages/user/bookings/ReceiptDetail'
import NotFound from '../pages/NotFound'

/**
 * AppRoutes Component
 * 
 * Defines the entire routing structure of the application.
 * - Public routes are accessible to everyone.
 * - Auth routes are for login/registration.
 * - Protected routes require authentication.
 * - Admin routes require admin role.
 */
const AppRoutes: React.FC = () => {
  return (
    <Suspense fallback={<LoadingSpinner fullPage label="Loading system..." />}>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<EventsList />} />
        <Route path="/events/:id" element={<EventDetail />} />

        {/* Auth Routes */}
        <Route path="/auth">
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="verify-email" element={<VerifyEmail />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />
        </Route>

        {/* Protected User Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/bookings">
            <Route index element={<MyBookings />} />
            <Route path="create/:eventId" element={<CreateBooking />} />
            <Route path=":id" element={<BookingDetail />} />
            <Route path=":id/receipt" element={<UploadReceipt />} />
          </Route>
          <Route path="/profile" element={<Profile />} />

          {/* Admin Routes */}
          <Route element={<AdminGuard />}>
            <Route path="/admin">
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="events" element={<ManageEvents />} />
              <Route path="bookings" element={<AllBookings />} />
              <Route path="logs" element={<BookingLogs />} />
              <Route path="verify-receipts" element={<VerifyReceipts />} />
            </Route>
          </Route>
        </Route>

        {/* Error Routes */}
        <Route path="/404" element={<NotFound />} />
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Routes>
    </Suspense>
  )
}

export default AppRoutes
