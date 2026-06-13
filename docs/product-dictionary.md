## Product Dictionary

> **Purpose:** Provide a user-friendly glossary of key terms, concepts, and domain-specific language used throughout the product documentation. This is a quick reference for stakeholders, new team members, and anyone who needs to understand product terminology without diving into technical specifications.

This dictionary focuses on **what things mean** and **why they matter** from a product and business perspective. For detailed technical specifications, data structures, and implementation details, refer to the system design, data design, or feature documentation.

---

## Dictionary entries

### AES-256-GCM

**Definition**: Advanced Encryption Standard with 256-bit keys in Galois/Counter Mode. A symmetric encryption algorithm that provides both confidentiality (encryption) and authenticity (integrity verification) in a single operation.

**Why it matters**: This is the encryption method used for all messages and files in the system. It ensures that data cannot be read by unauthorized parties and that any tampering with encrypted data can be detected. The 256-bit key size provides strong security, and GCM mode prevents common attacks like padding oracle attacks.

**Related terms**: [Symmetric Encryption](#symmetric-encryption), [IV](#initialization-vector-iv), [Authentication Tag](#authentication-tag)

**See also**: [Message Encryption Feature](features/message-encryption/feature-details.md), [System Design](system-design.md#cryptography)

---

### Authentication Tag

**Definition**: A cryptographic checksum (MAC - Message Authentication Code) generated during AES-GCM encryption that proves the message hasn't been tampered with.

**Why it matters**: When a message is decrypted, the authentication tag is verified. If the tag doesn't match, it means the message was modified in transit, and decryption will fail. This prevents attackers from modifying encrypted messages without detection.

**Related terms**: [AES-256-GCM](#aes-256-gcm), [Message Integrity](#message-integrity)

**See also**: [Message Encryption Feature](features/message-encryption/feature-details.md)

---

### Bcrypt

**Definition**: A password hashing function that uses a salt and multiple rounds of hashing to securely store passwords.

**Why it matters**: Passwords are never stored in plaintext. Instead, they are hashed using bcrypt with a unique salt per password. This means even if the database is compromised, attackers cannot easily recover the original passwords. Bcrypt is designed to be slow, making brute-force attacks impractical.

**Related terms**: [Password Hashing](#password-hashing), [Salt](#salt)

**See also**: [User Authentication Feature](features/user-authentication/feature-details.md)

---

### Client-Side Encryption

**Definition**: The process of encrypting data on the user's device (in the browser) before it is sent to the server.

**Why it matters**: This ensures that plaintext data never leaves the user's device. The server only receives and stores encrypted data (ciphertext), which it cannot decrypt. This is the core principle of end-to-end encryption.

**Related terms**: [End-to-End Encryption (E2EE)](#end-to-end-encryption-e2ee), [Ciphertext](#ciphertext)

**See also**: [Message Encryption Feature](features/message-encryption/feature-details.md), [File Sharing Feature](features/file-sharing/feature-details.md)

---

### Ciphertext

**Definition**: Encrypted data that appears as random, unreadable bytes. The result of encrypting plaintext.

**Why it matters**: This is what is stored on the server and transmitted over the network. Even if intercepted, ciphertext cannot be read without the decryption key. The server can only see ciphertext, never the original message content.

**Related terms**: [Plaintext](#plaintext), [Encryption](#encryption)

**See also**: [System Design](system-design.md#data-storage)

---

### Digital Signature

**Definition**: A cryptographic mechanism that uses a private key to sign data, allowing anyone with the corresponding public key to verify the signature and prove authenticity.

**Why it matters**: During key exchange, digital signatures prove that messages came from the claimed sender and haven't been modified. This prevents MITM (Man-in-the-Middle) attacks where an attacker tries to impersonate one of the parties.

**Related terms**: [Key Exchange](#key-exchange), [MITM Attack](#man-in-the-middle-mitm-attack), [RSA](#rsa)

**See also**: [Key Exchange Protocol Feature](features/key-exchange-protocol/feature-details.md)

---

### ECDH (Elliptic Curve Diffie-Hellman)

**Definition**: A key exchange protocol that allows two parties to establish a shared secret over an insecure channel using elliptic curve cryptography.

**Why it matters**: This is the method used to establish a shared session key between two users. Even though the key exchange happens over the network (which could be intercepted), the mathematical properties of ECDH ensure that only the two parties can compute the shared secret. ECDH is more efficient than traditional Diffie-Hellman while providing equivalent security.

**Related terms**: [Key Exchange](#key-exchange), [Session Key](#session-key), [Diffie-Hellman](#diffie-hellman)

**See also**: [Key Exchange Protocol Feature](features/key-exchange-protocol/feature-details.md)

---

### End-to-End Encryption (E2EE)

**Definition**: A security model where data is encrypted on the sender's device and can only be decrypted on the recipient's device. The server and any intermediaries cannot decrypt the data.

**Why it matters**: This ensures complete privacy. Even if the server is compromised, attackers cannot read user messages or files because they don't have the decryption keys. Only the sender and receiver have access to the plaintext content.

**Related terms**: [Client-Side Encryption](#client-side-encryption), [Session Key](#session-key)

**See also**: [Product Design](product-design.md#value-proposition), [System Design](system-design.md#security-architecture)

---

### Hybrid Cryptography

**Definition**: A cryptographic approach that combines asymmetric encryption (RSA) for key exchange with symmetric encryption (AES) for data encryption.

**Why it matters**: Asymmetric encryption is secure but slow, while symmetric encryption is fast but requires a shared key. Hybrid cryptography uses the best of both: RSA for securely exchanging keys, and AES for efficiently encrypting large amounts of data.

**Related terms**: [Asymmetric Encryption](#asymmetric-encryption), [Symmetric Encryption](#symmetric-encryption), [RSA](#rsa), [AES-256-GCM](#aes-256-gcm)

**See also**: [System Design](system-design.md#cryptography)

---

### IndexedDB

**Definition**: A browser-based database API that provides persistent storage for large amounts of structured data, including binary data.

**Why it matters**: This is where private keys are stored on the user's device. IndexedDB provides secure, persistent storage that survives browser restarts. Private keys never leave the device and are never sent to the server.

**Related terms**: [Private Key](#private-key), [Key Storage](#key-storage)

**See also**: [Key Generation & Storage Feature](features/key-generation-storage/feature-details.md)

---

### Initialization Vector (IV)

**Definition**: A random value used to initialize encryption. Each message uses a unique, random IV to ensure that identical plaintexts produce different ciphertexts.

**Why it matters**: Using the same IV for multiple messages with the same key would create patterns that attackers could exploit. A fresh, random IV for each message ensures that even identical messages produce different ciphertexts, preventing pattern analysis attacks.

**Related terms**: [AES-256-GCM](#aes-256-gcm), [Encryption](#encryption)

**See also**: [Message Encryption Feature](features/message-encryption/feature-details.md)

---

### Key Confirmation

**Definition**: A final message in the key exchange protocol that confirms both parties have successfully derived the same session key.

**Why it matters**: This provides assurance that the key exchange completed successfully and that both parties have the same session key. If key confirmation fails, the key exchange is aborted, preventing communication with mismatched keys.

**Related terms**: [Key Exchange](#key-exchange), [Session Key](#session-key)

**See also**: [Key Exchange Protocol Feature](features/key-exchange-protocol/feature-details.md)

---

### Key Exchange

**Definition**: The process by which two parties establish a shared secret (session key) over an insecure channel without an attacker being able to determine the secret.

**Why it matters**: Before encrypted communication can begin, both parties need the same encryption key. Key exchange allows this to happen securely even if the network is being monitored. Our system uses ECDH combined with digital signatures to ensure both security and authenticity.

**Related terms**: [ECDH](#ecdh-elliptic-curve-diffie-hellman), [Session Key](#session-key), [Digital Signature](#digital-signature)

**See also**: [Key Exchange Protocol Feature](features/key-exchange-protocol/feature-details.md)

---

### Key Storage

**Definition**: The secure storage of cryptographic keys, particularly private keys, on the client device.

**Why it matters**: Private keys must never leave the user's device or be stored on the server. Secure key storage ensures that even if the server is compromised, private keys remain safe. Our system uses Web Crypto API and IndexedDB for secure, persistent key storage.

**Related terms**: [Private Key](#private-key), [IndexedDB](#indexeddb), [Web Crypto API](#web-crypto-api)

**See also**: [Key Generation & Storage Feature](features/key-generation-storage/feature-details.md)

---

### Man-in-the-Middle (MITM) Attack

**Definition**: An attack where an attacker intercepts and potentially modifies communications between two parties without their knowledge.

**Why it matters**: Without proper defenses, an attacker could intercept key exchange messages and establish separate keys with each party, allowing them to decrypt and read all messages. Digital signatures prevent this by ensuring messages come from the authentic sender.

**Related terms**: [Digital Signature](#digital-signature), [Key Exchange](#key-exchange)

**See also**: [Key Exchange Protocol Feature](features/key-exchange-protocol/feature-details.md#mitm-protection), [Product Testing](product-testing.md#mitm-attack-demonstration)

---

### Message Integrity

**Definition**: The assurance that a message has not been altered, deleted, or corrupted during transmission or storage.

**Why it matters**: Even if an attacker cannot decrypt messages, they might try to modify them. Message integrity verification (via authentication tags in AES-GCM) ensures that any tampering is detected, and the message is rejected.

**Related terms**: [Authentication Tag](#authentication-tag), [AES-256-GCM](#aes-256-gcm)

**See also**: [Message Encryption Feature](features/message-encryption/feature-details.md)

---

### Nonce

**Definition**: A number used once - a random or sequential value that is used only once in a cryptographic operation.

**Why it matters**: Nonces prevent replay attacks by ensuring that each message is unique. Even if an attacker captures and retransmits a message, the nonce will be recognized as already used, and the message will be rejected.

**Related terms**: [Replay Attack](#replay-attack), [Sequence Number](#sequence-number)

**See also**: [Replay Protection Feature](features/replay-protection/feature-details.md)

---

### Password Hashing

**Definition**: The process of converting a password into a fixed-length string of characters (hash) using a one-way function, making it impossible to recover the original password.

**Why it matters**: Passwords are never stored in plaintext. Instead, they are hashed using bcrypt, which includes a salt and multiple rounds of hashing. This means even if the database is compromised, attackers cannot easily determine the original passwords.

**Related terms**: [Bcrypt](#bcrypt), [Salt](#salt)

**See also**: [User Authentication Feature](features/user-authentication/feature-details.md)

---

### Plaintext

**Definition**: The original, unencrypted data that is readable and meaningful.

**Why it matters**: In our system, plaintext only exists on the user's device. Once encrypted, it becomes ciphertext. The server never sees plaintext, ensuring complete privacy.

**Related terms**: [Ciphertext](#ciphertext), [Encryption](#encryption)

**See also**: [System Design](system-design.md#security-architecture)

---

### Private Key

**Definition**: A secret cryptographic key that must be kept confidential. Used for decryption and digital signing.

**Why it matters**: Private keys are the most sensitive data in the system. They must never leave the user's device or be stored on the server. If a private key is compromised, all messages encrypted with the corresponding public key can be decrypted.

**Related terms**: [Public Key](#public-key), [Key Storage](#key-storage), [RSA](#rsa)

**See also**: [Key Generation & Storage Feature](features/key-generation-storage/feature-details.md)

---

### Public Key

**Definition**: A cryptographic key that can be shared publicly. Used for encryption and signature verification.

**Why it matters**: Public keys are registered with the server and shared with other users. They are used to encrypt messages and verify digital signatures. Unlike private keys, they can be safely shared.

**Related terms**: [Private Key](#private-key), [RSA](#rsa)

**See also**: [Key Generation & Storage Feature](features/key-generation-storage/feature-details.md)

---

### Replay Attack

**Definition**: An attack where an attacker captures a valid message and retransmits it later to achieve an unauthorized effect.

**Why it matters**: Without protection, an attacker could capture and replay messages, potentially causing actions to be repeated or old messages to be accepted as new. Our system prevents this using nonces, timestamps, and sequence numbers.

**Related terms**: [Nonce](#nonce), [Sequence Number](#sequence-number), [Timestamp](#timestamp)

**See also**: [Replay Protection Feature](features/replay-protection/feature-details.md), [Product Testing](product-testing.md#replay-attack-demonstration)

---

### RSA

**Definition**: Rivest-Shamir-Adleman, an asymmetric encryption algorithm. In our system, we use RSA-2048, meaning keys are 2048 bits long.

**Why it matters**: RSA is used for generating key pairs (public/private keys) during user registration. The 2048-bit key size provides strong security while being computationally efficient. RSA keys are used for digital signatures during key exchange.

**Related terms**: [Asymmetric Encryption](#asymmetric-encryption), [Public Key](#public-key), [Private Key](#private-key)

**See also**: [Key Generation & Storage Feature](features/key-generation-storage/feature-details.md)

---

### Salt

**Definition**: A random value added to a password before hashing to ensure that identical passwords produce different hashes.

**Why it matters**: Salts prevent rainbow table attacks where attackers use precomputed hash tables. Each password gets a unique salt, so even if two users have the same password, their hashes will be different.

**Related terms**: [Password Hashing](#password-hashing), [Bcrypt](#bcrypt)

**See also**: [User Authentication Feature](features/user-authentication/feature-details.md)

---

### Sequence Number

**Definition**: A counter that increments with each message, ensuring messages are processed in order and duplicates are detected.

**Why it matters**: Sequence numbers help prevent replay attacks by ensuring that each message has a unique identifier. If a message with a sequence number that's already been processed is received, it's rejected as a potential replay.

**Related terms**: [Replay Attack](#replay-attack), [Nonce](#nonce)

**See also**: [Replay Protection Feature](features/replay-protection/feature-details.md)

---

### Session Key

**Definition**: A symmetric encryption key derived during key exchange that is used to encrypt and decrypt messages for a specific communication session.

**Why it matters**: Session keys are used for efficient symmetric encryption of messages. They are derived from the key exchange and are unique to each pair of communicating users. Session keys are never stored on the server.

**Related terms**: [Key Exchange](#key-exchange), [Symmetric Encryption](#symmetric-encryption), [AES-256-GCM](#aes-256-gcm)

**See also**: [Key Exchange Protocol Feature](features/key-exchange-protocol/feature-details.md)

---

### STRIDE

**Definition**: A threat modeling framework that categorizes threats into six types: Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, and Elevation of Privilege.

**Why it matters**: STRIDE helps systematically identify security threats in the system. By analyzing each category, we can ensure comprehensive threat coverage and implement appropriate countermeasures.

**Related terms**: [Threat Modeling](#threat-modeling)

**See also**: [Threat Modeling Feature](features/threat-modeling/feature-details.md)

---

### Symmetric Encryption

**Definition**: A type of encryption where the same key is used for both encryption and decryption.

**Why it matters**: Symmetric encryption (AES-256-GCM) is fast and efficient for encrypting large amounts of data. It's used for message and file encryption after a session key has been established through key exchange.

**Related terms**: [Asymmetric Encryption](#asymmetric-encryption), [AES-256-GCM](#aes-256-gcm), [Session Key](#session-key)

**See also**: [Message Encryption Feature](features/message-encryption/feature-details.md)

---

### Threat Modeling

**Definition**: The process of identifying, categorizing, and analyzing potential security threats to a system.

**Why it matters**: Threat modeling helps proactively identify security vulnerabilities before they are exploited. Using STRIDE, we systematically analyze threats and ensure appropriate defenses are in place.

**Related terms**: [STRIDE](#stride)

**See also**: [Threat Modeling Feature](features/threat-modeling/feature-details.md)

---

### Timestamp

**Definition**: A value indicating when a message was created or sent, typically in Unix timestamp format.

**Why it matters**: Timestamps help prevent replay attacks by ensuring that old messages are rejected. Messages with timestamps that are too old (beyond a threshold) are considered invalid and rejected.

**Related terms**: [Replay Attack](#replay-attack), [Nonce](#nonce)

**See also**: [Replay Protection Feature](features/replay-protection/feature-details.md)

---

### Web Crypto API

**Definition**: A browser API that provides cryptographic operations including key generation, encryption, decryption, and digital signatures.

**Why it matters**: This is the primary cryptographic library used in our system. It provides secure, standardized cryptographic operations directly in the browser without requiring external libraries. All key generation and encryption operations use the Web Crypto API.

**Related terms**: [Client-Side Encryption](#client-side-encryption), [Key Generation](#key-generation)

**See also**: [Key Generation & Storage Feature](features/key-generation-storage/feature-details.md), [System Design](system-design.md#cryptography)

---

## Quick reference: Common term categories

- **Cryptographic Concepts**: AES-256-GCM, RSA, ECDH, Hybrid Cryptography, Symmetric/Asymmetric Encryption
- **Security Mechanisms**: Digital Signature, Authentication Tag, Message Integrity, Replay Attack Protection
- **Key Management**: Key Exchange, Session Key, Private Key, Public Key, Key Storage
- **Attack Types**: MITM Attack, Replay Attack
- **Security Analysis**: STRIDE, Threat Modeling
- **Storage & Infrastructure**: IndexedDB, Web Crypto API, Client-Side Encryption

---

## Tips for using this dictionary

1. **Cross-reference**: Terms link to related concepts and detailed documentation
2. **Context matters**: Definitions focus on how terms apply to this specific system
3. **See also**: Follow links to detailed feature documentation for implementation specifics
4. **Keep updated**: This dictionary should evolve as the system is developed and refined

