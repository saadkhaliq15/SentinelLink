# MITM Attack Diagrams for Presentation

## Use these in your slides or draw on whiteboard during demo

---

## Diagram 1: Normal ECDH Key Exchange (Without Signatures - VULNERABLE)

```
┌─────────┐                                                    ┌─────────┐
│  Alice  │                                                    │   Bob   │
└────┬────┘                                                    └────┬────┘
     │                                                              │
     │ 1. Generate ECDH key pair                                   │
     │    Public Key A, Private Key a                              │
     │                                                              │
     │ 2. Send Public Key A ──────────────────────────────────────>│
     │                                                              │
     │                                                              │ 3. Generate ECDH key pair
     │                                                              │    Public Key B, Private Key b
     │                                                              │
     │<──────────────────────────────────────── 4. Send Public Key B
     │                                                              │
     │ 5. Compute shared secret:                                   │ 6. Compute shared secret:
     │    SharedSecret = DH(Private_a, Public_B)                   │    SharedSecret = DH(Private_b, Public_A)
     │                                                              │
     │ 7. Both have the same shared secret!                        │
     │    Derive session key: AES-256 key                          │
     │                                                              │
     
     
🔴 PROBLEM: No authentication! Anyone can send public keys!
```

---

## Diagram 2: MITM Attack on ECDH (Without Signatures)

```
┌─────────┐              ┌──────────┐              ┌─────────┐
│  Alice  │              │ Mallory  │              │   Bob   │
│         │              │ (Attacker)│              │         │
└────┬────┘              └────┬─────┘              └────┬────┘
     │                        │                         │
     │ 1. Generate ECDH       │                         │
     │    Public Key A        │                         │
     │                        │                         │
     │ 2. Send Public Key A   │                         │
     ├───────────────────────>│                         │
     │                        │ 3. Intercept!           │
     │                        │    Store Public Key A   │
     │                        │                         │
     │                        │ 4. Generate ECDH        │
     │                        │    Public Key M1        │
     │                        │                         │
     │                        │ 5. Replace Key A with M1│
     │                        ├────────────────────────>│
     │                        │                         │
     │                        │                         │ 6. Bob thinks M1
     │                        │                         │    is from Alice!
     │                        │                         │
     │                        │                         │ 7. Generate ECDH
     │                        │                         │    Public Key B
     │                        │                         │
     │                        │ 8. Send Public Key B    │
     │                        │<────────────────────────┤
     │                        │                         │
     │                        │ 9. Intercept!           │
     │                        │    Store Public Key B   │
     │                        │                         │
     │                        │ 10. Generate ECDH       │
     │                        │     Public Key M2       │
     │                        │                         │
     │ 11. Replace Key B      │                         │
     │     with M2            │                         │
     │<───────────────────────┤                         │
     │                        │                         │
     │ 12. Alice thinks M2    │                         │
     │     is from Bob!       │                         │
     │                        │                         │
     
Now Mallory has TWO shared secrets:

Alice computes: SharedSecret1 = DH(Private_a, Public_M2)
                ↑ With Mallory, not Bob!

Mallory computes: SharedSecret1 = DH(Private_m2, Public_A)
                  SharedSecret2 = DH(Private_m1, Public_B)
                  ↑ Can decrypt from both sides!

Bob computes: SharedSecret2 = DH(Private_b, Public_M1)
              ↑ With Mallory, not Alice!

🔴 RESULT: Mallory can decrypt, read, modify, and re-encrypt all messages!
```

---

## Diagram 3: Protected Key Exchange (With Digital Signatures)

