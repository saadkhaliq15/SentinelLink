## API Design Document

> **Purpose:** Describe the key APIs (external and internal), their responsibilities, and important contracts, without duplicating full generated specifications.

---

### 1. Overview

- **Scope of this API design**: REST API for E2EE messaging system backend
- **Consumers** (who/what uses these APIs):
  - Next.js frontend application
  - All communication is frontend-to-backend only
- **Links to**:
  - [System design doc](system-design.md)
  - OpenAPI/GraphQL specs, if available (not implemented for academic project)

---

### 2. API types and patterns

- **API styles used**:
  - **REST**: HTTP/HTTPS RESTful API
  - **JSON**: All request/response bodies use JSON format
- **Protocols and formats**:
  - **HTTP/HTTPS**: Primary protocol (HTTPS required in production)
  - **JSON**: Request and response format
  - **Base64**: Encoding for binary data (ciphertext, IVs, auth tags)

---

### 3. External APIs (public or partner-facing)

For each important external API:

- **Name / area**: Authentication API
- **Purpose**: User registration, login, and session management
- **Main resources or operations**:
  - `POST /auth/register`: User registration
  - `POST /auth/login`: User login
  - `POST /auth/logout`: User logout (optional)
- **Authentication and authorization model**: Username/password authentication, JWT tokens for session management (optional)
- **Rate limits / quotas**, if any: Not implemented (academic project)

- **Name / area**: User Management API
- **Purpose**: User profile and public key management
- **Main resources or operations**:
  - `GET /users/:id`: Get user profile and public key
  - `GET /users`: List users (for selecting conversation partners)
  - `PUT /users/:id/public-key`: Update public key (if key rotation implemented)
- **Authentication and authorization model**: Authenticated users only
- **Rate limits / quotas**, if any: Not implemented

- **Name / area**: Key Exchange API
- **Purpose**: Key exchange protocol coordination
- **Main resources or operations**:
  - `POST /key-exchange/initiate`: Initiate key exchange
  - `POST /key-exchange/respond`: Respond to key exchange
  - `POST /key-exchange/confirm`: Confirm key exchange completion
  - `GET /key-exchange/:id`: Get key exchange status
- **Authentication and authorization model**: Authenticated users only, participants only
- **Rate limits / quotas**, if any: Not implemented

- **Name / area**: Messaging API
- **Purpose**: Encrypted message storage and retrieval
- **Main resources or operations**:
  - `POST /messages`: Send encrypted message
  - `GET /messages/:conversationId`: Get messages for a conversation
  - `GET /messages/:id`: Get specific message
  - `DELETE /messages/:id`: Delete message (optional)
- **Authentication and authorization model**: Authenticated users only, sender/receiver only
- **Rate limits / quotas**, if any: Not implemented

- **Name / area**: File Sharing API
- **Purpose**: Encrypted file upload and download
- **Main resources or operations**:
  - `POST /files`: Upload encrypted file
  - `GET /files/:id`: Download encrypted file
  - `GET /files`: List files for user
  - `DELETE /files/:id`: Delete file (optional)
- **Authentication and authorization model**: Authenticated users only, uploader/recipient only
- **Rate limits / quotas**, if any: Not implemented

- **Name / area**: Security Logging API
- **Purpose**: Security event logging and retrieval
- **Main resources or operations**:
  - `POST /logs/security`: Create security log entry (internal, not exposed to frontend)
  - `GET /logs/security`: Get security logs (admin only, optional)
- **Authentication and authorization model**: Internal API for backend use, admin-only for retrieval
- **Rate limits / quotas**, if any: Not implemented

---

### 4. Internal APIs (between services/components)

Summarize important internal boundaries:

- **Service / component**: Frontend Crypto Service
  - **Responsibilities**: All cryptographic operations
  - **Provided APIs**: Function calls for encryption, decryption, key generation, signatures
  - **Consumed APIs**: Web Crypto API (browser built-in)
- **Communication patterns**: Synchronous function calls, no network communication

- **Service / component**: Backend Modules (NestJS)
  - **Responsibilities**: Business logic, data persistence, security logging
  - **Provided APIs**: NestJS module exports and dependency injection
  - **Consumed APIs**: MongoDB driver, bcrypt library
