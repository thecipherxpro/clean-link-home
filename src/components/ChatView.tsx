import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowLeft, MessageCircle, Search, Send } from 'lucide-react';

import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import PortalHeader from '@/components/PortalHeader';
import BottomNav from '@/components/BottomNav';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  fetchConversations,
  fetchMessages,
  markMessagesRead,
  sendMessage,
  type ChatMessage,
  type Conversation,
} from '@/services/chat-service';

const ChatView = () => {
  const { t } = useLanguage();
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const bookingFromUrl = searchParams.get('booking');

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeBookingId, setActiveBookingId] = useState<string | null>(bookingFromUrl);
  const [activeConvo, setActiveConvo] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMsg, setNewMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveBookingId(bookingFromUrl);
  }, [bookingFromUrl]);

  useEffect(() => {
    const load = async () => {
      if (!user || !role) return;

      setLoading(true);
      try {
        const data = await fetchConversations(user.id, role);
        setConversations(data);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [role, user]);

  useEffect(() => {
    if (!activeBookingId) {
      setActiveConvo(null);
      return;
    }

    const target = conversations.find((conversation) => conversation.bookingId === activeBookingId) ?? null;
    setActiveConvo(target);
  }, [activeBookingId, conversations]);

  useEffect(() => {
    if (!activeBookingId || !user) {
      setMessages([]);
      return;
    }

    const loadMessages = async () => {
      const data = await fetchMessages(activeBookingId);
      setMessages(data);
      await markMessagesRead(activeBookingId, user.id);

      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.bookingId === activeBookingId ? { ...conversation, unread: 0 } : conversation,
        ),
      );
    };

    loadMessages();

    const channel = (window as unknown as { supabase?: never }, null);
    void channel;
  }, [activeBookingId, user]);

  useEffect(() => {
    if (!activeBookingId) return;

    import('@/integrations/supabase/client').then(({ supabase }) => {
      const realtimeChannel = supabase
        .channel(`chat-${activeBookingId}`)
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'messages', filter: `booking_id=eq.${activeBookingId}` },
          async (payload) => {
            const incoming = payload.new as ChatMessage;
            setMessages((previous) => [...previous, incoming]);

            if (incoming.sender_id !== user?.id && user) {
              await markMessagesRead(activeBookingId, user.id);
            }

            setConversations((previous) =>
              previous
                .map((conversation) =>
                  conversation.bookingId === activeBookingId
                    ? {
                        ...conversation,
                        lastMessage: incoming.content,
                        lastAt: incoming.created_at,
                        unread: incoming.sender_id === user?.id ? 0 : conversation.unread + 1,
                      }
                    : conversation,
                )
                .sort((a, b) => (b.lastAt || '').localeCompare(a.lastAt || '')),
            );
          },
        )
        .subscribe();

      return () => {
        supabase.removeChannel(realtimeChannel);
      };
    });
  }, [activeBookingId, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const filteredConversations = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    if (!term) return conversations;

    return conversations.filter((conversation) => {
      const haystack = `${conversation.otherName} ${conversation.lastMessage}`.toLowerCase();
      return haystack.includes(term);
    });
  }, [conversations, searchQuery]);

  const openConversation = (conversation: Conversation) => {
    setActiveBookingId(conversation.bookingId);
    setActiveConvo(conversation);
    setSearchParams({ booking: conversation.bookingId });
  };

  const closeConversation = () => {
    setActiveBookingId(null);
    setActiveConvo(null);
    setMessages([]);
    setSearchParams({});
  };

  const handleSend = async () => {
    const content = newMsg.trim();
    if (!content || !user || !activeBookingId) return;

    setSending(true);
    try {
      await sendMessage(activeBookingId, user.id, content);
      setNewMsg('');
    } finally {
      setSending(false);
    }
  };

  const placeholder = t('message_placeholder') || 'Type a message';

  if (activeBookingId && activeConvo) {
    return (
      <div className="flex min-h-[100dvh] flex-col bg-background">
        <div className="sticky top-0 z-20 flex items-center gap-3 border-b border-border bg-card px-4 py-3">
          <button
            onClick={closeConversation}
            className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-accent"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
              {activeConvo.otherInitials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-foreground">{activeConvo.otherName}</p>
            <p className="truncate text-[11px] text-muted-foreground">#{activeConvo.bookingId.slice(0, 8)}</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3">
          <div className="space-y-2">
            {messages.map((message) => {
              const isMine = message.sender_id === user?.id;
              return (
                <div key={message.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                      isMine ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'
                    }`}
                  >
                    <p className="text-sm leading-relaxed">{message.content}</p>
                    <p className={`mt-1 text-[10px] ${isMine ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                      {format(new Date(message.created_at), 'h:mm a')}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        </div>

        <div className="border-t border-border bg-card p-3 safe-bottom">
          <div className="flex gap-2">
            <Input
              value={newMsg}
              onChange={(event) => setNewMsg(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  void handleSend();
                }
              }}
              placeholder={placeholder}
              className="rounded-xl"
              maxLength={1000}
            />
            <Button onClick={() => void handleSend()} disabled={sending || !newMsg.trim()} size="icon" className="shrink-0 rounded-xl">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-background pb-nav">
      <PortalHeader title={t('chat')} />
      <div className="px-5 pt-2">
        <div className="mb-4 rounded-2xl border border-border bg-card p-3">
          <div className="flex items-center gap-2 rounded-xl bg-muted/60 px-3 py-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder={t('search') || 'Search'}
              className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-16 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <MessageCircle className="mx-auto mb-2 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              {searchQuery ? t('no_results') || 'No matching conversations' : t('no_conversations')}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredConversations.map((conversation) => (
              <button
                key={conversation.bookingId}
                onClick={() => openConversation(conversation)}
                className="flex w-full items-center gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:bg-accent"
              >
                <Avatar className="h-10 w-10">
                  <AvatarFallback className="bg-primary/10 font-semibold text-primary">{conversation.otherInitials}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-medium text-foreground">{conversation.otherName}</p>
                    {conversation.lastAt && (
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {format(new Date(conversation.lastAt), 'h:mm a')}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-sm text-muted-foreground">
                    {conversation.lastMessage || t('no_messages_yet') || 'No messages yet'}
                  </p>
                </div>
                {conversation.unread > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                    {conversation.unread}
                  </span>
                )}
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