```
┌─────────┐                                                    ┌─────────┐
│  Alice  │                                                    │   Bob   │
└────┬────┘                                                    └────┬────┘
     │                                                              │
     │ RSA Keys:                                                    │ RSA Keys:
     │ - Public: PubA (registered on server)                       │ - Public: PubB (registered on server)
     │ - Private: PrivA (stored locally)                           │ - Private: PrivB (stored locally)
     │                                                              │
     │ 1. Generate ECDH key pair                                   │
     │    Public Key A, Private Key a                              │
     │                                                              │
     │ 2. Create message:                                          │
     │    msg = {ecdhPublicKey: A, initiatorId, responderId}       │
     │                                                              │
     │ 3. Sign message with RSA private key:                       │
     │    signature = RSA-Sign(msg, PrivA)                         │
     │                                                              │
     │ 4. Send: Public Key A + Signature ────────────────────────>│
     │                                                              │
     │                                                              │ 5. Get Alice's RSA public key
     │                                                              │    from server: PubA
     │                                                              │
     │                                                              │ 6. Verify signature:
     │                                                              │    valid = RSA-Verify(msg, signature, PubA)
     │                                                              │
     │                                                              │ 7. If valid ✅:
     │                                                              │    - Generate ECDH key pair
     │                                                              │    - Sign Bob's public key
     │                                                              │
     │                                                              │ 8. If invalid ❌:
     │                                                              │    - REJECT key exchange
     │                                                              │    - Alert user: "Possible MITM!"
     │                                                              │
     │<──────────────────────────────── 9. Send: Public Key B + Signature
     │                                                              │
     │ 10. Get Bob's RSA public key from server: PubB              │
     │                                                              │
     │ 11. Verify signature:                                       │
     │     valid = RSA-Verify(msg, signature, PubB)                │
     │                                                              │
     │ 12. If valid ✅: Compute shared secret                      │ 13. Compute shared secret
     │                                                              │
     │ 14. Both have verified shared secret!                       │
     │                                                              │

🟢 PROTECTED: Digital signatures provide authentication!
```

---

## Diagram 4: MITM Attack Attempt (With Signatures - BLOCKED)

```
┌─────────┐              ┌──────────┐              ┌─────────┐
│  Alice  │              │ Mallory  │              │   Bob   │
│         │              │(Attacker)│              │         │
└────┬────┘              └────┬─────┘              └────┬────┘
     │                        │                         │
     │ 1. Generate ECDH       │                         │
     │    Public Key A        │                         │
     │                        │                         │
     │ 2. Sign with PrivA:    │                         │
     │    sig = Sign(A, PrivA)│                         │
     │                        │                         │
     │ 3. Send: Key A + sig   │                         │
     ├───────────────────────>│                         │
     │                        │ 4. Intercept!           │
     │                        │                         │
     │                        │ 5. Generate Key M       │
     │                        │                         │
     │                        │ 6. Replace Key A with M │
     │                        │    (Keep original sig)  │
     │                        ├────────────────────────>│
     │                        │                         │
     │                        │                         │ 7. Get Alice's PubA
     │                        │                         │    from server
     │                        │                         │
     │                        │                         │ 8. Verify signature:
     │                        │                         │    
     │                        │                         │ msg_received = {
     │                        │                         │   ecdhPublicKey: M  ← Mallory's!
     │                        │                         │   initiatorId: Alice
     │                        │                         │   responderId: Bob
     │                        │                         │ }
     │                        │                         │
     │                        │                         │ sig was for = {
     │                        │                         │   ecdhPublicKey: A  ← Alice's!
     │                        │                         │   initiatorId: Alice
     │                        │                         │   responderId: Bob
     │                        │                         │ }
     │                        │                         │
     │                        │                         │ 9. Verify(msg_received,
     │                        │                         │           sig, PubA)
     │                        │                         │
     │                        │                         │ 10. ❌ VERIFICATION FAILS!
     │                        │                         │     Messages don't match!
     │                        │                         │
     │                        │ 11. Error Response ────>│ 12. Alert user:
     │                        │                         │     "Invalid signature!"
     │                        │                         │     "Possible MITM attack!"
     │                        │                         │
     │                        │                         │ 13. REJECT key exchange
     │                        │                         │
     
🟢 ATTACK BLOCKED: Signature verification detects tampering!
```

---

## Diagram 5: Why Signature Verification Fails

