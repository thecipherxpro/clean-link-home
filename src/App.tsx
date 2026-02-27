import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/i18n/LanguageContext";
import { AuthProvider } from "@/contexts/AuthContext";

import Index from "./pages/Index";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Onboarding from "./pages/Onboarding";
import NotFound from "./pages/NotFound";

// Customer
import CustomerHome from "./pages/customer/CustomerHome";
import CustomerBook from "./pages/customer/CustomerBook";
import CustomerBookings from "./pages/customer/CustomerBookings";
import CustomerChat from "./pages/customer/CustomerChat";
import CustomerProfile from "./pages/customer/CustomerProfile";
import CustomerAddresses from "./pages/customer/CustomerAddresses";

// Provider
import ProviderDashboard from "./pages/provider/ProviderDashboard";
import ProviderJobs from "./pages/provider/ProviderJobs";
import ProviderBookings from "./pages/provider/ProviderBookings";
import ProviderWallet from "./pages/provider/ProviderWallet";
import ProviderProfile from "./pages/provider/ProviderProfile";

// Admin
import AdminLayout from "./pages/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminPricing from "./pages/admin/AdminPricing";
import AdminBookings from "./pages/admin/AdminBookings";
import AdminAnalytics from "./pages/admin/AdminAnalytics";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/onboarding" element={<Onboarding />} />

              {/* Customer routes */}
              <Route path="/customer" element={<CustomerHome />} />
              <Route path="/customer/book" element={<CustomerBook />} />
              <Route path="/customer/bookings" element={<CustomerBookings />} />
              <Route path="/customer/chat" element={<CustomerChat />} />
              <Route path="/customer/profile" element={<CustomerProfile />} />
              <Route path="/customer/addresses" element={<CustomerAddresses />} />

              {/* Provider routes */}
              <Route path="/provider" element={<ProviderDashboard />} />
              <Route path="/provider/jobs" element={<ProviderJobs />} />
              <Route path="/provider/bookings" element={<ProviderBookings />} />
              <Route path="/provider/wallet" element={<ProviderWallet />} />
              <Route path="/provider/profile" element={<ProviderProfile />} />

              {/* Admin routes */}
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboard />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="pricing" element={<AdminPricing />} />
                <Route path="bookings" element={<AdminBookings />} />
                <Route path="analytics" element={<AdminAnalytics />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
