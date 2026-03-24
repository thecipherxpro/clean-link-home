import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LanguageProvider } from "@/i18n/LanguageContext";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import UpdatePrompt from "@/components/UpdatePrompt";
import PullToRefresh from "@/components/PullToRefresh";
import { PushNotificationPrompt } from "@/components/PushNotificationPrompt";

import Home from "./pages/Home";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Onboarding from "./pages/Onboarding";
import ProviderOnboarding from "./pages/ProviderOnboarding";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";
import InstallPage from "./pages/Install";
import BookingDetail from "./pages/BookingDetail";
import HelpPage from "./pages/HelpPage";
import NotificationsPage from "./pages/notifications/NotificationsPage";
import PublicProfile from "./pages/shared/PublicProfile";

// Customer
import CustomerHome from "./pages/customer/CustomerHome";
import CustomerBook from "./pages/customer/CustomerBook";
import CustomerBookings from "./pages/customer/CustomerBookings";
import CustomerChat from "./pages/customer/CustomerChat";
import CustomerProfile from "./pages/customer/CustomerProfile";
import CustomerAddresses from "./pages/customer/CustomerAddresses";
import CustomerSettings from "./pages/customer/CustomerSettings";
import CustomerPayments from "./pages/customer/CustomerPayments";
import CustomerActiveJob from "./pages/customer/CustomerActiveJob";
import CustomerScheduleDetail from "./pages/customer/CustomerScheduleDetail";
import CustomerApplicants from "./pages/customer/CustomerApplicants";

// Provider
import ProviderDashboard from "./pages/provider/ProviderDashboard";
import ProviderJobs from "./pages/provider/ProviderJobs";
import ProviderBookings from "./pages/provider/ProviderBookings";
import ProviderWallet from "./pages/provider/ProviderWallet";
import ProviderProfile from "./pages/provider/ProviderProfile";
import ProviderSettings from "./pages/provider/ProviderSettings";
import ProviderChat from "./pages/provider/ProviderChat";
import ProviderActiveJob from "./pages/provider/ProviderActiveJob";
import ProviderActive from "./pages/provider/ProviderActive";
import ProviderJobDetail from "./pages/provider/ProviderJobDetail";
import ProviderBookingDetail from "./pages/provider/ProviderBookingDetail";
import ProviderRecurringJobDetail from "./pages/provider/ProviderRecurringJobDetail";

