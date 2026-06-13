## Feature Details: Key Exchange Protocol

> **Purpose:** Describe a single feature/epic in enough depth that product, design, and engineering have a shared understanding of what it does and why.

---

### 1. Metadata

- **Feature ID**: `F-03`
- **Feature name**: Key Exchange Protocol
- **Owner**: Development Team
- **Status**: Planned
- **Related product area**: Cryptography, Security

---

### 2. Summary

- **One-line summary**: Custom ECDH-based key exchange protocol with digital signatures and key confirmation
- **Short description** (2–4 sentences):
  Users establish secure communication channels through a custom key exchange protocol based on Elliptic Curve Diffie-Hellman (ECDH). The protocol includes digital signatures to prevent MITM attacks and ensure authenticity. Session keys are derived using SHA-256 from the shared secret. A final key confirmation message verifies that both parties have successfully established the same session key.

---

### 3. Business context and goals

- **Business problem this feature addresses**:
  - Users need to establish shared encryption keys securely over an insecure network
  - Key exchange must prevent MITM attacks
  - Session keys must be derived securely for message encryption

- **Why this feature is important now**:
  - Required by project specification (Requirement #3)
  - Foundation for secure message encryption
  - Critical security requirement: prevent MITM attacks

- **Success metrics / KPIs influenced by this feature**:
  - Key exchange success rate
  - MITM attack prevention (demonstrated)
  - Session key establishment verification

---

### 4. Users and use-cases

- **Primary users/personas impacted**:
  - All users (required for secure communication)

- **Key use-cases for this feature**:
  - **Use-case 1**: User A initiates key exchange with User B
  - **Use-case 2**: ECDH key exchange with digital signatures
  - **Use-case 3**: Session key derivation using SHA-256
  - **Use-case 4**: Key confirmation message exchange
  - **Use-case 5**: MITM attack demonstration and prevention

---

### 5. UX overview

- **High-level user flow**:
  1. User A selects User B to message
  2. System checks if session key exists
  3. If not, system initiates key exchange
  4. User A generates ECDH key pair and signs message
  5. Message sent to User B via server
  6. User B verifies signature and generates shared secret
  7. User B responds with their public key and signature
  8. User A verifies signature and generates shared secret
  9. Both parties derive session key using SHA-256
  10. Key confirmation messages exchanged
  11. Secure channel established

- **Key screens, states, or surfaces**:
  - Key exchange status indicator
  - Progress messages during key exchange
  - Success message when key exchange completes
  - Error messages for key exchange failures

- **UX principles / constraints specific to this feature**:
  - Transparent to user (automatic when needed)
  - Clear status indicators
  - Error messages for failures

---

### 6. User stories and scope

- **User stories under this feature**:
  - `US-07`: Initiate Key Exchange - [Product Backlog](product-backlog.md#epic-2-secure-key-exchange)
  - `US-08`: Digital Signature Verification - [Product Backlog](product-backlog.md#epic-2-secure-key-exchange)
  - `US-09`: Session Key Derivation - [Product Backlog](product-backlog.md#epic-2-secure-key-exchange)
  - `US-10`: Key Confirmation - [Product Backlog](product-backlog.md#epic-2-secure-key-exchange)
  - `US-22`: Demonstrate MITM Attack - [Product Backlog](product-backlog.md#epic-4-security--attack-prevention)
  - `US-23`: Verify Signature Protection - [Product Backlog](product-backlog.md#epic-4-security--attack-prevention)

- **In scope** (what this feature will do):
  - ECDH key exchange protocol
  - Digital signatures for authenticity
  - Session key derivation using SHA-256
  - Key confirmation message
  - MITM attack demonstration
  - Signature verification

- **Out of scope** (what this feature explicitly does not do):
  - Key rotation (session keys persist for conversation)
  - Multiple session keys per user pair
  - Key revocation

---

### 7. Data perspective (high level)

- **Key entities involved**: KeyExchange, User
- **Important attributes / fields**:
  - `initiatorId`, `responderId`: User IDs
  - `initiatorPublicKey`, `responderPublicKey`: ECDH public keys
  - `initiatorSignature`, `responderSignature`: Digital signatures
  - `status`: Key exchange status
  - `keyConfirmation`: Boolean indicating completion
- **Important relationships**: KeyExchange links two users
- **Data retention or compliance considerations**: KeyExchange records retained for audit

Link to [Data Design](data-design.md#collection-keyexchange) for full schema.

---

### 8. Business rules and behavior

- **Core rules** (what must always be true for this feature to work correctly):
  - ECDH key exchange must complete before session key can be used
  - Digital signatures must be verified before accepting key exchange messages
  - Session keys derived using SHA-256 from shared secret
  - Key confirmation must succeed before communication can begin
  - Session keys never stored on server

- **Edge cases and special scenarios**:
  - Key exchange timeout (retry or show error)
  - Invalid signature (reject key exchange)
  - Key confirmation failure (abort key exchange)
  - User offline during key exchange (queue for later)

- **Validation rules** (inputs, ranges, required fields, etc.):
  - ECDH public keys: Valid elliptic curve public key format
  - Digital signatures: Valid RSA signature format
  - Key exchange must involve exactly two users

- **Error handling expectations** (what should the user see or experience):
  - Clear error messages for key exchange failures
  - Status indicators during key exchange
  - Success message when key exchange completes

---

### 9. Non-functional considerations (for this feature)

- **Performance expectations** (e.g., response times, batch limits):
  - Key exchange: < 5 seconds (ECDH + signature operations)
  - Session key derivation: < 100ms (SHA-256)

- **Security / privacy** concerns for this feature:
  - Digital signatures prevent MITM attacks
  - Session keys never transmitted or stored on server
  - Key exchange messages signed with RSA private keys
  - Timestamp verification for signatures

- **Accessibility** requirements:
  - Status messages accessible
  - Error messages clear

- **Reliability / robustness** expectations:
  - Graceful handling of key exchange failures
  - Retry logic for network errors
  - Timeout handling

For deeper technical detail, link to [System Design](system-design.md#key-flows).

---

### 10. Dependencies and impact

- **Dependencies on other features or components**:
  - Key Generation & Storage (needs RSA keys for signatures)
  - User Authentication (needs authenticated users)
  - Backend API (key exchange coordination)

- **Impact on existing features**:
  - Required for Message Encryption (needs session keys)
  - Required for File Sharing (needs session keys)

- **Cross-team dependencies**: None

---

### 11. Open questions, risks, and decisions

- **Open questions**:
  - Key exchange timeout duration
  - Session key expiration (if any)

- **Risks** (product/UX/technical):
  - MITM attacks (mitigated by digital signatures)
  - Key exchange failures (mitigated by retry logic)
  - Performance (ECDH + signatures can be slow)

- **Key decisions made** (with dates and rationale, or link to a decision log):
  - **Decision**: Use ECDH instead of DH
    - **Rationale**: More efficient, easier to implement
    - **Date**: Project start
  - **Decision**: Use SHA-256 for key derivation instead of HKDF
    - **Rationale**: Simpler implementation, sufficient for academic project
    - **Date**: Project start
  - **Decision**: Include key confirmation message
    - **Rationale**: Project requirement, ensures both parties have same key
    - **Date**: Project start

---

### 12. Links and references

- **Product design doc**: [Product Design](product-design.md)
- **System design doc**: [System Design](system-design.md#key-flows)
- **Related feature/user story docs**: [Product Backlog](product-backlog.md#epic-2-secure-key-exchange)
- **Data design**: [Data Design](data-design.md#collection-keyexchange)
- **API design**: [API Design](api-design.md#key-exchange)
- **Reference diagrams**: Protocol flow diagrams (to be created)

