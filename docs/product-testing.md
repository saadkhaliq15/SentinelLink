## Product Testing Guide

> **Purpose:** Document how this product is tested (manual + automated), what is in scope, and how to run and evaluate tests across environments.

Fill this out with **project-specific** test strategy, tools, and commands.

---

### 1. Overview

- **Product / service name**: Secure End-to-End Encrypted Messaging & File-Sharing System
- **Primary user flows / critical features**:
  - User registration and authentication
  - Key generation and storage
  - Key exchange protocol
  - Message encryption/decryption
  - File encryption/decryption
  - Replay attack protection
  - MITM attack prevention
- **Overall testing goals**:
  - Prevent regressions in core cryptographic operations
  - Validate security mechanisms (encryption, signatures, replay protection)
  - Demonstrate attack scenarios (MITM, replay) and defenses
  - Ensure functional correctness of all 10 requirements
- **Test owners**:
  - Development team (all testing)
  - Security validation (attack demonstrations)

---

### 2. Scope and assumptions

Clarify what **is** and **is not** covered by this testing guide:

- **In scope**:
  - **Functional testing of**:
    - User authentication (registration, login)
    - Key generation and storage
    - Key exchange protocol
    - Message encryption/decryption
    - File encryption/decryption
    - Replay attack protection
    - Security logging
  - **Non-functional testing of**:
    - Cryptographic operations (correctness, performance)
    - Security mechanisms (attack prevention)
    - Error handling
    - Browser compatibility

- **Out of scope**:
  - Production-grade load testing
  - Penetration testing beyond required demonstrations
  - Third-party security audits
  - Cross-browser compatibility (basic testing only)

- **Assumptions**:
  - Required environments exist and are stable
  - Test data can be created/reset as needed
  - Modern browsers with Web Crypto API support

---

### 3. Test environments

Describe where tests are executed:

- **Local environment**:
  - How to spin up services for local testing: See [Product Setup](product-setup.md)
  - Any local-only test configs: `.env` files for test configuration

- **Shared QA / staging**:
  - Not applicable (academic project, local only)

- **Production (if applicable)**:
  - Not applicable (academic project, local deployment only)

---

### 4. Test types and coverage

List all the major test types used for this product:

- **Unit tests**:
  - **What they cover**: Cryptographic functions, utility functions, business logic
  - **Typical coverage targets**: Core cryptographic operations (70%+ as per requirement)

- **Integration tests**:
  - **What services/components they touch**: Frontend-backend communication, database operations
  - **Focus**: API endpoints, key exchange protocol, message/file operations

- **End-to-end (E2E) tests**:
  - **Key user journeys they validate**: 
    - User registration → key generation → key exchange → message sending
    - File upload → encryption → download → decryption
    - Replay attack detection

- **Manual functional tests**:
  - **When/how they are run**: Before each major milestone, before project submission
  - **Focus**: All 10 functional requirements, attack demonstrations

- **Non-functional tests**:
  - **Security testing**: MITM attack demonstration, replay attack demonstration
  - **Performance testing**: Encryption/decryption performance (basic)
  - **Browser compatibility**: Web Crypto API support verification

---

### 5. Test data management

- **Test accounts / users**:
  - Create test users via registration
  - Test credentials: `testuser1`, `testuser2`, etc.
  - Store test credentials securely (not in code)

- **Seed data**:
  - Not applicable (MongoDB is schema-less, no seed data needed)
  - Test data created during test execution

- **Data reset strategy**:
  - Reset MongoDB data between test runs:
    ```bash
    docker-compose down -v
    docker-compose up -d
    ```
  - Clear browser IndexedDB for key storage tests

---

### 6. Manual testing

#### 6.1 Manual test strategy

- When manual testing is required: Before project submission, for attack demonstrations
- Who is responsible: Development team
- Where test cases/test suites live: This document, project report

#### 6.2 Manual test checklist

Provide high-level checklists for key flows:

- **Authentication & authorization**:
  - [ ] User can register with username and password
  - [ ] Password is hashed with bcrypt (verify in database)
  - [ ] User can log in with correct credentials
  - [ ] User cannot log in with incorrect credentials
  - [ ] Username uniqueness is enforced

- **Key generation & storage**:
  - [ ] RSA-2048 key pair generated during registration
  - [ ] Private key stored in IndexedDB (verify in browser DevTools)
  - [ ] Private key never sent to server (verify in network logs)
  - [ ] Public key stored on server (verify in database)

- **Key exchange protocol**:
  - [ ] Key exchange initiates when users first communicate
  - [ ] Digital signatures are verified
  - [ ] Session key is derived successfully
  - [ ] Key confirmation message is exchanged
  - [ ] MITM attack is prevented (demonstration)

- **Message encryption**:
  - [ ] Messages encrypted before sending (verify ciphertext in network logs)
  - [ ] Messages decrypted after receiving
  - [ ] Plaintext never stored on server (verify in database)
  - [ ] Message integrity verified (auth tag)
  - [ ] Fresh IV used for each message

