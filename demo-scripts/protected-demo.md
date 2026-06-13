# Protected System Demo - Signature Prevention of MITM

## Objective
Demonstrate how digital signatures PREVENT the MITM attack that succeeded in the vulnerable demo.

## Prerequisites
- Backend and frontend running
- Alice, Bob accounts ready with proper RSA keys
- Understanding of vulnerable-demo.md attack

---

## Part 1: Understanding the Protection

### How Digital Signatures Prevent MITM:

```
Alice                         Server                         Bob
  |                             |                             |
  |--ECDH Key A + Sign(A)------>|                             |
  |   (signed with Alice's      |                             |
  |    RSA private key)         |                             |
  |                             |<---Request Key Exchange-----|
  |                             |                             |
  |                             |--ECDH Key A + Sign(A)------>|
  |                             |                             | [Bob verifies signature
  |                             |                             |  using Alice's RSA public key]
  |                             |                             |
  |                             |<--ECDH Key B + Sign(B)------|
  |                             |   (signed with Bob's        |
  |                             |    RSA private key)         |
  |<--ECDH Key B + Sign(B)------|                             |
 [Alice verifies signature      |                             |
  using Bob's RSA public key]   |                             |
  |                             |                             |
```

**Key Protection Mechanisms:**
1. Each user signs their ECDH public key with their RSA private key
2. Receiver verifies signature using sender's RSA public key (from server)
3. If signature doesn't match, key exchange is REJECTED
4. Attacker cannot forge signatures without RSA private keys

---

## Part 2: Normal Protected Key Exchange

### Step 1: Alice Initiates Key Exchange (WITH Signatures)

**In Alice's browser:**
1. Open http://localhost:3001
2. Login as `alice` / `alice123`
3. Open DevTools (F12) → Console and Network tabs
4. Navigate to Dashboard → Select Bob

**Watch the console output:**
```
Key Exchange: Initiating with Bob...
Generating ECDH key pair...
Signing key exchange message...
Sending key exchange request...
✅ Key exchange initiated successfully
```

**Check Network tab:**
1. Find `POST /key-exchange/initiate`
2. Click on it → Payload tab
3. You should see:
```json
{
  "responderId": "675e4f2a...",
  "initiatorPublicKey": "Aqf8s3d...",  // Alice's ECDH public key
  "initiatorSignature": "P1x9mKL..."    // ← RSA signature!
}
```

**📸 Screenshot 1:** Network request showing BOTH public key AND signature

**Verify signature creation in console:**
```javascript
// This happens automatically in your code
// From key-exchange.service.ts

console.log('Signature created for message:', {
  ecdhPublicKey: 'Aqf8s3d...',
  initiatorId: '675e4f2a...',
  responderId: '675e4f3b...'
});
```

**📸 Screenshot 2:** Console log showing signature creation

### Step 2: Bob Responds (WITH Signature Verification)

**In Bob's browser:**
1. Dashboard should show key exchange notification
2. Open Console tab

**Watch for signature verification:**
```javascript
// Your code automatically does this:
// From key-exchange.service.ts

console.log('Verifying signature:', {
  publicKey: 'Aqf8s3d...',    // Alice's ECDH public key
  signature: 'P1x9mKL...',     // Alice's signature
  rsaPublicKey: '-----BEGIN PUBLIC KEY-----...' // Alice's RSA public key from server
});

// Verification happens...
console.log('✅ Signature verified successfully!');
```

**If verification succeeds:**
- Bob's client proceeds with key exchange
- Generates Bob's ECDH key pair
- Signs Bob's public key with Bob's RSA private key
- Sends response to server

**Check Network tab for Bob's response:**
```json
{
  "responderPublicKey": "Ax3k9f...",   // Bob's ECDH public key
  "responderSignature": "Q8n2vP..."    // ← Bob's RSA signature!
}
```

**📸 Screenshot 3:** Console showing successful signature verification
**📸 Screenshot 4:** Network request showing Bob's signed response

