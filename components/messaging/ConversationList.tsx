'use client';

import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

interface Conversation {
  id: string;
  username: string;
  role: string;
  lastMessage?: {
    content: string;
    createdAt: string;
  };
  unreadCount?: number;
}

interface ConversationListProps {
  conversations: Conversation[];
  selectedReceiverId: string | null;
  onSelectConversation: (receiverId: string) => void;
  loading?: boolean;
}

export function ConversationList({
  conversations,
  selectedReceiverId,
  onSelectConversation,
  loading,
}: ConversationListProps) {
  if (loading) {
    return (
      <div className="w-full md:w-80 border-r bg-card p-4">
        <div className="text-center text-muted-foreground">
          Konuşmalar yükleniyor...
        </div>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="w-full md:w-80 border-r bg-card p-4">
        <div className="text-center text-muted-foreground">
          Henüz konuşma yok
        </div>
      </div>
    );
  }

  return (
    <div className="w-full md:w-80 border-r bg-card overflow-y-auto">
      {conversations.map((conversation) => (
        <button
          key={conversation.id}
          onClick={() => onSelectConversation(conversation.id)}
          className={`w-full text-left p-4 border-b hover:bg-muted/50 transition-colors ${
            selectedReceiverId === conversation.id
              ? 'bg-accent'
              : ''
          }`}
        >
          <div className="flex justify-between items-start mb-1">
            <div className="font-semibold text-foreground">
              {conversation.username}
            </div>
            {conversation.unreadCount && conversation.unreadCount > 0 && (
              <span className="bg-primary text-white text-xs rounded-full px-2 py-1">
                {conversation.unreadCount}
              </span>
            )}
          </div>
          <div className="text-xs text-muted-foreground mb-1">
            {conversation.role}
          </div>
          {conversation.lastMessage && (
            <div className="text-sm text-muted-foreground truncate">
              {conversation.lastMessage.content}
            </div>
          )}
          {conversation.lastMessage && (
            <div className="text-xs text-muted-foreground mt-1">
              {format(new Date(conversation.lastMessage.createdAt), 'd MMM, HH:mm', { locale: tr })}
            </div>
          )}
        </button>
      ))}
    </div>
  );
}

