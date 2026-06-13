const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface User {
  id: string;
  username: string;
  publicKey: string;
  createdAt: string;
}

export interface UsersResponse {
  users: User[];
  total: number;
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
 * Get user by ID
 * @param userId The user ID
 * @param token JWT authentication token
 * @returns Promise resolving to user data
 */
export async function getUser(userId: string, token: string): Promise<User> {
  const response = await fetch(`${API_URL}/users/${userId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });

  return handleResponse<User>(response);
}

/**
 * List all users
 * @param token JWT authentication token
 * @returns Promise resolving to list of users
 */
export async function listUsers(token: string): Promise<UsersResponse> {
  const response = await fetch(`${API_URL}/users`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
  });

  return handleResponse<UsersResponse>(response);
}

/**
 * Update user's public key
 * @param userId The user ID
 * @param publicKey The new public key in PEM format
 * @param token JWT authentication token
 * @returns Promise resolving to updated user data
 */
export async function updatePublicKey(
  userId: string,
  publicKey: string,
  token: string
): Promise<User> {
  const response = await fetch(`${API_URL}/users/${userId}/public-key`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ publicKey }),
  });

  return handleResponse<User>(response);
}
