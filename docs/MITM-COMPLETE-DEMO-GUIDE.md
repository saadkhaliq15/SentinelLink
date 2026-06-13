# MITM Attack Demonstration - Complete Guide

## 🎯 Executive Summary

Your project **DOES implement MITM attack prevention** through:
1. ✅ **ECDH key exchange** (P-256 elliptic curve)
2. ✅ **RSA digital signatures** (RSASSA-PKCS1-v1_5, 2048-bit)
3. ✅ **Signature verification** (client-side in frontend)
4. ✅ **JWT authentication** (prevents sender spoofing)
5. ✅ **Session key derivation** (HKDF with SHA-256)

---

## 📚 How to Demonstrate to Your Teacher

### Complete Demo Structure (20 minutes)

```
Part 1: Theory (5 min)
├── Explain MITM attack concept
├── Show key exchange protocol diagram
└── Explain why signatures are needed

Part 2: Vulnerable Demo (5 min)
├── Show system WITHOUT signatures (conceptual)
├── Intercept and modify public keys
├── Demonstrate successful attack
└── Key Point: "No authentication = vulnerable"

Part 3: Protected Demo (7 min)
├── Show your ACTUAL implementation WITH signatures
├── Attempt same attack
├── Show signature verification failure
├── Demonstrate attack is blocked
└── Key Point: "Signatures provide authenticity"

Part 4: Additional Protection (3 min)
├── Show JWT authentication
├── Demonstrate sender validation
└── Key Point: "Defense in depth"
```

---

## 🔍 Your Current Implementation Analysis

### ✅ What You Have Implemented:

#### 1. Key Generation (Registration)
**Location:** [frontend/lib/services/crypto.service.ts](../frontend/lib/services/crypto.service.ts)

```typescript
// RSA-2048 key pair for signing
export async function generateRSAKeyPair(): Promise<CryptoKeyPair> {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',  // ← For digital signatures
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']  // ← Key purposes
  );
  return keyPair;
}
```

**Security:** 
- RSA-2048 bit keys (industry standard)
- RSASSA-PKCS1-v1_5 algorithm
- SHA-256 hash function

---

#### 2. Key Exchange Initiation (With Signature)
**Location:** [frontend/lib/services/key-exchange.service.ts](../frontend/lib/services/key-exchange.service.ts)

```typescript
export async function initiateKeyExchangeWithUser(
  responderId: string,
  initiatorId: string,
  token: string
): Promise<KeyExchangeResult> {
  // 1. Get RSA private key
  const rsaPrivateKeyJWK = await getPrivateKey(initiatorId);
  const rsaPrivateKey = await importRSAPrivateKeyForSigning(rsaPrivateKeyJWK);

  // 2. Generate ECDH key pair
  const ecdhKeyPair = await generateECDHKeyPair();
  const ecdhPublicKey = await exportECDHPublicKey(ecdhKeyPair.publicKey);

  // 3. Create message to sign
  const message = createKeyExchangeMessage(ecdhPublicKey, initiatorId, responderId);

  // 4. Sign the message
  const signature = await signWithRSA(rsaPrivateKey, message);

  // 5. Send to server
  const keyExchange = await initiateKeyExchange(
    {
      responderId,
      initiatorPublicKey: ecdhPublicKey,
      initiatorSignature: signature,  // ← Digital signature!
    },
    token
  );

  return { success: true, keyExchangeId: keyExchange.id };
}
```

**Protection:**
- ECDH public key is signed with RSA private key
- Signature binds identity to public key
- Server stores both key and signature

---

#### 3. Key Exchange Response (With Verification)
**Location:** [frontend/lib/services/key-exchange.service.ts](../frontend/lib/services/key-exchange.service.ts) (lines 300-400)

