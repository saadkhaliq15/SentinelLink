/**
 * Temporary ECDH key pair storage service
 * Stores ECDH private keys temporarily during key exchange
 * These keys are needed by the initiator to derive the session key after the responder responds
 */

const STORE_NAME = 'ecdhKeys';
const DB_NAME = 'E2EEKeyStorage';
const DB_VERSION = 3; // Bump version to ensure ecdhKeys store is created for all users

interface StoredECDHKey {
  keyExchangeId: string;
  privateKey: JsonWebKey;
  createdAt: number;
}

/**
 * Initialize IndexedDB database (reuse existing DB)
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
      
      // Create ecdhKeys store if it doesn't exist
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const objectStore = db.createObjectStore(STORE_NAME, { keyPath: 'keyExchangeId' });
        objectStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };
  });
}

/**
 * Store ECDH private key temporarily for a key exchange
 * @param keyExchangeId The key exchange ID
 * @param privateKeyJWK The ECDH private key in JWK format
 */
export async function storeECDHPrivateKey(
  keyExchangeId: string,
  privateKeyJWK: JsonWebKey
): Promise<void> {
  try {
    const db = await initDB();
    
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      const keyData: StoredECDHKey = {
        keyExchangeId,
        privateKey: privateKeyJWK,
        createdAt: Date.now(),
      };
      
      const request = store.put(keyData);
      
      request.onsuccess = () => {
        resolve();
      };
      
      request.onerror = () => {
        reject(new Error('Failed to store ECDH private key in IndexedDB'));
      };
    });
  } catch (error) {
    throw new Error(`Failed to store ECDH private key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Retrieve ECDH private key for a key exchange
 * @param keyExchangeId The key exchange ID
 * @returns Promise resolving to ECDH private key in JWK format, or null if not found
 */
export async function getECDHPrivateKey(
  keyExchangeId: string
): Promise<JsonWebKey | null> {
  try {
    const db = await initDB();
    
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      
      const request = store.get(keyExchangeId);
      
      request.onsuccess = () => {
        const result = request.result as StoredECDHKey | undefined;
        if (result && result.privateKey) {
          resolve(result.privateKey);
        } else {
          resolve(null);
        }
      };
      
      request.onerror = () => {
        reject(new Error('Failed to retrieve ECDH private key from IndexedDB'));
      };
    });
  } catch (error) {
    throw new Error(`Failed to get ECDH private key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Delete ECDH private key after key exchange is complete
 * @param keyExchangeId The key exchange ID
 */
export async function deleteECDHPrivateKey(keyExchangeId: string): Promise<void> {
  try {
    const db = await initDB();
    
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      
      const request = store.delete(keyExchangeId);
      
      request.onsuccess = () => {
        resolve();
      };
      
      request.onerror = () => {
        reject(new Error('Failed to delete ECDH private key from IndexedDB'));
      };
    });
  } catch (error) {
    throw new Error(`Failed to delete ECDH private key: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

