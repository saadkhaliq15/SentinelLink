## System Design Document

> **Purpose:** Provide a high-level, technology-focused view of how the system is structured, how components interact, and how key quality attributes are achieved.

This document should be understandable by technical stakeholders and serve as a reference for major design decisions.

---

### 1. Overview

- **System name**: Secure End-to-End Encrypted Messaging & File-Sharing System
- **Summary** (2–4 sentences of what the system does):
  This system provides secure end-to-end encrypted messaging and file sharing between users. All encryption occurs client-side using Web Crypto API, ensuring that messages and files never exist in plaintext on the server. The system uses hybrid cryptography (RSA-2048 for key exchange, AES-256-GCM for data encryption) and implements a custom ECDH-based key exchange protocol with digital signatures to prevent MITM attacks. Replay attack protection is implemented using nonces, timestamps, and sequence numbers.

- **Context**:
  - This is an academic project for Information Security course (BSSE 7th Semester)
  - Implements all 10 functional requirements from the project specification
  - Demonstrates practical application of cryptographic principles and security best practices
  - Links to [Product Design](product-design.md) for business context and [Project Requirements](../INFORMATION%20SECURITY%20–%20SEMESTER%20PROJECT.md) for detailed specifications

---

### 2. Requirements (technical view)

Summarize the most important requirements that drive design:

- **Functional requirements (high level)**:
  - User authentication with secure password storage (bcrypt)
  - RSA-2048 key pair generation and secure client-side storage
  - Custom ECDH-based key exchange protocol with digital signatures
  - AES-256-GCM message encryption/decryption
  - Client-side file encryption before upload
  - Replay attack protection (nonces, timestamps, sequence numbers)
  - Security logging and auditing
  - MITM and replay attack demonstrations

- **Non-functional requirements (NFRs)**:
  - **Security**: All encryption client-side, private keys never leave device, no plaintext on server
  - **Privacy**: Server cannot decrypt or view user content
  - **Performance**: Efficient encryption/decryption for messages and files
  - **Reliability**: Robust error handling for cryptographic operations
  - **Observability**: Comprehensive security logging for all critical events
  - **Compliance**: Adherence to project constraints (70% self-implementation, no forbidden libraries)

---

### 3. Context and integration

- **System context diagram**:

```
┌─────────────┐
│   Browser   │
│  (Frontend) │
│             │
│ - Web Crypto│
│ - IndexedDB │
│ - React UI  │
└──────┬──────┘
       │ HTTPS
       │
┌──────▼──────────────────┐
│   NestJS Backend        │
│   (Express)            │
│                        │
│ - REST API             │
│ - Authentication       │
│ - Security Logging     │
└──────┬─────────────────┘
       │
┌──────▼──────┐
│  MongoDB   │
│            │
│ - Metadata │
│ - Ciphertext│
│ - Logs     │
└────────────┘
```

- **External dependencies**:
  - **Web Crypto API**: Browser built-in cryptographic API (no external dependency)
  - **IndexedDB**: Browser built-in database for key storage (no external dependency)
  - **MongoDB**: Document database for metadata and encrypted data storage
  - **Node.js crypto module**: For backend digital signature verification (optional)

---

### 4. Architecture overview

- **Architecture style**: Client-server architecture with client-side encryption

- **High-level component view**:

  **Frontend Components**:
  - **Crypto Service**: Handles all cryptographic operations (key generation, encryption, decryption)
  - **Key Storage Service**: Manages private key storage in IndexedDB
  - **Key Exchange Service**: Manages ECDH key exchange protocol
  - **Message Service**: Handles message encryption/decryption and API communication
  - **File Service**: Handles file encryption/decryption and upload/download
  - **Auth Service**: Manages user authentication and session
  - **UI Components**: React components for user interface

  **Backend Components**:
  - **Auth Module**: User registration, login, password hashing (bcrypt)
  - **User Module**: User management, public key storage
  - **Message Module**: Encrypted message storage and retrieval
  - **File Module**: Encrypted file storage and retrieval
  - **Key Exchange Module**: Key exchange protocol coordination (metadata only)
  - **Security Logging Module**: Security event logging and auditing
  - **API Gateway**: REST API endpoints and request routing

  **Database**:
  - **MongoDB Collections**: Users, Messages, Files, KeyExchange, SecurityLogs

