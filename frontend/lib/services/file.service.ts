import { encryptFile, decryptFile, generateNonce } from './crypto.service';
import { downloadFile, getFiles, type FileItem, uploadFile } from '../api/files';

export async function uploadEncryptedFile(
  file: File,
  recipientId: string,
  sessionKey: CryptoKey,
  token: string
): Promise<FileItem> {
  const arrayBuffer = await file.arrayBuffer();

  const { ciphertext, iv, authTag } = await encryptFile(arrayBuffer, sessionKey);

  const nonce = generateNonce();
  const timestamp = new Date().toISOString();
  const sequenceNumber = Date.now(); // simple monotonically increasing number per client

  return uploadFile(token, {
    recipientId,
    filename: file.name,
    mimeType: file.type || 'application/octet-stream',
    fileSize: arrayBuffer.byteLength,
    ciphertext,
    iv,
    authTag,
    nonce,
    timestamp,
    sequenceNumber,
  });
}

export async function getConversationFiles(
  token: string,
  conversationId: string,
  params?: { page?: number; limit?: number; sort?: string; order?: 'asc' | 'desc' }
) {
  return getFiles(token, conversationId, params);
}

export async function downloadAndDecryptFile(
  token: string,
  fileId: string,
  sessionKey: CryptoKey
): Promise<Blob> {
  const file = await downloadFile(token, fileId);

  const decrypted = await decryptFile(
    file.ciphertext,
    file.iv,
    file.authTag,
    sessionKey
  );

  return new Blob([decrypted], { type: file.mimeType || 'application/octet-stream' });
}


