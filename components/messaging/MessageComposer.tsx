'use client';

import { useState, FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface MessageComposerProps {
  receiverId: string;
  onSend: (content: string) => Promise<void>;
  disabled?: boolean;
}

export function MessageComposer({ receiverId, onSend, disabled }: MessageComposerProps) {
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim() || sending || disabled) return;

    try {
      setSending(true);
      await onSend(content.trim());
      setContent('');
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 p-4 border-t">
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Mesajınızı yazın..."
        disabled={sending || disabled}
        rows={3}
        className="flex-1 resize-none"
      />
      <Button type="submit" disabled={!content.trim() || sending || disabled}>
        {sending ? 'Sending...' : 'Gönder'}
      </Button>
    </form>
  );
}