- **Communication patterns**: Dependency injection, module imports

---

### 5. Resource and operation design

Outline representative example(s):

#### Resource: Message

- **Path or identifier pattern**: `/messages/:id` or `/messages?conversationId=:conversationId`
- **Core fields and semantics**:
  - `senderId`: User ID of message sender
  - `receiverId`: User ID of message receiver
  - `ciphertext`: Base64-encoded encrypted message content
  - `iv`: Base64-encoded initialization vector
  - `authTag`: Base64-encoded authentication tag
  - `nonce`: Unique nonce for replay protection
  - `timestamp`: Message creation timestamp
  - `sequenceNumber`: Message sequence number
- **Typical operations**:
  - **Create**: `POST /messages` - Send encrypted message
  - **Read**: `GET /messages/:conversationId` - Get conversation messages
  - **Delete**: `DELETE /messages/:id` - Delete message (optional)

#### Resource: User

- **Path or identifier pattern**: `/users/:id`
- **Core fields and semantics**:
  - `username`: Unique username
  - `publicKey`: RSA-2048 public key in PEM format
  - `createdAt`: Account creation timestamp
- **Typical operations**:
  - **Create**: `POST /auth/register` - Register new user
  - **Read**: `GET /users/:id` - Get user profile and public key
  - **List**: `GET /users` - List all users (for conversation partner selection)

---

### 6. Error handling and status codes