```typescript
export async function respondToKeyExchange(
  keyExchangeId: string,
  responderId: string,
  token: string
): Promise<KeyExchangeResult> {
  // 1. Get key exchange data
  const keyExchange = await getKeyExchange(keyExchangeId, token);

  // 2. Get initiator's RSA public key from server
  const initiatorUser = await getUser(keyExchange.initiatorId, token);
  const initiatorRSAPublicKey = await importRSAPublicKeyForVerification(
    initiatorUser.publicKey
  );

  // 3. Reconstruct message that was signed
  const message = createKeyExchangeMessage(
    keyExchange.initiatorPublicKey,
    keyExchange.initiatorId,
    keyExchange.responderId
  );

  // 4. VERIFY SIGNATURE
  const isValidSignature = await verifyRSASignature(
    initiatorRSAPublicKey,
    keyExchange.initiatorSignature,
    message
  );

  if (!isValidSignature) {
    // ❌ MITM ATTACK DETECTED!
    throw new Error('Signature verification failed. Possible MITM attack!');
  }

  // 5. Signature valid - proceed with key exchange
  // ... generate responder's ECDH key pair and sign it ...
}
```

**Protection:**
- Gets initiator's RSA public key from server (trusted source)
- Reconstructs exact message that was signed
- Verifies signature matches
- **Rejects key exchange if signature is invalid**

---

#### 4. Signature Verification Code
**Location:** [frontend/lib/services/crypto.service.ts](../frontend/lib/services/crypto.service.ts) (lines 350-400)

```typescript
export async function verifyRSASignature(
  publicKey: CryptoKey,
  signature: string,
  data: string | ArrayBuffer
): Promise<boolean> {
  try {
    const dataBuffer = typeof data === 'string'
      ? new TextEncoder().encode(data)
      : data;

    const signatureBuffer = base64ToArrayBuffer(signature);

    // Verify using Web Crypto API
    const isValid = await crypto.subtle.verify(
      {
        name: 'RSASSA-PKCS1-v1_5',
      },
      publicKey,
      signatureBuffer,
      dataBuffer
    );

    return isValid;
  } catch (error) {
    return false;  // Verification failed
  }
}
```

**How it works:**
- Uses Web Crypto API's verify function
- Compares signature against data
- Returns true only if signature is valid
- Returns false for any error or invalid signature

---

#### 5. Backend Message Authentication
**Location:** [backend/src/messages/messages.controller.ts](../backend/src/messages/messages.controller.ts)

```typescript
@Post()
async createMessage(
  @Request() req: any,
  @Body() createMessageDto: CreateMessageDto,
) {
  // ✅ Sender ID from JWT token, NOT from request body
  const senderId = req.user.userId;  // ← From JwtAuthGuard

  const message = await this.messagesService.create(
    senderId,  // ← Backend-enforced sender
    createMessageDto.receiverId,
    createMessageDto.ciphertext,
    // ...
  );

  return {
    id: message._id.toString(),
    senderId: message.senderId.toString(),  // ← True sender
    // ...
  };
}
```

**Protection:**
- JWT token identifies authenticated user
- Backend extracts user ID from token
- **Ignores any sender ID from request payload**
- Prevents sender spoofing

---

## 🎬 Step-by-Step Demo Instructions

### Preparation (Before Demo)

**1. Create test users:**
```powershell
cd c:\Study\Projects\InfoSecProject\demo-scripts
node create-test-users.js
```

This creates:
- Alice (sender)
- Bob (receiver)
- Mallory (attacker)

**2. Start services:**
```powershell
# Terminal 1
cd backend
pnpm run start:dev

# Terminal 2
cd frontend
pnpm run dev
```

**3. Prepare browsers:**
- Browser 1: Alice's session (http://localhost:3001)
- Browser 2: Bob's session (http://localhost:3001 in incognito)
- Both with DevTools open (F12)

**4. Have ready:**
- Postman or Insomnia for API testing
- MongoDB Compass (optional, to show database)
- Your documentation open

---

### Demo Flow

#### Stage 1: Introduction (2 minutes)

