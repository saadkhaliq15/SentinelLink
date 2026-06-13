<!-- 0712e9bc-9e27-4847-9495-386cc9f7ed08 8e0fa5ee-a39a-45c2-91e0-486a8d2e5498 -->
# Key Exchange Protocol Implementation Plan

## Overview

Implement the Key Exchange Protocol feature from Epic 2, enabling secure ECDH-based key exchange between users with digital signatures and key confirmation. The implementation includes backend API, comprehensive PowerShell test script, MongoDB verification, and frontend UI.

## Implementation Steps

### Phase 1: Backend Implementation

#### 1.1 Create KeyExchange Schema

- **File**: `backend/src/key-exchange/schemas/key-exchange.schema.ts`
- **Details**: 
- Define Mongoose schema matching [Data Design](docs/data-design.md#collection-keyexchange)
- Fields: `initiatorId`, `responderId`, `status` (enum: 'pending', 'in_progress', 'completed', 'failed'), `initiatorPublicKey`, `responderPublicKey`, `initiatorSignature`, `responderSignature`, `keyConfirmation`, `createdAt`, `completedAt`, `expiresAt`
- Add indexes: compound on `(initiatorId, responderId, status)`, single on `status` and `expiresAt`

#### 1.2 Create DTOs

- **Files**: 
- `backend/src/key-exchange/dto/initiate-key-exchange.dto.ts`
- `backend/src/key-exchange/dto/respond-key-exchange.dto.ts`
- `backend/src/key-exchange/dto/confirm-key-exchange.dto.ts`
- **Details**:
- `InitiateKeyExchangeDto`: `responderId` (ObjectId), `initiatorPublicKey` (ECDH public key as base64), `initiatorSignature` (base64)
- `RespondKeyExchangeDto`: `keyExchangeId` (ObjectId), `responderPublicKey` (base64), `responderSignature` (base64)
- `ConfirmKeyExchangeDto`: `keyExchangeId` (ObjectId), `keyConfirmation` (base64 encrypted confirmation message)
- Use class-validator decorators for validation

#### 1.3 Create KeyExchange Service

- **File**: `backend/src/key-exchange/key-exchange.service.ts`
- **Details**:
- Methods:
  - `initiate()`: Create new key exchange record, validate users exist, set status to 'pending', set expiration (e.g., 1 hour)
  - `respond()`: Update key exchange with responder's public key and signature, set status to 'in_progress'
  - `confirm()`: Update key exchange with confirmation, set status to 'completed', set `completedAt`
  - `findById()`: Get key exchange by ID
  - `findActiveExchange()`: Find active exchange between two users
  - `validateUsers()`: Ensure both users exist and are different
- Error handling: User not found, invalid key exchange state, expired exchanges

#### 1.4 Create KeyExchange Controller

- **File**: `backend/src/key-exchange/key-exchange.controller.ts`
- **Details**:
- Endpoints:
  - `POST /key-exchange/initiate`: Initiate key exchange (requires JWT auth)
  - `POST /key-exchange/respond`: Respond to key exchange (requires JWT auth)
  - `POST /key-exchange/confirm`: Confirm key exchange completion (requires JWT auth)
  - `GET /key-exchange/:id`: Get key exchange status (requires JWT auth, participants only)
- Use `@UseGuards(JwtAuthGuard)` for authentication
- Extract user ID from JWT token
- Validate user is participant in key exchange

#### 1.5 Create KeyExchange Module

- **File**: `backend/src/key-exchange/key-exchange.module.ts`
- **Details**:
- Import `MongooseModule.forFeature([KeyExchangeSchema])`
- Import `UserModule` to access `UserService`
- Export `KeyExchangeService` for potential use by other modules
- Register controller

#### 1.6 Register Module in AppModule

- **File**: `backend/src/app.module.ts`
- **Details**: Add `KeyExchangeModule` to imports array

### Phase 2: Test Script Creation

#### 2.1 Create PowerShell Test Script

- **File**: `backend/test-scripts/test-key-exchange.ps1`
- **Details**:
- Follow pattern from `test-auth.ps1` and `test-key-generation.ps1`
- Test scenarios:

  1. Register two test users (user1, user2) with RSA public keys
  2. Login both users to get JWT tokens
  3. Initiate key exchange (user1 → user2)
  4. Verify key exchange created in database (using MongoDB MCP tools)
  5. Respond to key exchange (user2 → user1)
  6. Verify key exchange updated
  7. Confirm key exchange (user1)
  8. Verify key exchange completed
  9. Test error cases: invalid user, expired exchange, unauthorized access

- Use `Invoke-RestMethod` for HTTP requests
- Include proper error handling and colored output
- Generate sample ECDH public keys and RSA signatures (base64 encoded) for testing

### Phase 3: Backend Testing & Verification

#### 3.1 Run Test Script

- Execute `test-key-exchange.ps1` to verify all endpoints work correctly
- Check HTTP status codes and response bodies

#### 3.2 MongoDB Verification

- Use MongoDB MCP tools to:
- List `keyexchange` collection
- Query key exchange documents
- Verify schema matches design: fields present, status values correct, timestamps set
- Check indexes exist using `collection-indexes` tool
- Verify relationships: `initiatorId` and `responderId` reference valid users

### Phase 4: Frontend Implementation

#### 4.1 Extend Crypto Service

- **File**: `frontend/lib/services/crypto.service.ts`
- **Details**: Add functions:
- `generateECDHKeyPair()`: Generate ECDH key pair using P-256 curve
- `exportECDHPublicKey()`: Export ECDH public key as base64
- `importECDHPublicKey()`: Import ECDH public key from base64
- `deriveSharedSecret()`: Derive shared secret from ECDH key pair and peer's public key
- `deriveSessionKey()`: Derive session key using SHA-256 from shared secret
- `signWithRSA()`: Sign data with RSA private key (for key exchange messages)
- `verifyRSASignature()`: Verify RSA signature with public key
- `encryptKeyConfirmation()`: Encrypt key confirmation message with session key
- `decryptKeyConfirmation()`: Decrypt key confirmation message

#### 4.2 Create Key Exchange API Client

- **File**: `frontend/lib/api/key-exchange.ts`
- **Details**: 
- Functions:
  - `initiateKeyExchange(responderId, initiatorPublicKey, signature, token)`
  - `respondToKeyExchange(keyExchangeId, responderPublicKey, signature, token)`
  - `confirmKeyExchange(keyExchangeId, keyConfirmation, token)`
  - `getKeyExchange(keyExchangeId, token)`
- Use existing API patterns from `frontend/lib/api/auth.ts` and `frontend/lib/api/users.ts`

#### 4.3 Create Key Exchange Service

- **File**: `frontend/lib/services/key-exchange.service.ts`
- **Details**:
- High-level functions to orchestrate key exchange:
  - `initiateKeyExchangeWithUser(responderId, rsaPrivateKey)`: Generate ECDH keys, sign, call API
  - `respondToKeyExchangeRequest(keyExchangeId, rsaPrivateKey)`: Verify initiator signature, generate ECDH keys, sign, call API
  - `completeKeyExchange(keyExchangeId, rsaPrivateKey)`: Derive session key, create confirmation, verify, call API
- Store session keys in IndexedDB (extend key-storage.service.ts or create session-key-storage.service.ts)

#### 4.4 Create Key Exchange UI Components

- **Files**:
- `frontend/components/key-exchange/key-exchange-dialog.tsx`: Dialog for initiating key exchange
- `frontend/components/key-exchange/key-exchange-status.tsx`: Component showing key exchange status
- **Details**:
- Show progress: "Initiating...", "Waiting for response...", "Completing...", "Completed"
- Error messages for failures
- Auto-trigger key exchange when user selects a conversation partner (if no session key exists)

#### 4.5 Integrate with User Selection

- **File**: Update user list/messaging interface
- **Details**: 
- When user selects another user to message, check if session key exists
- If not, automatically initiate key exchange
- Show key exchange status during process
- Enable messaging only after key exchange completes

## Technical Details

### ECDH Implementation

- Use Web Crypto API with `ECDH` algorithm and `P-256` curve
- Export/import public keys as base64-encoded raw format
- Derive shared secret using `deriveBits` with SHA-256

### Digital Signatures

- Use existing RSA-2048 keys (from registration)
- Sign key exchange messages (ECDH public key + timestamp + user IDs)
- Verify signatures using RSA public keys from user records

### Session Key Storage

- Store session keys in IndexedDB with key: `userId1_userId2` (sorted)
- Include metadata: created timestamp, key exchange ID

### Error Handling

- Backend: Return appropriate HTTP status codes (400, 401, 403, 404, 409)
- Frontend: Display user-friendly error messages
- Handle network errors, expired exchanges, invalid signatures

## Dependencies

- Backend: Existing `UserModule`, `AuthModule`, `DatabaseModule`
- Frontend: Existing `crypto.service.ts`, `key-storage.service.ts`, `auth.ts` API client
- MongoDB: KeyExchange collection with proper indexes

## Testing Checklist

- [ ] Backend endpoints return correct status codes
- [ ] Key exchange records created/updated correctly in MongoDB
- [ ] Signatures verified correctly
- [ ] Session keys derived correctly on both sides
- [ ] Key confirmation works
- [ ] Error cases handled properly
- [ ] Frontend UI shows correct status
- [ ] Session keys stored in IndexedDB
- [ ] Key exchange works end-to-end between two users

## Files to Create/Modify

### Backend (New Files)

- `backend/src/key-exchange/schemas/key-exchange.schema.ts`
- `backend/src/key-exchange/dto/initiate-key-exchange.dto.ts`
- `backend/src/key-exchange/dto/respond-key-exchange.dto.ts`
- `backend/src/key-exchange/dto/confirm-key-exchange.dto.ts`
- `backend/src/key-exchange/key-exchange.service.ts`
- `backend/src/key-exchange/key-exchange.controller.ts`
- `backend/src/key-exchange/key-exchange.module.ts`

### Backend (Modified Files)

- `backend/src/app.module.ts`

### Test Scripts (New Files)

- `backend/test-scripts/test-key-exchange.ps1`

### Frontend (Modified Files)

- `frontend/lib/services/crypto.service.ts`

### Frontend (New Files)

- `frontend/lib/api/key-exchange.ts`
- `frontend/lib/services/key-exchange.service.ts`
- `frontend/lib/services/session-key-storage.service.ts` (or extend key-storage.service.ts)
- `frontend/components/key-exchange/key-exchange-dialog.tsx`
- `frontend/components/key-exchange/key-exchange-status.tsx`

### To-dos

- [ ] Create KeyExchange Mongoose schema with all required fields and indexes
- [ ] Create DTOs for initiate, respond, and confirm key exchange operations with validation
- [ ] Implement KeyExchangeService with initiate, respond, confirm, and query methods
- [ ] Create KeyExchangeController with REST endpoints and JWT authentication
- [ ] Create KeyExchangeModule and register in AppModule
- [ ] Create PowerShell test script with comprehensive test cases for all endpoints
- [ ] Run test script and verify endpoints work correctly
- [ ] Use MongoDB MCP tools to verify KeyExchange collection structure and data
- [ ] Extend crypto.service.ts with ECDH key generation, shared secret derivation, and session key functions
- [ ] Create key-exchange API client with functions for all key exchange operations
- [ ] Create key-exchange.service.ts to orchestrate key exchange protocol flow
- [ ] Create session key storage service to store derived session keys in IndexedDB
- [ ] Create key exchange UI components (dialog, status indicator) and integrate with user selection