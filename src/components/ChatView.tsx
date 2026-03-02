import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { MessageCircle, Send, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';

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

const ChatView = () => {
  const { t } = useLanguage();
  const { user, role } = useAuth();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeBookingId, setActiveBookingId] = useState<string | null>(null);
  const [activeConvo, setActiveConvo] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMsg, setNewMsg] = useState('');
  const [sending, setSending] = useState(false);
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

      // Filter based on role
      if (role === 'provider') {
        query.eq('provider_id', user.id);
      } else {
        query.or(`customer_id.eq.${user.id},provider_id.eq.${user.id}`);
      }

      const { data: bookings } = await query;

      if (!bookings || bookings.length === 0) {
        setLoading(false);
        return;
      }

      // Batch fetch all needed profiles and last messages
      const bookingIds = bookings.map(b => b.id);
      const otherUserIds = bookings.map(b =>
        b.customer_id === user.id ? b.provider_id! : b.customer_id
      );
      const uniqueOtherIds = [...new Set(otherUserIds)];

      const [profilesRes, unreadRes] = await Promise.all([
        supabase.from('profiles').select('user_id, first_name, last_name').in('user_id', uniqueOtherIds),
        supabase.from('messages').select('booking_id, id', { count: 'exact', head: false }).in('booking_id', bookingIds).eq('read', false).neq('sender_id', user.id),
      ]);

      const profileMap = new Map(
        (profilesRes.data || []).map(p => [p.user_id, p])
      );

      // Count unread per booking
      const unreadMap = new Map<string, number>();
      (unreadRes.data || []).forEach(m => {
        unreadMap.set(m.booking_id, (unreadMap.get(m.booking_id) || 0) + 1);
      });

      // Fetch last message per booking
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
          otherInitials: p ? `${p.first_name[0] || ''}${p.last_name[0] || ''}`.toUpperCase() : 'U',
          lastMessage: lastMsg?.content || '',
          lastAt: lastMsg?.created_at || '',
          unread: unreadMap.get(b.id) || 0,
        };
      });

      // Sort by last message time
      convos.sort((a, b) => (b.lastAt || '').localeCompare(a.lastAt || ''));
      setConversations(convos);
      setLoading(false);
    };
    load();
  }, [user, role]);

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
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `booking_id=eq.${activeBookingId}` },
        (payload) => {
          const msg = payload.new as Message;
          setMessages(prev => [...prev, msg]);
          if (msg.sender_id !== user.id) {
            supabase.from('messages').update({ read: true }).eq('id', msg.id);
          }
        }
      )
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

  // Chat view
  if (activeBookingId && activeConvo) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <div className="flex items-center gap-3 border-b border-border bg-card px-4 py-3">
          <button onClick={() => { setActiveBookingId(null); setActiveConvo(null); }} className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-accent">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">{activeConvo.otherInitials}</AvatarFallback>
          </Avatar>
          <p className="font-semibold text-foreground">{activeConvo.otherName}</p>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
          {messages.map(msg => {
            const isMine = msg.sender_id === user?.id;
            return (
              <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] rounded-2xl px-4 py-2 ${isMine ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>
                  <p className="text-sm">{msg.content}</p>
                  <p className={`text-[10px] mt-0.5 ${isMine ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>
                    {format(new Date(msg.created_at), 'h:mm a')}
                  </p>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-border bg-card p-3 safe-bottom">
          <div className="flex gap-2">
            <Input
              value={newMsg}
              onChange={e => setNewMsg(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
              placeholder={t('message_placeholder')}
              className="rounded-xl"
              maxLength={1000}
            />
            <Button onClick={handleSend} disabled={sending || !newMsg.trim()} size="icon" className="rounded-xl shrink-0">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Conversations list
  return (
    <div className="min-h-screen bg-background pb-24">
      <PortalHeader title={t('chat')} />
      <div className="px-5 pt-2">
        {loading ? (
          <div className="space-y-3">
            {[1, 2].map(i => <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />)}
          </div>
        ) : conversations.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <MessageCircle className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">{t('no_conversations')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {conversations.map(convo => (
              <button
                key={convo.bookingId}
                onClick={() => openConvo(convo)}
                className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-3 text-left hover:bg-accent transition-colors"
              >
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-primary/10 text-primary font-semibold text-sm">{convo.otherInitials}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground">{convo.otherName}</p>
                  <p className="text-sm text-muted-foreground truncate">{convo.lastMessage || t('no_messages_yet')}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {convo.lastAt && <span className="text-[10px] text-muted-foreground">{format(new Date(convo.lastAt), 'h:mm a')}</span>}
                  {convo.unread > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground px-1">{convo.unread}</span>
                  )}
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

export default ChatView;
