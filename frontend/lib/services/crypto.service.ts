/**
 * Crypto service for Web Crypto API operations
 * Handles RSA-2048 key pair generation, ECDH key exchange, and cryptographic operations
 */

/**
 * Generate RSA-2048 key pair using Web Crypto API
 * @returns Promise resolving to CryptoKeyPair with public and private keys
 */
export async function generateRSAKeyPair(): Promise<CryptoKeyPair> {
  try {
    // Generate RSA key pair for signing/verification (RSASSA-PKCS1-v1_5)
    // This is what we use for digital signatures in key exchange
    // Note: The same key material can be imported with different algorithms if needed
    const keyPair = await crypto.subtle.generateKey(
      {
        name: 'RSASSA-PKCS1-v1_5',
        modulusLength: 2048, // RSA-2048
        publicExponent: new Uint8Array([1, 0, 1]), // 65537
        hash: 'SHA-256',
      },
      true, // extractable (needed for export)
      ['sign', 'verify'] // key usages for signing
    );

    return keyPair;
  } catch (error) {
    throw new Error(`Failed to generate RSA key pair: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Export public key as PEM format (SPKI format)
 * @param publicKey The public key CryptoKey to export
 * @returns Promise resolving to PEM formatted string
 */
export async function exportPublicKeyPEM(publicKey: CryptoKey): Promise<string> {
  try {
    // Export public key in SPKI format
    const exported = await crypto.subtle.exportKey('spki', publicKey);
    
    // Convert ArrayBuffer to base64
    const base64 = arrayBufferToBase64(exported);
    
    // Format as PEM
    const pem = `-----BEGIN PUBLIC KEY-----\n${base64.match(/.{1,64}/g)?.join('\n') || base64}\n-----END PUBLIC KEY-----`;
    
    return pem;
  } catch (error) {
    throw new Error(`Failed to export public key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Export private key as JWK format (for IndexedDB storage)
 * @param privateKey The private key CryptoKey to export
 * @returns Promise resolving to JWK object
 */
export async function exportPrivateKeyJWK(privateKey: CryptoKey): Promise<JsonWebKey> {
  try {
    const jwk = await crypto.subtle.exportKey('jwk', privateKey);
    return jwk;
  } catch (error) {
    throw new Error(`Failed to export private key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Import private key from JWK format
 * @param jwk The JWK object to import
 * @returns Promise resolving to CryptoKey
 */
export async function importPrivateKeyJWK(jwk: JsonWebKey): Promise<CryptoKey> {
  try {
    const key = await crypto.subtle.importKey(
      'jwk',
      jwk,
      {
        name: 'RSA-OAEP',
        hash: 'SHA-256',
      },
      true, // extractable
      ['decrypt'] // key usage
    );

    return key;
  } catch (error) {
    throw new Error(`Failed to import private key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Import public key from PEM format
 * @param pem The PEM formatted public key string
 * @returns Promise resolving to CryptoKey
 */
export async function importPublicKeyPEM(pem: string): Promise<CryptoKey> {
  try {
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
    
    // Import key from SPKI format
    const key = await crypto.subtle.importKey(
      'spki',
      bytes.buffer,
      {
        name: 'RSA-OAEP',
        hash: 'SHA-256',
      },
      true, // extractable
      ['encrypt'] // key usage
    );

    return key;
  } catch (error) {
    throw new Error(`Failed to import public key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Convert ArrayBuffer to base64 string
 */
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Check if Web Crypto API is available
 */
export function isWebCryptoAvailable(): boolean {
  return typeof crypto !== 'undefined' && typeof crypto.subtle !== 'undefined';
}

/**
 * Generate ECDH key pair using P-256 curve
 * @returns Promise resolving to CryptoKeyPair with public and private keys
 */
export async function generateECDHKeyPair(): Promise<CryptoKeyPair> {
  try {
    const keyPair = await crypto.subtle.generateKey(
      {
        name: 'ECDH',
        namedCurve: 'P-256',
      },
      true, // extractable (needed for export)
      ['deriveKey', 'deriveBits'] // key usages
    );

    return keyPair;
  } catch (error) {
    throw new Error(`Failed to generate ECDH key pair: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Export ECDH public key as base64 string
 * @param publicKey The ECDH public key CryptoKey to export
 * @returns Promise resolving to base64 encoded public key
 */
export async function exportECDHPublicKey(publicKey: CryptoKey): Promise<string> {
  try {
    // Export public key in raw format
    const exported = await crypto.subtle.exportKey('raw', publicKey);
    
    // Convert ArrayBuffer to base64
    return arrayBufferToBase64(exported);
  } catch (error) {
    throw new Error(`Failed to export ECDH public key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Export ECDH private key as JWK format
 * @param privateKey The ECDH private key CryptoKey to export
 * @returns Promise resolving to JWK object
 */
export async function exportECDHPrivateKeyJWK(privateKey: CryptoKey): Promise<JsonWebKey> {
  try {
    const jwk = await crypto.subtle.exportKey('jwk', privateKey);
    return jwk;
  } catch (error) {
    throw new Error(`Failed to export ECDH private key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Import ECDH private key from JWK format
 * @param jwk The JWK object to import
 * @returns Promise resolving to CryptoKey
 */
export async function importECDHPrivateKeyJWK(jwk: JsonWebKey): Promise<CryptoKey> {
  try {
    const key = await crypto.subtle.importKey(
      'jwk',
      jwk,
      {
        name: 'ECDH',
        namedCurve: 'P-256',
      },
      true, // extractable
      ['deriveKey', 'deriveBits']
    );
    return key;
  } catch (error) {
    throw new Error(`Failed to import ECDH private key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Import ECDH public key from base64 string
 * @param base64PublicKey The base64 encoded ECDH public key
 * @returns Promise resolving to CryptoKey
 */
export async function importECDHPublicKey(base64PublicKey: string): Promise<CryptoKey> {
  try {
    // Convert base64 to ArrayBuffer
    const binaryString = atob(base64PublicKey);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    // Import key from raw format
    const key = await crypto.subtle.importKey(
      'raw',
      bytes.buffer,
      {
        name: 'ECDH',
        namedCurve: 'P-256',
      },
      true, // extractable
      [] // no key usages for public key (used in deriveBits)
    );

    return key;
  } catch (error) {
    throw new Error(`Failed to import ECDH public key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Derive shared secret from ECDH key pair and peer's public key
 * @param privateKey The ECDH private key
 * @param peerPublicKey The peer's ECDH public key
 * @returns Promise resolving to ArrayBuffer containing the shared secret
 */
export async function deriveSharedSecret(
  privateKey: CryptoKey,
  peerPublicKey: CryptoKey
): Promise<ArrayBuffer> {
  try {
    const sharedSecret = await crypto.subtle.deriveBits(
      {
        name: 'ECDH',
        public: peerPublicKey,
      },
      privateKey,
      256 // 256 bits = 32 bytes
    );

    return sharedSecret;
  } catch (error) {
    throw new Error(`Failed to derive shared secret: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Derive session key using SHA-256 from shared secret
 * @param sharedSecret The shared secret ArrayBuffer
 * @returns Promise resolving to CryptoKey for AES-GCM encryption
 */
export async function deriveSessionKey(sharedSecret: ArrayBuffer): Promise<CryptoKey> {
  try {
    // Import shared secret as a key for HKDF
    const baseKey = await crypto.subtle.importKey(
      'raw',
      sharedSecret,
      {
        name: 'HKDF',
        hash: 'SHA-256',
      },
      false, // not extractable
      ['deriveKey']
    );

    // Derive AES-GCM key from shared secret
    const sessionKey = await crypto.subtle.deriveKey(
      {
        name: 'HKDF',
        hash: 'SHA-256',
        salt: new Uint8Array(0), // No salt for simplicity
        info: new TextEncoder().encode('E2EE Session Key'), // Context info
      },
      baseKey,
      {
        name: 'AES-GCM',
        length: 256, // 256-bit key
      },
      true, // extractable (needed to store in IndexedDB)
      ['encrypt', 'decrypt']
    );

    return sessionKey;
  } catch (error) {
    throw new Error(`Failed to derive session key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Sign data with RSA private key
 * @param privateKey The RSA private key CryptoKey
 * @param data The data to sign (as string or ArrayBuffer)
 * @returns Promise resolving to base64 encoded signature
 */
export async function signWithRSA(
  privateKey: CryptoKey,
  data: string | ArrayBuffer
): Promise<string> {
  try {
    // Convert string to ArrayBuffer if needed
    const dataBuffer = typeof data === 'string'
      ? new TextEncoder().encode(data)
      : data;

    // Sign the data using RSASSA-PKCS1-v1_5
    const signature = await crypto.subtle.sign(
      {
        name: 'RSASSA-PKCS1-v1_5',
      },
      privateKey,
      dataBuffer
    );

    // Convert to base64
    return arrayBufferToBase64(signature);
  } catch (error) {
    throw new Error(`Failed to sign data: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Verify RSA signature
 * @param publicKey The RSA public key CryptoKey
 * @param signature The base64 encoded signature
 * @param data The original data (as string or ArrayBuffer)
 * @returns Promise resolving to boolean indicating if signature is valid
 */
export async function verifyRSASignature(
  publicKey: CryptoKey,
  signature: string,
  data: string | ArrayBuffer
): Promise<boolean> {
  try {
    // Convert string to ArrayBuffer if needed
    const dataBuffer = typeof data === 'string'
      ? new TextEncoder().encode(data)
      : data;

    // Convert base64 signature to ArrayBuffer
    const binaryString = atob(signature);
    const signatureBytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      signatureBytes[i] = binaryString.charCodeAt(i);
    }

    // Verify the signature using RSASSA-PKCS1-v1_5
    const isValid = await crypto.subtle.verify(
      {
        name: 'RSASSA-PKCS1-v1_5',
      },
      publicKey,
      signatureBytes.buffer,
      dataBuffer
    );

    return isValid;
  } catch (error) {
    throw new Error(`Failed to verify signature: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Encrypt key confirmation message with session key
 * @param sessionKey The session key CryptoKey
 * @param message The confirmation message to encrypt
 * @returns Promise resolving to object with encrypted data, IV, and auth tag (all base64)
 */
export async function encryptKeyConfirmation(
  sessionKey: CryptoKey,
  message: string
): Promise<{ encrypted: string; iv: string; authTag: string }> {
  try {
    // Generate random IV
    const iv = crypto.getRandomValues(new Uint8Array(12)); // 12 bytes for GCM

    // Encrypt the message
    const encrypted = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv,
      },
      sessionKey,
      new TextEncoder().encode(message)
    );

    // Extract auth tag (last 16 bytes) and ciphertext
    const encryptedArray = new Uint8Array(encrypted);
    const authTag = encryptedArray.slice(-16);
    const ciphertext = encryptedArray.slice(0, -16);

    return {
      encrypted: arrayBufferToBase64(ciphertext.buffer),
      iv: arrayBufferToBase64(iv.buffer),
      authTag: arrayBufferToBase64(authTag.buffer),
    };
  } catch (error) {
    throw new Error(`Failed to encrypt key confirmation: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Decrypt key confirmation message with session key
 * @param sessionKey The session key CryptoKey
 * @param encrypted The base64 encoded encrypted data
 * @param iv The base64 encoded IV
 * @param authTag The base64 encoded authentication tag
 * @returns Promise resolving to decrypted message string
 */
export async function decryptKeyConfirmation(
  sessionKey: CryptoKey,
  encrypted: string,
  iv: string,
  authTag: string
): Promise<string> {
  try {
    // Convert base64 strings to ArrayBuffers
    const encryptedBuffer = base64ToArrayBuffer(encrypted);
    const ivBuffer = base64ToArrayBuffer(iv);
    const authTagBuffer = base64ToArrayBuffer(authTag);

    // Combine ciphertext and auth tag for GCM
    const combined = new Uint8Array(encryptedBuffer.byteLength + authTagBuffer.byteLength);
    combined.set(new Uint8Array(encryptedBuffer), 0);
    combined.set(new Uint8Array(authTagBuffer), encryptedBuffer.byteLength);

    // Decrypt the message
    const decrypted = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: ivBuffer,
      },
      sessionKey,
      combined.buffer
    );

    return new TextDecoder().decode(decrypted);
  } catch (error) {
    throw new Error(`Failed to decrypt key confirmation: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Encrypt message using AES-256-GCM with session key
 * @param sessionKey The session key CryptoKey
 * @param plaintext The message to encrypt
 * @param additionalData Optional additional authenticated data
 * @returns Promise resolving to object with ciphertext, IV, and auth tag (all base64)
 */
export async function encryptMessage(
  sessionKey: CryptoKey,
  plaintext: string,
  additionalData?: Uint8Array
): Promise<{ ciphertext: string; iv: string; authTag: string }> {
  try {
    // Generate random IV (12 bytes for AES-GCM)
    const iv = crypto.getRandomValues(new Uint8Array(12));

    // Build encryption parameters (only include additionalData if provided)
    const encryptParams: AesGcmParams = {
      name: 'AES-GCM',
      iv: iv,
    };
    
    if (additionalData) {
      encryptParams.additionalData = additionalData as BufferSource;
    }

    // Encrypt the message
    const encrypted = await crypto.subtle.encrypt(
      encryptParams,
      sessionKey,
      new TextEncoder().encode(plaintext)
    );

    // Extract auth tag (last 16 bytes) and ciphertext
    const encryptedArray = new Uint8Array(encrypted);
    const authTag = encryptedArray.slice(-16);
    const ciphertext = encryptedArray.slice(0, -16);

    return {
      ciphertext: arrayBufferToBase64(ciphertext.buffer),
      iv: arrayBufferToBase64(iv.buffer),
      authTag: arrayBufferToBase64(authTag.buffer),
    };
  } catch (error) {
    throw new Error(`Failed to encrypt message: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Decrypt message using AES-256-GCM with session key
 * @param sessionKey The session key CryptoKey
 * @param ciphertext The base64 encoded encrypted data
 * @param iv The base64 encoded IV
 * @param authTag The base64 encoded authentication tag
 * @param additionalData Optional additional authenticated data
 * @returns Promise resolving to decrypted message string
 * @throws Error if decryption fails or authentication tag is invalid
 */
export async function decryptMessage(
  sessionKey: CryptoKey,
  ciphertext: string,
  iv: string,
  authTag: string,
  additionalData?: Uint8Array
): Promise<string> {
  try {
    // Convert base64 strings to ArrayBuffers
    const ciphertextBuffer = base64ToArrayBuffer(ciphertext);
    const ivBuffer = base64ToArrayBuffer(iv);
    const authTagBuffer = base64ToArrayBuffer(authTag);

    // Combine ciphertext and auth tag for GCM
    const combined = new Uint8Array(ciphertextBuffer.byteLength + authTagBuffer.byteLength);
    combined.set(new Uint8Array(ciphertextBuffer), 0);
    combined.set(new Uint8Array(authTagBuffer), ciphertextBuffer.byteLength);

    // Build decryption parameters (only include additionalData if provided)
    const decryptParams: AesGcmParams = {
      name: 'AES-GCM',
      iv: ivBuffer,
    };
    
    if (additionalData) {
      decryptParams.additionalData = additionalData as BufferSource;
    }

    // Decrypt the message
    const decrypted = await crypto.subtle.decrypt(
      decryptParams,
      sessionKey,
      combined.buffer
    );

    return new TextDecoder().decode(decrypted);
  } catch (error) {
    throw new Error(`Failed to decrypt message: ${error instanceof Error ? error.message : 'Unknown error'}. This may indicate tampering or an invalid key.`);
  }
}

/**
 * Generate unique nonce for replay protection
 * @param length Optional length in bytes (default: 16-32 bytes)
 * @returns Base64 encoded random nonce
 */
export function generateNonce(length?: number): string {
  try {
    const nonceLength = length || Math.floor(Math.random() * 17) + 16; // 16-32 bytes
    const nonce = crypto.getRandomValues(new Uint8Array(nonceLength));
    return arrayBufferToBase64(nonce.buffer);
  } catch (error) {
    throw new Error(`Failed to generate nonce: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Convert base64 string to ArrayBuffer
 */
function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Encrypt arbitrary binary file data using AES-256-GCM with session key
 * @param fileData The file data as ArrayBuffer
 * @param sessionKey The session key CryptoKey
 * @param additionalData Optional additional authenticated data
 * @returns Promise resolving to object with ciphertext, IV, and auth tag (all base64)
 */
export async function encryptFile(
  fileData: ArrayBuffer,
  sessionKey: CryptoKey,
  additionalData?: Uint8Array
): Promise<{ ciphertext: string; iv: string; authTag: string }> {
  try {
    const iv = crypto.getRandomValues(new Uint8Array(12));

    const encryptParams: AesGcmParams = {
      name: 'AES-GCM',
      iv,
    };

    if (additionalData) {
      encryptParams.additionalData = additionalData as BufferSource;
    }

    const encrypted = await crypto.subtle.encrypt(
      encryptParams,
      sessionKey,
      fileData
    );

    const encryptedArray = new Uint8Array(encrypted);
    const authTag = encryptedArray.slice(-16);
    const ciphertext = encryptedArray.slice(0, -16);

    return {
      ciphertext: arrayBufferToBase64(ciphertext.buffer),
      iv: arrayBufferToBase64(iv.buffer),
      authTag: arrayBufferToBase64(authTag.buffer),
    };
  } catch (error) {
    throw new Error(
      `Failed to encrypt file: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`
    );
  }
}

/**
 * Decrypt binary file data using AES-256-GCM with session key
 * @param ciphertext Base64 encoded ciphertext
 * @param iv Base64 encoded IV
 * @param authTag Base64 encoded authentication tag
 * @param sessionKey The session key CryptoKey
 * @param additionalData Optional additional authenticated data
 * @returns Promise resolving to decrypted file data as ArrayBuffer
 */
export async function decryptFile(
  ciphertext: string,
  iv: string,
  authTag: string,
  sessionKey: CryptoKey,
  additionalData?: Uint8Array
): Promise<ArrayBuffer> {
  try {
    const ciphertextBuffer = base64ToArrayBuffer(ciphertext);
    const ivBuffer = base64ToArrayBuffer(iv);
    const authTagBuffer = base64ToArrayBuffer(authTag);

    const combined = new Uint8Array(
      ciphertextBuffer.byteLength + authTagBuffer.byteLength
    );
    combined.set(new Uint8Array(ciphertextBuffer), 0);
    combined.set(new Uint8Array(authTagBuffer), ciphertextBuffer.byteLength);

    const decryptParams: AesGcmParams = {
      name: 'AES-GCM',
      iv: ivBuffer,
    };

    if (additionalData) {
      decryptParams.additionalData = additionalData as BufferSource;
    }

    const decrypted = await crypto.subtle.decrypt(
      decryptParams,
      sessionKey,
      combined.buffer
    );

    return decrypted;
  } catch (error) {
    throw new Error(
      `Failed to decrypt file: ${
        error instanceof Error ? error.message : 'Unknown error'
      }. This may indicate tampering or an invalid key.`
    );
  }
}

