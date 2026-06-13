# MITM Attack Demonstration Guide

## Overview
This guide demonstrates how a Man-in-the-Middle (MITM) attack can intercept and manipulate the key exchange protocol, and how digital signatures prevent it.

## Current Security Implementation

### ✅ What Your System Has Implemented:
1. **ECDH Key Exchange**: Elliptic Curve Diffie-Hellman for establishing shared secrets
2. **RSA Digital Signatures**: RSASSA-PKCS1-v1_5 for authenticating key exchange messages
3. **Signature Verification**: Both parties verify signatures before accepting public keys
4. **Session Key Derivation**: HKDF-based key derivation from shared secret
5. **Key Confirmation**: Final confirmation step to verify successful key establishment

### 🔒 Protection Mechanisms:
- **Initiator signs their ECDH public key** with their RSA private key
- **Responder signs their ECDH public key** with their RSA private key
- **Both parties verify signatures** using the other party's RSA public key from the server
- If signature verification fails, the key exchange is rejected

---

## MITM Attack Demonstration Plan

### Scenario Setup
You'll demonstrate **TWO versions** of the key exchange:

#### Version 1: WITHOUT Digital Signatures (Vulnerable)
- Show how an attacker can intercept and replace public keys
- Demonstrate that the attacker can read messages

#### Version 2: WITH Digital Signatures (Protected)
- Show how signature verification detects tampering
- Demonstrate that the attacker cannot forge signatures

---

## Step-by-Step Demonstration

### Phase 1: Setup Test Environment

#### 1. Create Three Test Users
Create three users in your system:
- **Alice** (User A) - Sender
- **Bob** (User B) - Receiver  
- **Mallory** (Attacker) - MITM Attacker

```powershell
# Run from backend directory
cd backend

# Create test users
# User: alice, Password: alice123
# User: bob, Password: bob123
# User: mallory, Password: mallory123
```

#### 2. Prepare Browser Developer Tools
- Open your frontend in **two different browsers or browser profiles**:
  - Browser 1: Alice's session
  - Browser 2: Bob's session
- Open Developer Console (F12) in both browsers
- Keep Network tab open to monitor API calls

---

### Phase 2: Demonstrate VULNERABLE Key Exchange (Without Signatures)

#### Step 1: Create a Modified Frontend (Vulnerable Version)

You need to create a **test mode** that bypasses signature verification:

**File: `frontend/lib/services/key-exchange.service.ts`**

Add a test function that skips signature checks:

```typescript
/**
 * VULNERABLE VERSION - FOR DEMONSTRATION ONLY
 * Initiates key exchange WITHOUT signature verification
 * This simulates a system without digital signatures
 */
export async function initiateKeyExchangeVulnerable(
  responderId: string,
  initiatorId: string,
  token: string
): Promise<KeyExchangeResult> {
  try {
    // Generate ECDH key pair (no signing)
    const ecdhKeyPair = await generateECDHKeyPair();
    const ecdhPublicKey = await exportECDHPublicKey(ecdhKeyPair.publicKey);

    // Send WITHOUT signature (empty string or fake signature)
    const keyExchange = await initiateKeyExchange(
      {
        responderId,
        initiatorPublicKey: ecdhPublicKey,
        initiatorSignature: 'NO_SIGNATURE_FOR_DEMO', // Fake/empty signature
      },
      token
    );

    // Store ECDH private key
    await storeECDHPrivateKey(initiatorId, responderId, ecdhKeyPair.privateKey);

    return {
      success: true,
      keyExchangeId: keyExchange.id,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * VULNERABLE VERSION - Accept key exchange WITHOUT verification
 */
export async function respondToKeyExchangeVulnerable(
  keyExchangeId: string,
  responderId: string,
  token: string
): Promise<KeyExchangeResult> {
  // Similar implementation without signature verification
  // ... (implement similar to above)
}
```

#### Step 2: Simulate MITM Attack Using Browser DevTools

