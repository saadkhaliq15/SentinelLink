const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface UploadFileRequest {
  recipientId: string;
  filename: string;
  mimeType: string;
  fileSize: number;
  ciphertext: string;
  iv: string;
  authTag: string;
  nonce: string;
  timestamp: string;
  sequenceNumber: number;
}

export interface FileItem {
  id: string;
  uploaderId: string;
  recipientId: string;
  filename: string;
  mimeType: string;
  fileSize: number;
  ciphertext: string;
  iv: string;
  authTag: string;
  nonce: string;
  timestamp: string;
  sequenceNumber: number;
  createdAt: string;
}

export interface FilesResponse {
  files: FileItem[];
  total: number;
  page: number;
  limit: number;
}

interface ApiError {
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
      error.message || error.error?.toString() || `HTTP error! status: ${response.status}`,
    );
  }
  return response.json();
}

export async function uploadFile(
  token: string,
  body: UploadFileRequest
): Promise<FileItem> {
  const response = await fetch(`${API_URL}/files`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });

  return handleResponse<FileItem>(response);
}

export async function getFiles(
  token: string,
  conversationId: string,
  params?: { page?: number; limit?: number; sort?: string; order?: 'asc' | 'desc' }
): Promise<FilesResponse> {
  const query = new URLSearchParams();
  if (params?.page != null) query.set('page', String(params.page));
  if (params?.limit != null) query.set('limit', String(params.limit));
  if (params?.sort) query.set('sort', params.sort);
  if (params?.order) query.set('order', params.order);

  const queryString = query.toString();
  const url =
    queryString.length > 0
      ? `${API_URL}/files/${conversationId}?${queryString}`
      : `${API_URL}/files/${conversationId}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  return handleResponse<FilesResponse>(response);
}

export async function downloadFile(
  token: string,
  fileId: string
): Promise<FileItem> {
  const response = await fetch(`${API_URL}/files/${fileId}/download`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  return handleResponse<FileItem>(response);
}


