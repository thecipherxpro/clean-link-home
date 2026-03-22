import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import PortalHeader from '@/components/PortalHeader';
import { MobileAlertSheet } from '@/components/ui/mobile-alert-sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Users, XCircle, ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BookingFull } from './BookingDetailShared';
import {
  MapSection, StatusBadge, ServiceDetailsSection,
  PropertyDetailsSection, ReceiptSection, ReferenceSection, SectionDivider,
} from './BookingDetailShared';

const PostedBookingDetail = ({ booking }: { booking: BookingFull }) => {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { toast } = useToast();
  const pt = language === 'pt';
  const addr = booking.addresses;

  const [appCount, setAppCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [cancelling, setCancelling] = useState(false);
  const [cancelSheet, setCancelSheet] = useState(false);

  useEffect(() => {
    supabase.from('job_applications').select('id, status').eq('booking_id', booking.id)
      .then(({ data }) => {
        const apps = data || [];
        setAppCount(apps.length);
        setPendingCount(apps.filter(a => a.status === 'pending').length);
      });
  }, [booking.id]);

  const handleCancel = async () => {
    setCancelling(true);
    await supabase.from('bookings').update({ status: 'cancelled' }).eq('id', booking.id);
    toast({ title: pt ? 'Reserva cancelada' : 'Booking cancelled' });
    navigate('/customer/bookings');
  };

  return (
    <div className="min-h-[100dvh] bg-background pb-8">
      <PortalHeader title={pt ? 'Trabalho publicado' : 'Posted Job'} showBack />

      <div className="pt-4">
        {/* Map */}
        <div className="px-5">
          {addr && <MapSection street={addr.street} city={addr.city} postalCode={addr.postal_code} />}

          {/* Status + Price hero */}
          <div className="flex items-center justify-between mt-5 mb-5">
            <StatusBadge status={booking.status} language={language} />
            <p className="text-2xl font-black text-foreground">€{Number(booking.total_price).toFixed(2)}</p>
          </div>

          {/* Applicants CTA Card */}
          <button
            onClick={() => navigate(`/customer/booking/${booking.id}/applicants`)}
            className="w-full flex items-center gap-3.5 p-4 rounded-2xl border border-[hsl(var(--purple-icon)/0.2)] bg-card mb-2 active:scale-[0.98] transition-all"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[hsl(var(--purple-icon)/0.1)]">
              <Users className="h-5 w-5 text-[hsl(var(--purple-icon))]" />
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-[15px] font-bold text-foreground">
                {pt ? 'Candidatos' : 'Applicants'}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {appCount} {pt ? 'candidatos' : 'applicants'}
                {pendingCount > 0 && ` · ${pendingCount} ${pt ? 'pendentes' : 'pending'}`}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {pendingCount > 0 && (
                <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 border-0 text-[10px] font-bold rounded-full">
                  {pendingCount}
                </Badge>
              )}
              <ChevronRight className="h-4.5 w-4.5 text-muted-foreground/30" />
            </div>
          </button>
        </div>

        <SectionDivider />
        <ServiceDetailsSection booking={booking} language={language} />
        <SectionDivider />
        <PropertyDetailsSection booking={booking} language={language} />
        <SectionDivider />
        <ReceiptSection booking={booking} language={language} />
        <SectionDivider />
        <ReferenceSection booking={booking} language={language} />

        {/* Cancel */}
        <div className="px-5 mt-5">
          <Button
            variant="outline"
            className="w-full rounded-xl gap-2 text-destructive border-destructive/30 hover:bg-destructive/10 h-12 mb-4"
            onClick={() => setCancelSheet(true)}
          >
            <XCircle className="h-4 w-4" />
            {pt ? 'Cancelar Reserva' : 'Cancel Booking'}
          </Button>
        </div>
      </div>

      <MobileAlertSheet
        open={cancelSheet}
        onOpenChange={setCancelSheet}
        title={pt ? 'Cancelar reserva?' : 'Cancel booking?'}
        description={pt ? 'Tem a certeza que deseja cancelar esta reserva?' : 'Are you sure you want to cancel this booking?'}
        actionLabel={pt ? 'Sim, cancelar' : 'Yes, cancel'}
        cancelLabel={pt ? 'Voltar' : 'Go back'}
        onAction={handleCancel}
        destructive
      />
    </div>
  );
};

export default PostedBookingDetail;
