import { useLanguage } from '@/i18n/LanguageContext';
import BottomNav from '@/components/BottomNav';
import { MessageCircle } from 'lucide-react';

const CustomerChat = () => {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="px-5 pt-12">
        <h1 className="mb-6 text-2xl font-bold text-foreground">{t('chat')}</h1>
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <MessageCircle className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">No conversations yet</p>
        </div>
      </div>
      <BottomNav />
    </div>
  );
};

export default CustomerChat;
