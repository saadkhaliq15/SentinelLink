'use client';

import { useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { type DecryptedMessage } from '@/lib/services/message.service';
import { format } from 'date-fns';

interface MessageListProps {
  messages: DecryptedMessage[];
  currentUserId: string;
  isLoading?: boolean;
  error?: string;
}

export function MessageList({ messages, currentUserId, isLoading, error }: MessageListProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (isLoading && messages.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center p-8 text-muted-foreground">
        <p>No messages yet. Start the conversation!</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 py-2 px-1">
      {messages.map((msg) => {
        const isOwnMessage = msg.senderId === currentUserId;
        const hasError = !!msg.decryptionError;

        return (
          <div
            key={msg.id}
            className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
          >
            <Card
              className={`max-w-[80%] p-3 ${
                isOwnMessage
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted'
              } ${hasError ? 'border-destructive' : ''}`}
            >
              <div className="space-y-1">
                {hasError && (
                  <Badge variant="destructive" className="mb-1">
                    Decryption failed
                  </Badge>
                )}
                <p className="text-sm whitespace-pre-wrap break-words">
                  {msg.plaintext}
                </p>
                <div className="flex items-center justify-between gap-2 mt-2">
                  <span className="text-xs opacity-70">
                    {format(new Date(msg.timestamp), 'HH:mm')}
                  </span>
                  {hasError && (
                    <span className="text-xs opacity-70">
                      Error: {msg.decryptionError}
                    </span>
                  )}
                </div>
              </div>
            </Card>
          </div>
        );
      })}
      <div ref={messagesEndRef} />
    </div>
  );
}