```
Alice signs:
┌─────────────────────────────────────────┐
│ Message = { Key A, Alice, Bob }         │
│                                         │
│ Signature = RSA-Sign(Message, PrivateA) │
└─────────────────────────────────────────┘
                  │
                  │ Attacker intercepts
                  │ and replaces Key A with Key M
                  ▼
┌─────────────────────────────────────────┐
│ Modified = { Key M, Alice, Bob }        │  ← Different!
│                                         │
│ Same Signature (from Alice)             │  ← Unchanged
└─────────────────────────────────────────┘
                  │
                  │ Bob receives
                  ▼
┌─────────────────────────────────────────┐
│ Bob verifies:                           │
│                                         │
│ RSA-Verify(Modified, Signature, PubA)   │
│                                         │
│ Steps:                                  │
│ 1. Hash Modified message → Hash1        │
│ 2. Decrypt signature with PubA → Hash2  │
│ 3. Compare Hash1 == Hash2?              │
│                                         │
│ Hash1 = Hash({ Key M, Alice, Bob })    │
│ Hash2 = Hash({ Key A, Alice, Bob })    │  ← From signature
│                                         │
│ Hash1 ≠ Hash2 → ❌ VERIFICATION FAILS   │
└─────────────────────────────────────────┘

The signature cryptographically binds:
- Alice's identity (only her PrivA can create the signature)
- The specific ECDH public key (Key A)
- Any modification is immediately detected
```

---

## Diagram 6: Complete Security Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     Your Security System                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Layer 1: Authentication                                        │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  JWT Tokens                                                 │ │
│  │  - Validates user identity                                  │ │
│  │  - Prevents sender spoofing                                 │ │
│  │  - Signed by server secret                                  │ │
│  └────────────────────────────────────────────────────────────┘ │
│                           ↓                                      │
│  Layer 2: Key Exchange Authentication                           │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  RSA Digital Signatures (RSASSA-PKCS1-v1_5, 2048-bit)      │ │
│  │  - Prevents MITM attacks                                    │ │
│  │  - Authenticates ECDH public keys                           │ │
│  │  - Cryptographically binds identity to key                  │ │
│  └────────────────────────────────────────────────────────────┘ │
│                           ↓                                      │
│  Layer 3: Key Exchange                                          │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  ECDH (P-256 Elliptic Curve)                               │ │
│  │  - Establishes shared secret                                │ │
│  │  - Perfect forward secrecy capable                          │ │
│  │  - Efficient key agreement                                  │ │
│  └────────────────────────────────────────────────────────────┘ │
│                           ↓                                      │
│  Layer 4: Session Key Derivation                                │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  HKDF with SHA-256                                          │ │
│  │  - Derives AES-256 key from shared secret                   │ │
│  │  - Ensures key quality                                      │ │
│  └────────────────────────────────────────────────────────────┘ │
│                           ↓                                      │
│  Layer 5: Message Encryption                                    │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  AES-256-GCM                                                │ │
│  │  - Authenticated encryption (confidentiality + integrity)   │ │
│  │  - Fresh IV per message                                     │ │
│  │  - Auth tag prevents tampering                              │ │
│  └────────────────────────────────────────────────────────────┘ │
│                           ↓                                      │
│  Layer 6: Replay Protection                                     │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  Nonces + Timestamps + Sequence Numbers                     │ │
│  │  - Unique nonce per message                                 │ │
│  │  - Timestamp validation                                     │ │
│  │  - Sequence tracking                                        │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                  │
│  Defense in Depth: Multiple layers protect against different    │
│                    attack vectors simultaneously                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Diagram 7: Attack vs Defense Comparison

