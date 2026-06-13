'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Spinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { sendEncryptedMessage, type SendMessageParams } from '@/lib/services/message.service';
import { toast } from 'sonner';

interface MessageInputProps {
  receiverId: string;
  senderId: string;
  token: string;
  onMessageSent?: () => void;
}

export function MessageInput({ receiverId, senderId, token, onMessageSent }: MessageInputProps) {
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSend = async () => {
    if (!message.trim()) {
      return;
    }

    setIsSending(true);
    setError(null);

    try {
      const params: SendMessageParams = {
        receiverId,
        plaintext: message.trim(),
        senderId,
        token,
      };

      const result = await sendEncryptedMessage(params);

      if (result.success) {
        setMessage('');
        toast.success('Message sent successfully');
        onMessageSent?.();
      } else {
        setError(result.error || 'Failed to send message');
        toast.error(result.error || 'Failed to send message');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="space-y-2">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="flex gap-2">
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your message... (Press Enter to send, Shift+Enter for new line)"
          disabled={isSending}
          className="min-h-[80px] resize-none"
        />
        <Button
          onClick={handleSend}
          disabled={isSending || !message.trim()}
          className="self-end"
        >
          {isSending ? (
            <>
              <Spinner className="h-4 w-4 mr-2" />
              Sending...
            </>
          ) : (
            'Send'
          )}
        </Button>
      </div>
    </div>
  );
}

