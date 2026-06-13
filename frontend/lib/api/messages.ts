const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface CreateMessageRequest {
  receiverId: string;
  ciphertext: string; // Base64-encoded encrypted message
  iv: string; // Base64-encoded IV (12 bytes)
  authTag: string; // Base64-encoded auth tag (16 bytes)
  nonce: string; // Base64-encoded nonce
  timestamp: string; // ISO 8601 timestamp
  sequenceNumber: number;
}

export interface CreateMessageResponse {
  id: string;
  senderId: string;
  receiverId: string;
  timestamp: string;
  sequenceNumber: number;
  createdAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  ciphertext: string;
  iv: string;
  authTag: string;
  nonce: string;
  timestamp: string;
  sequenceNumber: number;
  createdAt: string;
}

export interface GetMessagesResponse {
  messages: Message[];
  total: number;
  page: number;
  limit: number;
}

export interface ApiError {
  message: string;
  statusCode?: number;
  error?: string | string[];
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error: ApiError = await response.json().catch(() => ({
      message: 'An error occurred',
    }));
    throw new Error(
      error.message || error.error?.toString() || `HTTP error! status: ${response.status}`
    );
  }
  return response.json();
}

/**
 * Send an encrypted message
 * @param data Message data (already encrypted)
 * @param token JWT authentication token
 * @returns Promise resolving to created message data
 */
export async function sendMessage(
  data: CreateMessageRequest,
  token: string
): Promise<CreateMessageResponse> {
  const response = await fetch(`${API_URL}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });

  return handleResponse<CreateMessageResponse>(response);
}

/**
 * Get messages for a conversation
 * @param conversationId The other user's ID
 * @param token JWT authentication token
 * @param options Optional pagination and sorting options
 * @returns Promise resolving to messages response
 */
export async function getMessages(
  conversationId: string,
  token: string,
  options?: {
    page?: number;
    limit?: number;
    sort?: string;
    order?: 'asc' | 'desc';
  }
): Promise<GetMessagesResponse> {
  const params = new URLSearchParams();
  if (options?.page) params.append('page', options.page.toString());
  if (options?.limit) params.append('limit', options.limit.toString());
  if (options?.sort) params.append('sort', options.sort);
  if (options?.order) params.append('order', options.order);

  const queryString = params.toString();
  const url = `${API_URL}/messages/${conversationId}${queryString ? `?${queryString}` : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });

  return handleResponse<GetMessagesResponse>(response);
}

