/**
 * Key exchange service
 * Orchestrates the ECDH key exchange protocol with digital signatures and key confirmation
 */

import {
  confirmKeyExchange,
  getKeyExchange,
  initiateKeyExchange,
  respondToKeyExchange,
  type KeyExchange,
} from '../api/key-exchange';
import { getUser } from '../api/users';
import {
  deriveSessionKey,
  deriveSharedSecret,
  encryptKeyConfirmation,
  exportECDHPrivateKeyJWK,
  exportECDHPublicKey,
  generateECDHKeyPair,
  importECDHPrivateKeyJWK,
  importECDHPublicKey,
  importPrivateKeyJWK,
  importPublicKeyPEM,
  signWithRSA,
  verifyRSASignature,
} from './crypto.service';
import { getPrivateKey } from './key-storage.service';

/**
 * Import RSA private key for signing (RSASSA-PKCS1-v1_5)
 * Note: RSA keys can be used for both encryption and signing, but Web Crypto API
 * requires different algorithm names. We import the same key material with signing algorithm.
 * 
 * If the JWK has key_ops that don't include 'sign', we create a copy without key_ops
 * to allow importing with the signing usage.
 */
async function importRSAPrivateKeyForSigning(jwk: JsonWebKey): Promise<CryptoKey> {
  try {
    // Try importing directly first
  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    {
      name: 'RSASSA-PKCS1-v1_5',
      hash: 'SHA-256',
    },
    true,
    ['sign']
  );
  return key;
  } catch (error) {
    // If import fails due to key_ops mismatch, try importing without key_ops restriction
    // by creating a copy of the JWK without the key_ops field
    if (error instanceof Error && error.message.includes('key_ops')) {
      const jwkCopy = { ...jwk };
      delete jwkCopy.key_ops; // Remove key_ops to allow importing with any usage
      
      const key = await crypto.subtle.importKey(
        'jwk',
        jwkCopy,
        {
          name: 'RSASSA-PKCS1-v1_5',
          hash: 'SHA-256',
        },
        true,
        ['sign']
      );
      return key;
    }
    throw error;
  }
}

/**
 * Import RSA public key for signature verification (RSASSA-PKCS1-v1_5)
 */
