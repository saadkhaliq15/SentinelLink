<!-- 8f60a79a-5689-4652-860a-e9118f1ba068 0f567377-f5ed-4581-818f-d43602507def -->
# Documentation Alignment Plan for E2EE Messaging System

## Overview

Align all documentation templates in `docs/` folder with the project requirements from `INFORMATION SECURITY – SEMESTER PROJECT.md`. Focus on bare minimum requirements, choosing easier options where specified (RSA-2048, ECDH, Web Crypto + IndexedDB), and organize for iterative development.

## Implementation Choices (Easier Options)

- **Asymmetric Keys**: RSA-2048 (easier than RSA-3072 or ECC)
- **Key Exchange**: ECDH (easier than DH)
- **Key Storage**: Web Crypto API + IndexedDB (easier than encrypted localStorage)
- **Key Derivation**: SHA-256 (easier than HKDF)
- **Replay Protection**: Sequence numbers (easier than counters)

## Documentation Files to Create/Update

### 1. Core Product Documentation

- **`docs/product-design.md`**: Fill with E2EE messaging system product vision, users, value proposition
- **`docs/product-backlog.md`**: Create backlog with features and user stories aligned to 10 functional requirements
- **`docs/product-dictionary.md`**: Define cryptographic and security terms (E2EE, AES-GCM, ECDH, MITM, replay attack, etc.)
- **`docs/product-setup.md`**: Setup instructions for Next.js frontend, NestJS backend, MongoDB via docker-compose, using pnpm on Windows

### 2. System Design Documentation

- **`docs/system-design.md`**: Architecture overview, components (frontend crypto service, backend API, MongoDB), security architecture
- **`docs/data-design.md`**: MongoDB schema for Users, Messages, Files, KeyExchange, SecurityLogs collections
- **`docs/api-design.md`**: REST API endpoints for auth, key exchange, messaging, file sharing, logging

### 3. Feature Documentation

Create feature detail docs for each major capability:

- **`docs/features/user-authentication/feature-details.md`**: User registration/login with bcrypt
- **`docs/features/key-generation-storage/feature-details.md`**: RSA-2048 key generation, Web Crypto + IndexedDB storage
- **`docs/features/key-exchange-protocol/feature-details.md`**: Custom ECDH-based protocol with digital signatures and key confirmation
- **`docs/features/message-encryption/feature-details.md`**: AES-256-GCM message encryption/decryption
- **`docs/features/file-sharing/feature-details.md`**: Client-side file encryption before upload
- **`docs/features/replay-protection/feature-details.md`**: Nonces, timestamps, sequence numbers
- **`docs/features/security-logging/feature-details.md`**: Security audit logging for all required events
- **`docs/features/threat-modeling/feature-details.md`**: STRIDE analysis and countermeasures

### 4. Infrastructure & Operations

- **`docs/product-deployment.md`**: Local deployment (docker-compose for MongoDB, dev servers)
- **`docs/product-testing.md`**: Testing strategy for crypto operations, attack demonstrations, security testing

### 5. Infrastructure Setup

- **`docker-compose.yml`** (root): MongoDB service configuration for Windows
- **`.env.example`** files: Template environment variables for frontend and backend

## Key Features from Requirements (Product Backlog Structure)

### Epic 1: User Authentication & Key Management

1. User Registration (username + password, bcrypt hashing)
2. User Login
3. RSA-2048 Key Pair Generation (on registration)
4. Secure Private Key Storage (Web Crypto + IndexedDB)

### Epic 2: Secure Key Exchange

5. ECDH Key Exchange Protocol Design
6. Digital Signature Implementation
7. Session Key Derivation (SHA-256)
8. Key Confirmation Message

### Epic 3: End-to-End Encryption

9. AES-256-GCM Message Encryption
10. Message Decryption
11. File Encryption (client-side)
12. File Decryption (client-side)

### Epic 4: Security & Attack Prevention

13. Replay Attack Protection (nonces, timestamps, sequence numbers)
14. MITM Attack Demonstration Script
15. Security Logging & Auditing

### Epic 5: Threat Modeling & Documentation

16. STRIDE Threat Modeling
17. Architecture Diagrams
18. Protocol Flow Diagrams

## Technical Stack Alignment

- **Frontend**: Next.js (React), Tailwind CSS, ShadCN UI, Web Crypto API, IndexedDB
- **Backend**: NestJS (Node.js + Express), MongoDB, bcrypt
- **Database**: MongoDB (via docker-compose)
- **Package Manager**: pnpm
- **OS**: Windows

## Documentation Structure

```
docs/
├── README.md (update with project-specific info)
├── product-design.md
├── product-backlog.md
├── product-dictionary.md
├── product-setup.md
├── product-deployment.md
├── product-testing.md
├── system-design.md
├── data-design.md
├── api-design.md
└── features/
    ├── user-authentication/
    │   └── feature-details.md
    ├── key-generation-storage/
    │   └── feature-details.md
    ├── key-exchange-protocol/
    │   └── feature-details.md
    ├── message-encryption/
    │   └── feature-details.md
    ├── file-sharing/
    │   └── feature-details.md
    ├── replay-protection/
    │   └── feature-details.md
    ├── security-logging/
    │   └── feature-details.md
    └── threat-modeling/
        └── feature-details.md
```

## Reference Diagrams

Reference existing diagrams in `docs/reference/diagrams/`:

- E2EE Messaging System - High-level Architecture.jpg
- Message Encryption Flow.jpg
- Message Decryption Flow.jpg
- Key Generation Flow.jpg
- Key Storage Flow.jpg
- Replay Attack Prevention.jpg
- Activity Diagram 1.jpg
- Activity Diagram 2.jpg

## Implementation Notes

- All docs should reference the project requirements document
- Choose easier options where "OR" is specified
- Focus on minimum viable features (no bonus/extras)
- Ensure traceability between product design → backlog → features → system design
- Include Windows-specific commands (use `;` instead of `&&`)
- Use pnpm for all package management references

### To-dos

- [ ] Update docs/README.md with project-specific information and remove generic template language
- [ ] Create docs/product-design.md with E2EE messaging system product vision, problem statement, target users, and value proposition
- [ ] Create docs/product-backlog.md with all features and user stories aligned to the 10 functional requirements, organized by epics
- [ ] Create docs/product-dictionary.md with cryptographic and security terminology (E2EE, AES-GCM, ECDH, MITM, replay attack, etc.)
- [ ] Create docs/product-setup.md with Windows-specific setup instructions for Next.js frontend, NestJS backend, MongoDB via docker-compose, using pnpm
- [ ] Create docs/system-design.md with architecture overview, components (frontend crypto service, backend API, MongoDB), security architecture, and references to diagrams
- [ ] Create docs/data-design.md with MongoDB schema for Users, Messages, Files, KeyExchange, SecurityLogs collections with field definitions
- [ ] Create docs/api-design.md with REST API endpoints for authentication, key exchange, messaging, file sharing, and logging
- [ ] Create feature detail docs for all 8 major features: user-authentication, key-generation-storage, key-exchange-protocol, message-encryption, file-sharing, replay-protection, security-logging, threat-modeling
- [ ] Create docs/product-deployment.md with local deployment instructions using docker-compose for MongoDB
- [ ] Create docs/product-testing.md with testing strategy for crypto operations, attack demonstrations (MITM, replay), and security testing
- [ ] Create docker-compose.yml in project root for MongoDB service, Windows-compatible configuration
- [ ] Create .env.example files for frontend and backend with required environment variables