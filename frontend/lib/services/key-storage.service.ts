/**
 * Key storage service for IndexedDB operations
 * Handles secure storage of private keys in browser IndexedDB
 */

const DB_NAME = 'E2EEKeyStorage';
const DB_VERSION = 3; // Bump version to ensure ecdhKeys store is created
const STORE_NAME = 'privateKeys';
const KEY_FIELD = 'userId';

interface StoredKey {
  userId: string;
  privateKey: JsonWebKey;
  createdAt: number;
}

/**
 * Initialize IndexedDB database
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
      
      // Create object store if it doesn't exist
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const objectStore = db.createObjectStore(STORE_NAME, { keyPath: KEY_FIELD });
        objectStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
      
      // If upgrading, ensure sessionKeys store exists too
      if (oldVersion < DB_VERSION && !db.objectStoreNames.contains('sessionKeys')) {
        const sessionKeysStore = db.createObjectStore('sessionKeys', { keyPath: 'sessionId' });
        sessionKeysStore.createIndex('createdAt', 'createdAt', { unique: false });
        sessionKeysStore.createIndex('keyExchangeId', 'keyExchangeId', { unique: false });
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
 * Store private key in IndexedDB
 * @param userId The user ID associated with the key
 * @param privateKeyJWK The private key in JWK format
 */
export async function storePrivateKey(userId: string, privateKeyJWK: JsonWebKey): Promise<void> {
  try {
    const db = await initDB();
    
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      const keyData: StoredKey = {
        userId,
        privateKey: privateKeyJWK,
        createdAt: Date.now(),
      };
      
      const request = store.put(keyData);
      
      request.onsuccess = () => {
        resolve();
      };
      
      request.onerror = () => {
        reject(new Error('Failed to store private key in IndexedDB'));
      };
    });
  } catch (error) {
    throw new Error(`Failed to store private key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Retrieve private key from IndexedDB
 * @param userId The user ID to retrieve the key for
 * @returns Promise resolving to private key in JWK format, or null if not found
 */
export async function getPrivateKey(userId: string): Promise<JsonWebKey | null> {
  try {
    const db = await initDB();
    
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      
      const request = store.get(userId);
      
      request.onsuccess = () => {
        const result = request.result as StoredKey | undefined;
        if (result && result.privateKey) {
          resolve(result.privateKey);
        } else {
          resolve(null);
        }
      };
      
      request.onerror = () => {
        reject(new Error('Failed to retrieve private key from IndexedDB'));
      };
    });
  } catch (error) {
    throw new Error(`Failed to get private key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Delete private key from IndexedDB
 * @param userId The user ID to delete the key for
 */
export async function deletePrivateKey(userId: string): Promise<void> {
  try {
    const db = await initDB();
    
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      const request = store.delete(userId);
      
      request.onsuccess = () => {
        resolve();
      };
      
      request.onerror = () => {
        reject(new Error('Failed to delete private key from IndexedDB'));
      };
    });
  } catch (error) {
    throw new Error(`Failed to delete private key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Check if IndexedDB is available
 */
export function isIndexedDBAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

/**
 * Check if a private key exists for a user
 * @param userId The user ID to check
 * @returns Promise resolving to true if key exists, false otherwise
 */
export async function hasPrivateKey(userId: string): Promise<boolean> {
  try {
    const key = await getPrivateKey(userId);
    return key !== null;
  } catch {
    return false;
  }
}