**Attack Flow:**
1. Alice initiates key exchange with Bob
2. Attacker (Mallory) intercepts the request
3. Mallory replaces Alice's public key with her own
4. Bob receives Mallory's public key (thinking it's Alice's)
5. Bob responds with his public key
6. Mallory intercepts and replaces Bob's public key
7. Now Mallory can decrypt messages from both Alice and Bob

**How to Intercept (Using Browser DevTools):**

1. **In Alice's browser:**
   - Open DevTools → Network tab
   - Alice clicks "Send Message to Bob"
   - Intercept the `POST /key-exchange/initiate` request
   - Right-click → Copy → Copy as fetch
   - Copy the request payload (contains `initiatorPublicKey`)

2. **Attacker action (manually):**
   - Use Postman/Insomnia or browser console
   - Replace `initiatorPublicKey` with Mallory's public key
   - Send the modified request to the server
   - **Result**: Server now stores Mallory's key as Alice's key

3. **In Bob's browser:**
   - Bob sees key exchange pending
   - Bob responds (sends his public key)
   - Intercept `POST /key-exchange/respond`
   - Replace Bob's public key with Mallory's public key

4. **Message Interception:**
   - Alice sends encrypted message to Bob
   - Mallory intercepts, decrypts with her key (shared with Alice)
   - Mallory can read the message!
   - Mallory re-encrypts with her key (shared with Bob)
   - Bob receives and decrypts, but doesn't know Mallory read it

**Demonstration Evidence:**
- Screenshot the original public key from Alice
- Screenshot the modified request with Mallory's key
- Screenshot Bob receiving a message that shows "From: Alice" but was intercepted
- Show in console that Mallory can decrypt the message

---

### Phase 3: Demonstrate PROTECTED Key Exchange (With Signatures)

#### Step 1: Normal Key Exchange with Signatures

1. **Alice initiates key exchange with Bob (with signatures)**
   - Open Browser 1 (Alice) → Dashboard → Select Bob
   - System automatically initiates key exchange
   - **Check DevTools Network tab:**
     - See `POST /key-exchange/initiate`
     - Payload contains `initiatorPublicKey` AND `initiatorSignature`

2. **Bob responds (with signature verification)**
   - Open Browser 2 (Bob) → Dashboard
   - Bob accepts key exchange
   - **Check DevTools:**
     - See `POST /key-exchange/respond`
     - Payload contains `responderPublicKey` AND `responderSignature`

#### Step 2: Attempt MITM Attack (Should Fail)

**Try to modify the public key:**

1. **Intercept Alice's key exchange request:**
   - Copy the request using DevTools
   - Modify `initiatorPublicKey` to Mallory's key
   - Keep the original `initiatorSignature` (from Alice)
   - Send the modified request

2. **What happens:**
   - Bob's client receives the key exchange
   - Bob's client tries to verify the signature
   - **Signature verification FAILS** because:
     - Signature was created for Alice's public key
     - But the public key is now Mallory's
     - Signature doesn't match!

3. **Result shown to Bob:**
   - Error message: "Signature verification failed"
   - Key exchange is rejected
   - No session key is established
   - Messages cannot be sent

**Demonstration Evidence:**
- Screenshot the modified request with tampered public key
- Screenshot the signature verification failure in console
- Screenshot the error message displayed to user
- Show that no session key was created
- Show that messages cannot be sent

---

### Phase 4: Demonstrate Message Spoofing Prevention

This demonstrates that even if attacker has a valid session key, they cannot impersonate another user.

#### Current Implementation Analysis:
Your system stores:
- `senderId`: ObjectId from MongoDB (comes from authenticated JWT token)
- Messages are **signed by sender's ID from JWT authentication**
- **The backend validates that the JWT token's userId matches the senderId**

#### Attempt to Spoof Sender:

1. **Mallory logs in and gets her JWT token**

