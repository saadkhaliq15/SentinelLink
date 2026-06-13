/**
 * Session key storage service for IndexedDB operations
 * Handles secure storage of session keys in browser IndexedDB
 */

const DB_NAME = 'E2EEKeyStorage';
const DB_VERSION = 3; // Bump version to ensure ecdhKeys store is created
const STORE_NAME = 'sessionKeys';
const KEY_FIELD = 'sessionId';

interface StoredSessionKey {
  sessionId: string; // Format: "userId1_userId2" (sorted)
  sessionKey: JsonWebKey;
  keyExchangeId: string;
  createdAt: number;
  userId1: string;
  userId2: string;
}

/**
 * Generate a consistent session ID from two user IDs
 * @param userId1 First user ID
 * @param userId2 Second user ID
 * @returns Session ID (sorted user IDs joined with underscore)
 */
function generateSessionId(userId1: string, userId2: string): string {
  // Sort user IDs to ensure consistent session ID regardless of order
  const sorted = [userId1, userId2].sort();
  return `${sorted[0]}_${sorted[1]}`;
}

/**
 * Initialize IndexedDB database (reuse existing DB, add sessionKeys store)
 */
async function initDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(new Error('Failed to open IndexedDB'));
    };

    request.onsuccess = () => {
      resolve(request.result);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      const oldVersion = event.oldVersion || 0;
      
      // If upgrading from version 1 or earlier, add sessionKeys store
      if (oldVersion < DB_VERSION) {
        // Create session keys object store if it doesn't exist
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const objectStore = db.createObjectStore(STORE_NAME, { keyPath: KEY_FIELD });
          objectStore.createIndex('createdAt', 'createdAt', { unique: false });
          objectStore.createIndex('keyExchangeId', 'keyExchangeId', { unique: false });
        }
        
        // Ensure privateKeys store exists (for backward compatibility)
        if (!db.objectStoreNames.contains('privateKeys')) {
          const objectStore = db.createObjectStore('privateKeys', { keyPath: 'userId' });
          objectStore.createIndex('createdAt', 'createdAt', { unique: false });
        }
      }
      
      // If upgrading to version 3, ensure ecdhKeys store exists
      if (oldVersion < 3 && !db.objectStoreNames.contains('ecdhKeys')) {
        const ecdhKeysStore = db.createObjectStore('ecdhKeys', { keyPath: 'keyExchangeId' });
        ecdhKeysStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
  });
}

/**
 * Store session key in IndexedDB
 * @param userId1 First user ID
 * @param userId2 Second user ID
 * @param sessionKeyJWK The session key in JWK format
 * @param keyExchangeId The key exchange ID that generated this session key
 */
export async function storeSessionKey(
  userId1: string,
  userId2: string,
  sessionKeyJWK: JsonWebKey,
  keyExchangeId: string
): Promise<void> {
  try {
    const db = await initDB();
    const sessionId = generateSessionId(userId1, userId2);
    
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      const keyData: StoredSessionKey = {
        sessionId,
        sessionKey: sessionKeyJWK,
        keyExchangeId,
        createdAt: Date.now(),
        userId1,
        userId2,
      };
      
      const request = store.put(keyData);
      
      request.onsuccess = () => {
        resolve();
      };
      
      request.onerror = () => {
        reject(new Error('Failed to store session key in IndexedDB'));
      };
    });
  } catch (error) {
    throw new Error(`Failed to store session key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Retrieve session key from IndexedDB
 * @param userId1 First user ID
 * @param userId2 Second user ID
 * @returns Promise resolving to session key in JWK format, or null if not found
 */
export async function getSessionKey(
  userId1: string,
  userId2: string
): Promise<JsonWebKey | null> {
  try {
    const db = await initDB();
    const sessionId = generateSessionId(userId1, userId2);
    
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      
      const request = store.get(sessionId);
      
      request.onsuccess = () => {
        const result = request.result as StoredSessionKey | undefined;
        if (result && result.sessionKey) {
          resolve(result.sessionKey);
        } else {
          resolve(null);
        }
      };
      
      request.onerror = () => {
        reject(new Error('Failed to retrieve session key from IndexedDB'));
      };
    });
  } catch (error) {
    throw new Error(`Failed to get session key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Delete session key from IndexedDB
 * @param userId1 First user ID
 * @param userId2 Second user ID
 */
export async function deleteSessionKey(
  userId1: string,
  userId2: string
): Promise<void> {
  try {
    const db = await initDB();
    const sessionId = generateSessionId(userId1, userId2);
    
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      const request = store.delete(sessionId);
      
      request.onsuccess = () => {
        resolve();
      };
      
      request.onerror = () => {
        reject(new Error('Failed to delete session key from IndexedDB'));
      };
    });
  } catch (error) {
    throw new Error(`Failed to delete session key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Check if a session key exists for two users
 * @param userId1 First user ID
 * @param userId2 Second user ID
 * @returns Promise resolving to true if session key exists, false otherwise
 */
export async function hasSessionKey(
  userId1: string,
  userId2: string
): Promise<boolean> {
  try {
    const key = await getSessionKey(userId1, userId2);
    return key !== null;
  } catch {
    return false;
  }
}

/**
 * Get session key metadata (keyExchangeId, createdAt)
 * @param userId1 First user ID
 * @param userId2 Second user ID
 * @returns Promise resolving to metadata or null if not found
 */
export async function getSessionKeyMetadata(
  userId1: string,
  userId2: string
): Promise<{ keyExchangeId: string; createdAt: number } | null> {
  try {
    const db = await initDB();
    const sessionId = generateSessionId(userId1, userId2);
    
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      
      const request = store.get(sessionId);
      
      request.onsuccess = () => {
        const result = request.result as StoredSessionKey | undefined;
        if (result) {
          resolve({
            keyExchangeId: result.keyExchangeId,
            createdAt: result.createdAt,
          });
        } else {
          resolve(null);
        }
      };
      
      request.onerror = () => {
        reject(new Error('Failed to retrieve session key metadata from IndexedDB'));
      };
    });
  } catch (error) {
    throw new Error(`Failed to get session key metadata: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