### Step 3: Alice Verifies Bob's Signature

**Back in Alice's browser console:**
```
Received responder's key exchange data...
Verifying responder's signature...
✅ Signature verified successfully!
Deriving shared secret...
Generating session key...
✅ Key exchange completed successfully!
```

**📸 Screenshot 5:** Alice's console showing Bob's signature verification

---

## Part 3: Attempt MITM Attack (WILL FAIL!)

### Attack Scenario: Mallory Replaces Public Key

**Step 1: Capture Alice's key exchange request**

In Postman or browser console, prepare the attack:
```javascript
// Get Alice's real request
const realRequest = {
  responderId: "bob_id_here",
  initiatorPublicKey: "Alice_real_key",
  initiatorSignature: "Alice_real_signature"
};

// Generate Mallory's ECDH key
async function generateMalloryKey() {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveKey', 'deriveBits']
  );
  
  const publicKeyRaw = await crypto.subtle.exportKey('raw', keyPair.publicKey);
  const publicKeyBase64 = btoa(String.fromCharCode(...new Uint8Array(publicKeyRaw)));
  
  return publicKeyBase64;
}

const malloryKey = await generateMalloryKey();
console.log('Mallory\'s ECDH Public Key:', malloryKey);
```

**Step 2: Create malicious request**

```javascript
// ATTACK: Replace Alice's public key with Mallory's
const maliciousRequest = {
  responderId: realRequest.responderId,
  initiatorPublicKey: malloryKey,  // ← REPLACED with Mallory's key!
  initiatorSignature: realRequest.initiatorSignature  // ← But signature is for Alice's key!
};

console.log('🔴 Attack payload:', maliciousRequest);
```

**📸 Screenshot 6:** Console showing the malicious payload with mismatched key/signature

**Step 3: Send malicious request**

```javascript
const aliceToken = 'Alice_JWT_token_here';

fetch('http://localhost:3000/key-exchange/initiate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${aliceToken}`
  },
  body: JSON.stringify(maliciousRequest)
})
.then(r => r.json())
.then(data => console.log('Server response:', data));
```

**Server accepts it** (server doesn't verify signatures, only stores them)
```json
{
  "id": "675f...",
  "status": "pending",
  "initiatorPublicKey": "Mallory_key",  // ← Tampered!
  "initiatorSignature": "Alice_signature" // ← Original signature
}
```

**📸 Screenshot 7:** Server response showing tampered data was stored

**Step 4: Bob's client receives and REJECTS it**

**In Bob's browser console:**
```javascript
// Bob's client fetches pending key exchanges
console.log('Fetching pending key exchanges...');

// Receives the tampered key exchange
console.log('Verifying initiator signature...');

// Verification process:
// 1. Get Alice's RSA public key from server
// 2. Verify signature against the ECDH public key
// 3. Signature was for Alice's key, but key is now Mallory's
// 4. MISMATCH!

console.error('❌ Signature verification FAILED!');
console.error('The public key does not match the signature.');
console.error('Possible MITM attack detected!');

// Key exchange is rejected
alert('Key exchange failed: Invalid signature. Possible security threat!');
```

**📸 Screenshot 8:** Bob's console showing signature verification FAILURE
**📸 Screenshot 9:** Error alert shown to Bob

---

## Part 4: Why the Attack Failed

### Cryptographic Explanation:

**What Alice signed:**
```javascript
// Message that was signed (in Alice's browser)
const messageAlice = JSON.stringify({
  ecdhPublicKey: "Alice_ECDH_public_key",
  initiatorId: "alice_id",
  responderId: "bob_id"
});

// Signature created with Alice's RSA private key
const signature = await crypto.subtle.sign(
  { name: 'RSASSA-PKCS1-v1_5' },
  aliceRSAPrivateKey,
  new TextEncoder().encode(messageAlice)
);
```

**What Bob received (after MITM):**
```javascript
// Message Bob tries to verify
const messageBob = JSON.stringify({
  ecdhPublicKey: "Mallory_ECDH_public_key",  // ← DIFFERENT!
  initiatorId: "alice_id",
  responderId: "bob_id"
});

