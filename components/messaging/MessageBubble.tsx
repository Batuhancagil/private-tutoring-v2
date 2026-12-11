'use client';

import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { UserRole } from '@prisma/client';

interface MessageBubbleProps {
  message: {
    id: string;
    content: string;
    createdAt: string;
    sender: {
      id: string;
      username: string;
      role: UserRole;
    };
  };
  isOwnMessage: boolean;
}

export function MessageBubble({ message, isOwnMessage }: MessageBubbleProps) {
  return (
    <div
      className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'} mb-4`}
    >
      <div
        className={`max-w-[70%] rounded-xl px-4 py-2 ${
          isOwnMessage
            ? 'bg-primary text-white'
            : 'bg-muted text-foreground'
        }`}
      >
        {!isOwnMessage && (
          <div className="text-xs font-semibold mb-1 opacity-75">
            {message.sender.username} ({message.sender.role})
          </div>
        )}
        <div className="text-sm whitespace-pre-wrap">{message.content}</div>
        <div className={`text-xs mt-1 ${isOwnMessage ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
          {format(new Date(message.createdAt), 'd MMM yyyy HH:mm', { locale: tr })}
        </div>
      </div>
    </div>
  );
}