- **Standard error model**:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {
      // Additional error-specific details
    },
    "timestamp": "2024-01-01T00:00:00Z"
  }
}
```

- **Status code conventions** (for HTTP-based APIs):
  - **2xx (Success)**:
    - `200 OK`: Successful GET, PUT, DELETE
    - `201 Created`: Successful POST (resource created)
    - `204 No Content`: Successful operation with no response body
  - **4xx (Client errors)**:
    - `400 Bad Request`: Invalid request data or format
    - `401 Unauthorized`: Authentication required or failed
    - `403 Forbidden`: Authenticated but not authorized
    - `404 Not Found`: Resource not found
    - `409 Conflict`: Resource conflict (e.g., duplicate username)
    - `422 Unprocessable Entity`: Validation errors
  - **5xx (Server errors)**:
    - `500 Internal Server Error`: Unexpected server error
    - `503 Service Unavailable`: Service temporarily unavailable

- **Retry guidance**:
  - **Retryable errors**: 500, 503 (with exponential backoff)
  - **Non-retryable errors**: 400, 401, 403, 404, 409, 422
  - **Network errors**: Retry with exponential backoff

---

### 7. Versioning and compatibility

- **Versioning strategy**:
  - Not implemented (academic project, single version)
  - Future: Path-based versioning (`/v1/`) if needed

- **Backward compatibility rules**:
  - Not applicable (single version)

- **Deprecation policy**:
  - Not applicable (academic project)

---

### 8. Security considerations

- **Authentication mechanisms**:
  - **Username/password**: Basic authentication for login
  - **Session tokens**: JWT tokens (optional) for authenticated requests
  - **Password storage**: bcrypt hashing, never plaintext

- **Authorization model**:
  - **User-based**: Users can only access their own data
  - **Participant-based**: Users can only access conversations/files they're part of
  - **Admin-only**: Security logs (optional admin endpoint)

- **Data protection**:
  - **Sensitive fields**: Passwords (hashed), private keys (never transmitted)
  - **Encryption**: All messages/files encrypted client-side before transmission
  - **HTTPS**: Required in production for Web Crypto API

---

### 9. Performance and usage considerations

- **Typical and peak usage patterns**:
  - **Typical**: Low to moderate traffic (academic project)
  - **Peak**: Multiple users sending messages simultaneously
  - **Bottlenecks**: Client-side encryption for large files

- **Latency and throughput targets**:
  - **Latency**: < 500ms for API responses (excluding encryption time)
  - **Throughput**: Not optimized (academic project)

- **Pagination, filtering, and sorting**:
  - **Pagination**: `?page=1&limit=50` for message/file lists
  - **Filtering**: `?conversationId=:id` for conversation-specific queries
  - **Sorting**: `?sort=createdAt&order=desc` for chronological ordering
  - **Limits**: Default 50 items per page, max 100

- **Rate limiting / throttling** strategies:
  - Not implemented (academic project)

---

### 10. Observability and monitoring

- **Logging expectations**:
  - **Request logging**: All API requests logged with method, path, status, duration
  - **Error logging**: All errors logged with stack traces
  - **Security logging**: All security events logged (see Security Logging feature)
  - **Log levels**: ERROR, WARN, INFO, DEBUG

- **Metrics**:
  - Not implemented (academic project)
  - Future: Request count, latency, error rates

- **Tracing**:
  - **Correlation IDs**: Request ID in headers for tracing
  - **Distributed tracing**: Not implemented (single service)

---

### 11. Open questions and notes

- **Open design questions**:
  - Real-time messaging via WebSockets (optional, not required)
  - Key rotation strategy
  - Message retention policies

- **Known limitations**:
  - No rate limiting
  - No request validation middleware (to be implemented)
  - Basic error handling
  - No API versioning

- **Future improvements**:
  - OpenAPI/Swagger documentation
  - Request validation middleware
  - Rate limiting
  - API versioning
  - WebSocket support for real-time messaging

---

## API Endpoint Reference

### Authentication

- `POST /auth/register`
  - **Request**: `{ username: string, password: string, publicKey: string }`
  - **Response**: `{ userId: string, username: string }`
  - **Errors**: 400 (invalid data), 409 (username exists)

- `POST /auth/login`
  - **Request**: `{ username: string, password: string }`
  - **Response**: `{ userId: string, username: string, token?: string }`
  - **Errors**: 401 (invalid credentials)

### Users

- `GET /users/:id`
  - **Response**: `{ id: string, username: string, publicKey: string, createdAt: Date }`
  - **Errors**: 404 (user not found)

- `GET /users`
  - **Query**: `?search=:term` (optional)
  - **Response**: `{ users: User[] }`

### Key Exchange

- `POST /key-exchange/initiate`
  - **Request**: `{ initiatorId: string, responderId: string, initiatorPublicKey: string, initiatorSignature: string }`
  - **Response**: `{ exchangeId: string, status: string }`
  - **Errors**: 400 (invalid data), 404 (user not found)

- `POST /key-exchange/respond`
  - **Request**: `{ exchangeId: string, responderPublicKey: string, responderSignature: string }`
  - **Response**: `{ status: string }`
  - **Errors**: 400 (invalid data), 404 (exchange not found)

- `POST /key-exchange/confirm`
  - **Request**: `{ exchangeId: string, confirmation: boolean }`
  - **Response**: `{ status: string }`
  - **Errors**: 400 (invalid data), 404 (exchange not found)

### Messages

- `POST /messages`
  - **Request**: `{ senderId: string, receiverId: string, ciphertext: string, iv: string, authTag: string, nonce: string, timestamp: Date, sequenceNumber: number }`
  - **Response**: `{ messageId: string, createdAt: Date }`
  - **Errors**: 400 (invalid data), 401 (unauthorized)

- `GET /messages/:conversationId`
  - **Query**: `?page=:page&limit=:limit&sort=:field&order=:asc|desc`
  - **Response**: `{ messages: Message[], total: number, page: number, limit: number }`
  - **Errors**: 401 (unauthorized), 403 (forbidden)

### Files

- `POST /files`
  - **Request**: `FormData` with `{ uploaderId: string, recipientId: string, filename: string, mimeType: string, fileSize: number, ciphertext: Buffer, iv: string, authTag: string, nonce: string, timestamp: Date, sequenceNumber: number }`
  - **Response**: `{ fileId: string, createdAt: Date }`
  - **Errors**: 400 (invalid data), 401 (unauthorized)

- `GET /files/:id`
  - **Response**: `File` (encrypted file data with headers)
  - **Errors**: 404 (file not found), 401 (unauthorized)

- `GET /files`
  - **Query**: `?userId=:id&page=:page&limit=:limit`
  - **Response**: `{ files: File[], total: number }`
  - **Errors**: 401 (unauthorized)

---

## References

- [System Design](system-design.md)
- [Data Design](data-design.md)
- [Product Design](product-design.md)
- [NestJS Documentation](https://docs.nestjs.com/)