// Verification with Alice's RSA public key
const isValid = await crypto.subtle.verify(
  { name: 'RSASSA-PKCS1-v1_5' },
  aliceRSAPublicKey,
  signature,
  new TextEncoder().encode(messageBob)
);

// Result: FALSE ❌
// The signature is for Alice's key, not Mallory's key!
```

**Key Point:** 
The signature cryptographically binds Alice's identity to her ECDH public key. Changing the public key breaks the signature!

**📸 Screenshot 10:** Code snippet showing signature verification logic

---

## Part 5: Additional Protection Tests

### Test 1: Completely Fake Signature

Try sending a random signature:
```javascript
const fakeRequest = {
  responderId: "bob_id",
  initiatorPublicKey: "any_key",
  initiatorSignature: "completely_fake_random_string"
};

// Bob's verification will fail immediately
// Signature doesn't decode properly
```

**Result:** Fails verification ❌

### Test 2: Using Wrong User's Signature

Try using Mallory's signature:
```javascript
// Mallory signs her own key
const mallorySignature = await crypto.subtle.sign(
  { name: 'RSASSA-PKCS1-v1_5' },
  malloryRSAPrivateKey,
  new TextEncoder().encode(JSON.stringify({
    ecdhPublicKey: malloryECDHKey,
    initiatorId: "alice_id",
    responderId: "bob_id"
  }))
);

const attackRequest = {
  responderId: "bob_id",
  initiatorPublicKey: malloryECDHKey,
  initiatorSignature: mallorySignature  // ← Valid signature, but from wrong person
};

// Bob verifies using Alice's public key
// Signature is valid but from wrong key
```

**Result:** Fails verification ❌ (wrong RSA public key)

### Test 3: Replay Attack

Try replaying an old valid key exchange:
```javascript
// Use a legitimate old request
const oldValidRequest = {
  responderId: "bob_id",
  initiatorPublicKey: "Alice_old_key",
  initiatorSignature: "Alice_old_valid_signature"
};

// This would pass signature verification!
// But your system has other protections:
// - Nonces (checked server-side)
// - Timestamps
// - Unique key exchange IDs
```

**Result:** Passes signature check ✓, but fails nonce/timestamp check ❌

---

## Part 6: Evidence Collection

### Screenshots Checklist:

- [x] **Screenshot 1:** Network request showing public key + signature
- [x] **Screenshot 2:** Console showing signature creation
- [x] **Screenshot 3:** Console showing successful signature verification
- [x] **Screenshot 4:** Bob's signed response in network tab
- [x] **Screenshot 5:** Alice verifying Bob's signature
- [x] **Screenshot 6:** Malicious payload with mismatched key/signature
- [x] **Screenshot 7:** Server storing tampered data
- [x] **Screenshot 8:** Bob's console showing verification FAILURE
- [x] **Screenshot 9:** Error alert for security threat
- [x] **Screenshot 10:** Code showing verification logic

### Code Snippets to Highlight:

**1. Signature Creation (crypto.service.ts):**
```typescript
export async function signWithRSA(
  privateKey: CryptoKey,
  data: string | ArrayBuffer
): Promise<string> {
  const dataBuffer = typeof data === 'string'
    ? new TextEncoder().encode(data)
    : data;

  const signature = await crypto.subtle.sign(
    { name: 'RSASSA-PKCS1-v1_5' },
    privateKey,
    dataBuffer
  );

  return arrayBufferToBase64(signature);
}
```

**2. Signature Verification (crypto.service.ts):**
```typescript
export async function verifyRSASignature(
  publicKey: CryptoKey,
  signature: string,
  data: string | ArrayBuffer
): Promise<boolean> {
  const dataBuffer = typeof data === 'string'
    ? new TextEncoder().encode(data)
    : data;

  const signatureBuffer = base64ToArrayBuffer(signature);

  const isValid = await crypto.subtle.verify(
    { name: 'RSASSA-PKCS1-v1_5' },
    publicKey,
    signatureBuffer,
    dataBuffer
  );

  return isValid;
}
```

**3. Key Exchange with Verification (key-exchange.service.ts):**
```typescript
// Verify initiator's signature
const isValidSignature = await verifyRSASignature(
  initiatorRSAPublicKey,
  keyExchange.initiatorSignature,
  message
);

