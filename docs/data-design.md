## Data Design Document

> **Purpose:** Describe the data model, storage approach, and key constraints that support the system, at a level useful for both engineers and data stakeholders.

---

### 1. Overview

- **Scope of this data design**: MongoDB database schema for the E2EE messaging system
- **Systems/features covered**: User authentication, key management, messaging, file sharing, key exchange, security logging
- **Links to**:
  - [System design doc](system-design.md)
  - [Product design](product-design.md) / feature docs that heavily depend on data behavior

---

### 2. Data stores and technologies

- **Primary data stores**:
  - **Type**: NoSQL document database
  - **Technology**: MongoDB
  - **Purpose and main usage patterns**: 
    - Store user metadata, public keys, encrypted messages, encrypted files, key exchange state, and security logs
    - All sensitive data (messages, files) stored as ciphertext only
    - No plaintext content stored anywhere

- **Secondary data stores / caches / warehouses**, if any:
  - **IndexedDB** (client-side): Private key storage
    - **Type**: Browser-based key-value database
    - **Technology**: IndexedDB API
    - **Purpose**: Secure storage of private keys on client device
    - **Note**: Private keys never leave the device

---

### 3. Conceptual data model

At a conceptual level (not full schema dump):

- **Key entities**:
  - **User**: Represents a registered user with authentication credentials and public key
  - **Message**: Represents an encrypted message between two users
  - **File**: Represents an encrypted file shared between users
  - **KeyExchange**: Represents the state of a key exchange protocol between two users
  - **SecurityLog**: Represents a security-relevant event for auditing

- **Relationships**:
  - **User** → **Message** (one-to-many): A user can send/receive many messages
  - **User** → **File** (one-to-many): A user can upload/download many files
  - **User** → **KeyExchange** (one-to-many): A user can participate in many key exchanges
  - **User** → **SecurityLog** (one-to-many): A user can have many security log entries
  - **Message**: Links sender and receiver users
  - **File**: Links uploader and recipient users
  - **KeyExchange**: Links two users (initiator and responder)

- **Important aggregates or bounded contexts**, if applicable:
  - **Authentication Context**: User credentials and session management
  - **Cryptographic Context**: Public keys, key exchange state
  - **Communication Context**: Messages and files (encrypted)
  - **Security Context**: Security logs and audit trails

---

### 4. Logical / schema overview

Outline the main tables/collections and important fields:

#### Collection: Users

- **Purpose**: Store user account information, authentication data, and public keys
- **Important attributes**:
  - `_id`: ObjectId (primary key, auto-generated)
  - `username`: String (unique, required, indexed)
  - `passwordHash`: String (bcrypt hash, required)
  - `publicKey`: String (RSA-2048 public key in PEM format, required)
  - `createdAt`: Date (timestamp, required)
  - `updatedAt`: Date (timestamp, auto-updated)
- **Indexes**:
  - Unique index on `username` for fast lookups and uniqueness
  - Index on `createdAt` for sorting/filtering

**Note**: Private keys are NOT stored here. They are stored only in IndexedDB on the client device.

#### Collection: Messages

- **Purpose**: Store encrypted messages between users
- **Important attributes**:
  - `_id`: ObjectId (primary key, auto-generated)
  - `senderId`: ObjectId (reference to Users, required, indexed)
  - `receiverId`: ObjectId (reference to Users, required, indexed)
  - `ciphertext`: String (Base64-encoded encrypted message, required)
  - `iv`: String (Base64-encoded initialization vector, required)
  - `authTag`: String (Base64-encoded authentication tag, required)
  - `nonce`: String (unique nonce for replay protection, required, indexed)
  - `timestamp`: Date (message creation timestamp, required, indexed)
  - `sequenceNumber`: Number (message sequence number, required, indexed)
  - `createdAt`: Date (server timestamp, required)
- **Indexes**:
  - Compound index on `(senderId, receiverId, createdAt)` for conversation queries
  - Index on `nonce` for replay attack detection
  - Index on `timestamp` for time-based queries
  - Index on `sequenceNumber` for sequence validation

**Note**: Only ciphertext is stored. Plaintext never exists on the server.

#### Collection: Files

- **Purpose**: Store encrypted files shared between users
- **Important attributes**:
  - `_id`: ObjectId (primary key, auto-generated)
  - `uploaderId`: ObjectId (reference to Users, required, indexed)
  - `recipientId`: ObjectId (reference to Users, required, indexed)
  - `filename`: String (original filename, required)
  - `mimeType`: String (file MIME type, required)
  - `fileSize`: Number (encrypted file size in bytes, required)
  - `ciphertext`: Buffer or String (encrypted file data, required)
  - `iv`: String (Base64-encoded initialization vector, required)
  - `authTag`: String (Base64-encoded authentication tag, required)
  - `nonce`: String (unique nonce for replay protection, required, indexed)
  - `timestamp`: Date (file upload timestamp, required, indexed)
  - `sequenceNumber`: Number (file sequence number, required, indexed)
  - `createdAt`: Date (server timestamp, required)
