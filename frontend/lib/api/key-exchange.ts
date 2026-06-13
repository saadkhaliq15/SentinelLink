const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface InitiateKeyExchangeRequest {
  responderId: string;
  initiatorPublicKey: string; // ECDH public key (base64)
  initiatorSignature: string; // RSA signature (base64)
}

export interface RespondKeyExchangeRequest {
  keyExchangeId: string;
  responderPublicKey: string; // ECDH public key (base64)
  responderSignature: string; // RSA signature (base64)
}

export interface ConfirmKeyExchangeRequest {
  keyExchangeId: string;
  keyConfirmation: string; // Encrypted confirmation message (base64)
}

export interface KeyExchange {
  id: string;
  initiatorId: string;
  responderId: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  initiatorPublicKey?: string;
  responderPublicKey?: string;
  initiatorSignature?: string;
  responderSignature?: string;
  keyConfirmation?: boolean;
  createdAt?: string;
  completedAt?: string;
  expiresAt?: string;
}

export interface ApiError {
  message: string;
  statusCode?: number;
  error?: string | string[];
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    // Check if response has content
    const contentType = response.headers.get('content-type');
    const hasJsonContent = contentType && contentType.includes('application/json');
    
    let error: ApiError = { message: 'An error occurred' };
    
    if (hasJsonContent) {
      try {
        const text = await response.text();
        if (text && text.trim()) {
          error = JSON.parse(text);
        }
      } catch (e) {
        // If JSON parsing fails, use default error
        error = { message: `HTTP error! status: ${response.status}` };
      }
    } else {
      const text = await response.text().catch(() => '');
      error = { message: text || `HTTP error! status: ${response.status}` };
    }
    
    throw new Error(
      error.message || error.error?.toString() || `HTTP error! status: ${response.status}`
    );
  }
  
  // Check if response has content before parsing JSON
  const contentType = response.headers.get('content-type');
  const hasJsonContent = contentType && contentType.includes('application/json');
  
  if (!hasJsonContent) {
    const text = await response.text();
    if (!text || !text.trim()) {
      throw new Error('Empty response from server');
    }
    // Try to parse as JSON anyway
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error('Invalid JSON response from server');
    }
  }
  
  const text = await response.text();
  if (!text || !text.trim()) {
    throw new Error('Empty JSON response from server');
  }
  
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new Error(`Failed to parse JSON response: ${e instanceof Error ? e.message : 'Unknown error'}`);
  }
}

/**
 * Initiate a key exchange with another user
 * @param data Key exchange initiation data
 * @param token JWT authentication token
 * @returns Promise resolving to key exchange data
 */
export async function initiateKeyExchange(
  data: InitiateKeyExchangeRequest,
  token: string
): Promise<KeyExchange> {
  const response = await fetch(`${API_URL}/key-exchange/initiate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  return handleResponse<KeyExchange>(response);
}

/**
 * Respond to a key exchange request
 * @param data Key exchange response data
 * @param token JWT authentication token
 * @returns Promise resolving to key exchange data
 */
export async function respondToKeyExchange(
  data: RespondKeyExchangeRequest,
  token: string
): Promise<KeyExchange> {
  const response = await fetch(`${API_URL}/key-exchange/respond`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  return handleResponse<KeyExchange>(response);
}

/**
 * Confirm key exchange completion
 * @param data Key exchange confirmation data
 * @param token JWT authentication token
 * @returns Promise resolving to key exchange data
 */
export async function confirmKeyExchange(
  data: ConfirmKeyExchangeRequest,
  token: string
): Promise<KeyExchange> {
  const response = await fetch(`${API_URL}/key-exchange/confirm`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  return handleResponse<KeyExchange>(response);
}

/**
 * Get key exchange by ID
 * @param keyExchangeId The key exchange ID
 * @param token JWT authentication token
 * @returns Promise resolving to key exchange data
 */
export async function getKeyExchange(
  keyExchangeId: string,
  token: string
): Promise<KeyExchange> {
  const response = await fetch(`${API_URL}/key-exchange/${keyExchangeId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });

  return handleResponse<KeyExchange>(response);
}

/**
 * Get pending key exchanges where current user is responder
 * @param token JWT authentication token
 * @returns Promise resolving to list of pending key exchanges
 */
export async function getPendingKeyExchanges(token: string): Promise<KeyExchange[]> {
  const response = await fetch(`${API_URL}/key-exchange/pending`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });

  return handleResponse<KeyExchange[]>(response);
}

/**
 * Get pending key exchange with a specific user
 * @param otherUserId The other user's ID
 * @param token JWT authentication token
 * @returns Promise resolving to key exchange data or null if not found
 */
export async function getPendingKeyExchangeWithUser(
  otherUserId: string,
  token: string
): Promise<KeyExchange | null> {
  const response = await fetch(`${API_URL}/key-exchange/pending/${otherUserId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    // Handle other error statuses
    const error: ApiError = await response.json().catch(() => ({
      message: `HTTP error! status: ${response.status}`,
    }));
    throw new Error(
      error.message || error.error?.toString() || `HTTP error! status: ${response.status}`
    );
  }

  return handleResponse<KeyExchange>(response);
}