```
╔══════════════════════════════════════════════════════════════════════╗
║                    WITHOUT Signatures                                ║
╠══════════════════════════════════════════════════════════════════════╣
║                                                                      ║
║  Alice ──Key A──> [ATTACKER] ──Key M──> Bob                         ║
║         (real)    [replaces]   (fake)                                ║
║                                                                      ║
║  Result: ❌ MITM succeeds                                            ║
║          ❌ Attacker can decrypt all messages                        ║
║          ❌ No way to detect attack                                  ║
║                                                                      ║
╚══════════════════════════════════════════════════════════════════════╝

                              VS

╔══════════════════════════════════════════════════════════════════════╗
║                    WITH Signatures                                   ║
╠══════════════════════════════════════════════════════════════════════╣
║                                                                      ║
║  Alice ──Key A + Sig A──> [ATTACKER] ──Key M + Sig A──> Bob         ║
║         (real + valid)    [replaces]   (fake + valid)                ║
║                                         │                            ║
║                                         ├─> Verify(Key M, Sig A)     ║
║                                         │                            ║
║                                         └─> ❌ FAILS!                ║
║                                                                      ║
║  Result: ✅ MITM detected                                            ║
║          ✅ Key exchange rejected                                    ║
║          ✅ User alerted to attack                                   ║
║          ✅ No session key established                               ║
║                                                                      ║
╚══════════════════════════════════════════════════════════════════════╝
```

---

## Diagram 8: Message Flow with Sender Authentication

```
┌──────────────────────────────────────────────────────────────────────┐
│                  Message Sending with JWT Auth                       │
└──────────────────────────────────────────────────────────────────────┘

Frontend (Alice's browser)
    │
    │ 1. User types message
    │
    ├─> 2. Encrypt message with session key
    │      ciphertext, iv, authTag
    │
    ├─> 3. Add metadata (nonce, timestamp, sequence)
    │
    ├─> 4. Prepare API request:
    │      POST /messages
    │      Headers: {
    │        Authorization: Bearer <Alice_JWT_Token>
    │      }
    │      Body: {
    │        receiverId: "bob_id",
    │        ciphertext: "...",
    │        iv: "...",
    │        authTag: "...",
    │        nonce: "unique-123",
    │        timestamp: "2025-12-15T...",
    │        sequenceNumber: 12345
    │        // Note: NO senderId in body!
    │      }
    │
    └─────────────────────────────────────────────────────>
                                                           │
                                                           ▼
                                            ┌──────────────────────────┐
                                            │  Backend (NestJS)        │
                                            ├──────────────────────────┤
                                            │                          │
                                            │ 1. JWT Guard validates   │
                                            │    token signature       │
                                            │                          │
                                            │ 2. Extract user ID:      │
                                            │    userId = jwt.sub      │
                                            │    (Alice's ID)          │
                                            │                          │
                                            │ 3. Controller uses:      │
                                            │    senderId =            │
                                            │      req.user.userId     │
                                            │    ← From JWT, not body! │
                                            │                          │
                                            │ 4. Save to database:     │
                                            │    {                     │
                                            │      senderId: Alice_ID  │
                                            │      receiverId: Bob_ID  │
                                            │      ciphertext: "..."   │
                                            │      ...                 │
                                            │    }                     │
                                            │                          │
                                            └──────────────────────────┘

🔒 SECURITY: Sender identity comes from JWT token (server-validated),
             not from request body (client-controlled)!
```

---

## Diagram 9: Timeline of Events (For Demo)

```
DEMO TIMELINE
═════════════════════════════════════════════════════════════════════

Phase 1: Theory (5 min)
├─ 0:00 │ Introduce MITM attack concept
├─ 0:02 │ Explain ECDH key exchange
└─ 0:05 │ Explain why signatures are needed

Phase 2: Vulnerable Demo (5 min)
├─ 0:05 │ Alice initiates key exchange (no signature)
├─ 0:06 │ Show request in DevTools
├─ 0:07 │ Intercept request with Postman
├─ 0:08 │ Replace Alice's key with Mallory's key
├─ 0:09 │ Bob receives modified key
└─ 0:10 │ Explain: Attack succeeded! 🔴

Phase 3: Protected Demo (7 min)
├─ 0:10 │ Alice initiates key exchange (WITH signature)
├─ 0:11 │ Show signature in Network tab
├─ 0:12 │ Show signature creation in Console
├─ 0:13 │ Attempt same attack (replace key)
├─ 0:14 │ Bob's client verifies signature
├─ 0:15 │ Verification FAILS! ❌
├─ 0:16 │ Error shown to user
└─ 0:17 │ Explain: Attack blocked! 🟢

Phase 4: Additional Security (3 min)
├─ 0:17 │ Show backend JWT validation code
├─ 0:18 │ Attempt sender spoofing
├─ 0:19 │ Show backend enforces real sender
└─ 0:20 │ Verify in database

Phase 5: Q&A (5 min)
└─ 0:20-0:25 │ Answer questions
```