// Admin
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminPricing from "./pages/admin/AdminPricing";
import AdminBookings from "./pages/admin/AdminBookings";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import AdminFinance from "./pages/admin/AdminFinance";
import AdminProfile from "./pages/admin/AdminProfile";
import AdminBanners from "./pages/admin/AdminBanners";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: true,
      retry: 1,
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <UpdatePrompt />
        
        <BrowserRouter>
          <AuthProvider>
            <PushNotificationPrompt />
            <PullToRefresh>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/redirect" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/login" element={<Navigate to="/auth" replace />} />
              <Route path="/signup" element={<Navigate to="/auth" replace />} />
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/provider-onboarding" element={<ProviderOnboarding />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/install" element={<InstallPage />} />

              <Route path="/profile/:userId" element={<PublicProfile />} />
              <Route path="/provider-profile/:userId" element={<PublicProfile />} />

              {/* Customer routes */}
              <Route path="/customer" element={<ProtectedRoute allowedRoles={['customer']}><CustomerHome /></ProtectedRoute>} />
              <Route path="/customer/book" element={<ProtectedRoute allowedRoles={['customer']}><CustomerBook /></ProtectedRoute>} />
              <Route path="/customer/bookings" element={<ProtectedRoute allowedRoles={['customer']}><CustomerBookings /></ProtectedRoute>} />
              <Route path="/customer/chat" element={<ProtectedRoute allowedRoles={['customer']}><CustomerChat /></ProtectedRoute>} />
              <Route path="/customer/profile" element={<ProtectedRoute allowedRoles={['customer']}><CustomerProfile /></ProtectedRoute>} />
              <Route path="/customer/addresses" element={<ProtectedRoute allowedRoles={['customer']}><CustomerAddresses /></ProtectedRoute>} />
              <Route path="/customer/settings" element={<ProtectedRoute allowedRoles={['customer']}><CustomerSettings /></ProtectedRoute>} />
              <Route path="/customer/payments" element={<ProtectedRoute allowedRoles={['customer']}><CustomerPayments /></ProtectedRoute>} />
              <Route path="/customer/booking/:bookingId" element={<ProtectedRoute allowedRoles={['customer']}><BookingDetail /></ProtectedRoute>} />
              <Route path="/customer/booking/:bookingId/applicants" element={<ProtectedRoute allowedRoles={['customer']}><CustomerApplicants /></ProtectedRoute>} />
              <Route path="/customer/active-job/:bookingId" element={<ProtectedRoute allowedRoles={['customer']}><CustomerActiveJob /></ProtectedRoute>} />
              <Route path="/customer/schedule/:scheduleId" element={<ProtectedRoute allowedRoles={['customer']}><CustomerScheduleDetail /></ProtectedRoute>} />
              <Route path="/customer/help" element={<ProtectedRoute allowedRoles={['customer']}><HelpPage /></ProtectedRoute>} />
              <Route path="/customer/notifications" element={<ProtectedRoute allowedRoles={['customer']}><NotificationsPage /></ProtectedRoute>} />
              <Route path="/customer/schedules" element={<Navigate to="/customer/bookings" replace />} />
              <Route path="/customer/active" element={<Navigate to="/customer/bookings" replace />} />
              <Route path="/customer/posted-jobs" element={<Navigate to="/customer/bookings" replace />} />

              {/* Provider routes */}
              <Route path="/provider" element={<ProtectedRoute allowedRoles={['provider']}><ProviderDashboard /></ProtectedRoute>} />
              <Route path="/provider/jobs" element={<ProtectedRoute allowedRoles={['provider']}><ProviderJobs /></ProtectedRoute>} />
              <Route path="/provider/bookings" element={<ProtectedRoute allowedRoles={['provider']}><ProviderBookings /></ProtectedRoute>} />
              <Route path="/provider/active" element={<ProtectedRoute allowedRoles={['provider']}><ProviderActive /></ProtectedRoute>} />
              <Route path="/provider/wallet" element={<ProtectedRoute allowedRoles={['provider']}><ProviderWallet /></ProtectedRoute>} />
              <Route path="/provider/profile" element={<ProtectedRoute allowedRoles={['provider']}><ProviderProfile /></ProtectedRoute>} />
              <Route path="/provider/chat" element={<ProtectedRoute allowedRoles={['provider']}><ProviderChat /></ProtectedRoute>} />
              <Route path="/provider/active-job/:bookingId" element={<ProtectedRoute allowedRoles={['provider']}><ProviderActiveJob /></ProtectedRoute>} />
              <Route path="/provider/job/:bookingId" element={<ProtectedRoute allowedRoles={['provider']}><ProviderJobDetail /></ProtectedRoute>} />
              <Route path="/provider/booking/:bookingId" element={<ProtectedRoute allowedRoles={['provider']}><ProviderBookingDetail /></ProtectedRoute>} />
              <Route path="/provider/recurring-job/:scheduleId" element={<ProtectedRoute allowedRoles={['provider']}><ProviderRecurringJobDetail /></ProtectedRoute>} />
              <Route path="/provider/settings" element={<ProtectedRoute allowedRoles={['provider']}><ProviderSettings /></ProtectedRoute>} />
              <Route path="/provider/help" element={<ProtectedRoute allowedRoles={['provider']}><HelpPage /></ProtectedRoute>} />
              <Route path="/provider/notifications" element={<ProtectedRoute allowedRoles={['provider']}><NotificationsPage /></ProtectedRoute>} />
              <Route path="/provider/booking/:bookingId" element={<ProtectedRoute allowedRoles={['provider']}><BookingDetail /></ProtectedRoute>} />

              {/* Admin routes */}
              <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminLayout /></ProtectedRoute>}>
                <Route index element={<AdminDashboard />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="pricing" element={<AdminPricing />} />
                <Route path="bookings" element={<AdminBookings />} />
                <Route path="analytics" element={<AdminAnalytics />} />
                <Route path="finance" element={<AdminFinance />} />
                <Route path="banners" element={<AdminBanners />} />
                <Route path="profile" element={<AdminProfile />} />
                <Route path="notifications" element={<NotificationsPage />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
            </PullToRefresh>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