if (!isValidSignature) {
  throw new Error('Signature verification failed. Possible MITM attack!');
}
```

### Database Evidence:

```javascript
// Show stored key exchange with signatures
db.keyexchanges.findOne({ _id: ObjectId("...") })

/* Output:
{
  _id: ObjectId("675f..."),
  initiatorId: ObjectId("alice_id"),
  responderId: ObjectId("bob_id"),
  initiatorPublicKey: "...",
  initiatorSignature: "...",  ← Stored
  responderPublicKey: "...",
  responderSignature: "...",  ← Stored
  status: "completed",
  createdAt: ISODate("..."),
  expiresAt: ISODate("...")
}
*/
```

---

## Part 7: Comparison Table

| Aspect | WITHOUT Signatures | WITH Signatures |
|--------|-------------------|-----------------|
| **Public Key Authenticity** | ❌ No verification | ✅ Cryptographically verified |
| **MITM Attack** | ✅ Succeeds | ❌ Detected and blocked |
| **Key Replacement** | ✅ Possible | ❌ Breaks signature |
| **Attacker Needs** | Network access only | RSA private key (impossible!) |
| **Detection** | ❌ Invisible to users | ✅ Signature check fails |
| **Security Property** | Confidentiality only | Confidentiality + Authenticity |

---

## Part 8: Explain to Teacher

### Key Points to Present:

**1. The Protection Mechanism:**
- "We implemented RSA digital signatures (RSASSA-PKCS1-v1_5)"
- "Each user signs their ECDH public key with their RSA private key"
- "The signature cryptographically binds identity to public key"
- "Only the user with the private key can create valid signatures"

**2. Why MITM Fails:**
- "When attacker replaces the public key..."
- "The signature no longer matches the new key"
- "Verification fails because: Sign(Alice_Key) ≠ Verify(Mallory_Key)"
- "Attack is detected immediately"

**3. Real-World Security:**
- "This is how TLS/SSL certificates work"
- "Same principle as code signing"
- "Industry-standard approach"
- "Prevents nation-state level attacks"

**4. Additional Layers:**
- "We also have replay protection (nonces, timestamps)"
- "JWT authentication prevents sender spoofing"
- "Key confirmation ensures both parties have same session key"
- "Defense in depth strategy"

### Demo Script:

1. **Show normal key exchange** (2 min)
   - Alice → Bob
   - Point out signatures in network traffic
   - Point out verification in console

2. **Attempt MITM attack** (3 min)
   - Intercept request
   - Replace public key
   - Show server accepts it

3. **Show protection working** (2 min)
   - Bob's client rejects it
   - Signature verification fails
   - Error message displayed

4. **Explain cryptography** (3 min)
   - Show code
   - Explain RSA signing
   - Explain why it's secure

5. **Q&A** (5 min)

---

## Next Steps

After this demo, proceed to:
- **spoofing-demo.md** - Show backend sender authentication
- **evidence/** - Compile all screenshots and logs
- **Report** - Write up the complete MITM analysis

## Summary

✅ **You have successfully demonstrated:**
1. How digital signatures prevent MITM attacks
2. How your system implements signature verification
3. How attacks are detected and blocked
4. The cryptographic principles behind the protection

This fulfills the project requirement: "Show how digital signatures prevent MITM in your final system" 🎓🔒
