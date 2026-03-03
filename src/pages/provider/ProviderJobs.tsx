import { useState, useEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  MobileSheet,
  MobileSheetContent,
  MobileSheetHeader,
  MobileSheetTitle,
  MobileSheetBody,
  MobileSheetFooter,
} from '@/components/ui/mobile-sheet';
import { Textarea } from '@/components/ui/textarea';
import JobDetailSheet from '@/components/JobDetailSheet';
import { useToast } from '@/hooks/use-toast';
import { Briefcase, MapPin, Calendar, Clock, PawPrint, Home, Building2, Send, ChevronRight } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/types';
import { formatTime12h } from '@/lib/utils';

type Booking = Tables<'bookings'>;

interface CustomerProfile {
  first_name: string;
  last_name: string;
  avatar_url: string | null;
  phone?: string | null;
}

interface JobWithDetails extends Booking {
  addresses?: { label: string; street: string; city: string; postal_code?: string; state_province?: string | null; country?: string | null; property_type: string; num_bedrooms: number; has_pets: boolean; pet_type?: string | null; pet_caged?: boolean | null; instructions?: string | null; contact_name?: string | null; contact_phone?: string | null; is_self?: boolean } | null;
  packages?: { name_en: string; name_pt: string; base_time_minutes: number } | null;
  customer_profile?: CustomerProfile | null;
}

const ProviderJobs = () => {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();

  const [jobs, setJobs] = useState<JobWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<JobWithDetails | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [applySheetOpen, setApplySheetOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [applying, setApplying] = useState(false);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());

  const fetchJobs = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('bookings')
      .select('*, addresses(label, street, city, postal_code, state_province, country, property_type, num_bedrooms, has_pets, pet_type, pet_caged, instructions, contact_name, contact_phone, is_self), packages(name_en, name_pt, base_time_minutes)')
      .eq('status', 'posted')
      .order('created_at', { ascending: false });

    setJobs((data as JobWithDetails[]) || []);

    const { data: myApps } = await supabase
      .from('job_applications')
      .select('booking_id')
      .eq('provider_id', user.id);
    setAppliedIds(new Set((myApps || []).map(a => a.booking_id)));

    setLoading(false);
  };

  useEffect(() => { fetchJobs(); }, [user]);

  const handleApply = async () => {
    if (!user || !selectedJob) return;
    setApplying(true);

    const { error } = await supabase.from('job_applications').insert({
      booking_id: selectedJob.id,
      provider_id: user.id,
      message: message.trim() || null,
    });

    setApplying(false);
    if (error) {
      toast({ title: t('error'), description: error.message, variant: 'destructive' });
    } else {
      toast({ title: t('application_sent') });
      setApplySheetOpen(false);
      setDetailOpen(false);
      setMessage('');
      fetchJobs();
    }
  };

  const openJobDetail = async (job: JobWithDetails) => {
    // Fetch customer profile for this booking
    const { data: profileData } = await supabase
      .from('profiles')
      .select('first_name, last_name, avatar_url, phone')
      .eq('user_id', job.customer_id)
      .single();

    const enrichedJob: JobWithDetails = {
      ...job,
      customer_profile: profileData || null,
    };

    setSelectedJob(enrichedJob);
    setDetailOpen(true);
  };

  const openApplySheet = () => {
    setDetailOpen(false);
    setMessage('');
    setTimeout(() => setApplySheetOpen(true), 300);
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={t('job_market')} showBack />
      <div className="px-5 pt-2">
        {loading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => <div key={i} className="h-32 rounded-2xl bg-muted animate-pulse" />)}
          </div>
        ) : jobs.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <Briefcase className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">{t('no_jobs')}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {jobs.map(job => <JobCard key={job.id} job={job} language={language} t={t} applied={appliedIds.has(job.id)} onTap={() => openJobDetail(job)} />)}
          </div>
        )}
      </div>

      <JobDetailSheet
        job={selectedJob}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        applied={selectedJob ? appliedIds.has(selectedJob.id) : false}
        isAccepted={false}
        onApply={openApplySheet}
      />

      {/* Apply Message Sheet */}
      <MobileSheet open={applySheetOpen} onOpenChange={setApplySheetOpen}>
        <MobileSheetContent>
          <MobileSheetHeader>
            <MobileSheetTitle>{t('apply_for_job')}</MobileSheetTitle>
          </MobileSheetHeader>
          <MobileSheetBody>
            <p className="text-sm text-muted-foreground mb-3">{t('application_message')} ({t('optional')})</p>
            <Textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder={t('message_placeholder')}
              maxLength={500}
              rows={4}
              className="rounded-xl"
            />
          </MobileSheetBody>
          <MobileSheetFooter>
            <Button onClick={handleApply} disabled={applying} className="w-full rounded-xl gap-2">
              <Send className="h-4 w-4" />
              {applying ? t('loading') : t('apply_for_job')}
            </Button>
          </MobileSheetFooter>
        </MobileSheetContent>
      </MobileSheet>

      <BottomNav />
    </div>
  );
};

/* ── Extracted Job Card ── */
interface JobCardProps {
  job: JobWithDetails;
  language: string;
  t: (key: any) => string;
  applied: boolean;
  onTap: () => void;
}

const getBedroomLabel = (num: number, t: (key: any) => string) => {
  if (num === 0) return t('bachelor');
  return `${num} ${t('beds')}`;
};

const JobCard = ({ job, language, t, applied, onTap }: JobCardProps) => {
  const pkgName = job.packages ? (language === 'pt' ? job.packages.name_pt : job.packages.name_en) : '';
  return (
    <button
      onClick={onTap}
      className="w-full rounded-2xl border border-border bg-card p-4 text-left transition-all active:scale-[0.98]"
    >
      <div className="flex items-start justify-between mb-2">
        <div>
          <p className="font-semibold text-foreground">{pkgName}</p>
          {job.addresses && (
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" /> {job.addresses.city}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <p className="text-lg font-bold text-primary">€{Number(job.total_price).toFixed(2)}</p>
          <ChevronRight className="h-4 w-4 text-muted-foreground/40" />
        </div>
      </div>

      {job.addresses && (
        <div className="flex items-center gap-3 text-xs text-muted-foreground mb-2">
          {job.addresses.property_type === 'house' ? <Home className="h-3.5 w-3.5" /> : <Building2 className="h-3.5 w-3.5" />}
          <span>{t(job.addresses.property_type as any)}</span>
          <span>·</span>
          <span>{getBedroomLabel(job.addresses.num_bedrooms, t)}</span>
          {job.addresses.has_pets && <PawPrint className="h-3.5 w-3.5 text-amber-500" />}
        </div>
      )}

      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {job.scheduled_date}</span>
        <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {formatTime12h(job.scheduled_time)}</span>
      </div>

      {applied && (
        <Badge variant="secondary" className="mt-2 bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400">
          {t('status_applied')}
        </Badge>
      )}
    </button>
  );
};

export default ProviderJobs;
