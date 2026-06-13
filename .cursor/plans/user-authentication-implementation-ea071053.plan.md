<!-- ea071053-802a-4c8f-839d-645877191bdf df74e203-2487-4316-bc23-d2bebcd54008 -->
# Key Generation & Storage Implementation Plan

## Overview

This plan implements the Key Generation & Storage feature from Epic 1, covering backend API development, PowerShell testing with MongoDB verification, and frontend integration with Web Crypto API and IndexedDB.

## Phase 1: Backend Implementation

### 1.1 Update User Schema

Update User schema to make `publicKey` required and add validation:

- Change `publicKey` from optional to required
- Add validation for RSA-2048 PEM format
- Ensure publicKey is stored as string (PEM format)

**Files**:

- `backend/src/users/schemas/user.schema.ts` - Update schema with publicKey required

### 1.2 Add Public Key Validation

Create validation utilities for public key format:

- Validate RSA-2048 PEM format
- Check key size is 2048 bits
- Verify key format structure

**Files**:

- `backend/src/users/utils/public-key-validator.ts` - Public key validation utilities

### 1.3 Update RegisterDto

Update registration DTO to validate public key:

- Make publicKey required (not optional)
- Add validation decorator for PEM format
- Add custom validator for RSA-2048

**Files**:

- `backend/src/auth/dto/register.dto.ts` - Add publicKey validation

### 1.4 Update AuthService

Update registration service to validate and require public key:

- Validate public key format before creating user
- Ensure public key is provided and valid
- Update error messages

**Files**:

- `backend/src/auth/auth.service.ts` - Update register method

### 1.5 Create Users Controller

Create user management endpoints:

- `GET /users/:id` - Get user profile and public key
- `GET /users` - List all users (for selecting conversation partners)
- Add JWT authentication guard
- Return user data without sensitive information

**Files**:

- `backend/src/users/users.controller.ts` - User endpoints
- `backend/src/users/users.module.ts` - Update module exports

### 1.6 Add JWT Auth Guard

Create and apply JWT authentication guard:

- Protect user endpoints with JWT authentication
- Create AuthGuard decorator
- Apply to users controller

**Files**:

- `backend/src/auth/guards/jwt-auth.guard.ts` - JWT authentication guard
- `backend/src/auth/auth.module.ts` - Export guard

## Phase 2: Backend Testing with PowerShell

### 2.1 Create Test Script

Create PowerShell test script for key generation endpoints:

- Test registration with valid public key
- Test registration with invalid public key format
- Test GET /users/:id endpoint
- Test GET /users endpoint (list users)
- Test authentication required for user endpoints
- Test public key format validation

**Files**:

- `backend/test-scripts/test-key-generation.ps1` - Test script

### 2.2 Test Cases to Include

- Valid registration with RSA-2048 PEM public key
- Registration with invalid public key format
- Registration with missing public key
- Registration with wrong key size (not 2048 bits)
- Get user by ID (authenticated)
- Get user by ID (unauthenticated - should fail)
- List users (authenticated)
- List users (unauthenticated - should fail)
- Verify public key is stored correctly in response

### 2.3 MongoDB Verification

Use MongoDB MCP tools to verify:

- Public keys are stored in MongoDB users collection
- Public key format is correct (PEM string)
- Users without public keys are rejected
- Indexed fields work correctly

**Verification Steps**:

- Query users collection using MCP tools
- Check publicKey field exists and is valid PEM format
- Verify no users have empty/null public keys after registration

## Phase 3: Frontend Implementation

### 3.1 Create Crypto Service

Create service for Web Crypto API operations:

- `generateRSAKeyPair()` - Generate RSA-2048 key pair
- `exportPublicKeyPEM()` - Export public key as PEM format
- `importPublicKeyPEM()` - Import public key from PEM (for future use)
- Error handling for Web Crypto API failures

**Files**:

- `frontend/lib/services/crypto.service.ts` - Crypto operations

### 3.2 Create Key Storage Service

Create service for IndexedDB key storage:

- `storePrivateKey()` - Store private key in IndexedDB
- `getPrivateKey()` - Retrieve private key from IndexedDB
- `deletePrivateKey()` - Delete private key (for logout/cleanup)
- IndexedDB database setup and initialization
- Error handling for IndexedDB failures

**Files**:

- `frontend/lib/services/key-storage.service.ts` - IndexedDB operations

### 3.3 Update Auth API Service

Update auth API to handle public key in registration:

- Include publicKey in registration request
- Handle registration response

**Files**:

- `frontend/lib/api/auth.ts` - Update register function

### 3.4 Create Users API Service

Create API service for user endpoints:

- `getUser(userId: string)` - Get user by ID
- `listUsers()` - List all users
- Handle authentication headers

**Files**:

- `frontend/lib/api/users.ts` - User API endpoints

### 3.5 Update Registration Flow

Integrate key generation into registration:

- Generate RSA-2048 key pair before registration
- Show loading state during key generation
- Store private key in IndexedDB
- Send public key with registration request
- Handle errors (key generation failure, IndexedDB failure)
- Success/error feedback

**Files**:

- `frontend/app/register/page.tsx` - Update registration form