---

## Diagram 10: Key Concepts Summary

```
┌───────────────────────────────────────────────────────────────────┐
│                   Cryptographic Concepts Used                     │
├───────────────────────────────────────────────────────────────────┤
│                                                                   │
│  1. RSA (Rivest-Shamir-Adleman)                                  │
│     ├─ Purpose: Digital signatures                               │
│     ├─ Key size: 2048 bits                                       │
│     ├─ Algorithm: RSASSA-PKCS1-v1_5                              │
│     ├─ Hash: SHA-256                                             │
│     └─ Security: Provides authentication and non-repudiation     │
│                                                                   │
│  2. ECDH (Elliptic Curve Diffie-Hellman)                         │
│     ├─ Purpose: Key exchange                                     │
│     ├─ Curve: P-256 (NIST)                                       │
│     ├─ Output: 256-bit shared secret                             │
│     └─ Security: Provides confidentiality (not authentication!)  │
│                                                                   │
│  3. HKDF (HMAC-based Key Derivation Function)                    │
│     ├─ Purpose: Derive session key from shared secret            │
│     ├─ Hash: SHA-256                                             │
│     ├─ Output: AES-256 key                                       │
│     └─ Security: Ensures key quality and uniqueness              │
│                                                                   │
│  4. AES-GCM (Advanced Encryption Standard - Galois Counter Mode) │
│     ├─ Purpose: Message encryption                               │
│     ├─ Key size: 256 bits                                        │
│     ├─ IV size: 96 bits (12 bytes)                               │
│     ├─ Tag size: 128 bits (16 bytes)                             │
│     └─ Security: Confidentiality + integrity + authentication    │
│                                                                   │
│  5. JWT (JSON Web Token)                                         │
│     ├─ Purpose: User authentication                              │
│     ├─ Algorithm: HS256 (HMAC SHA-256)                           │
│     ├─ Signature: Server secret                                  │
│     └─ Security: Prevents token forgery                          │
│                                                                   │
└───────────────────────────────────────────────────────────────────┘

Hybrid Cryptosystem:
┌────────────┬──────────────────┬───────────────────────────────┐
│ Component  │ Algorithm        │ Purpose                       │
├────────────┼──────────────────┼───────────────────────────────┤
│ Identity   │ RSA-2048         │ Authentication (signatures)   │
│ Key Exch   │ ECDH P-256       │ Shared secret establishment   │
│ Encryption │ AES-256-GCM      │ Message confidentiality       │
│ Auth       │ JWT HS256        │ User authentication           │
└────────────┴──────────────────┴───────────────────────────────┘
```

---

## How to Use These Diagrams

### In PowerPoint/Slides:
1. Create slides with these diagrams
2. Use animations to show step-by-step flow
3. Highlight the attack points in red
4. Highlight the protection in green

### On Whiteboard:
1. Draw simplified versions during explanation
2. Use colors: Red = attack, Green = protection
3. Draw step-by-step as you explain
4. Keep it simple and clear

### In Report:
1. Include all diagrams in appropriate sections
2. Add captions explaining each diagram
3. Reference diagrams in text
4. Use professional formatting

### During Demo:
1. Have diagrams ready to reference
2. Point to specific parts during explanation
3. Use diagrams to answer questions
4. Keep them visible throughout demo

---

## Print These for Demo Day!

Print and bring:
- [ ] Diagram 2: MITM Attack (show vulnerability)
- [ ] Diagram 4: MITM Blocked (show protection)
- [ ] Diagram 6: Security Architecture (show complete system)
- [ ] Diagram 7: Comparison (show before/after)

Having physical diagrams helps when explaining complex concepts!
