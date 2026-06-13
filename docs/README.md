## Project Documentation

This folder contains the complete documentation for the **Secure End-to-End Encrypted Messaging & File-Sharing System** project.

This is a semester project for Information Security (BSSE 7th Semester) that implements a secure communication system with end-to-end encryption for text messaging and file sharing.

---

## Documentation Structure

### Core Product Documentation

- **[Product Design](product-design.md)**: Product vision, problem statement, target users, value proposition, and scope
- **[Product Backlog](product-backlog.md)**: Features and user stories organized by epics, aligned to project requirements
- **[Product Dictionary](product-dictionary.md)**: Glossary of cryptographic and security terminology
- **[Product Setup](product-setup.md)**: Setup instructions for local development (Next.js frontend, NestJS backend, MongoDB)

### System Design Documentation

- **[System Design](system-design.md)**: Architecture overview, components, security architecture, and integration points
- **[Data Design](data-design.md)**: MongoDB schema design for Users, Messages, Files, KeyExchange, and SecurityLogs
- **[API Design](api-design.md)**: REST API endpoints for authentication, key exchange, messaging, file sharing, and logging

### Feature Documentation

Detailed feature specifications in `features/`:

- **[User Authentication](features/user-authentication/feature-details.md)**: User registration/login with bcrypt password hashing
- **[Key Generation & Storage](features/key-generation-storage/feature-details.md)**: RSA-2048 key pair generation and secure client-side storage
- **[Key Exchange Protocol](features/key-exchange-protocol/feature-details.md)**: Custom ECDH-based key exchange with digital signatures
- **[Message Encryption](features/message-encryption/feature-details.md)**: AES-256-GCM message encryption/decryption
- **[File Sharing](features/file-sharing/feature-details.md)**: Client-side file encryption before upload
- **[Replay Protection](features/replay-protection/feature-details.md)**: Nonces, timestamps, and sequence numbers for replay attack prevention
- **[Security Logging](features/security-logging/feature-details.md)**: Security audit logging for all required events
- **[Threat Modeling](features/threat-modeling/feature-details.md)**: STRIDE analysis and countermeasures

### Operations Documentation

- **[Product Deployment](product-deployment.md)**: Local deployment instructions using docker-compose
- **[Product Testing](product-testing.md)**: Testing strategy for crypto operations, attack demonstrations, and security testing

### Reference Materials

- **[Reference Diagrams](reference/diagrams/)**: Architecture diagrams, flow charts, and protocol diagrams
  - E2EE Messaging System - High-level Architecture
  - Message Encryption/Decryption Flows
  - Key Generation and Storage Flows
  - Replay Attack Prevention
  - Activity Diagrams

---

## Project Requirements

This project implements the requirements specified in `INFORMATION SECURITY – SEMESTER PROJECT.md`:

1. **User Authentication**: Basic username/password with bcrypt hashing
2. **Key Generation & Storage**: RSA-2048 key pairs stored securely client-side (Web Crypto + IndexedDB)
3. **Secure Key Exchange**: Custom ECDH-based protocol with digital signatures and key confirmation
4. **End-to-End Message Encryption**: AES-256-GCM with fresh IVs per message
5. **End-to-End Encrypted File Sharing**: Client-side encryption before upload
6. **Replay Attack Protection**: Nonces, timestamps, and sequence numbers
7. **MITM Attack Demonstration**: Attack simulation and defense demonstration
8. **Logging & Security Auditing**: Comprehensive security event logging
9. **Threat Modeling**: STRIDE analysis with countermeasures
10. **System Architecture & Documentation**: Complete documentation with diagrams

---

## Technical Stack

- **Frontend**: Next.js (React), Tailwind CSS, ShadCN UI, Web Crypto API, IndexedDB
- **Backend**: NestJS (Node.js + Express), MongoDB, bcrypt
- **Database**: MongoDB (via docker-compose)
- **Package Manager**: pnpm
- **OS**: Windows

---

## Quick Start

1. Read [Product Setup](product-setup.md) for local development setup
2. Review [Product Design](product-design.md) for project overview
3. Check [Product Backlog](product-backlog.md) for feature list
4. See [System Design](system-design.md) for architecture details

---

## Documentation Workflow

1. **Product Design** → Defines what we're building and why
2. **Product Backlog** → Breaks down features into user stories
3. **Feature Details** → Detailed specifications for each feature
4. **System Design** → Technical architecture and implementation approach
5. **Data & API Design** → Database schema and API contracts

All documentation is linked together for traceability from product vision to implementation.