- **Key flows**:

  **Flow 1: User Registration and Key Generation**
  1. User submits registration form (username, password)
  2. Frontend sends registration request to backend
  3. Backend hashes password with bcrypt and creates user record
  4. Frontend generates RSA-2048 key pair using Web Crypto API
  5. Private key stored in IndexedDB (never sent to server)
  6. Public key sent to backend and stored in user record

  **Flow 2: Key Exchange Protocol**
  1. User A initiates key exchange with User B
  2. Frontend generates ECDH key pair
  3. Frontend creates key exchange message with public key and digital signature
  4. Backend forwards key exchange message to User B
  5. User B verifies signature and generates shared secret
  6. User B sends response with their public key and signature
  7. User A verifies signature and generates shared secret
  8. Both parties derive session key using SHA-256
  9. Key confirmation message exchanged to verify session key

  **Flow 3: Message Encryption and Transmission**
  1. User types message in frontend
  2. Frontend encrypts message using AES-256-GCM with fresh IV and session key
  3. Frontend sends encrypted message (ciphertext + IV + metadata) to backend
  4. Backend stores encrypted message in MongoDB
  5. Backend notifies recipient (or recipient polls)
  6. Recipient's frontend retrieves encrypted message
  7. Frontend decrypts message using session key
  8. Message displayed to user

See [Reference Diagrams](reference/diagrams/) for detailed flow diagrams.

---

### 5. Components and responsibilities

For each major component or service:

- **Frontend Crypto Service**:
  - **Purpose / responsibilities**: All cryptographic operations (key generation, encryption, decryption, digital signatures)
  - **Interfaces / public APIs**: `generateKeyPair()`, `encryptMessage()`, `decryptMessage()`, `signData()`, `verifySignature()`
  - **Key dependencies**: Web Crypto API, IndexedDB
  - **Notes**: Uses Web Crypto API exclusively, no third-party crypto libraries

- **Frontend Key Storage Service**:
  - **Purpose / responsibilities**: Secure storage and retrieval of private keys
  - **Interfaces / public APIs**: `storePrivateKey()`, `getPrivateKey()`, `deletePrivateKey()`
  - **Key dependencies**: IndexedDB, Web Crypto API
  - **Notes**: Private keys never leave the device, stored only in IndexedDB

- **Backend Auth Module**:
  - **Purpose / responsibilities**: User authentication, password hashing, session management
  - **Interfaces / public APIs**: `POST /auth/register`, `POST /auth/login`
  - **Key dependencies**: bcrypt, MongoDB
  - **Notes**: Passwords hashed with bcrypt, never stored in plaintext

- **Backend Message Module**:
  - **Purpose / responsibilities**: Storage and retrieval of encrypted messages
  - **Interfaces / public APIs**: `POST /messages`, `GET /messages/:conversationId`
  - **Key dependencies**: MongoDB
  - **Notes**: Only stores ciphertext, IV, and metadata. Never stores plaintext.

- **Backend Security Logging Module**:
  - **Purpose / responsibilities**: Logging of all security-relevant events
  - **Interfaces / public APIs**: `logSecurityEvent()`, `GET /logs/security`
  - **Key dependencies**: MongoDB
  - **Notes**: Logs authentication attempts, key exchanges, failed decryptions, replay detections, invalid signatures

---

### 6. Data design (link to data doc)

Summarize and reference the detailed data design:

- **Main data stores** (databases, caches, object storage, etc.):
  - **MongoDB**: Primary database for all server-side data
  - **IndexedDB**: Client-side database for private key storage

- **High-level data model**:
  - **Users**: User accounts, public keys, authentication data
  - **Messages**: Encrypted messages (ciphertext, IV, metadata)
  - **Files**: Encrypted files (ciphertext, metadata)
  - **KeyExchange**: Key exchange protocol state and metadata
  - **SecurityLogs**: Security event logs

- **Data lifecycle**:
  - **Creation**: Data created through user actions (registration, messaging, file sharing)
  - **Updates**: Minimal updates (mostly append-only for messages and logs)
  - **Deletion**: User data can be deleted, logs retained for auditing

- **Data quality and integrity**:
  - MongoDB schema validation
  - Referential integrity for user relationships
  - Cryptographic integrity via authentication tags

Link to [Data Design](data-design.md) for full detail.

---

### 7. APIs and integration contracts

Summarize the main APIs:

- **External APIs (exposed to other systems or clients)**:
  - **REST API**: HTTP/HTTPS RESTful API for all operations
  - **Purpose**: Frontend-backend communication
  - **Consumers**: Next.js frontend application
  - **High-level behavior**: JSON request/response, stateless, authenticated

- **Internal APIs (between services/components)**:
  - **Frontend Services**: Communication via function calls and shared state
  - **Backend Modules**: Communication via NestJS dependency injection and module system
  - **Communication patterns**: Synchronous request/response

Link to [API Design](api-design.md) for full details.

---

### 8. Cross-cutting concerns