**Say:**
> "We're demonstrating Man-in-the-Middle attacks on a key exchange protocol. First, I'll show how the attack works without protection, then show how our digital signatures prevent it."

**Show:**
- Key exchange protocol diagram
- Explain ECDH (shared secret generation)
- Explain why ECDH alone is not enough

**Diagram to draw:**
```
Alice               Attacker               Bob
  |                    |                    |
  |--Public Key A----->|                    |
  |                    |--Public Key M----->| (replaced!)
  |                    |<--Public Key B-----|
  |<--Public Key M-----|                    | (replaced!)
  |                    |                    |
```

---

#### Stage 2: Vulnerable Demo (5 minutes)

**Follow:** [demo-scripts/vulnerable-demo.md](../demo-scripts/vulnerable-demo.md)

**Key steps:**
1. Show Alice initiating key exchange
2. Intercept the request in DevTools
3. Replace Alice's public key with attacker's key
4. Show Bob receives attacker's key (thinking it's Alice's)
5. Repeat for Bob's response

**Important:**
- This is a CONCEPTUAL demonstration
- Your actual system has signatures (we'll show next)
- Emphasize: "Without signatures, this attack succeeds"

**📸 Screenshots needed:**
- [ ] Original key exchange request
- [ ] Modified request with attacker's key
- [ ] Server accepting modified key
- [ ] Console showing attacker's successful interception

---

#### Stage 3: Protected Demo (7 minutes)

**Follow:** [demo-scripts/protected-demo.md](../demo-scripts/protected-demo.md)

**Key steps:**
1. **Normal key exchange:**
   - Show Alice initiating with Bob
   - Point out signature in Network tab
   - Point out verification in Console

2. **Attempt MITM attack:**
   - Intercept request in Postman
   - Replace public key
   - Keep original signature
   - Send modified request

3. **Show protection:**
   - Bob's client receives modified key exchange
   - Signature verification FAILS
   - Error message displayed
   - Key exchange rejected

**Say:**
> "When we attempt the same attack on our protected system, signature verification fails because the signature was created for Alice's key, but we replaced it with the attacker's key. The cryptographic signature proves the public key was tampered with."

**📸 Screenshots needed:**
- [ ] Request with signature in Network tab
- [ ] Console showing "Verifying signature..."
- [ ] Modified request with wrong key
- [ ] Console showing "Signature verification FAILED"
- [ ] Error alert to user
- [ ] Code showing verification logic

---

#### Stage 4: Additional Protection (3 minutes)

**Follow:** [demo-scripts/spoofing-demo.md](../demo-scripts/spoofing-demo.md)

**Key steps:**
1. Show backend message controller code
2. Point out: `senderId = req.user.userId`
3. Attempt to send message with fake sender
4. Show backend ignores it and uses JWT user ID
5. Verify in database

**Say:**
> "Even if an attacker has encryption keys, they cannot impersonate another user. Our backend validates the sender using JWT authentication, not the request payload."

**📸 Screenshots needed:**
- [ ] Backend code highlighting sender validation
- [ ] Attempt to fake sender in Postman
- [ ] Response showing real sender (from JWT)
- [ ] Database record with correct sender

---

#### Stage 5: Q&A (3 minutes)

**Be prepared to answer:**

**Q: "How does RSA signature work?"**
> A: "Alice signs a message with her private key. Bob verifies the signature using Alice's public key. The signature proves that only Alice (with her private key) could have created it, and that the message hasn't been modified."

**Q: "Why use both RSA and ECDH?"**
> A: "ECDH is for establishing a shared secret (efficient for encryption). RSA signatures are for authentication (proving identity). We use RSA-2048 for signatures and ECDH P-256 for key exchange - a hybrid cryptosystem."

**Q: "What if the attacker gets the RSA private key?"**
> A: "Then they can impersonate that user. That's why private keys are stored only on the client device in IndexedDB, never sent to the server, and never exposed to other users."

**Q: "What about replay attacks?"**
> A: "We have three layers: nonces (unique IDs), timestamps (time-based validation), and sequence numbers. The backend checks nonces for uniqueness and rejects duplicates."

**Q: "Is this production-ready?"**
> A: "For educational purposes, yes. For production, we'd add: HTTPS/TLS transport security, server-side signature verification, rate limiting, certificate pinning, and key rotation mechanisms."

---

## 📊 Evidence to Collect

### For Your Report

#### Screenshots:

**Vulnerable System:**
1. Key exchange without signature
2. Attacker modifying public key
3. Successful attack demonstration
4. Flow diagram of attack

**Protected System:**
5. Key exchange with signature in Network tab
6. Console showing signature creation
7. Console showing signature verification
8. Modified request (attack attempt)
9. Signature verification failure
10. Error message to user
11. Code snippet: signature creation
12. Code snippet: signature verification

**Backend Protection:**
13. Backend controller code (sender validation)
14. JWT token structure explanation
15. Attempt to fake sender
16. Database showing correct sender
17. Frontend displaying correct sender

#### Code Snippets:

```typescript
// 1. Signature Creation
export async function signWithRSA(
  privateKey: CryptoKey,
  data: string | ArrayBuffer
): Promise<string> {
  // ... implementation
}

// 2. Signature Verification
export async function verifyRSASignature(
  publicKey: CryptoKey,
  signature: string,
  data: string | ArrayBuffer
): Promise<boolean> {
  // ... implementation
}

// 3. Backend Sender Validation
const senderId = req.user.userId;  // From JWT, not request body
```

#### Database Records:

```javascript
// Key exchange with signatures
{
  _id: ObjectId("..."),
  initiatorId: ObjectId("alice_id"),
  responderId: ObjectId("bob_id"),
  initiatorPublicKey: "...",
  initiatorSignature: "...",  // ← Signature present
  responderPublicKey: "...",
  responderSignature: "...",  // ← Signature present
  status: "completed"
}

// Message with correct sender
{
  _id: ObjectId("..."),
  senderId: ObjectId("alice_id"),  // ← From JWT
  receiverId: ObjectId("bob_id"),
  ciphertext: "...",
  nonce: "unique-nonce-123"  // ← Replay protection
}
```

---

## 📝 Report Writing Guide

### Section: MITM Attack Demonstration

#### 7.1 Introduction
- Explain what MITM attack is
- Why it's relevant to key exchange
- Your approach to demonstration

#### 7.2 Vulnerability Analysis
- ECDH alone provides confidentiality, not authenticity
- Attacker can replace public keys
- No way to verify keys belong to claimed users
- Reference vulnerable-demo.md evidence

#### 7.3 Attack Demonstration
- Step-by-step attack execution
- Screenshots showing interception
- Screenshots showing successful attack
- Flow diagram of attack

#### 7.4 Defense Implementation
- Digital signatures using RSA-2048
- RSASSA-PKCS1-v1_5 algorithm
- SHA-256 hash function
- Code snippets showing implementation

#### 7.5 Defense Demonstration
- Attempt same attack on protected system
- Screenshots showing signature verification
- Screenshots showing attack failure
- Error handling and user notification

#### 7.6 Additional Security Layers
- JWT authentication for sender validation
- Replay protection (nonces, timestamps)
- Key confirmation protocol
- Defense-in-depth strategy

#### 7.7 Security Analysis
- Threat modeling (STRIDE)
- Attack surface analysis
- Countermeasures effectiveness
- Remaining risks and mitigations

#### 7.8 Conclusion
- Summary of findings
- Effectiveness of protections
- Real-world applicability
- Future improvements

---

## 🔐 Technical Deep Dive

### How Digital Signatures Prevent MITM

#### Mathematical Foundation:

**RSA Signature Algorithm (RSASSA-PKCS1-v1_5):**

1. **Key Generation:**
   - Choose two large primes: p, q
   - Compute n = p × q (modulus)
   - Compute φ(n) = (p-1)(q-1)
   - Choose e = 65537 (public exponent)
   - Compute d ≡ e⁻¹ (mod φ(n)) (private exponent)
   - Public key: (n, e)
   - Private key: (n, d)

2. **Signing:**
   - Hash message: h = SHA-256(message)
   - Sign: signature = h^d mod n
   - Only private key holder can compute this

3. **Verification:**
   - Hash message: h' = SHA-256(message)
   - Decrypt signature: h'' = signature^e mod n
   - Verify: h' = h''
   - Anyone with public key can verify

**Why MITM Fails:**

```
Alice signs: Sign(Alice_Key) using Alice_Private_Key
Attacker replaces: Alice_Key → Mallory_Key
Bob verifies: Verify(Mallory_Key) using Alice_Public_Key
Result: FAIL! Signature is for Alice_Key, not Mallory_Key
```

**The signature cryptographically binds:**
- Alice's identity (her private key)
- To the ECDH public key
- Such that any modification is detectable

---

### Code Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    Alice's Browser                           │
├─────────────────────────────────────────────────────────────┤
│ 1. Generate ECDH key pair (P-256)                           │
│    ├─ privateKey (stored locally)                           │
│    └─ publicKey (to be shared)                              │
│                                                              │
│ 2. Get RSA private key from IndexedDB                       │
│    └─ Alice_RSA_Private_Key                                 │
│                                                              │
│ 3. Create message to sign                                   │
│    └─ message = { ecdhPublicKey, initiatorId, responderId } │
│                                                              │
│ 4. Sign message                                             │
│    └─ signature = RSA-Sign(message, Alice_RSA_Private_Key)  │
│                                                              │
│ 5. Send to server                                           │
│    └─ POST /key-exchange/initiate                           │
│       ├─ initiatorPublicKey: ecdhPublicKey                  │
│       └─ initiatorSignature: signature                      │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                       Server                                 │
├─────────────────────────────────────────────────────────────┤
│ 1. Receive key exchange request                             │
│ 2. Validate JWT token                                       │
│ 3. Store in database:                                       │
│    ├─ initiatorId (from JWT)                                │
│    ├─ responderId (from payload)                            │
│    ├─ initiatorPublicKey                                    │
│    └─ initiatorSignature                                    │
│                                                              │
│ Note: Server does NOT verify signature (client-side only)   │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                    Bob's Browser                             │
├─────────────────────────────────────────────────────────────┤
│ 1. Fetch pending key exchange                               │
│    └─ GET /key-exchange/pending                             │
│                                                              │
│ 2. Get Alice's RSA public key                               │
│    └─ GET /users/:aliceId                                   │
│    └─ Alice_RSA_Public_Key (from server)                    │
│                                                              │
│ 3. Reconstruct message                                      │
│    └─ message = { ecdhPublicKey, initiatorId, responderId } │
│                                                              │
│ 4. VERIFY SIGNATURE ← CRITICAL STEP!                        │
│    └─ isValid = RSA-Verify(message, signature,              │
│                             Alice_RSA_Public_Key)            │
│                                                              │
│ 5. If verification fails:                                   │
│    └─ throw Error("Signature verification failed!")         │
│    └─ REJECT key exchange                                   │
│    └─ Alert user of possible attack                         │
│                                                              │
│ 6. If verification succeeds:                                │
│    └─ Proceed with key exchange                             │
│    └─ Generate Bob's ECDH key pair                          │
│    └─ Sign Bob's public key                                 │
│    └─ Send response to server                               │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎓 Educational Value

### What Your Teacher Will Appreciate:

✅ **Complete implementation** of secure key exchange
✅ **Practical demonstration** of real-world attack
✅ **Clear explanation** of cryptographic concepts
✅ **Defense-in-depth** security architecture
✅ **Well-documented** code and process
✅ **Professional presentation** with evidence

### What Makes Your Project Stand Out:

1. **Hybrid Cryptosystem**
   - RSA-2048 for signatures (authenticity)
   - ECDH P-256 for key exchange (efficiency)
   - AES-256-GCM for message encryption (confidentiality)

2. **Multiple Security Layers**
   - Digital signatures (MITM prevention)
   - JWT authentication (sender validation)
   - Replay protection (nonces, timestamps, sequences)
   - Key confirmation (mutual verification)

3. **Real Attack Demonstration**
   - Not just theory
   - Actual interception and modification
   - Clear before/after comparison
   - Measurable protection

4. **Industry Standards**
   - Web Crypto API (browser-native)
   - JWT tokens (OAuth 2.0 standard)
   - Well-known algorithms (RSA, ECDH, AES)
   - Best practices throughout

---

## 🚀 Quick Reference

### Files to Review Before Demo:

1. [MITM-ATTACK-DEMONSTRATION.md](MITM-ATTACK-DEMONSTRATION.md) - Complete guide
2. [demo-scripts/vulnerable-demo.md](demo-scripts/vulnerable-demo.md) - Attack scenario
3. [demo-scripts/protected-demo.md](demo-scripts/protected-demo.md) - Defense demo
4. [demo-scripts/spoofing-demo.md](demo-scripts/spoofing-demo.md) - Additional protection

### Key Code Files:

1. [frontend/lib/services/crypto.service.ts](../frontend/lib/services/crypto.service.ts) - Crypto operations
2. [frontend/lib/services/key-exchange.service.ts](../frontend/lib/services/key-exchange.service.ts) - Key exchange logic
3. [backend/src/messages/messages.controller.ts](../backend/src/messages/messages.controller.ts) - Backend validation
4. [backend/src/key-exchange/key-exchange.service.ts](../backend/src/key-exchange/key-exchange.service.ts) - Key exchange API

### Commands:

```powershell
# Create test users
cd demo-scripts
node create-test-users.js

# Start backend
cd backend
pnpm run start:dev

# Start frontend
cd frontend
pnpm run dev

# Open in browser
# http://localhost:3001
```

---

## ✅ Final Checklist

### Before Demo:
- [ ] Backend running (localhost:3000)
- [ ] Frontend running (localhost:3001)
- [ ] Alice account ready
- [ ] Bob account ready
- [ ] Mallory account ready
- [ ] DevTools open in both browsers
- [ ] Postman/Insomnia ready
- [ ] Documentation open
- [ ] Screenshots folder ready

### During Demo:
- [ ] Explain MITM concept clearly
- [ ] Show vulnerable system (conceptual)
- [ ] Show protected system (actual)
- [ ] Capture all screenshots
- [ ] Answer questions confidently
- [ ] Relate to real-world examples

### After Demo:
- [ ] Save all screenshots
- [ ] Save console logs
- [ ] Save network traffic
- [ ] Save database queries
- [ ] Document any issues
- [ ] Write up report section

---

## 🎉 Conclusion

### Your System Successfully:

✅ **Prevents MITM attacks** through digital signatures
✅ **Authenticates users** through JWT tokens
✅ **Protects message integrity** through AES-GCM auth tags
✅ **Prevents replay attacks** through nonces and timestamps
✅ **Ensures confidentiality** through end-to-end encryption
✅ **Provides auditability** through logging
✅ **Follows best practices** throughout implementation

### You Are Ready to Demonstrate:

1. **Attack scenario** (what goes wrong without protection)
2. **Defense mechanism** (how signatures prevent it)
3. **Additional security** (JWT authentication, replay protection)
4. **Complete security architecture** (defense in depth)

**Good luck with your presentation!** 🎓🔒

---

*For questions or clarifications, review the detailed demo scripts in the [demo-scripts](demo-scripts/) directory.*
