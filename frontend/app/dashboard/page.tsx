'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/auth-context';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { ConversationView } from '@/components/messages/ConversationView';
import { listUsers, type User } from '@/lib/api/users';
import { hasSessionKey } from '@/lib/services/session-key-storage.service';
import { initiateKeyExchangeWithUser, respondToKeyExchangeRequest, completeKeyExchange } from '@/lib/services/key-exchange.service';
import { getPendingKeyExchangeWithUser, getKeyExchange } from '@/lib/api/key-exchange';
import { KeyExchangeStatusComponent, type KeyExchangeStatus } from '@/components/key-exchange/key-exchange-status';
import { toast } from 'sonner';
import { MessageSquare, UserPlus, Users, LogOut } from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const { isAuthenticated, user, token, logout, isLoading } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [keyExchangeStatus, setKeyExchangeStatus] = useState<KeyExchangeStatus>('idle');
  const [keyExchangeError, setKeyExchangeError] = useState<string | null>(null);
  const [keyExchangeId, setKeyExchangeId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Redirect if not authenticated (but wait for loading to complete)
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, isLoading, router]);

  // Load users
  useEffect(() => {
    if (isAuthenticated && token) {
      loadUsers();
    }
  }, [isAuthenticated, token]);

  const loadUsers = async () => {
    if (!token) return;
    
    setIsLoadingUsers(true);
    try {
      const response = await listUsers(token);
      // Filter out current user
      const otherUsers = response.users.filter(u => u.id !== user?.userId);
      setUsers(otherUsers);
    } catch (error) {
      toast.error('Failed to load users');
      console.error('Error loading users:', error);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  const handleStartConversation = async (otherUserId: string) => {
    if (!user?.userId || !token) return;

    // Check if session key exists
    const hasKey = await hasSessionKey(user.userId, otherUserId);
    if (hasKey) {
      // Session key exists, open conversation
      setSelectedUserId(otherUserId);
      return;
    }

    // Check for existing pending key exchange
    setKeyExchangeStatus('initiating');
    setKeyExchangeError(null);

    try {
      // First, check if there's a pending key exchange with this user
      const existingExchange = await getPendingKeyExchangeWithUser(otherUserId, token);
      
      if (existingExchange) {
        // There's an existing key exchange
        if (existingExchange.responderId === user.userId) {
          // Current user is the responder - respond to the exchange
          setKeyExchangeStatus('responding');
          toast.info('Responding to key exchange request...');
          
          const respondResult = await respondToKeyExchangeRequest(
            existingExchange.id,
            user.userId,
            token
          );
          
          if (respondResult.success && respondResult.sessionKey) {
            // Session key established - responder's part is done
            // The initiator will complete the exchange
            setKeyExchangeStatus('completed');
            toast.success('Key exchange response sent! Waiting for confirmation...');
            setTimeout(() => {
              setSelectedUserId(otherUserId);
              setKeyExchangeStatus('idle');
            }, 1000);
          } else {
            setKeyExchangeStatus('error');
            const errorMsg = respondResult.error || 'Failed to respond to key exchange';
            setKeyExchangeError(errorMsg);
            toast.error(errorMsg);
            
            // If signature verification failed, suggest starting a new exchange
            if (errorMsg.includes('Invalid signature') || errorMsg.includes('old keys')) {
              toast.info('The key exchange was created with old keys. Please wait a moment and try again to start a new exchange.', { duration: 5000 });
            }
          }
          return;
        } else if (existingExchange.initiatorId === user.userId) {
          // Current user is the initiator
          if (existingExchange.status === 'in_progress') {
            // Responder already responded, complete the exchange
            setKeyExchangeStatus('completing');
            toast.info('Completing key exchange...');
            const completeResult = await completeKeyExchange(existingExchange.id, user.userId, token);
            
            if (completeResult.success) {
              setKeyExchangeStatus('completed');
              toast.success('Key exchange completed!');
              setTimeout(() => {
                setSelectedUserId(otherUserId);
                setKeyExchangeStatus('idle');
              }, 1000);
            } else {
              setKeyExchangeStatus('error');
              setKeyExchangeError(completeResult.error || 'Failed to complete key exchange');
              toast.error(completeResult.error || 'Failed to complete key exchange');
            }
          } else {
            // Still pending, continue polling
            setKeyExchangeId(existingExchange.id);
            setKeyExchangeStatus('waiting');
            toast.info('Key exchange in progress. Waiting for response...');
            pollKeyExchangeStatus(existingExchange.id, otherUserId);
          }
          return;
        }
      }

      // No existing exchange, initiate a new one
      const result = await initiateKeyExchangeWithUser(otherUserId, user.userId, token);
      
      if (result.success) {
        if (result.keyExchangeId) {
          // New key exchange initiated
          setKeyExchangeId(result.keyExchangeId);
          setKeyExchangeStatus('waiting');
          toast.info('Key exchange initiated. Ask the other user to click "Start Conversation" to complete the exchange.');
          
          // Poll for response
          pollKeyExchangeStatus(result.keyExchangeId, otherUserId);
        } else {
          // Session key already exists (from result message)
          setSelectedUserId(otherUserId);
          setKeyExchangeStatus('idle');
        }
      } else {
        // Check if error is about existing exchange
        if (result.error?.includes('already exists')) {
          // Try to find and handle the existing exchange
          const existingExchange = await getPendingKeyExchangeWithUser(otherUserId, token);
          if (existingExchange) {
            if (existingExchange.responderId === user.userId) {
              // Respond to existing exchange
              setKeyExchangeStatus('responding');
              const respondResult = await respondToKeyExchangeRequest(
                existingExchange.id,
                user.userId,
                token
              );
              
              if (respondResult.success && respondResult.sessionKey) {
                // Session key established - responder's part is done
                setKeyExchangeStatus('completed');
                toast.success('Key exchange response sent! Waiting for confirmation...');
                setTimeout(() => {
                  setSelectedUserId(otherUserId);
                  setKeyExchangeStatus('idle');
                }, 1000);
              } else {
                setKeyExchangeStatus('error');
                setKeyExchangeError(respondResult.error || 'Failed to respond to key exchange');
                toast.error(respondResult.error || 'Failed to respond to key exchange');
              }
            } else {
              // Continue polling
              setKeyExchangeId(existingExchange.id);
              setKeyExchangeStatus('waiting');
              pollKeyExchangeStatus(existingExchange.id, otherUserId);
            }
          } else {
            setKeyExchangeError(result.error || 'Failed to initiate key exchange');
            setKeyExchangeStatus('error');
            toast.error(result.error || 'Failed to initiate key exchange');
          }
        } else {
          setKeyExchangeError(result.error || 'Failed to initiate key exchange');
          setKeyExchangeStatus('error');
          toast.error(result.error || 'Failed to initiate key exchange');
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setKeyExchangeError(errorMessage);
      setKeyExchangeStatus('error');
      toast.error(errorMessage);
    }
  };

  const pollKeyExchangeStatus = async (exchangeId: string, otherUserId: string) => {
    if (!user?.userId || !token) return;

    const maxAttempts = 30;
    let attempts = 0;

    const poll = async () => {
      if (attempts >= maxAttempts) {
        setKeyExchangeStatus('error');
        setKeyExchangeError('Key exchange timeout');
        return;
      }

      attempts++;

      try {
        // Check key exchange status
        const keyExchange = await getKeyExchange(exchangeId, token);
        
        if (keyExchange.status === 'in_progress') {
          // Responder has responded, try to complete
          setKeyExchangeStatus('completing');
          const result = await completeKeyExchange(exchangeId, user.userId, token);
          
          if (result.success) {
            setKeyExchangeStatus('completed');
            toast.success('Key exchange completed!');
            setTimeout(() => {
              setSelectedUserId(otherUserId);
              setKeyExchangeStatus('idle');
            }, 1000);
            return;
          } else {
            setKeyExchangeStatus('error');
            setKeyExchangeError(result.error || 'Failed to complete key exchange');
            return;
          }
        } else if (keyExchange.status === 'completed') {
          // Exchange already completed
          const hasKey = await hasSessionKey(user.userId, otherUserId);
          if (hasKey) {
            setKeyExchangeStatus('completed');
            setTimeout(() => {
              setSelectedUserId(otherUserId);
              setKeyExchangeStatus('idle');
            }, 100);
            return;
          }
        }

        // Continue polling
        setTimeout(poll, 2000);
      } catch (error) {
        setKeyExchangeStatus('error');
        setKeyExchangeError(error instanceof Error ? error.message : 'Unknown error');
      }
    };

    poll();
  };

  const filteredUsers = users.filter(u =>
    u.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-50 via-white to-zinc-50 dark:from-black dark:via-zinc-950 dark:to-black">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-sm dark:bg-black/80">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">
              E2EE
            </div>
            <span className="text-xl font-semibold">Dashboard</span>
          </div>
          
          <nav className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              Welcome, <span className="font-medium text-foreground">{user.username}</span>
            </span>
            <Button variant="ghost" size="sm" asChild>
              <a href="/">Home</a>
            </Button>
            <Button variant="outline" size="sm" onClick={logout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </nav>
        </div>
      </header>

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {selectedUserId ? (
          // Conversation View
          <div className="max-w-6xl mx-auto">
            <div className="mb-4">
              <Button
                variant="ghost"
                onClick={() => {
                  setSelectedUserId(null);
                  setKeyExchangeStatus('idle');
                  setKeyExchangeError(null);
                }}
              >
                ← Back to Users
              </Button>
            </div>
            <ConversationView
              conversationId={selectedUserId}
              currentUserId={user.userId}
              token={token || ''}
              receiverUsername={users.find(u => u.id === selectedUserId)?.username}
            />
          </div>
        ) : (
          // User List View
          <div className="max-w-4xl mx-auto">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Select User to Message
                </CardTitle>
                <CardDescription>
                  Choose a user to start an encrypted conversation. Key exchange will be initiated automatically.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Search */}
                <div className="relative">
                  <Input
                    placeholder="Search users..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full"
                  />
                </div>

                {/* Key Exchange Status */}
                {keyExchangeStatus !== 'idle' && (
                  <KeyExchangeStatusComponent
                    status={keyExchangeStatus}
                    error={keyExchangeError || undefined}
                  />
                )}

                {/* Users List */}
                {isLoadingUsers ? (
                  <div className="flex items-center justify-center p-8">
                    <Spinner className="h-6 w-6" />
                  </div>
                ) : filteredUsers.length === 0 ? (
                  <div className="text-center p-8 text-muted-foreground">
                    {searchQuery ? 'No users found matching your search.' : 'No other users found.'}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredUsers.map((otherUser) => (
                      <UserListItem
                        key={otherUser.id}
                        user={otherUser}
                        currentUserId={user.userId}
                        token={token || ''}
                        onStartConversation={handleStartConversation}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}

interface UserListItemProps {
  user: User;
  currentUserId: string;
  token: string;
  onStartConversation: (userId: string) => void;
}

function UserListItem({ user, currentUserId, token, onStartConversation }: UserListItemProps) {
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    checkSessionKey();
  }, []);

  const checkSessionKey = async () => {
    try {
      const keyExists = await hasSessionKey(currentUserId, user.id);
      setHasKey(keyExists);
    } catch (error) {
      console.error('Error checking session key:', error);
      setHasKey(false);
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold">
          {user.username.charAt(0).toUpperCase()}
        </div>
        <div>
          <div className="font-medium">{user.username}</div>
          <div className="text-sm text-muted-foreground">
            {hasKey === null || isChecking ? (
              'Checking...'
            ) : hasKey ? (
              <Badge variant="outline" className="text-xs">Secure connection</Badge>
            ) : (
              'Key exchange required'
            )}
          </div>
        </div>
      </div>
      <Button
        onClick={() => onStartConversation(user.id)}
        disabled={isChecking}
        size="sm"
      >
        <MessageSquare className="h-4 w-4 mr-2" />
        {hasKey ? 'Message' : 'Start Conversation'}
      </Button>
    </div>
  );
}