- **File sharing**:
  - [ ] Files encrypted before upload
  - [ ] Encrypted files stored on server
  - [ ] Files decrypted after download
  - [ ] Plaintext files never on server

- **Replay attack protection**:
  - [ ] Nonces are unique per message
  - [ ] Timestamps are verified
  - [ ] Sequence numbers are tracked
  - [ ] Replayed messages are rejected
  - [ ] Replay attack demonstration works

- **Security logging**:
  - [ ] Authentication attempts are logged
  - [ ] Key exchange attempts are logged
  - [ ] Failed decryptions are logged
  - [ ] Replay detections are logged
  - [ ] Invalid signatures are logged

---

### 7. Automated testing

#### 7.1 Tooling and frameworks

- **Unit/integration test framework**: Jest (or similar)
- **E2E framework**: Not implemented (academic project, manual testing)
- **Other tools**: 
  - Wireshark (packet capture for attack demonstrations)
  - BurpSuite (MITM attack demonstration)

#### 7.2 How to run tests locally

Provide concrete commands:

```bash
# Run all unit tests
cd backend
pnpm test

# Run specific test file
pnpm test -- <test-file>

# Run tests with coverage
pnpm test:coverage
```

Mention required services (DB, backend, frontend) that must be running for certain suites.

**Note**: For cryptographic tests, ensure Web Crypto API is available (HTTPS or localhost).

#### 7.3 How to run tests in CI

- Not implemented (academic project, no CI/CD)

---

### 8. Regression and release testing

Describe the process for validating a release:

- **Pre-merge checks**:
  - Manual code review
  - Basic functionality verification

- **Pre-release checks** (on staging/QA):
  - Not applicable (academic project)

- **Pre-submission checks**:
  - All 10 functional requirements verified
  - Attack demonstrations prepared
  - Security logs reviewed
  - Documentation complete

---

### 9. Defect reporting and triage

- **How to log bugs**:
  - GitHub Issues (if repository is set up)
  - Project documentation

- **Severity / priority levels**:
  - **Critical**: Security vulnerabilities, cryptographic failures
  - **High**: Core functionality broken
  - **Medium**: Non-critical features broken
  - **Low**: UI/UX issues, minor bugs

- **Triage process**:
  - Development team reviews and prioritizes
  - Security issues addressed immediately

---

### 10. Quality metrics and dashboards

- **Key metrics**:
  - Test coverage: Target 70%+ for cryptographic operations
  - Functional requirements: 10/10 implemented and tested
  - Attack demonstrations: MITM and replay attacks demonstrated

- **Dashboards / reports**:
  - Not implemented (academic project)
  - Test results documented in project report

- **Quality goals**:
  - All 10 functional requirements working
  - Attack demonstrations successful
  - Security logs comprehensive

---

### 11. Attack Demonstrations

#### 11.1 MITM Attack Demonstration

- **Purpose**: Show how MITM attacks break key exchange without signatures, and how digital signatures prevent them

- **Steps**:
  1. Set up attacker proxy (BurpSuite or custom script)
  2. Attempt key exchange without signatures (demonstrate vulnerability)
  3. Show how attacker can intercept and modify key exchange
  4. Implement digital signatures
  5. Demonstrate that signatures prevent MITM attack
  6. Capture evidence (packet captures, logs, screenshots)

- **Tools**: BurpSuite, Wireshark, custom attacker script

- **Evidence**: Packet captures, BurpSuite logs, screenshots, explanation

#### 11.2 Replay Attack Demonstration

- **Purpose**: Show how replay attacks work and how the system prevents them

- **Steps**:
  1. Capture a valid message (ciphertext, IV, metadata)
  2. Attempt to replay the message
  3. Show how nonce verification rejects the replay
  4. Show how timestamp verification rejects old messages
  5. Show how sequence number verification detects duplicates
  6. Capture evidence (logs, screenshots)

- **Tools**: Network capture, custom replay script

- **Evidence**: Logs showing replay detection, screenshots, explanation

---

### 12. Common issues and troubleshooting

List frequent testing-related problems and solutions:

- **Issue 1: Web Crypto API not available**
  - **Symptom**: Cryptographic operations fail
  - **Likely cause**: Not running on HTTPS or localhost
  - **Fix**: Use localhost or enable HTTPS

- **Issue 2: IndexedDB not accessible**
  - **Symptom**: Private keys not stored
  - **Likely cause**: Browser blocking IndexedDB
  - **Fix**: Check browser settings, use supported browser

- **Issue 3: Test data not reset**
  - **Symptom**: Tests fail due to existing data
  - **Likely cause**: MongoDB data not cleared
  - **Fix**: Reset MongoDB volume or clear collections

---

### 13. References

- Links to:
  - [Product design](product-design.md) and [system design](system-design.md) docs
  - [Product setup guide](product-setup.md)
  - [Project Requirements](../INFORMATION%20SECURITY%20–%20SEMESTER%20PROJECT.md)

