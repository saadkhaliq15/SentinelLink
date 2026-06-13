// Security Event Types Reference
// This file lists all security events that are logged in the system

export enum SecurityEventType {
  // ========================
  // AUTHENTICATION EVENTS
  // ========================
  
  // Successful user login
  AUTH_LOGIN_SUCCESS = 'AUTH_LOGIN_SUCCESS',
  
  // Failed login attempt (wrong credentials, user not found)
  AUTH_LOGIN_FAILED = 'AUTH_LOGIN_FAILED',
  
  // Successful user registration
  AUTH_REGISTER_SUCCESS = 'AUTH_REGISTER_SUCCESS',
  
  // Failed registration (username exists, validation error)
  AUTH_REGISTER_FAILED = 'AUTH_REGISTER_FAILED',

  // ========================
  // KEY EXCHANGE EVENTS
  // ========================
  
  // Key exchange initiated between two users
  KEY_EXCHANGE_INITIATED = 'KEY_EXCHANGE_INITIATED',
  
  // Key exchange successfully completed
  KEY_EXCHANGE_COMPLETED = 'KEY_EXCHANGE_COMPLETED',
  
  // Key exchange failed (expired, unauthorized, already exists)
  KEY_EXCHANGE_FAILED = 'KEY_EXCHANGE_FAILED',

  // ========================
  // MESSAGE EVENTS
  // ========================
  
  // Failed to decrypt a message
  MESSAGE_DECRYPT_FAILED = 'MESSAGE_DECRYPT_FAILED',
  
  // Message successfully sent
  MESSAGE_SENT = 'MESSAGE_SENT',
  
  // Message received by recipient
  MESSAGE_RECEIVED = 'MESSAGE_RECEIVED',

  // ========================
  // SECURITY THREAT EVENTS
  // ========================
  
  // Duplicate nonce detected - potential replay attack
  REPLAY_ATTACK_DETECTED = 'REPLAY_ATTACK_DETECTED',
  
  // Invalid digital signature detected
  INVALID_SIGNATURE = 'INVALID_SIGNATURE',

  // ========================
  // FILE EVENTS
  // ========================
  
  // File successfully uploaded
  FILE_UPLOAD_SUCCESS = 'FILE_UPLOAD_SUCCESS',
  
  // File upload failed
  FILE_UPLOAD_FAILED = 'FILE_UPLOAD_FAILED',
  
  // File successfully downloaded
  FILE_DOWNLOAD_SUCCESS = 'FILE_DOWNLOAD_SUCCESS',
  
  // File download failed (not found, unauthorized)
  FILE_DOWNLOAD_FAILED = 'FILE_DOWNLOAD_FAILED',
  
  // Server accessed file metadata (filename, size, type)
  SERVER_METADATA_ACCESS = 'SERVER_METADATA_ACCESS',
}

// ========================
// USAGE EXAMPLES
// ========================

/*
// Log successful login
await securityLogsService.logSecurityEvent({
  eventType: SecurityEventType.AUTH_LOGIN_SUCCESS,
  userId: user._id.toString(),
  username: user.username,
  ipAddress: req.ip,
});

// Log replay attack detection
await securityLogsService.logSecurityEvent({
  eventType: SecurityEventType.REPLAY_ATTACK_DETECTED,
  userId: senderId,
  metadata: {
    receiverId,
    nonce,
    sequenceNumber,
    existingMessageId: existingMessage._id.toString(),
  },
  errorMessage: 'Nonce already exists. Message may be a replay.',
});

// Log file metadata access
await securityLogsService.logSecurityEvent({
  eventType: SecurityEventType.SERVER_METADATA_ACCESS,
  userId: uploaderId,
  metadata: {
    action: 'file_upload',
    fileId: savedFile._id.toString(),
    filename,
    mimeType,
    fileSize,
  },
});
*/