2. **Mallory tries to send a message claiming to be Alice:**
   - Mallory crafts a message with `senderId: <Alice's ID>`
   - Mallory sends the request with **her own JWT token**

3. **What happens:**
   - Backend receives the request
   - JWT middleware extracts `userId` from Mallory's token
   - Backend sees: `req.user.userId = <Mallory's ID>`
   - Backend uses `req.user.userId` as the actual sender (ignores the payload)
   - **Result**: Message is stored with Mallory as sender, not Alice

**Code Reference:**
```typescript
// From messages.controller.ts
@Post()
async createMessage(
  @Request() req: any,
  @Body() createMessageDto: CreateMessageDto,
) {
  const senderId = req.user.userId; // ← Taken from JWT, not from request body!
  
  const message = await this.messagesService.create(
    senderId, // ← Backend enforces the actual sender
    createMessageDto.receiverId,
    // ...
  );
}
```

**Demonstration Evidence:**
- Screenshot Mallory's attempt to send message as Alice
- Screenshot the actual message in database showing Mallory as sender
- Show that the frontend displays the correct sender (from `senderId` field)

---

## Complete Demonstration Script for Teacher

### Setup (Before Class/Demo):
1. ✅ Have three user accounts: Alice, Bob, Mallory
2. ✅ Have your application running (frontend + backend)
3. ✅ Have Postman/Insomnia ready for API testing
4. ✅ Have MongoDB Compass open to show database contents
5. ✅ Prepare two browsers/profiles for Alice and Bob

### Demonstration Flow (15-20 minutes):

#### Part 1: Introduction (2 minutes)
- Explain what MITM attack is
- Show the key exchange protocol diagram
- Explain why digital signatures are needed

#### Part 2: Vulnerable System Demo (5 minutes)
1. Show key exchange without signatures
2. Use DevTools to intercept and modify public key
3. Show that attacker can decrypt messages
4. **Key Point**: "Without signatures, we have no way to verify authenticity"

#### Part 3: Protected System Demo (5 minutes)
1. Show normal key exchange with signatures
2. Attempt to modify public key
3. Show signature verification failure
4. **Key Point**: "Digital signatures prevent public key tampering"

#### Part 4: Sender Spoofing Prevention (3 minutes)
1. Show that backend enforces sender ID from JWT
2. Attempt to send message as different user
3. Show that it fails
4. **Key Point**: "Authentication prevents sender spoofing"

#### Part 5: Evidence Review (5 minutes)
1. Show logs in backend (signature verification failures)
2. Show database contents (correct sender IDs)
3. Show frontend displaying correct information
4. Answer questions

---

## Evidence Collection Checklist

### Screenshots to Capture:

#### For Report:
1. ✅ Architecture diagram showing MITM attack point
2. ✅ Key exchange sequence diagram (normal flow)
3. ✅ Key exchange sequence diagram (MITM attack flow)
4. ✅ DevTools showing intercepted request (without signature)
5. ✅ Modified request with attacker's public key
6. ✅ Successful message decryption by attacker
7. ✅ DevTools showing request with signature
8. ✅ Signature verification failure error
9. ✅ Console logs showing verification process
10. ✅ Backend logs showing security events
11. ✅ Database showing message sender IDs
12. ✅ Frontend message display showing correct sender

### Code Snippets to Highlight:
1. ✅ Signature creation code (crypto.service.ts)
2. ✅ Signature verification code (key-exchange.service.ts)
3. ✅ Backend sender validation code (messages.controller.ts)
4. ✅ JWT authentication guard

---

## Alternative Tools for Professional Demo

### Option 1: Use Burp Suite (Recommended for Report)
- Install Burp Suite Community Edition
- Configure browser to use Burp as proxy
- Intercept and modify requests in real-time
- **More professional** for security demonstration

### Option 2: Use Browser DevTools (Easier)
- Built-in to all browsers
- Easy to demonstrate
- Good for quick testing

