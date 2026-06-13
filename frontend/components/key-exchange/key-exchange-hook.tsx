'use client';

import { useState, useCallback } from 'react';
import { useAuth } from '@/contexts/auth-context';
import {
  completeKeyExchange,
  initiateKeyExchangeWithUser,
  respondToKeyExchangeRequest,
  type KeyExchangeResult,
} from '@/lib/services/key-exchange.service';
import { getKeyExchange } from '@/lib/api/key-exchange';
import { hasSessionKey } from '@/lib/services/session-key-storage.service';
import type { KeyExchangeStatus } from './key-exchange-status';

export interface UseKeyExchangeResult {
  status: KeyExchangeStatus;
  error: string | null;
  initiateExchange: (responderId: string) => Promise<boolean>;
  checkAndInitiate: (responderId: string) => Promise<boolean>;
}

/**
 * Hook for managing key exchange with another user
 */
export function useKeyExchange(): UseKeyExchangeResult {
  const { user, token } = useAuth();
  const [status, setStatus] = useState<KeyExchangeStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const initiateExchange = useCallback(
    async (responderId: string): Promise<boolean> => {
      if (!user?.userId || !token) {
        setError('Not authenticated');
        setStatus('error');
        return false;
      }

      try {
        setStatus('initiating');
        setError(null);

        // Check if session key already exists
        const hasKey = await hasSessionKey(user.userId, responderId);
        if (hasKey) {
          setStatus('completed');
          return true;
        }

        // Initiate key exchange
        const result = await initiateKeyExchangeWithUser(
          responderId,
          user.userId,
          token
        );

        if (!result.success || !result.keyExchangeId) {
          throw new Error(result.error || 'Failed to initiate key exchange');
        }

        // Poll for response (in a real app, use WebSockets or polling)
        setStatus('waiting');
        const keyExchangeId = result.keyExchangeId;

        // Wait for responder to respond (simplified - in production use WebSockets)
        let attempts = 0;
        const maxAttempts = 30; // 30 seconds max wait
        while (attempts < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          
          const keyExchange = await getKeyExchange(keyExchangeId, token);
          
          if (keyExchange.status === 'in_progress') {
            // Responder has responded, now complete the exchange
            setStatus('completing');
            const completeResult = await completeKeyExchange(
              keyExchangeId,
              user.userId,
              token
            );

            if (completeResult.success) {
              setStatus('completed');
              return true;
            } else {
              throw new Error(completeResult.error || 'Failed to complete key exchange');
            }
          } else if (keyExchange.status === 'completed') {
            setStatus('completed');
            return true;
          } else if (keyExchange.status === 'failed') {
            throw new Error('Key exchange failed');
          }

          attempts++;
        }

        throw new Error('Key exchange timeout - no response received');
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        setError(errorMessage);
        setStatus('error');
        return false;
      }
    },
    [user, token]
  );

  const checkAndInitiate = useCallback(
    async (responderId: string): Promise<boolean> => {
      if (!user?.userId || !token) {
        return false;
      }

      // Check if session key exists
      const hasKey = await hasSessionKey(user.userId, responderId);
      if (hasKey) {
        return true;
      }

      // Initiate key exchange
      return await initiateExchange(responderId);
    },
    [user, token, initiateExchange]
  );

  return {
    status,
    error,
    initiateExchange,
    checkAndInitiate,
  };
}