### 3.6 Update Auth Context

Update auth context to store public key:

- Include publicKey in user state (optional)
- Load public key on login

**Files**:

- `frontend/contexts/auth-context.tsx` - Update context

### 3.7 Add Key Generation UI Feedback

Add UI feedback for key generation:

- Loading indicator during key generation
- Error messages for key generation failures
- Success confirmation

## Implementation Files Summary

**Backend Files to Create/Modify**:

- `backend/src/users/schemas/user.schema.ts` (modify - make publicKey required)
- `backend/src/users/utils/public-key-validator.ts` (new)
- `backend/src/auth/dto/register.dto.ts` (modify - validate publicKey)
- `backend/src/auth/auth.service.ts` (modify - validate public key)
- `backend/src/auth/guards/jwt-auth.guard.ts` (new)
- `backend/src/users/users.controller.ts` (new)
- `backend/src/users/users.module.ts` (modify - export controller)
- `backend/test-scripts/test-key-generation.ps1` (new)

**Frontend Files to Create/Modify**:

- `frontend/lib/services/crypto.service.ts` (new)
- `frontend/lib/services/key-storage.service.ts` (new)
- `frontend/lib/api/auth.ts` (modify - include publicKey)
- `frontend/lib/api/users.ts` (new)
- `frontend/app/register/page.tsx` (modify - add key generation)
- `frontend/contexts/auth-context.tsx` (modify - include publicKey)

## Testing Checklist

**Backend Tests**:

- [ ] Registration with valid RSA-2048 PEM public key succeeds
- [ ] Registration with invalid public key format fails (400)
- [ ] Registration with missing public key fails (400)
- [ ] GET /users/:id returns user with public key (authenticated)
- [ ] GET /users/:id fails without authentication (401)
- [ ] GET /users returns list of users (authenticated)
- [ ] GET /users fails without authentication (401)
- [ ] Public key is stored correctly in MongoDB
- [ ] Public key format is valid PEM in MongoDB

**Frontend Tests**:

- [ ] Key generation completes successfully (< 2 seconds)
- [ ] Private key is stored in IndexedDB
- [ ] Public key is sent with registration request
- [ ] Registration succeeds with generated keys
- [ ] Error handling works for key generation failures
- [ ] Error handling works for IndexedDB failures
- [ ] Loading states display correctly

## MongoDB Verification Steps

1. Register a new user via API
2. Use MCP tools to query users collection:
   ```javascript
   db.users.findOne({ username: "testuser" })
   ```

3. Verify:

   - `publicKey` field exists
   - `publicKey` is a string (PEM format)
   - PEM format is valid (starts with `-----BEGIN PUBLIC KEY-----`)
   - Key is RSA-2048 (can be verified by parsing)

## Security Considerations

- Private keys never transmitted to server (client-side only)
- Public key validation on server (PEM format, RSA-2048)
- IndexedDB storage is origin-specific (secure)
- Web Crypto API provides secure key generation
- Error messages don't reveal key generation internals

## References

- [Feature Details](docs/features/key-generation-storage/feature-details.md)
- [API Design](docs/api-design.md#users)
- [Data Design](docs/data-design.md#collection-users)
- [System Design](docs/system-design.md#frontend-crypto-service)

### To-dos

- [ ] Install backend dependencies (@nestjs/mongoose, mongoose, bcrypt, @nestjs/jwt, passport, class-validator, etc.)
- [ ] Create backend .env file with MongoDB URI, JWT_SECRET, and BCRYPT_ROUNDS
- [ ] Create MongoDB database connection module and update app.module.ts
- [ ] Create User schema, model, and service with username, passwordHash, publicKey fields
- [ ] Create RegisterDto and LoginDto with validation decorators
- [ ] Implement AuthService with register() and login() methods including bcrypt hashing and JWT generation
- [ ] Create AuthController with POST /auth/register and POST /auth/login endpoints
- [ ] Create JWT authentication strategy for future protected routes
- [ ] Update main.ts to enable global validation pipe, CORS, and JWT configuration
- [ ] Test registration endpoint using PowerShell Invoke-WebRequest with valid and invalid data
- [ ] Test login endpoint using PowerShell Invoke-WebRequest with valid and invalid credentials
- [ ] Create frontend .env.local with API URL
- [ ] Create auth API service (lib/api/auth.ts) with register and login functions
- [ ] Create authentication context/provider for global auth state management
- [ ] Create registration page (app/register/page.tsx) with form, validation, and error handling
- [ ] Create login page (app/login/page.tsx) with form, validation, and error handling
- [ ] Update root layout to include AuthProvider and navigation links
- [ ] Install backend dependencies (@nestjs/mongoose, mongoose, bcrypt, @nestjs/jwt, passport, class-validator, etc.)
- [ ] Create backend .env file with MongoDB URI, JWT_SECRET, and BCRYPT_ROUNDS
- [ ] Create MongoDB database connection module and update app.module.ts
- [ ] Create User schema, model, and service with username, passwordHash, publicKey fields
- [ ] Create RegisterDto and LoginDto with validation decorators
- [ ] Create JWT authentication strategy for future protected routes