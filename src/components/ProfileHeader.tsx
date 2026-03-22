import { useRef, useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import StarRating from '@/components/StarRating';
import ProfileBadge from '@/components/ProfileBadge';
import { Camera, Loader2, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ProfileBadgeDef } from '@/lib/profile-badges';

interface ProfileStat {
  value: string | number;
  label: string;
}

interface ProfileHeaderProps {
  userId?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  avatarUrl?: string | null;
  role: 'customer' | 'provider';
  avgRating: number;
  reviewCount: number;
  badges?: ProfileBadgeDef[];
  stats?: ProfileStat[];
  editable?: boolean;
  onAvatarChange?: (newUrl: string) => void;
}

const ProfileHeader = ({
  userId,
  firstName = '',
  lastName = '',
  email,
  avatarUrl,
  role,
  avgRating,
  reviewCount,
  badges = [],
  stats = [],
  editable = false,
  onAvatarChange,
}: ProfileHeaderProps) => {
  const { language } = useLanguage();
  const pt = language === 'pt';
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [localAvatar, setLocalAvatar] = useState(avatarUrl || '');

  const initials =
    `${(firstName[0] || '').toUpperCase()}${(lastName[0] || '').toUpperCase()}` || '?';

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId || !editable) return;
    setUploading(true);
    const ext = file.name.split('.').pop();
    const path = `${userId}/avatar.${ext}`;
    const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
    if (error) {
      toast({ title: pt ? 'Erro' : 'Error', description: error.message, variant: 'destructive' });
      setUploading(false);
      return;
    }
    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path);
    const newUrl = `${publicUrl}?t=${Date.now()}`;
    setLocalAvatar(newUrl);
    await supabase.from('profiles').update({ avatar_url: newUrl }).eq('user_id', userId);
    onAvatarChange?.(newUrl);
    setUploading(false);
    toast({ title: pt ? 'Sucesso' : 'Success' });
  };

  const displayAvatar = localAvatar || avatarUrl || '';

  return (
    <div className="flex flex-col items-center pt-10 pb-4 px-5">
      {/* Avatar */}
      <button
        onClick={() => editable && fileInputRef.current?.click()}
        className="relative group mb-3"
        disabled={uploading || !editable}
      >
        <Avatar className="h-24 w-24 border-[3px] border-foreground">
          <AvatarImage src={displayAvatar} />
          <AvatarFallback className="bg-foreground text-background font-bold text-2xl">
            {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : initials}
          </AvatarFallback>
        </Avatar>
        {editable && (
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity">
            <Camera className="h-6 w-6 text-white" />
          </div>
        )}
        {/* Badge icon overlay */}
        {badges.length > 0 && (() => {
          const topBadge = badges[0];
          const BadgeIcon: LucideIcon = topBadge.icon;
          return (
            <div className={cn(
              'absolute -bottom-1 -right-1 h-8 w-8 rounded-full border-2 border-background flex items-center justify-center shadow-md',
              role === 'provider'
                ? 'bg-[hsl(var(--purple-icon))]'
                : 'bg-emerald-500'
            )}>
              <BadgeIcon className="h-4 w-4 text-white" />
            </div>
          );
        })()}
      </button>
      {editable && (
        <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
      )}

      {/* Name */}
      <h1 className="text-xl font-bold text-foreground">
        {firstName} {lastName}
      </h1>

      {/* Email */}
      {email && (
        <p className="text-sm text-muted-foreground mt-0.5">{email}</p>
      )}

      {/* Rating */}
      <div className="flex items-center gap-1.5 mt-2">
        <StarRating
          rating={reviewCount > 0 ? avgRating : 0}
          size="sm"
          variant={role === 'provider' ? 'provider' : 'customer'}
        />
        {reviewCount > 0 ? (
          <>
            <span className="text-sm font-medium text-foreground">{avgRating.toFixed(1)}</span>
            <span className="text-xs text-muted-foreground">({reviewCount} {pt ? 'avaliações' : 'reviews'})</span>
          </>
        ) : (
          <span className="text-xs text-muted-foreground italic">
            {pt ? 'Sem avaliações' : 'No reviews'}
          </span>
        )}
      </div>

      {/* Badges */}
      {badges.length > 0 && (
        <div className="flex flex-wrap justify-center gap-1.5 mt-3">
          {badges.map((b, i) => (
            <ProfileBadge key={i} icon={b.icon} label={pt ? b.labelPt : b.label} colorClass={b.colorClass} />
          ))}
        </div>
      )}

      {/* Stats row */}
      {stats.length > 0 && (
        <div className="grid gap-2 mt-5 w-full" style={{ gridTemplateColumns: `repeat(${Math.min(stats.length, 3)}, 1fr)` }}>
          {stats.map((s, i) => (
            <div
              key={i}
              className="flex flex-col items-center rounded-2xl border border-border bg-card py-3 px-2"
            >
              <span className="text-lg font-bold text-foreground">{s.value}</span>
              <span className="text-[11px] text-muted-foreground mt-0.5 text-center leading-tight">{s.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProfileHeader;
