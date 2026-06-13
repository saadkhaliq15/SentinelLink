# SentinelLink: Zero-Trust End-to-End Encrypted Messaging & Secure File Exchange

[![Security: Zero-Trust](https://img.shields.io/badge/Security-Zero--Trust-blueviolet?style=for-the-badge&logo=shield)](#)
[![Crypto: AES-256-GCM](https://img.shields.io/badge/Crypto-AES--256--GCM-blue?style=for-the-badge)](#)
[![Auth: RSA-2048](https://img.shields.io/badge/Auth-RSA--2048-orange?style=for-the-badge)](#)
[![Key-Exchange: ECDH-P256](https://img.shields.io/badge/Key--Exchange-ECDH--P256-green?style=for-the-badge)](#)
[![Audit: Winston-Wazuh-Ready](https://img.shields.io/badge/Audit-Winston--Wazuh--Ready-red?style=for-the-badge)](#)

SentinelLink is an enterprise-grade, zero-trust end-to-end encrypted (E2EE) communication system designed for secure messaging and file exchange. The platform enforces strict client-side cryptography, ensuring that plaintext payloads, session keys, and private key materials never leave the user's local device or expose themselves to intermediate servers.

Featuring a custom hybrid cryptographic key exchange protocol and multi-layered replay and Man-in-the-Middle (MITM) attack mitigation, SentinelLink sets an industry-level standard for auditable, zero-knowledge communications.

---

## Key Capabilities

*   **Zero-Knowledge Architecture:** Plaintext messages and files never exist on the server. The server acts strictly as an untrusted metadata routing hub.
*   **Client-Side Cryptographic Isolation:** Private keys are generated locally and securely persisted in the browser's isolated `IndexedDB` storage using native `SubtleCrypto` APIs.
*   **Authenticated Ephemeral Key Exchange:** Employs a custom signed key exchange protocol combining Elliptic Curve Diffie-Hellman (ECDH P-256) with digital signatures (RSA-2048) and an encrypted Key Confirmation handshake.
*   **Payload Protection:** All messages and files are encrypted client-side using authenticated block ciphers (`AES-256-GCM`) with unique, unpredictable, non-repeating Initialization Vectors (IVs).
*   **Real-time Security Logging & Audit:** Implements a professional logging engine (Winston + MongoDB/File transports) capturing 17 distinct security event types, providing real-time auditing for authentication, key exchange, and threat detections.
*   **Comprehensive Attack Mitigation:** Native defense mechanisms block active MITM tampering, packet replays (via nonces, timestamps, and sequence numbers), and sender impersonation (via JWT-enforced server-side extraction).

---

## Cryptographic Architecture

SentinelLink utilizes a hybrid cryptosystem designed to separate identity verification from payload confidentiality.

```
                           CRYPTOGRAPHIC PROTOCOL SUITE
  ┌───────────────────────────────┬────────────────────────────────────────┐
  │ Cryptographic Function        │ Primitives & Algorithms                │
  ├───────────────────────────────┼────────────────────────────────────────┤
  │ Identity & Signatures         │ RSA-2048 (RSASSA-PKCS1-v1_5, SHA-256)  │
  │ Key Exchange / Handshake      │ ECDH (NIST P-256 Curve)                │
  │ Key Derivation                │ HKDF (SHA-256)                         │
  │ Symmetric Encryption (E2EE)  │ AES-256-GCM (12-byte IV, 16-byte MAC)  │
  │ Password Hashing (Authentication)│ Bcrypt (Salt rounds = 10)           │
  └───────────────────────────────┴────────────────────────────────────────┘
```

### 1. Authenticated Ephemeral Key Exchange (Sequence)

To establish a secure, shared symmetric key without relying on trusted servers, SentinelLink executes a custom, signed key exchange:

```
  Alice (Initiator)                   Untrusted Server                  Bob (Responder)
   │                                         │                                 │
   │ 1. Generate Ephemeral ECDH A            │                                 │
   │ 2. Sign (ECDH_PubA || A_ID || B_ID)     │                                 │
   │    using Alice RSA Private Key          │                                 │
   │                                         │                                 │
   │ 3. Send Initiate Request                │                                 │
   │ ───[ECDH_PubA, SignatureA]────────────>│                                 │
   │                                         │ 4. Forward Initiate             │
   │                                         │ ───[ECDH_PubA, SignatureA]────> │
   │                                         │                                 │
   │                                         │                                 │ 5. Retrieve Alice RSA Public Key
   │                                         │                                 │ 6. Verify SignatureA
   │                                         │                                 │    [MITM Check: PASS]
   │                                         │                                 │ 7. Generate Ephemeral ECDH B
   │                                         │                                 │ 8. Compute Shared Secret &
   │                                         │                                 │    Derive Session Key (HKDF)
   │                                         │                                 │ 9. Sign (ECDH_PubB || B_ID || A_ID)
   │                                         │                                 │    using Bob RSA Private Key
   │                                         │                                 │
   │                                         │ 10. Send Respond Request        │
   │                                         │ <──[ECDH_PubB, SignatureB]───── │
   │                                         │                                 │
   │ 11. Forward Respond                     │                                 │
   │ <──[ECDH_PubB, SignatureB]──────────────│                                 │
   │                                         │                                 │
   │ 12. Retrieve Bob RSA Public Key         │                                 │
   │ 13. Verify SignatureB                   │                                 │
   │     [MITM Check: PASS]                  │                                 │
   │ 14. Compute Shared Secret &             │                                 │
   │     Derive Session Key (HKDF)           │                                 │
   │                                         │                                 │
   │ 15. Send Key Confirmation               │                                 │
   │ ───[Encrypt_Session(Confirmation)]─────>│                                 │
   │                                         │ 16. Forward Confirmation        │
   │                                         │ ───[Encrypted Confirmation]───> │
   │                                         │                                 │
   │                                         │                                 │ 17. Decrypt & Confirm Session Key
   │                                         │                                 │ 18. Send Key Confirmation Resp
   │                                         │                                 │ <──[Encrypt_Session(Success)]──
   │                                         │                                 │
   │ 19. Forward Confirmation Resp           │                                 │
   │ <──[Encrypted Success]──────────────────│                                 │
   │                                         │                                 │
   ▼                                         ▼                                 ▼
   [==== SESSION KEY ESTABLISHED & CONFIRMED FOR SECURE E2EE COMMUNICATION ====]
```

### 2. E2EE Message & File Lifecycle

Once a session key is established, all exchange payloads undergo client-side encryption before transmission:

```
  SENDER DEVICE                                                             RECEIVER DEVICE
  ┌────────────────────────────────┐                       ┌───────────────┐┌────────────────────────────────┐
  │ Plaintext Message / File       │                       │  Web Server   ││ Encrypted Payload (GCM Format) │
  └───────────────┬────────────────┘                       │ (Transporter) │└───────────────┬────────────────┘
                  │                                        └───────┬───────┘                │
                  ▼                                                ▲                        ▼
   [ AES-256-GCM Encryption Engine ]                               │         [ AES-256-GCM Decryption Engine ]
   ├─ Session Key (From Memory)                                    │         ├─ Session Key (From Memory)
   ├─ Random IV (12-byte)                                          │         ├─ Extracted IV
   └─ Add Auth Data (Nonce || Seq || Time)                         │         └─ Verify Auth Data (Tag Validation)
                  │                                                │                        │
                  ├───────────────────────────────┐                │                        ├──────────────────────────┐
                  ▼                               ▼                │                        ▼                          ▼
  ┌───────────────┴────────────────┐┌─────────────┴───────────────┐│        ┌───────────────┴────────────────┐┌────────┴───────────────┐
  │ Ciphertext Payload             ││ Auth Data (Signed Envelope) ││        │ Plaintext Payload              ││ Security Audit Logs    │
  └───────────────┬────────────────┘└─────────────┬───────────────┘│        └────────────────────────────────┘└────────┬───────────────┘
                  │                               │                │                                                   │
                  ▼                               ▼                │                                                   ▼
         { JSON Delivery Package } ────────────────────────────────┘                                        [ Checks Passed: OK ]
         [ ciphertext, iv, authTag, nonce, timestamp, seqNo ]                                               [ Tampering: ERROR ]
```

---

## Defense-in-Depth & Threat Prevention

SentinelLink is built to satisfy cryptographic security policies under active threat vectors.

### 🛡️ Man-in-the-Middle (MITM) Mitigation
Diffie-Hellman protocols are vulnerable to active interposition where an attacker injects their own public key. 
- **The Defense:** SentinelLink forces the signing of ECDH public keys with long-term identity keys (RSA-2048).
- Alice signs her ephemeral public key `ECDH_PubA`. Bob verifies the signature using Alice's registered, trusted RSA public key retrieved from the database.
- If Mallory attempts to intercept `POST /key-exchange/initiate` and replace `ECDH_PubA` with `ECDH_PubMallory`, Bob's client detects that the signature does not correspond to Alice's identity, terminating the handshake.

### 🛡️ Replay Attack Protection
An attacker who records encrypted session packets could replay them to spoof communication flows.
- **The Defense:** Every transaction payload binds three temporal and stateful parameters client-side:
  1. **Cryptographic Nonce:** An unpredictable, random token. The database indexes all nonces in a unique schema. Replayed nonces trigger a database-level collision check and are immediately rejected.
  2. **Timestamp (Temporal Window):** Payloads include a signed timestamp. The server and receiver enforce a strict `±5 minute` clock-skew validation window. Out-of-date packets are discarded.
  3. **Sequence Counter:** Every message increments a monotonic index. Gaps or duplicates in the sequence are detected and reported as potential stream tampering.

### 🛡️ Sender Impersonation Protection
If session keys are somehow leaked, an attacker might attempt to push messages directly to Bob's API route, claiming to be Alice.
- **The Defense:** The backend enforces zero trust at the API controller layer.
- The `senderId` field is never accepted from the request body. Instead, it is extracted directly from the verified JSON Web Token (`JWT`) in the request header (`req.user.userId`).
- An attacker trying to spoof identity will always be recorded under their authenticated JWT credentials, preventing spoofing.

---

## Auditing and Log Management

SentinelLink features a structured security logging system that records events in dual destinations (MongoDB database + local log files) via the Winston library.

### Monitored Event Types
```
  AUTHENTICATION               KEY EXCHANGE                 THREAT DETECTED              FILE OPERATIONS
  ├─ AUTH_REGISTER_SUCCESS     ├─ KEY_EXCHANGE_INITIATED    ├─ REPLAY_ATTACK_DETECTED    ├─ FILE_UPLOAD_SUCCESS
  ├─ AUTH_REGISTER_FAILED      ├─ KEY_EXCHANGE_COMPLETED    ├─ INVALID_SIGNATURE         ├─ FILE_UPLOAD_FAILED
  ├─ AUTH_LOGIN_SUCCESS        └─ KEY_EXCHANGE_FAILED       └─ MESSAGE_DECRYPT_FAILED    ├─ FILE_DOWNLOAD_SUCCESS
  └─ AUTH_LOGIN_FAILED                                                                   ├─ FILE_DOWNLOAD_FAILED
                                                                                         └─ SERVER_METADATA_ACCESS
```

### Log Schema Layout
Each audit log entry registers extensive metadata for analysis:
```json
{
  "_id": "675a1b2c3d4e5f6g7h8i9j0k",
  "eventType": "REPLAY_ATTACK_DETECTED",
  "userId": "675a1b2c3d4e5f6g7h8i9j0l",
  "username": "alice",
  "ipAddress": "192.168.1.100",
  "metadata": {
    "receiverId": "675a1b2c3d4e5f6g7h8i9j0m",
    "nonce": "abc123xyz789",
    "sequenceNumber": 42,
    "existingMessageId": "675a1b2c3d4e5f6g7h8i9j0n"
  },
  "errorMessage": "Nonce already exists. Message may be a replay.",
  "timestamp": "2026-06-14T00:03:00.000Z"
}
```

---

## System Tech Stack

*   **Frontend Client:** Next.js 15 (React 19), Tailwind CSS, ShadCN UI, Web Crypto API (`SubtleCrypto`), browser IndexedDB
*   **Backend Server:** NestJS (Node.js framework), Mongoose ORM, Winston Auditing Module, JWT Authentication
*   **Data Tier:** MongoDB (Persisting encrypted payloads, public key records, metadata, and audit logs)
*   **Infrastructure:** Docker Compose (multi-container orchestration for local development)

---

## Setup & Execution

### Prerequisites
*   Node.js (v18+)
*   pnpm (v8+)
*   Docker & Docker Compose

### 1. Database Provisioning
Run the MongoDB container instance using Docker Compose:
```bash
docker compose up -d
```

### 2. Backend Server Setup
Navigate to the backend directory, install dependencies, configure environment variables, and start the development server:
```bash
cd backend
pnpm install

# Configure environment variables (refer to .env.example)
cp .env.example .env

# Run in development mode
pnpm run start:dev
```
The NestJS server will start on `http://localhost:3000`.

### 3. Frontend Client Setup
Open a separate terminal, navigate to the frontend directory, install dependencies, and start the development server:
```bash
cd frontend
pnpm install

# Configure environment variables (refer to .env.example if present)
# Next.js will point to http://localhost:3000 for backend API calls

# Run in development mode
pnpm run dev
```
The client dashboard will be available at `http://localhost:3001`.

---

## Attack Simulations & Testing

SentinelLink comes with a suite of automated scripts to simulate and demonstrate cryptographic attacks and defense verifications.

*   **Test User Setup:** Instantiates testing credentials (`Alice`, `Bob`, `Mallory`).
    ```bash
    cd demo-scripts
    node create-test-users.js
    ```
*   **MITM Simulation:** Demonstrates the vulnerability of unsigned Diffie-Hellman handshakes and verifies how RSA digital signatures reject tampered keys. Refer to [MITM Demonstration Guide](docs/MITM-COMPLETE-DEMO-GUIDE.md).
*   **Replay Attack Simulation:** Executes a packet recording replay simulation and verifies database-level nonce detection and blockages.
*   **Security Logs Verification:** Retrieve, filter, and inspect structured logs from the MongoDB database or the local filesystem (`backend/logs/security-combined.log`).
    ```powershell
    # Execute PowerShell script to audit threat events
    cd backend/test-scripts
    ./view-security-logs.ps1
    ```
