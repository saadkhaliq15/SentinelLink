<!-- f75d2bd4-e292-4827-8c10-78525b0fbedc 8278f602-ee0e-4eec-bfad-0132351801eb -->
# File Sharing Implementation Plan

## Overview

This plan implements the File Sharing feature from Epic 3: End-to-End Encryption. The implementation follows the same phased approach as Message Encryption: backend API first, then test script with MongoDB verification, and finally frontend UI.

## Phase 1: Backend Implementation

### 1.1 Create Files Module Structure

Create the files module following the same pattern as the messages module:

- **Location**: `backend/src/files/`
- **Files to create**:
  - `files.module.ts` - NestJS module definition
  - `files.controller.ts` - REST API endpoints
  - `files.service.ts` - Business logic
  - `schemas/file.schema.ts` - MongoDB schema
  - `dto/upload-file.dto.ts` - DTO for uploading files
  - `dto/get-files.dto.ts` - DTO for query parameters

### 1.2 File Schema

Create MongoDB schema based on [data-design.md](docs/data-design.md#collection-files):

```typescript
- uploaderId: ObjectId (required, indexed)
- recipientId: ObjectId (required, indexed)
- filename: String (required)
- mimeType: String (required)
- fileSize: Number (required, encrypted file size in bytes)
- ciphertext: Buffer or String (base64, required, encrypted file data)
- iv: String (base64, required)
- authTag: String (base64, required)
- nonce: String (required, indexed, unique)
- timestamp: Date (required, indexed)
- sequenceNumber: Number (required, indexed)
- createdAt: Date (auto-generated)
```

**Indexes to create**:

- Compound index: `(uploaderId, recipientId, createdAt)`
- Index on `nonce` (unique)
- Index on `timestamp`
- Index on `sequenceNumber`

**Note**: Store `ciphertext` as `Buffer` type in MongoDB for efficient binary storage, but accept base64 string in DTO and convert.

### 1.3 DTOs

**UploadFileDto** (`dto/upload-file.dto.ts`):

- `recipientId`: string (validated as ObjectId)
- `filename`: string (required, max length validation)
- `mimeType`: string (required, MIME type validation)
- `fileSize`: number (required, positive integer, max size limit e.g., 10MB)
- `ciphertext`: string (base64, required)
- `iv`: string (base64, required, exactly 12 bytes when decoded)
- `authTag`: string (base64, required, exactly 16 bytes when decoded)
- `nonce`: string (required, unique)
- `timestamp`: Date (required)
- `sequenceNumber`: number (required, positive integer)

**GetFilesDto** (`dto/get-files.dto.ts`):

- `conversationId`: string (other user's ID, route parameter)
- `page`: number (optional, default 1)
- `limit`: number (optional, default 50)
- `sort`: string (optional, default 'createdAt')
- `order`: 'asc' | 'desc' (optional, default 'desc')

### 1.4 Files Controller

**Endpoints**:

- `POST /files` - Upload encrypted file
  - Requires JWT authentication
  - Validates uploaderId from JWT token
  - Validates recipient exists
  - Converts base64 ciphertext to Buffer for storage
  - Stores encrypted file
  - Returns file ID, filename, mimeType, fileSize, timestamp

- `GET /files/:conversationId` - Get files for conversation
  - Requires JWT authentication
  - Validates user is either uploader or recipient
  - Supports pagination
  - Returns files sorted by timestamp
  - Returns ciphertext as base64 string for client decryption

- `GET /files/:fileId/download` - Download specific file
  - Requires JWT authentication
  - Validates user is either uploader or recipient
  - Returns file metadata and ciphertext as base64

**Authorization**: Only uploader or recipient can access files.

### 1.5 Files Service

**Methods**:

- `upload()` - Create and save encrypted file
  - Convert base64 ciphertext to Buffer
  - Validate IV (12 bytes) and authTag (16 bytes)
  - Check for duplicate nonce
  - Store file with metadata

- `findByConversation()` - Get files between two users with pagination
  - Similar to messages service pattern
  - Convert Buffer ciphertext back to base64 for response

- `findById()` - Get single file by ID
  - Convert Buffer ciphertext to base64

- `validateUsers()` - Verify uploader and recipient exist and are different

### 1.6 Register Module

Add `FilesModule` to `app.module.ts` imports.

## Phase 2: Test Script

### 2.1 Create PowerShell Test Script

**File**: `backend/test-scripts/test-files.ps1`

**Structure** (following pattern from `test-messages.ps1`):

1. **Setup**: Register two test users (alice, bob) - reuse existing registration logic
2. **Test Cases**:

   - Upload encrypted file (User 1 -> User 2)
   - Retrieve files for conversation
   - Download specific file
   - Upload multiple files
   - Error cases:
     - Upload file to non-existent user
     - Retrieve files for unauthorized conversation
     - Invalid IV length
     - Invalid authTag length
     - Duplicate nonce
     - Invalid file size (too large)

**Dynamic Generation Functions**:

- `Generate-SampleFileCiphertext` - Generate random base64 ciphertext (simulating encrypted file, 1KB-100KB)
- `Generate-SampleIV` - Generate exactly 12 bytes (96 bits) base64 IV (reuse from test-messages.ps1)
- `Generate-SampleAuthTag` - Generate exactly 16 bytes (128 bits) base64 auth tag (reuse from test-messages.ps1)
- `Generate-SampleNonce` - Generate unique nonce (base64, 16-32 bytes) (reuse from test-messages.ps1)
- `Generate-SequenceNumber` - Generate sequential number (reuse from test-messages.ps1)
- `Generate-SampleFilename` - Generate random filename with extension
- `Generate-SampleMimeType` - Generate random MIME type (e.g., "image/png", "application/pdf", "text/plain")

**Test Flow**:

1. Register users and get tokens (handle existing users with login)
2. Upload encrypted file from alice to bob
3. Retrieve files for alice-bob conversation
4. Download specific file by ID
5. Verify file structure and metadata
6. Test error cases
7. Display MongoDB verification instructions

## Phase 3: MongoDB Verification

After running test script, use MongoDB MCP tools to verify:

1. **Collection Structure**:

   - Use `mcp_info-sec-project-mongodb_collection-schema` to verify files collection schema
   - Check all required fields are present
   - Verify field types match specification
   - Verify ciphertext is stored as Buffer

2. **Indexes**:

   - Use `mcp_info-sec-project-mongodb_collection-indexes` to verify indexes
   - Confirm compound index on (uploaderId, recipientId, createdAt)
   - Confirm unique index on nonce
   - Confirm indexes on timestamp and sequenceNumber

3. **Data Integrity**:

   - Use `mcp_info-sec-project-mongodb_find` to query test files
   - Verify ciphertext is binary data (Buffer)
   - Verify IV, authTag are base64 strings
   - Verify no plaintext content exists
   - Check nonce uniqueness
   - Verify sequence numbers are sequential

## Phase 4: Frontend Implementation

### 4.1 Crypto Service Extensions

**File**: `frontend/lib/services/crypto.service.ts`

**Add Functions**:

- `encryptFile()` - Encrypt file using AES-256-GCM
  - Parameters: file (File or ArrayBuffer), sessionKey (CryptoKey), additionalData (optional)
  - Returns: { ciphertext, iv, authTag } (all base64)
  - Uses fresh random IV (12 bytes)
  - Generates authentication tag
  - Handles binary file data (ArrayBuffer)

- `decryptFile()` - Decrypt file using AES-256-GCM
  - Parameters: ciphertext (base64), iv (base64), authTag (base64), sessionKey (CryptoKey), additionalData (optional)
  - Returns: ArrayBuffer (decrypted file data)
  - Verifies authentication tag
  - Throws error if decryption fails or tag invalid

**Note**: Reuse `generateNonce()` from existing crypto service.

### 4.2 File Service

**File**: `frontend/lib/services/file.service.ts` (new file)

**Functions**:

- `uploadFile()` - Encrypt and upload file to API
  - Takes File object, recipientId, sessionKey
  - Encrypts file using `encryptFile()`
  - Generates nonce and sequence number
  - Calls API to upload encrypted file
  - Returns file metadata

- `getFiles()` - Retrieve files for conversation
  - Takes conversationId (otherUserId), pagination params
  - Calls API to get encrypted files
  - Returns files with metadata (ciphertext, iv, authTag)

- `downloadFile()` - Download and decrypt file
  - Takes fileId, sessionKey
  - Calls API to get file data
  - Decrypts using `decryptFile()`
  - Creates Blob and triggers download
  - Returns decrypted file as Blob

### 4.3 File API Client

**File**: `frontend/lib/api/files.ts` (new file)

**Interfaces**:

- `UploadFileRequest` - Request body for file upload
- `GetFilesRequest` - Query parameters for file retrieval
- `File` - File response interface
- `FilesResponse` - Paginated files response

**Functions**:

- `uploadFile()` - POST /files
- `getFiles()` - GET /files/:conversationId
- `downloadFile()` - GET /files/:fileId/download

### 4.4 UI Components

**Files to create/modify**:

- `frontend/components/files/FileUpload.tsx` - File upload component
  - File input
  - Encrypt button (encrypts before upload)
  - Upload progress indicator
  - Error handling

- `frontend/components/files/FileList.tsx` - File list component
  - Display list of files with metadata (filename, mimeType, fileSize, timestamp)
  - Download button for each file
  - Decrypts and downloads on click

- `frontend/components/files/FileSharingView.tsx` - Full file sharing interface
  - Integrates FileUpload and FileList
  - Manages conversation state
  - Handles session key retrieval
  - Shows file sharing UI in conversation view

**Integration**:

- Add file sharing tab/section to `frontend/app/dashboard/page.tsx` or conversation view
- Show file list alongside messages
- Allow file upload in conversation interface

## Implementation Order

1. Backend implementation (Phase 1)
2. Test script creation (Phase 2)
3. Run test script and verify with MongoDB MCP tools (Phase 3)
4. Frontend implementation (Phase 4) - only after backend is verified

## Key Considerations

- **Security**: Never store plaintext files on server
- **Validation**: Strict validation of IV (12 bytes) and authTag (16 bytes)
- **Authorization**: Only uploader/recipient can access files
- **Error Handling**: Clear error messages for encryption/decryption failures
- **Performance**: Handle large files efficiently (consider chunking for very large files)
- **File Size Limits**: Implement reasonable file size limit (e.g., 10MB) to prevent abuse
- **Binary Data**: Store ciphertext as Buffer in MongoDB, convert to/from base64 in API layer
- **Testing**: Dynamic generation of test data (no hardcoded strings)

## Files to Create/Modify

**Backend**:

- `backend/src/files/files.module.ts`
- `backend/src/files/files.controller.ts`
- `backend/src/files/files.service.ts`
- `backend/src/files/schemas/file.schema.ts`
- `backend/src/files/dto/upload-file.dto.ts`
- `backend/src/files/dto/get-files.dto.ts`
- `backend/src/app.module.ts` (modify)

**Test Scripts**:

- `backend/test-scripts/test-files.ps1`

**Frontend**:

- `frontend/lib/services/crypto.service.ts` (modify - add encryptFile/decryptFile)
- `frontend/lib/services/file.service.ts` (new)
- `frontend/lib/api/files.ts` (new)
- `frontend/components/files/FileUpload.tsx` (new)
- `frontend/components/files/FileList.tsx` (new)
- `frontend/components/files/FileSharingView.tsx` (new)
- `frontend/app/dashboard/page.tsx` or conversation view (modify - integrate file sharing)

### To-dos

- [ ] Create message schema with all required fields (senderId, receiverId, ciphertext, iv, authTag, nonce, timestamp, sequenceNumber) and indexes
- [ ] Create DTOs for message creation and retrieval with validation (IV 12 bytes, authTag 16 bytes, nonce uniqueness)
- [ ] Implement messages service with create, findByConversation, findById methods and user validation
- [ ] Create messages controller with POST /messages and GET /messages/:conversationId endpoints with JWT auth
- [ ] Create messages module and register it in app.module.ts
- [ ] Create PowerShell test script with dynamic key/signature generation functions and comprehensive test cases
- [ ] Run test script and verify message collection structure, indexes, and data integrity using MongoDB MCP tools
- [ ] Add encryptMessage() and decryptMessage() functions to crypto.service.ts using AES-256-GCM
- [ ] Create message.service.ts with sendMessage() and getMessages() API integration functions
- [ ] Create message UI components (MessageInput, MessageList, ConversationView) with encryption/decryption integration