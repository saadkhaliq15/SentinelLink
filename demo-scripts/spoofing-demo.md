# Sender Spoofing Prevention Demo

## Objective
Demonstrate that even with access to encryption keys, attackers cannot impersonate other users due to JWT authentication.

## Scenario
Mallory (attacker) has successfully performed key exchange with Bob. She now attempts to send a message to Bob claiming to be Alice.

---

## Part 1: Understanding the Threat

### What is Sender Spoofing?

**Scenario:**
- Mallory has a valid session key with Bob
- Mallory wants to send a message to Bob
- Mallory crafts the message to appear as if it came from Alice
- Goal: Make Bob think Alice sent the message

**Why this matters:**
- Social engineering attacks
- Impersonation
- Fraud
- Reputation damage

---

## Part 2: How Your System Prevents It

### Backend Sender Validation

**Code: `backend/src/messages/messages.controller.ts`**
```typescript
@Post()
async createMessage(
  @Request() req: any,
  @Body() createMessageDto: CreateMessageDto,
) {
  // ✅ CRITICAL: Sender ID comes from JWT token, NOT from request body!
  const senderId = req.user.userId;  // ← From authenticated JWT
  
  const message = await this.messagesService.create(
    senderId,  // ← Backend enforces this
    createMessageDto.receiverId,
    createMessageDto.ciphertext,
    createMessageDto.iv,
    createMessageDto.authTag,
    createMessageDto.nonce,
    createMessageDto.timestamp,
    createMessageDto.sequenceNumber,
  );
  
  return {
    id: message._id.toString(),
    senderId: message.senderId.toString(),  // ← True sender
    // ...
  };
}
```

**Key Protection:**
- JWT token identifies the authenticated user
- Backend extracts `userId` from token
- **Backend ignores any sender ID from request payload**
- Message is saved with the actual authenticated user as sender

---

## Part 3: Demonstration

### Setup

**Prerequisites:**
- Alice, Bob, and Mallory accounts
- Mallory has valid JWT token
- Mallory has session key with Bob (from previous key exchange)

### Step 1: Mallory's Valid Message

**In Mallory's browser console:**
```javascript
// 1. Get Mallory's auth info
const malloryAuth = JSON.parse(localStorage.getItem('auth') || '{}');
console.log('Mallory User ID:', malloryAuth.userId);
console.log('Mallory Token:', malloryAuth.token.substring(0, 20) + '...');

// 2. Send a legitimate message to Bob
const bobId = 'bob_id_here';
const message = 'Hi Bob, this is Mallory';

// This works normally
// (using your existing sendEncryptedMessage function)
```

**Check Network tab:**
```http
POST http://localhost:3000/messages
Authorization: Bearer eyJhbGc...  ← Mallory's JWT token
Content-Type: application/json

{
  "receiverId": "675e4f3b...",
  "ciphertext": "AqX9...",
  "iv": "x3k2...",
  "authTag": "m9n1...",
  "nonce": "unique-nonce-1",
  "timestamp": "2025-12-15T...",
  "sequenceNumber": 1234567890
}
```

**Notice:** No `senderId` in the request body!

**Backend response:**
```json
{
  "id": "675f...",
  "senderId": "675e4f1a...",  ← Mallory's ID (from JWT)
  "receiverId": "675e4f3b...",
  "timestamp": "2025-12-15T...",
  "sequenceNumber": 1234567890,
  "createdAt": "2025-12-15T..."
}
```

**📸 Screenshot 1:** Normal message send with correct sender

---

### Step 2: Attempt to Spoof Alice

**Attack Attempt 1: Include fake senderId in payload**

```javascript
// Mallory attempts to fake being Alice
const aliceId = 'alice_id_here';  // Alice's real user ID

// Try to include senderId in the request body
const spoofedPayload = {
  senderId: aliceId,  // ← Attempting to fake sender!
  receiverId: bobId,
  ciphertext: "encrypted_content",
  iv: "iv_here",
  authTag: "tag_here",
  nonce: "unique-nonce-2",
  timestamp: new Date().toISOString(),
  sequenceNumber: Date.now()
};

// Send with Mallory's token
fetch('http://localhost:3000/messages', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${malloryAuth.token}`  // ← Mallory's token!
  },
  body: JSON.stringify(spoofedPayload)
})
.then(r => r.json())
.then(data => {
  console.log('Response:', data);
  console.log('Actual sender:', data.senderId);
  console.log('Attempted sender:', aliceId);
  console.log('Match?', data.senderId === aliceId ? '✅ ATTACK SUCCEEDED' : '❌ ATTACK FAILED');
});
```

**Result:**
```json
{
  "id": "675f...",
  "senderId": "675e4f1a...",  ← Still Mallory's ID! (from JWT)
  "receiverId": "675e4f3b...",
  "timestamp": "2025-12-15T...",
  "sequenceNumber": 1234567891,
  "createdAt": "2025-12-15T..."
}
```

**Console output:**
```
Response: { id: '675f...', senderId: '675e4f1a...', ... }
Actual sender: 675e4f1a... (Mallory)
Attempted sender: 675e4f2a... (Alice)
Match? ❌ ATTACK FAILED
```

**📸 Screenshot 2:** Console showing attack failed
**📸 Screenshot 3:** Response showing real sender (Mallory)

---

**Attack Attempt 2: Use Alice's JWT token**

```javascript
// Mallory somehow obtained Alice's JWT token (hypothetical)
const aliceToken = 'Alice_JWT_token';  // In reality, Mallory can't get this!