async function importRSAPublicKeyForVerification(pem: string): Promise<CryptoKey> {
  // Remove PEM headers and whitespace
  const base64 = pem
    .replace(/-----BEGIN PUBLIC KEY-----/g, '')
    .replace(/-----END PUBLIC KEY-----/g, '')
    .replace(/\s/g, '');
  
  // Convert base64 to ArrayBuffer
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  
  // Import key from SPKI format for signature verification
  // Try RSASSA-PKCS1-v1_5 first (for signing keys)
  try {
  const key = await crypto.subtle.importKey(
    'spki',
    bytes.buffer,
    {
      name: 'RSASSA-PKCS1-v1_5',
      hash: 'SHA-256',
    },
    true,
    ['verify']
  );
  return key;
  } catch (error) {
    // If that fails, try RSA-OAEP (for backward compatibility with old keys)
    // Note: RSA-OAEP keys can't verify RSASSA-PKCS1-v1_5 signatures, but the key material is the same
    // The issue is that we can't use RSA-OAEP to verify RSASSA signatures
    // So if this fails, the key was generated with the wrong algorithm
    console.warn('Failed to import with RSASSA-PKCS1-v1_5, this may indicate a key mismatch');
    throw new Error(`Failed to import public key for verification. The public key may not match the signing algorithm. Original error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}
import {
  getSessionKey,
  hasSessionKey,
  storeSessionKey,
} from './session-key-storage.service';
import {
  deleteECDHPrivateKey,
  getECDHPrivateKey,
  storeECDHPrivateKey,
} from './ecdh-key-storage.service';

export interface KeyExchangeResult {
  success: boolean;
  sessionKey?: CryptoKey;
  keyExchangeId?: string;
  error?: string;
}

/**
 * Create a message to sign for key exchange
 * Includes ECDH public key and user IDs
 * Note: Timestamp is NOT included to ensure deterministic message for verification
 * The message must be identical when signing and verifying
 */
function createKeyExchangeMessage(
  ecdhPublicKey: string,
  initiatorId: string,
  responderId: string
): string {
  // Use deterministic format without timestamp
  // The key exchange already has createdAt timestamp in the database
  // Keep the same field names as before for compatibility
  return JSON.stringify({
    ecdhPublicKey,
    initiatorId,
    responderId,
  });
}

/**
 * Initiate key exchange with another user
 * @param responderId The ID of the user to exchange keys with
 * @param initiatorId The ID of the current user (initiator)
 * @param token JWT authentication token
 * @returns Promise resolving to key exchange result
 */
export async function initiateKeyExchangeWithUser(
  responderId: string,
  initiatorId: string,
  token: string
): Promise<KeyExchangeResult> {
  try {
    // Check if session key already exists
    if (await hasSessionKey(initiatorId, responderId)) {
      return {
        success: true,
        error: 'Session key already exists',
      };
    }

    // Get RSA private key for signing
    const rsaPrivateKeyJWK = await getPrivateKey(initiatorId);
    if (!rsaPrivateKeyJWK) {
      throw new Error('RSA private key not found. Please log in again.');
    }

    // Import RSA private key for signing
    const rsaPrivateKey = await importRSAPrivateKeyForSigning(rsaPrivateKeyJWK);

    // Generate ECDH key pair
    const ecdhKeyPair = await generateECDHKeyPair();

    // Export ECDH public key
    const ecdhPublicKey = await exportECDHPublicKey(ecdhKeyPair.publicKey);

    // Create message to sign
    const message = createKeyExchangeMessage(
      ecdhPublicKey,
      initiatorId,
      responderId
    );
    
    // Debug logging
    console.log('Signing message:', {
      initiatorId,
      responderId,
      messageLength: message.length,
      messagePreview: message.substring(0, 100),
    });

    // Sign the message with RSA private key
    const signature = await signWithRSA(rsaPrivateKey, message);

    // Initiate key exchange via API
    const keyExchange = await initiateKeyExchange(
      {
        responderId,
        initiatorPublicKey: ecdhPublicKey,
        initiatorSignature: signature,
      },
      token
    );

    // Store ECDH private key temporarily (we'll need it when responder responds)
    // This allows the initiator to derive the session key after the responder responds
    try {
      const ecdhPrivateKeyJWK = await exportECDHPrivateKeyJWK(ecdhKeyPair.privateKey);
      await storeECDHPrivateKey(keyExchange.id, ecdhPrivateKeyJWK);
      console.log('Stored ECDH private key for key exchange:', keyExchange.id);
    } catch (error) {
      console.error('Failed to store ECDH private key:', error);
      // Continue anyway - we'll handle this in completeKeyExchange
    }

    return {
      success: true,
      keyExchangeId: keyExchange.id,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Respond to a key exchange request
 * @param keyExchangeId The key exchange ID
 * @param responderId The ID of the current user (responder)
 * @param token JWT authentication token
 * @returns Promise resolving to key exchange result
 */
export async function respondToKeyExchangeRequest(
  keyExchangeId: string,
  responderId: string,
  token: string
): Promise<KeyExchangeResult> {
  try {
    // Get key exchange details first to get initiatorId
    const keyExchange = await getKeyExchange(keyExchangeId, token);

    if (!keyExchange.initiatorPublicKey || !keyExchange.initiatorSignature) {
      throw new Error('Invalid key exchange: missing initiator data');
    }

    const initiatorId = keyExchange.initiatorId;
    
    // Check if session key already exists (we may have already responded)
    const existingSessionKeyJWK = await getSessionKey(initiatorId, responderId);
    if (existingSessionKeyJWK) {
      // Session key already exists, import and return it
      const sessionKey = await crypto.subtle.importKey(
        'jwk',
        existingSessionKeyJWK,
        {
          name: 'AES-GCM',
          length: 256,
        },
        true,
        ['encrypt', 'decrypt']
      );
      return {
        success: true,
        sessionKey,
        keyExchangeId,
      };
    }

    // Check if we've already responded (exchange is in_progress and has responder data)
    if (keyExchange.status === 'in_progress' && 
        keyExchange.responderPublicKey && 
        keyExchange.responderSignature) {
      // We've already responded, check if session key exists
      const sessionKeyJWK = await getSessionKey(initiatorId, responderId);
      if (sessionKeyJWK) {
        const sessionKey = await crypto.subtle.importKey(
          'jwk',
          sessionKeyJWK,
          {
            name: 'AES-GCM',
            length: 256,
          },
          true,
          ['encrypt', 'decrypt']
        );
        return {
          success: true,
          sessionKey,
          keyExchangeId,
        };
      }
      // Session key doesn't exist, continue to derive it
    }

    // Get initiator's RSA public key to verify signature
    const initiatorUser = await getUser(initiatorId, token);
    
    if (!initiatorUser.publicKey) {
      throw new Error('Initiator public key not found on server');
    }
    
    // Debug: Log public key info
    console.log('Initiator public key info:', {
      hasPublicKey: !!initiatorUser.publicKey,
      publicKeyLength: initiatorUser.publicKey.length,
      publicKeyStart: initiatorUser.publicKey.substring(0, 50),
    });
    
    let initiatorRSAPublicKey: CryptoKey;
    try {
      initiatorRSAPublicKey = await importRSAPublicKeyForVerification(
      initiatorUser.publicKey
    );
    } catch (importError) {
      console.error('Failed to import initiator public key:', importError);
      throw new Error(`Failed to import initiator public key: ${importError instanceof Error ? importError.message : 'Unknown error'}`);
    }

    // Verify initiator's signature
    const message = createKeyExchangeMessage(
      keyExchange.initiatorPublicKey,
      initiatorId,
      responderId
    );
    
    // Debug logging
    console.log('Verifying signature:', {
      initiatorId,
      responderId,
      messageLength: message.length,
      messagePreview: message.substring(0, 100),
      publicKeyLength: initiatorUser.publicKey.length,
      signatureLength: keyExchange.initiatorSignature.length,
    });
    
    const isValidSignature = await verifyRSASignature(
      initiatorRSAPublicKey,
      keyExchange.initiatorSignature,
      message
    );

    if (!isValidSignature) {
      console.error('Signature verification failed:', {
        message,
        initiatorId,
        responderId,
        publicKey: initiatorUser.publicKey.substring(0, 100) + '...',
      });
      // Signature verification failed - likely due to key regeneration
      // The key exchange was signed with old keys, but we're verifying with new keys
      throw new Error('Invalid signature from initiator. The key exchange may have been created with old keys. Please start a new key exchange.');
    }

    // Get RSA private key for signing
    const rsaPrivateKeyJWK = await getPrivateKey(responderId);
    if (!rsaPrivateKeyJWK) {
      throw new Error('RSA private key not found. Please log in again.');
    }

    // Import RSA private key for signing
    const rsaPrivateKey = await importRSAPrivateKeyForSigning(rsaPrivateKeyJWK);

    // Generate ECDH key pair
    const ecdhKeyPair = await generateECDHKeyPair();

    // Export ECDH public key
    const ecdhPublicKey = await exportECDHPublicKey(ecdhKeyPair.publicKey);

    // Create message to sign
    const responseMessage = createKeyExchangeMessage(
      ecdhPublicKey,
      initiatorId,
      responderId
    );

    // Sign the message with RSA private key
    const signature = await signWithRSA(rsaPrivateKey, responseMessage);

    // Respond to key exchange via API
    const updatedKeyExchange = await respondToKeyExchange(
      {
        keyExchangeId,
        responderPublicKey: ecdhPublicKey,
        responderSignature: signature,
      },
      token
    );

    // Derive shared secret
    const peerPublicKey = await importECDHPublicKey(
      keyExchange.initiatorPublicKey
    );
    const sharedSecret = await deriveSharedSecret(
      ecdhKeyPair.privateKey,
      peerPublicKey
    );

    // Derive session key
    const sessionKey = await deriveSessionKey(sharedSecret);

    // Export session key for storage
    const sessionKeyJWK = await crypto.subtle.exportKey('jwk', sessionKey);

    // Store session key
    await storeSessionKey(
      initiatorId,
      responderId,
      sessionKeyJWK,
      keyExchangeId
    );

    return {
      success: true,
      sessionKey,
      keyExchangeId,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Complete key exchange (called by initiator after responder responds)
 * @param keyExchangeId The key exchange ID
 * @param initiatorId The ID of the current user (initiator)
 * @param token JWT authentication token
 * @returns Promise resolving to key exchange result
 */
export async function completeKeyExchange(
  keyExchangeId: string,
  initiatorId: string,
  token: string
): Promise<KeyExchangeResult> {
  try {
    // Get key exchange details
    const keyExchange = await getKeyExchange(keyExchangeId, token);

    if (keyExchange.status !== 'in_progress') {
      throw new Error(
        `Key exchange is not in progress. Current status: ${keyExchange.status}`
      );
    }

    if (!keyExchange.responderPublicKey || !keyExchange.responderSignature) {
      throw new Error('Invalid key exchange: missing responder data');
    }

    const responderId = keyExchange.responderId;

    // Check if session key already exists (responder already stored it)
    const existingSessionKeyJWK = await getSessionKey(initiatorId, responderId);
    if (existingSessionKeyJWK) {
      // Session key already exists, import it and verify/confirm
      const sessionKey = await crypto.subtle.importKey(
        'jwk',
        existingSessionKeyJWK,
        {
          name: 'AES-GCM',
          length: 256,
        },
        true,
        ['encrypt', 'decrypt']
      );

    const responderUser = await getUser(responderId, token);
    const responderRSAPublicKey = await importRSAPublicKeyForVerification(
      responderUser.publicKey
    );

    // Verify responder's signature
    const message = createKeyExchangeMessage(
      keyExchange.responderPublicKey,
      initiatorId,
      responderId
    );
    const isValidSignature = await verifyRSASignature(
      responderRSAPublicKey,
      keyExchange.responderSignature,
      message
    );

    if (!isValidSignature) {
      // Signature verification failed - likely due to key regeneration
      throw new Error('Invalid signature from responder. The key exchange may have been created with old keys. Please start a new key exchange.');
    }

      // Create key confirmation message
      const confirmationMessage = 'Key exchange confirmed';
      const encrypted = await encryptKeyConfirmation(
        sessionKey,
        confirmationMessage
      );

      // Confirm key exchange via API
      await confirmKeyExchange(
        {
          keyExchangeId,
          keyConfirmation: encrypted.encrypted,
        },
        token
      );

      return {
        success: true,
        sessionKey,
        keyExchangeId,
      };
    }

    // Session key doesn't exist yet - derive it using stored ECDH private key
    const ecdhPrivateKeyJWK = await getECDHPrivateKey(keyExchangeId);
    if (!ecdhPrivateKeyJWK) {
      throw new Error('ECDH private key not found. Cannot derive session key. Please initiate a new key exchange.');
    }

    // Import stored ECDH private key
    const ecdhPrivateKey = await importECDHPrivateKeyJWK(ecdhPrivateKeyJWK);

    // Import responder's ECDH public key
    const responderECDHPublicKey = await importECDHPublicKey(
      keyExchange.responderPublicKey
    );

    // Derive shared secret
    const sharedSecret = await deriveSharedSecret(
      ecdhPrivateKey,
      responderECDHPublicKey
    );

    // Derive session key
    const sessionKey = await deriveSessionKey(sharedSecret);

    // Export session key for storage
    const sessionKeyJWK = await crypto.subtle.exportKey('jwk', sessionKey);

    // Store session key
    await storeSessionKey(
      initiatorId,
      responderId,
      sessionKeyJWK,
      keyExchangeId
    );

    // Verify responder's signature
    const responderUser = await getUser(responderId, token);
    const responderRSAPublicKey = await importRSAPublicKeyForVerification(
      responderUser.publicKey
    );

    const message = createKeyExchangeMessage(
      keyExchange.responderPublicKey,
      initiatorId,
      responderId
    );
    const isValidSignature = await verifyRSASignature(
      responderRSAPublicKey,
      keyExchange.responderSignature,
      message
    );

    if (!isValidSignature) {
      // Signature verification failed - likely due to key regeneration
      throw new Error('Invalid signature from responder. The key exchange may have been created with old keys. Please start a new key exchange.');
    }

    // Create key confirmation message
    const confirmationMessage = 'Key exchange confirmed';
    const encrypted = await encryptKeyConfirmation(
      sessionKey,
      confirmationMessage
    );

    // Confirm key exchange via API
    await confirmKeyExchange(
      {
        keyExchangeId,
        keyConfirmation: encrypted.encrypted,
      },
      token
    );

    // Clean up stored ECDH private key (no longer needed)
    try {
      await deleteECDHPrivateKey(keyExchangeId);
    } catch (error) {
      console.warn('Failed to delete ECDH private key:', error);
    }

    return {
      success: true,
      sessionKey,
      keyExchangeId,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}


