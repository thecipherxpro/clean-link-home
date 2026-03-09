import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import {
  ChevronDown, ChevronUp, Search, BookOpen, Calendar, MapPin,
  MessageCircle, CreditCard, HelpCircle, Sparkles, Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface FAQItem {
  q: string;
  a: string;
  icon: React.ElementType;
}

const customerFAQs: FAQItem[] = [
  {
    icon: BookOpen,
    q: 'How do I book a cleaning?',
    a: 'Tap "Book Now" from your home screen, select an address, choose a package and extras, pick a date & time, then post your booking to the market. A provider will apply and you can accept them.',
  },
  {
    icon: MapPin,
    q: 'How do I add or manage addresses?',
    a: 'Go to "Addresses" from your home screen or the menu. You can add up to 5 addresses with property details, pet info, and special instructions.',
  },
  {
    icon: Calendar,
    q: 'How do I view my bookings?',
    a: 'Tap "Bookings" in the bottom navigation. You\'ll see all your bookings organized by status — active, upcoming, and past.',
  },
  {
    icon: MessageCircle,
    q: 'How do I chat with my provider?',
    a: 'Once a provider is assigned to your booking, tap "Chat" from the bottom nav or from the booking details to send messages directly.',
  },
  {
    icon: Sparkles,
    q: 'What are extras?',
    a: 'Extras are additional services like window cleaning, blinds cleaning, or drawer cleaning. Each adds extra time and cost to your booking.',
  },
  {
    icon: Shield,
    q: 'How do I cancel a booking?',
    a: 'Open the booking details and tap "Cancel". Note that cancellations may be subject to the cancellation policy depending on timing.',
  },
  {
    icon: CreditCard,
    q: 'How is pricing calculated?',
    a: 'Pricing is based on the package (apartment size), plus any extras you add. The total price and estimated time are shown before you confirm.',
  },
  {
    icon: HelpCircle,
    q: 'What if I need to reschedule?',
    a: 'You can cancel and rebook, or contact your assigned provider through chat to discuss schedule changes.',
  },
];

const providerFAQs: FAQItem[] = [
  {
    icon: BookOpen,
    q: 'How do I find jobs?',
    a: 'Go to "Jobs" from your home screen or bottom nav. Browse available jobs in the market, filter by city, and apply with a message introducing yourself.',
  },
  {
    icon: Sparkles,
    q: 'How do I apply for a job?',
    a: 'Open a job listing, review the details (address, package, schedule), then tap "Apply". Add a brief message to stand out to the customer.',
  },
  {
    icon: Calendar,
    q: 'How do I manage my bookings?',
    a: 'Tap "Bookings" in the bottom nav to see your accepted jobs. Use the active job screen to update status as you progress through the cleaning.',
  },
  {
    icon: MessageCircle,
    q: 'How do I chat with customers?',
    a: 'Once assigned to a booking, tap "Chat" to communicate with the customer about any details, access instructions, or schedule changes.',
  },
  {
    icon: CreditCard,
    q: 'How do earnings work?',
    a: 'Your earnings are tracked in your Wallet. After completing a job, the payment is added to your balance. You can view all transactions and request withdrawals.',
  },
  {
    icon: Shield,
    q: 'How do I update my job status?',
    a: 'On the active job screen, use the status stepper to mark progress: On the Way → Arrived → Job Started → In Progress → Completed.',
  },
  {
    icon: HelpCircle,
    q: 'Can I request extra time?',
    a: 'Yes! During an active job, you can request extra time. The customer will be notified and can approve or decline the extension.',
  },
  {
    icon: MapPin,
    q: 'How do I build my profile?',
    a: 'Go to your Profile from the menu. Add a bio, your experience, transport method, and a profile photo to attract more customers.',
  },
];

const customerFAQsPt: FAQItem[] = [
  {
    icon: BookOpen,
    q: 'Como faço uma reserva?',
    a: 'Toque em "Reservar Agora" no ecrã inicial, selecione um endereço, escolha o pacote e extras, defina a data e hora, e publique no mercado.',
  },
  {
    icon: MapPin,
    q: 'Como adiciono ou giro endereços?',
    a: 'Vá a "Endereços" no ecrã inicial ou menu. Pode adicionar até 5 endereços com detalhes do imóvel e instruções especiais.',
  },
  {
    icon: Calendar,
    q: 'Como vejo as minhas reservas?',
    a: 'Toque em "Reservas" na navegação inferior. Verá todas as reservas organizadas por estado — ativas, futuras e passadas.',
  },
  {
    icon: MessageCircle,
    q: 'Como falo com o prestador?',
    a: 'Quando um prestador é atribuído, toque em "Chat" na navegação inferior ou nos detalhes da reserva para enviar mensagens.',
  },
  {
    icon: Sparkles,
    q: 'O que são extras?',
    a: 'Extras são serviços adicionais como limpeza de janelas, estores ou gavetas. Cada um adiciona tempo e custo extra.',
  },
  {
    icon: Shield,
    q: 'Como cancelo uma reserva?',
    a: 'Abra os detalhes da reserva e toque em "Cancelar". Cancelamentos podem estar sujeitos à política de cancelamento.',
  },
  {
    icon: CreditCard,
    q: 'Como é calculado o preço?',
    a: 'O preço baseia-se no pacote (tamanho do apartamento) mais extras. O total e tempo estimado são mostrados antes de confirmar.',
  },
  {
    icon: HelpCircle,
    q: 'E se precisar de reagendar?',
    a: 'Pode cancelar e reservar novamente, ou contactar o prestador pelo chat para discutir alterações.',
  },
];

const providerFAQsPt: FAQItem[] = [
  {
    icon: BookOpen,
    q: 'Como encontro trabalhos?',
    a: 'Vá a "Trabalhos" no ecrã inicial ou navegação inferior. Pesquise trabalhos disponíveis, filtre por cidade e candidate-se.',
  },
  {
    icon: Sparkles,
    q: 'Como me candidato a um trabalho?',
    a: 'Abra um trabalho, reveja os detalhes e toque em "Candidatar-se". Adicione uma mensagem breve para se destacar.',
  },
  {
    icon: Calendar,
    q: 'Como giro as minhas reservas?',
    a: 'Toque em "Reservas" na navegação inferior para ver os trabalhos aceites. Use o ecrã de trabalho ativo para atualizar o estado.',
  },
  {
    icon: MessageCircle,
    q: 'Como falo com clientes?',
    a: 'Quando atribuído a uma reserva, toque em "Chat" para comunicar com o cliente sobre detalhes ou alterações.',
  },
  {
    icon: CreditCard,
    q: 'Como funcionam os ganhos?',
    a: 'Os ganhos são rastreados na Carteira. Após concluir um trabalho, o pagamento é adicionado ao saldo.',
  },
  {
    icon: Shield,
    q: 'Como atualizo o estado do trabalho?',
    a: 'No ecrã do trabalho ativo, use o stepper: A Caminho → Chegou → Trabalho Iniciado → Em Progresso → Concluído.',
  },
  {
    icon: HelpCircle,
    q: 'Posso pedir tempo extra?',
    a: 'Sim! Durante um trabalho ativo, pode pedir tempo extra. O cliente será notificado e pode aprovar ou recusar.',
  },
  {
    icon: MapPin,
    q: 'Como melhoro o meu perfil?',
    a: 'Vá ao Perfil no menu. Adicione bio, experiência, transporte e foto para atrair mais clientes.',
  },
];

const HelpPage = () => {
  const { t, language } = useLanguage();
  const { role } = useAuth();
  const navigate = useNavigate();
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const [query, setQuery] = useState('');

  const pt = language === 'pt';
  const isProvider = role === 'provider';

  const faqs = isProvider
    ? (pt ? providerFAQsPt : providerFAQs)
    : (pt ? customerFAQsPt : customerFAQs);

  const filtered = query.trim()
    ? faqs.filter((f) => f.q.toLowerCase().includes(query.toLowerCase()) || f.a.toLowerCase().includes(query.toLowerCase()))
    : faqs;

  const toggle = (i: number) => {
    if (navigator.vibrate) navigator.vibrate(8);
    setOpenIdx(openIdx === i ? null : i);
  };

  return (
    <div className="min-h-[100dvh] pb-nav bg-background">
      <PortalHeader title={pt ? 'Ajuda' : 'Help'} showBack />

      <div className="px-5 pt-4 space-y-4">
        {/* Hero */}
        <div className="rounded-2xl bg-gradient-to-br from-[hsl(var(--purple-icon))] to-[hsl(var(--purple-icon)/0.7)] p-5 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm">
            <HelpCircle className="h-7 w-7 text-white" />
          </div>
          <h2 className="text-lg font-bold text-white">
            {pt ? 'Como podemos ajudar?' : 'How can we help?'}
          </h2>
          <p className="mt-1 text-sm text-white/70">
            {pt
              ? 'Encontre respostas às perguntas mais frequentes'
              : 'Find answers to the most common questions'}
          </p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setOpenIdx(null); }}
            placeholder={pt ? 'Pesquisar perguntas...' : 'Search questions...'}
            className="w-full rounded-xl border border-border bg-card py-3 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[hsl(var(--purple-icon)/0.3)]"
          />
        </div>

        {/* FAQ List */}
        <div className="space-y-2">
          {filtered.length === 0 && (
            <div className="rounded-2xl border border-border bg-card p-8 text-center">
              <HelpCircle className="mx-auto mb-2 h-10 w-10 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">
                {pt ? 'Nenhum resultado encontrado' : 'No results found'}
              </p>
            </div>
          )}
          {filtered.map((faq, i) => {
            const isOpen = openIdx === i;
            const Icon = faq.icon;
            return (
              <button
                key={i}
                onClick={() => toggle(i)}
                className={cn(
                  'w-full rounded-2xl border bg-card text-left transition-all active:scale-[0.99]',
                  isOpen ? 'border-[hsl(var(--purple-icon)/0.3)] shadow-sm' : 'border-border'
                )}
              >
                <div className="flex items-center gap-3 p-4">
                  <div className={cn(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors',
                    isOpen ? 'bg-[hsl(var(--purple-icon-bg)/0.12)]' : 'bg-muted/50'
                  )}>
                    <Icon className={cn('h-4.5 w-4.5', isOpen ? 'text-[hsl(var(--purple-icon))]' : 'text-muted-foreground')} />
                  </div>
                  <span className="flex-1 text-[13px] font-semibold text-foreground leading-snug">{faq.q}</span>
                  {isOpen
                    ? <ChevronUp className="h-4 w-4 shrink-0 text-[hsl(var(--purple-icon))]" />
                    : <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                  }
                </div>
                {isOpen && (
                  <div className="px-4 pb-4 pt-0">
                    <div className="ml-12 border-t border-border pt-3">
                      <p className="text-[13px] leading-relaxed text-muted-foreground">{faq.a}</p>
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Contact Banner */}
        <div className="rounded-2xl border border-border bg-card p-5 text-center">
          <p className="text-sm font-semibold text-foreground">
            {pt ? 'Ainda precisa de ajuda?' : 'Still need help?'}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {pt ? 'Contacte-nos pelo chat ou email' : 'Reach out via chat or email'}
          </p>
          <button
            onClick={() => navigate(isProvider ? '/provider/chat' : '/customer/chat')}
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[hsl(var(--purple-icon))] px-5 py-2.5 text-sm font-bold text-white transition-all active:scale-[0.97]"
          >
            <MessageCircle className="h-4 w-4" />
            {pt ? 'Enviar Mensagem' : 'Send Message'}
          </button>
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

export default HelpPage;
