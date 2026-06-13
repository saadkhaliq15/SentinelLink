'use client';

import { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { MessageInput } from './MessageInput';
import { MessageList } from './MessageList';
import {
  getDecryptedMessages,
  type DecryptedMessage,
  type GetMessagesParams,
} from '@/lib/services/message.service';
import { getSessionKey } from '@/lib/services/session-key-storage.service';
import { FileSharingView } from '@/components/files/FileSharingView';
import { RefreshCw, MessageSquare, Folder } from 'lucide-react';

interface ConversationViewProps {
  conversationId: string;
  currentUserId: string;
  token: string;
  receiverUsername?: string;
}

export function ConversationView({
  conversationId,
  currentUserId,
  token,
  receiverUsername,
}: ConversationViewProps) {
  const [messages, setMessages] = useState<DecryptedMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadMessages = async () => {
    try {
      setError(null);
      const params: GetMessagesParams = {
        conversationId,
        senderId: currentUserId,
        token,
        page: 1,
        limit: 50,
      };

      const result = await getDecryptedMessages(params);

      if (result.success && result.messages) {
        // Reverse to show oldest first (or keep newest first based on API)
        setMessages(result.messages.reverse());
      } else {
        setError(result.error || 'Failed to load messages');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadMessages();
  }, [conversationId, currentUserId, token]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadMessages();
  };

  const handleMessageSent = () => {
    // Reload messages after sending
    loadMessages();
  };

  const resolveSessionKey = async (): Promise<CryptoKey | null> => {
    try {
      const sessionKeyJWK =
        (await getSessionKey(currentUserId, conversationId)) ??
        (await getSessionKey(conversationId, currentUserId));

      if (!sessionKeyJWK) {
        return null;
      }

      return crypto.subtle.importKey(
        'jwk',
        sessionKeyJWK,
        {
          name: 'AES-GCM',
          length: 256,
        },
        false,
        ['encrypt', 'decrypt']
      );
    } catch (error) {
      console.error('Failed to resolve session key for file sharing', error);
      return null;
    }
  };

  return (
    <Card className="flex flex-col h-[600px] max-h-[calc(100vh-12rem)]">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 shrink-0">
        <CardTitle>
          {receiverUsername ? `Conversation with ${receiverUsername}` : 'Conversation'}
        </CardTitle>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleRefresh}
          disabled={isRefreshing}
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
        </Button>
      </CardHeader>
      <CardContent className="flex flex-col flex-1 min-h-0 overflow-hidden p-0">
        <Tabs defaultValue="messages" className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="px-6 pt-4 shrink-0">
            <TabsList>
              <TabsTrigger value="messages" className="gap-2">
                <MessageSquare className="h-4 w-4" />
                Messages
              </TabsTrigger>
              <TabsTrigger value="files" className="gap-2">
                <Folder className="h-4 w-4" />
                Files
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="messages" className="flex flex-col flex-1 min-h-0 overflow-hidden mt-0">
            <div className="flex-1 overflow-y-auto min-h-0 px-6 py-4">
              {isLoading ? (
                <div className="flex items-center justify-center p-8">
                  <Spinner className="h-6 w-6" />
                </div>
              ) : (
                <MessageList
                  messages={messages}
                  currentUserId={currentUserId}
                  error={error || undefined}
                />
              )}
            </div>
            <div className="border-t pt-4 pb-6 px-6 shrink-0">
              <MessageInput
                receiverId={conversationId}
                senderId={currentUserId}
                token={token}
                onMessageSent={handleMessageSent}
              />
            </div>
          </TabsContent>
          <TabsContent value="files" className="flex flex-col flex-1 min-h-0 overflow-hidden mt-0">
            <div className="flex-1 overflow-y-auto min-h-0 px-6 py-4">
              <FileSharingView
                conversationId={conversationId}
                token={token}
                getSessionKey={resolveSessionKey}
              />
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