- **Security**:
  - **Authentication**: Username/password with bcrypt hashing
  - **Authorization**: User-based access control
  - **Data protection**: All encryption client-side, private keys never transmitted
  - **Secrets handling**: Private keys stored in IndexedDB, passwords hashed with bcrypt
  - **HTTPS**: All communication over HTTPS (required for Web Crypto API in production)

- **Performance and scalability**:
  - **Caching strategy**: Session keys cached in memory (frontend)
  - **Load distribution**: Not applicable (local deployment)
  - **Scaling approach**: Not optimized for scale (academic project)

- **Reliability and resiliency**:
  - **Error handling**: Comprehensive error handling for cryptographic operations
  - **Retries**: Retry logic for network requests
  - **Timeouts**: Request timeouts for API calls
  - **Graceful degradation**: Clear error messages for cryptographic failures

- **Observability**:
  - **Logging**: Comprehensive security logging on backend
  - **Metrics**: Not implemented (academic project)
  - **Tracing**: Request correlation IDs for security logs
  - **Dashboards**: Not implemented (academic project)
  - **Alerts**: Not implemented (academic project)

- **Configuration and feature flags**:
  - Environment variables for configuration
  - No feature flags (minimal feature set)

---

### 9. Deployment and environments

- **Environments**:
  - **Development**: Local development on Windows
  - **Production**: Not applicable (academic project)

- **Deployment model**:
  - **Frontend**: Next.js development server (local)
  - **Backend**: NestJS development server (local)
  - **Database**: MongoDB via Docker Compose (local)

- **CI/CD overview**:
  - Not implemented (academic project)
  - Manual deployment process

Link to [Product Deployment](product-deployment.md) for deployment details.

---

### 10. Risks, trade-offs, and decisions

- **Key design decisions**:
  - **Decision**: Use RSA-2048 instead of RSA-3072 or ECC
    - **Rationale**: Easier implementation, sufficient security for academic project
    - **Date**: Project start
  - **Decision**: Use ECDH instead of DH for key exchange
    - **Rationale**: More efficient, easier to implement
    - **Date**: Project start
  - **Decision**: Use Web Crypto API + IndexedDB for key storage
    - **Rationale**: Standard browser APIs, secure, no external dependencies
    - **Date**: Project start
  - **Decision**: Use SHA-256 for key derivation instead of HKDF
    - **Rationale**: Simpler implementation, sufficient for academic project
    - **Date**: Project start
  - **Decision**: Use sequence numbers instead of counters for replay protection
    - **Rationale**: Easier to implement and verify
    - **Date**: Project start

- **Known trade-offs**:
  - **Security vs. Performance**: Prioritizing security over performance
  - **Simplicity vs. Features**: Minimal feature set for academic demonstration
  - **Local vs. Cloud**: Local deployment only, no cloud scalability

- **Risks** (technical, operational, security, etc.):
  - **Cryptographic implementation errors**: Risk of introducing vulnerabilities
  - **Key storage security**: Risk if IndexedDB is compromised
  - **Browser compatibility**: Web Crypto API support varies
  - **Performance**: Client-side encryption may impact large files

- **Mitigation strategies**:
  - Thorough testing of cryptographic operations
  - Clear documentation of security assumptions
  - Browser compatibility testing
  - File size limits for encryption

---

### 11. Future evolution

- **Expected evolution**:
  - Not applicable (academic project with fixed scope)

- **Known limitations**:
  - Local deployment only
  - No real-time messaging (optional feature not implemented)
  - No group messaging
  - Basic UI/UX
  - No production-grade scalability

- **Planned refactors or rearchitecting**:
  - None (project completion focused)

---

### 12. References

- [Product design doc](product-design.md)
- [Data design doc](data-design.md)
- [API design doc](api-design.md)
- [Product setup guide](product-setup.md)
- [Product deployment guide](product-deployment.md)
- [Product testing guide](product-testing.md)
- [Reference Diagrams](reference/diagrams/):
  - [E2EE Messaging System - High-level Architecture](reference/diagrams/E2EE%20Messaging%20System%20-%20High-level%20Architecture.jpg)
  - [Message Encryption Flow](reference/diagrams/Message%20Encryption%20Flow.jpg)
  - [Message Decryption Flow](reference/diagrams/Message%20Decryption%20Flow.jpg)
  - [Key Generation Flow](reference/diagrams/Key%20Generation%20Flow.jpg)
  - [Key Storage Flow](reference/diagrams/Key%20Storage%20Flow.jpg)
  - [Replay Attack Prevention](reference/diagrams/Replay%20Attack%20Prevention.jpg)
  - [Activity Diagrams](reference/diagrams/Activity%20Diagram%201.jpg)
- [Project Requirements](../INFORMATION%20SECURITY%20–%20SEMESTER%20PROJECT.md)