### Option 3: Create Custom Attack Script
- Write a Node.js script that:
  - Listens as a proxy
  - Intercepts key exchange requests
  - Automatically replaces public keys
  - Logs all activity
- **Most impressive** but requires more work

---

## Testing Your Current Implementation

### Quick Test: Is Signature Verification Working?

```javascript
// Run in browser console (Bob's session)
// After Alice initiates key exchange

// This should be happening automatically in your code:
// 1. Get key exchange data
// 2. Extract initiatorPublicKey and initiatorSignature
// 3. Get Alice's public key from server
// 4. Verify signature
// 5. If verification fails, reject key exchange

// To test, look for these console logs:
// "Verifying signature:" - shows verification is happening
// "Signature verification failed:" - shows it's working properly
```

### Check Backend Logs:
Your backend should log:
- Key exchange initiated
- Key exchange responded
- Signature verification results (if implemented server-side)

---

## Security Analysis for Report

### Threat: Man-in-the-Middle Attack

#### Attack Vector:
- Attacker intercepts network traffic between Alice and Bob
- Attacker can read, modify, and inject messages
- Attacker replaces public keys during key exchange

#### Vulnerability (Without Signatures):
- ECDH alone only provides secrecy, not authenticity
- Attacker can perform two separate key exchanges
- No way to verify the public key belongs to the claimed user

#### Mitigation (With Signatures):
- Each user signs their ECDH public key with their RSA private key
- Receiver verifies signature using sender's RSA public key
- Public keys are pre-registered and trusted (during registration)
- If signature doesn't match, key exchange is rejected

#### Additional Protections:
1. **JWT Authentication**: Prevents sender spoofing
2. **Key Confirmation**: Ensures both parties have the same session key
3. **Nonce + Timestamp**: Prevents replay attacks
4. **TLS/HTTPS**: Encrypts transport layer (not implemented in local dev)

---

## Implementation Verification

### ✅ Your System Has:
1. **RSA key pair generation** (2048-bit)
2. **ECDH key exchange** (P-256 curve)
3. **Digital signatures** (RSASSA-PKCS1-v1_5 with SHA-256)
4. **Signature verification** in frontend
5. **Session key derivation** (HKDF with SHA-256)
6. **AES-GCM encryption** (256-bit)
7. **JWT authentication** for API requests
8. **Replay protection** (nonce, timestamp, sequence number)

### ⚠️ Missing (Optional Enhancements):
1. **Server-side signature verification** (currently only in frontend)
2. **Certificate pinning** (for production)
3. **Perfect Forward Secrecy** (ECDH provides this, but keys not rotated)
4. **Explicit MITM attack logging** (could add specific log entries)

---

## Conclusion

### What to Tell Your Teacher:

**Without Digital Signatures:**
- "Our ECDH key exchange would be vulnerable to MITM attacks"
- "An attacker could replace public keys and decrypt all messages"
- "We demonstrated this by intercepting requests and modifying keys"

**With Digital Signatures:**
- "We implemented RSA digital signatures to authenticate public keys"
- "Each user signs their ECDH public key with their RSA private key"
- "The receiver verifies the signature before accepting the public key"
- "When we attempted the same attack, signature verification failed"
- "This prevents MITM attacks and ensures authenticity"

**Additional Protection:**
- "Our backend validates sender identity using JWT tokens"
- "This prevents sender spoofing even with valid session keys"
- "All security events are logged for audit purposes"

### Key Takeaway:
**Your system successfully prevents MITM attacks through digital signatures, and you can demonstrate both the vulnerability and the protection mechanism.**

---

## Next Steps

1. ✅ **Review this document** thoroughly
2. ✅ **Test the current implementation** to understand it
3. ✅ **Practice the demonstration** before showing your teacher
4. ✅ **Capture all screenshots** for your report
5. ✅ **Prepare to explain** the cryptographic concepts
6. ✅ **Be ready for questions** about RSA, ECDH, signatures, etc.

Good luck with your demonstration! 🎓🔒