- **Indexes**:
  - Compound index on `(uploaderId, recipientId, createdAt)` for file queries
  - Index on `nonce` for replay attack detection
  - Index on `timestamp` for time-based queries

**Note**: Files are encrypted client-side before upload. Only encrypted file data is stored.

#### Collection: KeyExchange

- **Purpose**: Store key exchange protocol state and metadata
- **Important attributes**:
  - `_id`: ObjectId (primary key, auto-generated)
  - `initiatorId`: ObjectId (reference to Users, required, indexed)
  - `responderId`: ObjectId (reference to Users, required, indexed)
  - `status`: String (enum: 'pending', 'in_progress', 'completed', 'failed', required, indexed)
  - `initiatorPublicKey`: String (ECDH public key from initiator, required)
  - `responderPublicKey`: String (ECDH public key from responder, optional)
  - `initiatorSignature`: String (digital signature from initiator, required)
  - `responderSignature`: String (digital signature from responder, optional)
  - `keyConfirmation`: Boolean (whether key confirmation completed, default: false)
  - `createdAt`: Date (key exchange initiation timestamp, required)
  - `completedAt`: Date (key exchange completion timestamp, optional)
  - `expiresAt`: Date (key exchange expiration timestamp, required)
- **Indexes**:
  - Compound index on `(initiatorId, responderId, status)` for key exchange queries
  - Index on `status` for filtering active exchanges
  - Index on `expiresAt` for cleanup of expired exchanges

**Note**: Session keys are NOT stored. They are derived client-side and never sent to the server.

#### Collection: SecurityLogs

- **Purpose**: Store security-relevant events for auditing
- **Important attributes**:
  - `_id`: ObjectId (primary key, auto-generated)
  - `eventType`: String (enum: 'auth_attempt', 'auth_success', 'auth_failure', 'key_exchange_initiated', 'key_exchange_completed', 'key_exchange_failed', 'decryption_failure', 'replay_detected', 'invalid_signature', 'metadata_access', required, indexed)
  - `userId`: ObjectId (reference to Users, optional, indexed)
  - `targetUserId`: ObjectId (reference to Users, optional, for operations involving another user)
  - `ipAddress`: String (client IP address, optional)
  - `userAgent`: String (client user agent, optional)
  - `details`: Object (additional event-specific details, optional)
  - `severity`: String (enum: 'low', 'medium', 'high', 'critical', required, indexed)
  - `timestamp`: Date (event timestamp, required, indexed)
  - `createdAt`: Date (log entry creation timestamp, required)
- **Indexes**:
  - Compound index on `(eventType, timestamp)` for event type queries
  - Compound index on `(userId, timestamp)` for user-specific logs
  - Index on `severity` for filtering by severity
  - Index on `timestamp` for time-based queries and log rotation

**Note**: Logs are append-only and should be retained for security auditing.

---

### 5. Data lifecycle

- **Creation**:
  - **Users**: Created during registration. Password hashed with bcrypt before storage.
  - **Messages**: Created when user sends a message. Encrypted client-side before storage.
  - **Files**: Created when user uploads a file. Encrypted client-side before storage.
  - **KeyExchange**: Created when user initiates key exchange. Updated as protocol progresses.
  - **SecurityLogs**: Created automatically when security events occur.

- **Updates**:
  - **Users**: Minimal updates (mostly profile information, not credentials or keys)
  - **Messages**: Immutable (no updates, only creation)
  - **Files**: Immutable (no updates, only creation)
  - **KeyExchange**: Updated as protocol progresses (status changes, responder data added)
  - **SecurityLogs**: Immutable (append-only)

- **Deletion / archival**:
  - **Users**: Soft delete (mark as deleted, retain for audit)
  - **Messages**: Can be deleted by users, but logs retained
  - **Files**: Can be deleted by users, but logs retained
  - **KeyExchange**: Deleted after expiration or completion
  - **SecurityLogs**: Retained for auditing (no deletion)

---

### 6. Data quality and integrity

- **Business invariants** that must always hold:
  - Username must be unique
  - Private keys never stored on server
  - Plaintext never stored on server
  - Each message must have unique nonce
  - Sequence numbers must be sequential per conversation
  - Timestamps must be within acceptable time window
  - Key exchange must involve exactly two users
  - Security logs are append-only