// Send message with Alice's token
fetch('http://localhost:3000/messages', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${aliceToken}`  // ← Alice's token
  },
  body: JSON.stringify({
    receiverId: bobId,
    ciphertext: "...",
    iv: "...",
    authTag: "...",
    nonce: "unique-nonce-3",
    timestamp: new Date().toISOString(),
    sequenceNumber: Date.now()
  })
})
.then(r => r.json())
.then(data => {
  console.log('With Alice\'s token:', data);
  console.log('Sender:', data.senderId);  // ← Would be Alice's ID
});
```

**Result:**
```json
{
  "id": "675f...",
  "senderId": "675e4f2a...",  ← Alice's ID (from Alice's JWT)
  "receiverId": "675e4f3b...",
  ...
}
```

**This would succeed, BUT:**
- Mallory doesn't have Alice's JWT token
- JWT tokens are:
  - Signed by server with secret key
  - Contain user ID that can't be changed
  - Expired after set time
  - Stored securely in Alice's browser
  - Can't be forged without server secret key

**📸 Screenshot 4:** Explain why token can't be stolen/forged

---

### Step 3: Verify in Database

**MongoDB query:**
```javascript
// Check the message in database
db.messages.findOne({ _id: ObjectId("675f...") })
```

**Result:**
```javascript
{
  _id: ObjectId("675f..."),
  senderId: ObjectId("675e4f1a..."),  // ← Mallory's ID (the real sender)
  receiverId: ObjectId("675e4f3b..."),  // Bob's ID
  ciphertext: "...",
  iv: "...",
  authTag: "...",
  nonce: "unique-nonce-2",
  timestamp: ISODate("2025-12-15T..."),
  sequenceNumber: 1234567891,
  createdAt: ISODate("2025-12-15T..."),
  updatedAt: ISODate("2025-12-15T...")
}
```

**Key observation:** 
`senderId` is always set to the authenticated user from JWT, not from request payload.

**📸 Screenshot 5:** Database record showing correct sender

---

### Step 4: Frontend Display

**In Bob's browser:**
1. View the conversation with Mallory
2. The message shows as coming from Mallory (correct)

**Message rendering (from MessageList.tsx):**
```tsx
<Card className={`max-w-[80%] p-3 ${
  isOwnMessage ? 'bg-primary' : 'bg-muted'
}`}>
  <p className="text-sm">{msg.plaintext}</p>
  <span className="text-xs opacity-70">
    {format(new Date(msg.timestamp), 'HH:mm')}
  </span>
</Card>
```

**The senderId from the message is used to:**
- Determine message alignment (left/right)
- Show sender's username
- Apply styling

**Since senderId is Mallory's ID (from backend), Bob sees it as from Mallory, not Alice.**

**📸 Screenshot 6:** Frontend showing message from Mallory (correct)

---

## Part 4: JWT Token Security

### How JWT Prevents Spoofing

**1. Token Structure:**
```
Header.Payload.Signature
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.  ← Algorithm + Type
eyJzdWIiOiI2NzVlNGYxYSIsInVzZXJuYW1lIjoibWFsbG9yeSIsImlhdCI6MTczNDE4ODgwMCwiZXhwIjoxNzM0Mjc1MjAwfQ.  ← Payload (user data)
SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c  ← Signature (HMAC SHA256)
```

**2. Payload Decoding:**
```javascript
// Decode the payload (this is NOT secret, just encoded)
const payloadBase64 = 'eyJzdWIiOiI2NzVlNGYxYSIsInVzZXJuYW1lIjoibWFsbG9yeSIsImlhdCI6MTczNDE4ODgwMCwiZXhwIjoxNzM0Mjc1MjAwfQ';
const payload = JSON.parse(atob(payloadBase64));

console.log(payload);
/*
{
  "sub": "675e4f1a...",  ← User ID
  "username": "mallory",
  "iat": 1734188800,      ← Issued at
  "exp": 1734275200       ← Expires at
}
*/
```

**3. Why Mallory Can't Forge It:**

**Attack attempt: Modify payload**
```javascript
// Mallory decodes her token
const header = { alg: 'HS256', typ: 'JWT' };
const payload = {
  sub: 'alice_id',  // ← Changed to Alice!
  username: 'alice',
  iat: Math.floor(Date.now() / 1000),
  exp: Math.floor(Date.now() / 1000) + 86400
};

// Encode parts
const headerBase64 = btoa(JSON.stringify(header));
const payloadBase64 = btoa(JSON.stringify(payload));

// Try to create signature (without server secret!)
const fakeSignature = 'random_string';  // ← Can't create valid signature!

const forgedToken = `${headerBase64}.${payloadBase64}.${fakeSignature}`;

// Try to use forged token
fetch('http://localhost:3000/messages', {
  headers: {
    'Authorization': `Bearer ${forgedToken}`
  },
  // ...
});
```

**Backend verification (from JwtAuthGuard):**
```typescript
// Backend validates the token
const decoded = jwt.verify(token, process.env.JWT_SECRET);
// ❌ FAILS! Signature doesn't match
// Mallory doesn't know JWT_SECRET, can't create valid signature
```

**Result:** Request rejected with 401 Unauthorized

**📸 Screenshot 7:** Failed request with forged token

---

## Part 5: Defense Layers

### Multiple Protection Mechanisms

| Layer | Protection | Prevents |
|-------|-----------|----------|
| **1. JWT Authentication** | Server-signed tokens | Token forgery |
| **2. Backend Validation** | Sender from token, not payload | Payload manipulation |
| **3. HTTPS (production)** | Transport encryption | Token interception |
| **4. Token Expiration** | Limited lifetime | Long-term token reuse |
| **5. Refresh Tokens (optional)** | Separate refresh flow | Access token theft |

**Current implementation has layers 1, 2, and 4.**

---

## Part 6: Evidence Summary

### What We Proved:

✅ **Backend enforces sender identity from JWT**
- Code review: `senderId = req.user.userId`
- Not taken from request payload

✅ **Attacker cannot fake senderId in payload**
- Demonstrated with modified payload
- Backend ignores it

✅ **Attacker cannot forge JWT tokens**
- Requires server secret key
- Signature verification would fail

✅ **Database stores correct sender**
- MongoDB records show authenticated user
- No tampering possible

✅ **Frontend displays correct sender**
- UI shows actual sender from database
- No spoofing visible to receiver

---

## Part 7: Comparison with Email (No Protection)

### Why Email is Vulnerable to Spoofing:

**Email (SMTP):**
```
From: alice@example.com  ← Anyone can write this!
To: bob@example.com
Subject: Transfer Money

Hi Bob, please send money to account XYZ.
- Alice
```

**Problem:** No authentication of sender in basic SMTP

**Your System:**
```
POST /messages
Authorization: Bearer <JWT>  ← Cryptographically signed, can't be forged

Backend extracts sender from JWT ← Trusted source
Message saved with authenticated sender ← Can't be tampered
```

**Solution:** Cryptographic authentication at every step

**📸 Screenshot 8:** Comparison diagram

---

## Part 8: Explain to Teacher

### Key Points:

**1. The Threat:**
- "Even with encryption keys, attackers might try to impersonate others"
- "This is critical for trust and authenticity"
- "Common attack in email systems (email spoofing)"

**2. The Protection:**
- "We use JWT tokens for authentication"
- "JWT tokens are cryptographically signed by server"
- "Backend validates token and extracts user ID"
- "Sender ID is enforced by backend, not trusted from client"

**3. Why It's Secure:**
- "Attacker can't forge JWT without server secret key"
- "Attacker can't modify JWT payload without breaking signature"
- "Backend always trusts the JWT, never the request payload"
- "Defense in depth: multiple layers of validation"

**4. Real-World Application:**
- "Same principle as OAuth 2.0"
- "Used by Google, Facebook, Twitter for APIs"
- "Industry standard for API authentication"

### Demo Script:

1. **Show normal message** (1 min)
   - Mallory sends message to Bob
   - Shows as from Mallory (correct)

2. **Attempt spoofing** (2 min)
   - Try to include fake senderId
   - Show backend ignores it

3. **Verify in database** (1 min)
   - Show correct sender stored

4. **Explain JWT** (3 min)
   - Show token structure
   - Explain why can't forge
   - Show signature verification

5. **Q&A** (3 min)

---

## Summary

✅ **You have successfully demonstrated:**
1. Backend sender authentication using JWT
2. Prevention of sender spoofing attacks
3. JWT token security mechanisms
4. Defense-in-depth security architecture

This complements your MITM attack prevention and provides complete end-to-end security! 🎓🔒

---

## Final Checklist for Teacher Demo

### Complete Attack/Defense Demonstration:

- [x] **MITM Attack** (vulnerable-demo.md)
  - Show attack succeeding without signatures
  - Explain the vulnerability

- [x] **MITM Prevention** (protected-demo.md)
  - Show digital signatures preventing attack
  - Demonstrate signature verification

- [x] **Sender Spoofing Prevention** (this document)
  - Show JWT authentication
  - Demonstrate backend validation

### Evidence Collected:
- [x] Screenshots of all attack attempts
- [x] Screenshots of all defenses working
- [x] Code snippets highlighted
- [x] Database records documented
- [x] Console logs captured

### Ready for Presentation! 🎉
