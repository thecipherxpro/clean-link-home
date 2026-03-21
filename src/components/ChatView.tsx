import { useState, useEffect, useRef, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import BottomNav from '@/components/BottomNav';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Search, Send, ArrowLeft, MessageCircle } from 'lucide-react';
import { formatDistanceToNow, format, isToday, isYesterday } from 'date-fns';

interface Conversation {
  bookingId: string;
  otherUserId: string;
  otherName: string;
  otherInitials: string;
  lastMessage: string;
  lastAt: string;
  unread: number;
}

interface Message {
  id: string;
  content: string;
  sender_id: string;
  created_at: string;
  read: boolean;
}

const CHAT_STATUSES = ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress', 'completed'] as const;

/* ── Relative time helper ── */
const relativeTime = (dateStr: string) => {
  const d = new Date(dateStr);
  if (isToday(d)) return formatDistanceToNow(d, { addSuffix: false }).replace('about ', '') + ' ago';
  if (isYesterday(d)) return 'Yesterday';
  return format(d, 'MMM d');
};

/* ── Messages List (main screen) ── */
const MessagesList = ({
  conversations,
  loading,
  searchQuery,
  setSearchQuery,
  onOpenConvo,
  t,
}: {
  conversations: Conversation[];
  loading: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onOpenConvo: (c: Conversation) => void;
  t: (k: string) => string;
}) => {
  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    const q = searchQuery.toLowerCase();
    return conversations.filter(c =>
      c.otherName.toLowerCase().includes(q) || c.lastMessage.toLowerCase().includes(q)
    );
  }, [conversations, searchQuery]);

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col pb-nav">
      {/* Header */}
      <div className="px-5 pt-14 pb-3">
        <h1 className="text-[28px] font-bold text-foreground tracking-tight">
          {t('messages') || 'Messages'}
        </h1>
      </div>

      {/* Search */}
      <div className="px-5 pb-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-[18px] w-[18px] text-muted-foreground/50" />
          <Input
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={t('search_conversations') || 'Search conversations'}
            className="pl-10 h-11 rounded-xl bg-muted/50 border-0 text-sm placeholder:text-muted-foreground/50 focus-visible:ring-1 focus-visible:ring-ring"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 px-5">
        {loading ? (
          <div className="space-y-0">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex items-center gap-3 py-4">
                <div className="h-12 w-12 rounded-full bg-muted animate-pulse shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-28 bg-muted animate-pulse rounded" />
                  <div className="h-3 w-44 bg-muted animate-pulse rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="h-16 w-16 rounded-full bg-muted/60 flex items-center justify-center mb-4">
              <MessageCircle className="h-7 w-7 text-muted-foreground/40" />
            </div>
            <p className="text-sm text-muted-foreground">{t('no_conversations')}</p>
          </div>
        ) : (
          <div>
            {filtered.map((convo, i) => (
              <button
                key={convo.bookingId}
                onClick={() => onOpenConvo(convo)}
                className="flex w-full items-center gap-3 py-4 text-left active:bg-muted/30 transition-colors"
              >
                <Avatar className="h-12 w-12 shrink-0">
                  <AvatarFallback className="bg-muted text-muted-foreground font-semibold text-sm">
                    {convo.otherInitials}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-[15px] text-foreground">{convo.otherName}</p>
                    {convo.lastAt && (
                      <span className="text-xs text-muted-foreground shrink-0 ml-2">
                        {relativeTime(convo.lastAt)}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between mt-0.5">
                    <p className="text-sm text-muted-foreground truncate pr-2">
                      {convo.lastMessage || t('no_messages_yet')}
                    </p>
                    {convo.unread > 0 && (
                      <span className="h-2.5 w-2.5 rounded-full bg-foreground shrink-0" />
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
};

/* ── Chat Detail (conversation screen) ── */
const ChatDetail = ({
  convo,
  messages,
  user,
  newMsg,
  setNewMsg,
  sending,
  onSend,
  onBack,
  bottomRef,
}: {
  convo: Conversation;
  messages: Message[];
  user: { id: string } | null;
  newMsg: string;
  setNewMsg: (v: string) => void;
  sending: boolean;
  onSend: () => void;
  onBack: () => void;
  bottomRef: React.RefObject<HTMLDivElement>;
}) => {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      {/* Header */}
      <div className="flex items-center gap-3 bg-card px-4 py-3 pt-[max(env(safe-area-inset-top),12px)] border-b border-border/40">
        <button
          onClick={onBack}
          className="flex h-9 w-9 items-center justify-center rounded-full active:bg-muted transition-colors -ml-1"
        >
          <ArrowLeft className="h-5 w-5 text-foreground" />
        </button>
        <Avatar className="h-9 w-9 shrink-0">
          <AvatarFallback className="bg-muted text-muted-foreground text-xs font-semibold">
            {convo.otherInitials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-[15px] text-foreground truncate">{convo.otherName}</p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1.5 scrollbar-none">
        {messages.map((msg, i) => {
          const isMine = msg.sender_id === user?.id;
          const showTime = i === 0 || 
            new Date(msg.created_at).getTime() - new Date(messages[i-1].created_at).getTime() > 5 * 60_000;
          
          return (
            <div key={msg.id}>
              {showTime && (
                <p className="text-center text-[11px] text-muted-foreground/60 py-2">
                  {isToday(new Date(msg.created_at))
                    ? format(new Date(msg.created_at), 'h:mm a')
                    : format(new Date(msg.created_at), 'MMM d, h:mm a')}
                </p>
              )}
              <div className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[78%] px-3.5 py-2 ${
                    isMine
                      ? 'bg-foreground text-background rounded-2xl rounded-br-md'
                      : 'bg-muted text-foreground rounded-2xl rounded-bl-md'
                  }`}
                >
                  <p className="text-[14.5px] leading-snug whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-border/40 bg-card px-3 py-2.5 safe-bottom">
        <div className="flex items-end gap-2">
          <div className="flex-1 relative">
            <Input
              value={newMsg}
              onChange={e => setNewMsg(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && onSend()}
              placeholder="Type a message..."
              className="h-10 rounded-full bg-muted/50 border-0 px-4 text-sm placeholder:text-muted-foreground/50 focus-visible:ring-1 focus-visible:ring-ring"
              maxLength={1000}
            />
          </div>
          <Button
            onClick={onSend}
            disabled={sending || !newMsg.trim()}
            size="icon"
            className="h-10 w-10 rounded-full shrink-0"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

/* ── Main ChatView Controller ── */
const ChatView = () => {
  const { t } = useLanguage();
  const { user, role } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeBookingId, setActiveBookingId] = useState<string | null>(null);
  const [activeConvo, setActiveConvo] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMsg, setNewMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  // Load conversations
  useEffect(() => {
    const load = async () => {
      if (!user) return;

      const query = supabase
        .from('bookings')
        .select('id, provider_id, customer_id')
        .not('provider_id', 'is', null)
        .in('status', [...CHAT_STATUSES]);

      if (role === 'provider') {
        query.eq('provider_id', user.id);
      } else {
        query.or(`customer_id.eq.${user.id},provider_id.eq.${user.id}`);
      }

      const { data: bookings } = await query;

      if (!bookings || bookings.length === 0) {
        setConversations([]);
        setLoading(false);
        return;
      }

      const bookingIds = bookings.map(b => b.id);
      const otherUserIds = bookings.map(b =>
        b.customer_id === user.id ? b.provider_id! : b.customer_id
      );
      const uniqueOtherIds = [...new Set(otherUserIds)];

      const [profilesRes, unreadRes] = await Promise.all([
        supabase.from('profiles').select('user_id, first_name, last_name').in('user_id', uniqueOtherIds),
        supabase.from('messages').select('booking_id, id').in('booking_id', bookingIds).eq('read', false).neq('sender_id', user.id),
      ]);

      const profileMap = new Map(
        (profilesRes.data || []).map(p => [p.user_id, p])
      );

      const unreadMap = new Map<string, number>();
      (unreadRes.data || []).forEach(m => {
        unreadMap.set(m.booking_id, (unreadMap.get(m.booking_id) || 0) + 1);
      });

      const lastMsgPromises = bookings.map(b =>
        supabase.from('messages').select('content, created_at').eq('booking_id', b.id).order('created_at', { ascending: false }).limit(1)
      );
      const lastMsgResults = await Promise.all(lastMsgPromises);

      const convos: Conversation[] = bookings.map((b, i) => {
        const otherUserId = b.customer_id === user.id ? b.provider_id! : b.customer_id;
        const p = profileMap.get(otherUserId);
        const lastMsg = lastMsgResults[i].data?.[0];

        return {
          bookingId: b.id,
          otherUserId,
          otherName: p ? `${p.first_name} ${p.last_name}` : 'User',
          otherInitials: p ? `${p.first_name?.[0] || ''}${p.last_name?.[0] || ''}`.toUpperCase() : 'U',
          lastMessage: lastMsg?.content || '',
          lastAt: lastMsg?.created_at || '',
          unread: unreadMap.get(b.id) || 0,
        };
      });

      convos.sort((a, b) => (b.lastAt || '').localeCompare(a.lastAt || ''));
      setConversations(convos);
      setLoading(false);
    };
    load();
  }, [user, role]);

  // Handle deep link: ?booking=xxx
  useEffect(() => {
    const bookingParam = searchParams.get('booking');
    if (bookingParam && conversations.length > 0 && !activeBookingId) {
      const found = conversations.find(c => c.bookingId === bookingParam);
      if (found) {
        openConvo(found);
        // Clear the param so back works cleanly
        setSearchParams({}, { replace: true });
      }
    }
  }, [searchParams, conversations, activeBookingId]);

  // Load messages for active conversation
  useEffect(() => {
    if (!activeBookingId || !user) return;

    const loadMsgs = async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('booking_id', activeBookingId)
        .order('created_at', { ascending: true });
      setMessages(data || []);

      await supabase
        .from('messages')
        .update({ read: true })
        .eq('booking_id', activeBookingId)
        .neq('sender_id', user.id)
        .eq('read', false);
    };
    loadMsgs();

    const channel = supabase
      .channel(`chat-${activeBookingId}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'messages',
        filter: `booking_id=eq.${activeBookingId}`,
      }, (payload) => {
        const msg = payload.new as Message;
        setMessages(prev => [...prev, msg]);
        if (msg.sender_id !== user.id) {
          supabase.from('messages').update({ read: true }).eq('id', msg.id);
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [activeBookingId, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!newMsg.trim() || !user || !activeBookingId) return;
    setSending(true);
    await supabase.from('messages').insert({
      booking_id: activeBookingId,
      sender_id: user.id,
      content: newMsg.trim(),
    });
    setNewMsg('');
    setSending(false);
  };

  const openConvo = (convo: Conversation) => {
    setActiveConvo(convo);
    setActiveBookingId(convo.bookingId);
  };

  const closeConvo = () => {
    setActiveBookingId(null);
    setActiveConvo(null);
    setMessages([]);
  };

  if (activeBookingId && activeConvo) {
    return (
      <ChatDetail
        convo={activeConvo}
        messages={messages}
        user={user}
        newMsg={newMsg}
        setNewMsg={setNewMsg}
        sending={sending}
        onSend={handleSend}
        onBack={closeConvo}
        bottomRef={bottomRef}
      />
    );
  }

  return (
    <MessagesList
      conversations={conversations}
      loading={loading}
      searchQuery={searchQuery}
      setSearchQuery={setSearchQuery}
      onOpenConvo={openConvo}
      t={t}
    />
  );
};

export default ChatView;