- **Validation rules**:
  - **Field-level**:
    - Username: 3-50 characters, alphanumeric and underscores only
    - Password: Minimum 8 characters (validated client-side, hashed server-side)
    - Public key: Valid RSA-2048 PEM format
    - Ciphertext: Base64-encoded string
    - IV: 12 bytes (96 bits) for AES-GCM, Base64-encoded
    - Auth tag: 16 bytes (128 bits) for AES-GCM, Base64-encoded
    - Nonce: Unique string per message/file
    - Timestamp: Valid ISO 8601 date
    - Sequence number: Positive integer, sequential
  - **Cross-entity**:
    - Message senderId and receiverId must reference valid Users
    - File uploaderId and recipientId must reference valid Users
    - KeyExchange initiatorId and responderId must reference valid Users
    - SecurityLog userId and targetUserId must reference valid Users (if provided)

- **Consistency model**:
  - **Strong consistency**: User authentication, key exchange state
  - **Eventual consistency**: Message delivery (acceptable for academic project)
  - **Read-after-write consistency**: Required for key exchange protocol

---

### 7. Security, privacy, and compliance

- **Sensitive data**:
  - **Passwords**: Hashed with bcrypt, never stored in plaintext
  - **Private keys**: Never stored on server, only in client IndexedDB
  - **Messages**: Stored as ciphertext only, never plaintext
  - **Files**: Stored as ciphertext only, never plaintext
  - **Session keys**: Never stored, derived client-side only

- **Protection mechanisms**:
  - **Encryption at rest**: Not implemented (local MongoDB, academic project)
  - **Encryption in transit**: HTTPS for all API communication
  - **Access control**: User-based authentication and authorization
  - **Key storage**: Private keys in IndexedDB (browser security)

- **Privacy constraints**:
  - **Data minimization**: Only store necessary metadata
  - **No plaintext storage**: All sensitive data encrypted
  - **User control**: Users can delete their messages/files
  - **Audit trails**: Security logs for accountability

- **Compliance considerations**:
  - Academic project requirements
  - No specific regulatory compliance requirements

---

### 8. Performance and scalability considerations

- **Expected data volume and growth**:
  - **Users**: Small scale (academic project, < 100 users expected)
  - **Messages**: Moderate volume (thousands of messages)
  - **Files**: Low volume (hundreds of files, size varies)
  - **KeyExchange**: Low volume (one per user pair)
  - **SecurityLogs**: Moderate volume (thousands of log entries)

- **Access patterns and hotspots**:
  - **Read-heavy**: Message retrieval, user lookups
  - **Write-heavy**: Message creation, security logging
  - **Hotspots**: Recent messages, active conversations

- **Indexing strategy**:
  - Indexes on frequently queried fields (username, userId, timestamps)
  - Compound indexes for common query patterns (conversation queries)
  - Indexes on fields used for security checks (nonce, sequence numbers)

- **Partitioning / sharding / multi-region**, if any:
  - Not implemented (academic project, local deployment)

---

### 9. Data integration and pipelines

- **Inbound data flows**:
  - **User registration**: Frontend → Backend → MongoDB
  - **Message sending**: Frontend (encrypt) → Backend → MongoDB
  - **File upload**: Frontend (encrypt) → Backend → MongoDB
  - **Key exchange**: Frontend → Backend → MongoDB (metadata only)

- **Outbound data flows**:
  - **Message retrieval**: MongoDB → Backend → Frontend (decrypt)
  - **File download**: MongoDB → Backend → Frontend (decrypt)
  - **Security logs**: MongoDB → Backend (admin view)

- **Pipelines / ETL / ELT**:
  - Not applicable (academic project)

---

### 10. Risks, decisions, and open questions

- **Key data-related decisions**:
  - **MongoDB over SQL**: Chosen for flexibility with encrypted data structures
  - **No plaintext storage**: Core security requirement
  - **IndexedDB for private keys**: Standard browser API, secure storage
  - **Append-only logs**: Security audit requirement

- **Known risks**:
  - **Data loss**: MongoDB data loss if volume deleted (mitigated by backups in production)
  - **IndexedDB limitations**: Browser-specific, may be cleared by user
  - **Performance**: No optimization for large-scale deployment

- **Open questions / areas for future refinement**:
  - Message retention policies
  - File size limits
  - Key rotation strategy
  - Log retention and archival

---

## References

- [System Design](system-design.md)
- [API Design](api-design.md)
- [Product Design](product-design.md)
- [MongoDB Documentation](https://docs.mongodb.com/)

