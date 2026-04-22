import { supabase } from '@/integrations/supabase/client';

export interface Conversation {
  bookingId: string;
  otherUserId: string;
  otherName: string;
  otherInitials: string;
  lastMessage: string;
  lastAt: string;
  unread: number;
}

export interface ChatMessage {
  id: string;
  content: string;
  sender_id: string;
  created_at: string;
  read: boolean;
  booking_id: string;
}

const CHAT_STATUSES = ['accepted', 'on_the_way', 'arrived', 'job_started', 'in_progress', 'completed'] as const;

export async function fetchConversations(userId: string, role: 'admin' | 'customer' | 'provider') {
  const query = supabase
    .from('bookings')
    .select('id, provider_id, customer_id')
    .not('provider_id', 'is', null)
    .in('status', [...CHAT_STATUSES]);

  if (role === 'provider') {
    query.eq('provider_id', userId);
  } else {
    query.eq('customer_id', userId);
  }

  const { data: bookings, error } = await query;
  if (error) throw error;
  if (!bookings?.length) return [] as Conversation[];

  const bookingIds = bookings.map((booking) => booking.id);
  const otherUserIds = bookings.map((booking) =>
    booking.customer_id === userId ? booking.provider_id! : booking.customer_id,
  );
  const uniqueOtherIds = [...new Set(otherUserIds)];

  const [profilesRes, unreadRes, lastMessagesRes] = await Promise.all([
    supabase.from('profiles').select('user_id, first_name, last_name').in('user_id', uniqueOtherIds),
    supabase
      .from('messages')
      .select('booking_id, id')
      .in('booking_id', bookingIds)
      .eq('read', false)
      .neq('sender_id', userId),
    Promise.all(
      bookings.map((booking) =>
        supabase
          .from('messages')
          .select('content, created_at')
          .eq('booking_id', booking.id)
          .order('created_at', { ascending: false })
          .limit(1),
      ),
    ),
  ]);

  const profileMap = new Map((profilesRes.data || []).map((profile) => [profile.user_id, profile]));
  const unreadMap = new Map<string, number>();

  (unreadRes.data || []).forEach((message) => {
    unreadMap.set(message.booking_id, (unreadMap.get(message.booking_id) || 0) + 1);
  });

  const conversations = bookings.map((booking, index) => {
    const otherUserId = booking.customer_id === userId ? booking.provider_id! : booking.customer_id;
    const profile = profileMap.get(otherUserId);
    const lastMessage = lastMessagesRes[index].data?.[0];

    return {
      bookingId: booking.id,
      otherUserId,
      otherName: profile ? `${profile.first_name} ${profile.last_name}` : 'User',
      otherInitials: profile
        ? `${profile.first_name[0] || ''}${profile.last_name[0] || ''}`.toUpperCase()
        : 'U',
      lastMessage: lastMessage?.content || '',
      lastAt: lastMessage?.created_at || '',
      unread: unreadMap.get(booking.id) || 0,
    } satisfies Conversation;
  });

  return conversations.sort((a, b) => (b.lastAt || '').localeCompare(a.lastAt || ''));
}

export async function fetchMessages(bookingId: string) {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('booking_id', bookingId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data || []) as ChatMessage[];
}

export async function markMessagesRead(bookingId: string, userId: string) {
  const { error } = await supabase
    .from('messages')
    .update({ read: true })
    .eq('booking_id', bookingId)
    .neq('sender_id', userId)
    .eq('read', false);

  if (error) throw error;
}

export async function sendMessage(bookingId: string, senderId: string, content: string) {
  const { error } = await supabase.from('messages').insert({
    booking_id: bookingId,
    sender_id: senderId,
    content,
  });

  if (error) throw error;
}