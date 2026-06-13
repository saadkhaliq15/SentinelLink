/**
 * Message service
 * Handles message encryption/decryption and API communication
 */

import { getMessages, sendMessage, type Message } from '../api/messages';
import { decryptMessage, encryptMessage, generateNonce } from './crypto.service';
import { getSessionKey, hasSessionKey } from './session-key-storage.service';

export interface SendMessageParams {
  receiverId: string;
  plaintext: string;
  senderId: string;
  token: string;
}

export interface SendMessageResult {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface GetMessagesParams {
  conversationId: string;
  senderId: string;
  token: string;
  page?: number;
  limit?: number;
}

export interface DecryptedMessage {
  id: string;
  senderId: string;
  receiverId: string;
  plaintext: string;
  timestamp: string;
  sequenceNumber: number;
  createdAt: string;
  decryptionError?: string;
}

export interface GetMessagesResult {
  success: boolean;
  messages?: DecryptedMessage[];
  total?: number;
  page?: number;
  limit?: number;
  error?: string;
}

/**
 * Generate a consistent conversation ID from two user IDs
 * Always returns the same ID regardless of order
 */
export function getConversationId(userId1: string, userId2: string): string {
  // Sort IDs to ensure consistent conversation ID
  const [id1, id2] = [userId1, userId2].sort();
  return `${id1}_${id2}`;
}

/**
 * Send an encrypted message
 * @param params Message parameters
 * @returns Promise resolving to send result
 */
export async function sendEncryptedMessage(
  params: SendMessageParams
): Promise<SendMessageResult> {
  try {
    const { receiverId, plaintext, senderId, token } = params;

    // Check if session key exists
    const hasKey = await hasSessionKey(senderId, receiverId);
    if (!hasKey) {
      return {
        success: false,
        error: 'Session key not found. Please initiate key exchange first.',
      };
    }

    // Get session key
    const sessionKeyJWK = await getSessionKey(senderId, receiverId);
    if (!sessionKeyJWK) {
      return {
        success: false,
        error: 'Failed to retrieve session key.',
      };
    }

    // Import session key
    const sessionKey = await crypto.subtle.importKey(
      'jwk',
      sessionKeyJWK,
      {
        name: 'AES-GCM',
        length: 256,
      },
      false,
      ['encrypt', 'decrypt']
    );

    // Encrypt message
    const { ciphertext, iv, authTag } = await encryptMessage(sessionKey, plaintext);

    // Generate nonce
    const nonce = generateNonce();

    // Get current timestamp
    const timestamp = new Date().toISOString();

    // Get sequence number (for now, use timestamp as sequence)
    // In production, you'd track sequence numbers per conversation
    const sequenceNumber = Date.now();

    // Send encrypted message via API
    const response = await sendMessage(
      {
        receiverId,
        ciphertext,
        iv,
        authTag,
        nonce,
        timestamp,
        sequenceNumber,
      },
      token
    );

    return {
      success: true,
      messageId: response.id,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get and decrypt messages for a conversation
 * @param params Get messages parameters
 * @returns Promise resolving to decrypted messages result
 */
export async function getDecryptedMessages(
  params: GetMessagesParams
): Promise<GetMessagesResult> {
  try {
    const { conversationId, senderId, token, page, limit } = params;

    // Get session key (try both directions since we don't know who initiated)
    let sessionKeyJWK = await getSessionKey(senderId, conversationId);
    if (!sessionKeyJWK) {
      // Try reverse direction
      sessionKeyJWK = await getSessionKey(conversationId, senderId);
    }

    if (!sessionKeyJWK) {
      return {
        success: false,
        error: 'Session key not found. Please initiate key exchange first.',
      };
    }

    // Import session key
    const sessionKey = await crypto.subtle.importKey(
      'jwk',
      sessionKeyJWK,
      {
        name: 'AES-GCM',
        length: 256,
      },
      false,
      ['encrypt', 'decrypt']
    );

    // Get encrypted messages from API
    const response = await getMessages(conversationId, token, {
      page,
      limit,
      sort: 'createdAt',
      order: 'desc',
    });

    // Decrypt messages
    const decryptedMessages: DecryptedMessage[] = await Promise.all(
      response.messages.map(async (msg: Message) => {
        try {
          const plaintext = await decryptMessage(
            sessionKey,
            msg.ciphertext,
            msg.iv,
            msg.authTag
          );

          return {
            id: msg.id,
            senderId: msg.senderId,
            receiverId: msg.receiverId,
            plaintext,
            timestamp: msg.timestamp,
            sequenceNumber: msg.sequenceNumber,
            createdAt: msg.createdAt,
          };
        } catch (error) {
          // Return message with decryption error
          return {
            id: msg.id,
            senderId: msg.senderId,
            receiverId: msg.receiverId,
            plaintext: '[Decryption failed]',
            timestamp: msg.timestamp,
            sequenceNumber: msg.sequenceNumber,
            createdAt: msg.createdAt,
            decryptionError: error instanceof Error ? error.message : 'Unknown error',
          };
        }
      })
    );

    return {
      success: true,
      messages: decryptedMessages,
      total: response.total,
      page: response.page,
      limit: response.limit,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

