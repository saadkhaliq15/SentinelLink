## Product Backlog

> **Purpose:** Maintain a user- and value-focused backlog of features and user stories. Avoid technical implementation details here; link out to design/docs where needed.

This backlog is organized by epics and features, with each feature containing user stories aligned to the 10 functional requirements from the project specification.

---

## Epic 1: User Authentication & Key Management

### Feature: User Authentication

| ID    | Title                        | User story                                                                | State    | Priority | Details |
| ----- | ---------------------------- | ------------------------------------------------------------------------- | -------- | -------- | ------- |
| US-01 | User Registration            | As a new user, I want to create an account with username and password so that I can access the secure messaging system. | Completed  | Must     | [Feature Details](features/user-authentication/feature-details.md#user-registration) |
| US-02 | User Login                   | As a registered user, I want to log in with my credentials so that I can access my secure messaging account. | Completed  | Must     | [Feature Details](features/user-authentication/feature-details.md#user-login) |
| US-03 | Secure Password Storage      | As a system, I want to store passwords securely using bcrypt hashing so that passwords are never stored in plaintext. | Completed  | Must     | [Feature Details](features/user-authentication/feature-details.md#secure-password-storage) |

### Feature: Key Generation & Storage

| ID    | Title                        | User story                                                                | State    | Priority | Details |
| ----- | ---------------------------- | ------------------------------------------------------------------------- | -------- | -------- | ------- |
| US-04 | RSA Key Pair Generation      | As a new user, I want my system to automatically generate an RSA-2048 key pair during registration so that I can participate in secure key exchange. | Completed  | Must     | [Feature Details](features/key-generation-storage/feature-details.md#key-generation) |
| US-05 | Secure Private Key Storage   | As a user, I want my private key stored securely on my device using Web Crypto API and IndexedDB so that it never leaves my device and cannot be accessed by the server. | Completed  | Must     | [Feature Details](features/key-generation-storage/feature-details.md#key-storage) |
| US-06 | Public Key Registration      | As a user, I want my public key registered with the server so that other users can initiate secure key exchange with me. | Completed  | Must     | [Feature Details](features/key-generation-storage/feature-details.md#public-key-registration) |

---

## Epic 2: Secure Key Exchange

### Feature: Key Exchange Protocol

| ID    | Title                        | User story                                                                | State    | Priority | Details |
| ----- | ---------------------------- | ------------------------------------------------------------------------- | -------- | -------- | ------- |
| US-07 | Initiate Key Exchange        | As a user, I want to initiate a secure key exchange with another user using ECDH so that we can establish a shared session key. | Completed  | Must     | [Feature Details](features/key-exchange-protocol/feature-details.md#initiate-exchange) |
| US-08 | Digital Signature Verification | As a user, I want to verify digital signatures during key exchange so that I can prevent MITM attacks and ensure authenticity. | Completed  | Must     | [Feature Details](features/key-exchange-protocol/feature-details.md#signature-verification) |
| US-09 | Session Key Derivation       | As a user, I want the system to derive a session key using SHA-256 from the shared secret so that we can encrypt messages securely. | Completed  | Must     | [Feature Details](features/key-exchange-protocol/feature-details.md#session-key-derivation) |
| US-10 | Key Confirmation             | As a user, I want to receive a key confirmation message after key exchange so that I can verify the session key was established correctly. | Completed  | Must     | [Feature Details](features/key-exchange-protocol/feature-details.md#key-confirmation) |

---

## Epic 3: End-to-End Encryption

### Feature: Message Encryption

| ID    | Title                        | User story                                                                | State    | Priority | Details |
| ----- | ---------------------------- | ------------------------------------------------------------------------- | -------- | -------- | ------- |
| US-11 | Encrypt Message              | As a user, I want my messages encrypted client-side using AES-256-GCM with a fresh IV before sending so that the server cannot read my messages. | Completed  | Must     | [Feature Details](features/message-encryption/feature-details.md#encrypt-message) |
| US-12 | Decrypt Message              | As a user, I want to decrypt received messages client-side using the session key so that I can read the original message content. | Completed  | Must     | [Feature Details](features/message-encryption/feature-details.md#decrypt-message) |
| US-13 | Message Integrity Verification | As a user, I want message integrity verified using GCM authentication tags so that I can detect if messages were tampered with. | Completed  | Must     | [Feature Details](features/message-encryption/feature-details.md#integrity-verification) |

### Feature: File Sharing

| ID    | Title                        | User story                                                                | State    | Priority | Details |
| ----- | ---------------------------- | ------------------------------------------------------------------------- | -------- | -------- | ------- |
| US-14 | Encrypt File Before Upload   | As a user, I want files encrypted client-side before uploading so that the server only stores encrypted file data. | Completed  | Must     | [Feature Details](features/file-sharing/feature-details.md#encrypt-file) |
| US-15 | Upload Encrypted File         | As a user, I want to upload encrypted files to the server so that I can share files securely with other users. | Completed  | Must     | [Feature Details](features/file-sharing/feature-details.md#upload-file) |
| US-16 | Download and Decrypt File    | As a user, I want to download encrypted files and decrypt them client-side so that I can access the original file content. | Completed  | Must     | [Feature Details](features/file-sharing/feature-details.md#download-decrypt) |

---

## Epic 4: Security & Attack Prevention

### Feature: Replay Attack Protection

| ID    | Title                        | User story                                                                | State    | Priority | Details |
| ----- | ---------------------------- | ------------------------------------------------------------------------- | -------- | -------- | ------- |
| US-17 | Generate Nonces              | As a system, I want to generate unique nonces for each message so that messages cannot be replayed. | Completed  | Must     | [Feature Details](features/replay-protection/feature-details.md#nonces) |
| US-18 | Include Timestamps           | As a system, I want to include timestamps in messages so that old messages can be rejected. | Completed  | Must     | [Feature Details](features/replay-protection/feature-details.md#timestamps) |
| US-19 | Track Sequence Numbers       | As a system, I want to track sequence numbers for messages so that out-of-order or duplicate messages can be detected. | Completed  | Must     | [Feature Details](features/replay-protection/feature-details.md#sequence-numbers) |
| US-20 | Reject Replayed Messages    | As a system, I want to reject messages that fail replay protection checks so that replay attacks are prevented. | Planned  | Must     | [Feature Details](features/replay-protection/feature-details.md#reject-replay) |
| US-21 | Demonstrate Replay Attack    | As a security researcher, I want to demonstrate a replay attack and show how the system prevents it so that security can be verified. | Planned  | Must     | [Feature Details](features/replay-protection/feature-details.md#attack-demo) |

### Feature: MITM Attack Prevention

| ID    | Title                        | User story                                                                | State    | Priority | Details |
| ----- | ---------------------------- | ------------------------------------------------------------------------- | -------- | -------- | ------- |
| US-22 | Demonstrate MITM Attack      | As a security researcher, I want to demonstrate how MITM attacks break key exchange without signatures so that the vulnerability is understood. | Planned  | Must     | [Feature Details](features/key-exchange-protocol/feature-details.md#mitm-demo) |
| US-23 | Verify Signature Protection  | As a security researcher, I want to verify that digital signatures prevent MITM attacks so that the defense mechanism is validated. | Planned  | Must     | [Feature Details](features/key-exchange-protocol/feature-details.md#signature-protection) |

### Feature: Security Logging & Auditing

| ID    | Title                        | User story                                                                | State    | Priority | Details |
| ----- | ---------------------------- | ------------------------------------------------------------------------- | -------- | -------- | ------- |
| US-24 | Log Authentication Attempts  | As a system administrator, I want all authentication attempts logged so that I can monitor access and detect unauthorized access attempts. | Planned  | Must     | [Feature Details](features/security-logging/feature-details.md#auth-logging) |
| US-25 | Log Key Exchange Attempts   | As a system administrator, I want all key exchange attempts logged so that I can monitor secure channel establishment. | Planned  | Must     | [Feature Details](features/security-logging/feature-details.md#key-exchange-logging) |
| US-26 | Log Failed Decryptions      | As a system administrator, I want failed message decryptions logged so that I can detect potential attacks or errors. | Planned  | Must     | [Feature Details](features/security-logging/feature-details.md#decryption-failures) |
| US-27 | Log Replay Attack Detections | As a system administrator, I want detected replay attacks logged so that I can monitor security threats. | Planned  | Must     | [Feature Details](features/security-logging/feature-details.md#replay-detection) |
| US-28 | Log Invalid Signatures       | As a system administrator, I want invalid signature verifications logged so that I can detect potential MITM attempts. | Planned  | Must     | [Feature Details](features/security-logging/feature-details.md#invalid-signatures) |
| US-29 | Log Metadata Access          | As a system administrator, I want server-side metadata access logged so that I can audit system usage. | Planned  | Must     | [Feature Details](features/security-logging/feature-details.md#metadata-access) |

---

## Epic 5: Threat Modeling & Documentation

### Feature: Threat Modeling

| ID    | Title                        | User story                                                                | State    | Priority | Details |
| ----- | ---------------------------- | ------------------------------------------------------------------------- | -------- | -------- | ------- |
| US-30 | STRIDE Threat Analysis      | As a security analyst, I want to perform STRIDE threat modeling so that all security threats are identified and documented. | Planned  | Must     | [Feature Details](features/threat-modeling/feature-details.md#stride-analysis) |
| US-31 | Map Threats to Defenses      | As a security analyst, I want to map identified threats to implemented countermeasures so that security coverage is verified. | Planned  | Must     | [Feature Details](features/threat-modeling/feature-details.md#threat-mapping) |

### Feature: System Documentation

| ID    | Title                        | User story                                                                | State    | Priority | Details |
| ----- | ---------------------------- | ------------------------------------------------------------------------- | -------- | -------- | ------- |
| US-32 | Architecture Diagrams        | As a developer, I want high-level architecture diagrams so that I can understand the system structure. | Planned  | Must     | [System Design](system-design.md#architecture-overview) |
| US-33 | Protocol Flow Diagrams       | As a developer, I want key exchange protocol flow diagrams so that I can understand the cryptographic protocol. | Planned  | Must     | [Feature Details](features/key-exchange-protocol/feature-details.md#protocol-diagrams) |
| US-34 | Encryption Workflow Diagrams | As a developer, I want encryption/decryption workflow diagrams so that I can understand the message flow. | Planned  | Must     | [Feature Details](features/message-encryption/feature-details.md#workflow-diagrams) |

---

## Backlog Summary

**Total User Stories**: 34

**By Priority**:
- Must: 34 (all stories are required for project completion)

**By State**:
- Completed: 19 (Epic 1: User Authentication & Key Management, Epic 2: Secure Key Exchange, Epic 3: End-to-End Encryption, Epic 4: Replay Attack Protection - Partial)
- Planned: 15 (remaining stories)

**By Epic**:
- Epic 1 (User Authentication & Key Management): 6 stories (6 completed)
- Epic 2 (Secure Key Exchange): 4 stories (4 completed)
- Epic 3 (End-to-End Encryption): 6 stories (6 completed)
- Epic 4 (Security & Attack Prevention): 11 stories (3 completed - Replay Protection Basic Features, 8 remaining)
- Epic 5 (Threat Modeling & Documentation): 7 stories

---

## Related Documents

- [Product Design](product-design.md): Product vision and overview
- [System Design](system-design.md): Technical architecture
- [Feature Details](features/): Detailed feature specifications
- [Project Requirements](../INFORMATION%20SECURITY%20–%20SEMESTER%20PROJECT.md): Original project specification

