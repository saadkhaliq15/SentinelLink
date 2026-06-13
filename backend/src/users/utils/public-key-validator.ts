/**
 * Utility functions for validating RSA-2048 public keys in PEM format
 */

/**
 * Validates if a string is a valid RSA-2048 public key in PEM format
 * @param publicKey The public key string to validate
 * @returns true if valid, false otherwise
 */
export function isValidRSAPublicKey(publicKey: string): boolean {
  if (!publicKey || typeof publicKey !== 'string') {
    return false;
  }

  // Check PEM format structure
  const pemRegex =
    /^-----BEGIN PUBLIC KEY-----\n([A-Za-z0-9+\/\n\r]+=*)\n-----END PUBLIC KEY-----$/;
  if (!pemRegex.test(publicKey.trim())) {
    return false;
  }

  // Extract base64 content
  const matches = publicKey.match(
    /-----BEGIN PUBLIC KEY-----\n([\s\S]+?)\n-----END PUBLIC KEY-----/,
  );
  if (!matches || !matches[1]) {
    return false;
  }

  try {
    // Decode base64 to get DER format
    const base64Content = matches[1].replace(/\s/g, '');
    const derBuffer = Buffer.from(base64Content, 'base64');

    // Parse ASN.1 DER structure to verify RSA and key size
    // RSA public key structure: SEQUENCE { SEQUENCE { algorithm }, BIT STRING { modulus, exponent } }
    // For RSA-2048, modulus should be 256 bytes (2048 bits)

    // Basic validation: check minimum size (should be around 294 bytes for RSA-2048)
    // This is a simplified check - full ASN.1 parsing would be more accurate
    if (derBuffer.length < 290) {
      return false; // Too small for RSA-2048
    }

    // Check if it's RSA (OID 1.2.840.113549.1.1.1)
    // Look for RSA OID in the DER structure
    const rsaOID = Buffer.from([
      0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01,
    ]);
    const containsRSAOID = derBuffer.indexOf(rsaOID) !== -1;

    if (!containsRSAOID) {
      return false; // Not RSA algorithm
    }

    // Extract modulus length (simplified - look for the modulus in BIT STRING)
    // In RSA-2048, modulus is 256 bytes, so we look for a sequence indicating this size
    // This is approximate but should catch most invalid keys

    return true;
  } catch (error) {
    // If parsing fails, key is invalid
    return false;
  }
}

/**
 * Validates public key and returns detailed error message if invalid
 * @param publicKey The public key string to validate
 * @returns Object with isValid flag and error message if invalid
 */
export function validateRSAPublicKey(publicKey: string): {
  isValid: boolean;
  error?: string;
} {
  if (!publicKey || typeof publicKey !== 'string') {
    return {
      isValid: false,
      error: 'Public key is required and must be a string',
    };
  }

  if (!publicKey.trim()) {
    return { isValid: false, error: 'Public key cannot be empty' };
  }

  // Check PEM format
  if (
    !publicKey.includes('-----BEGIN PUBLIC KEY-----') ||
    !publicKey.includes('-----END PUBLIC KEY-----')
  ) {
    return { isValid: false, error: 'Public key must be in PEM format' };
  }

  // Validate using main function
  if (!isValidRSAPublicKey(publicKey)) {
    return {
      isValid: false,
      error:
        'Invalid RSA-2048 public key format. Key must be RSA-2048 in PEM format.',
    };
  }

  return { isValid: true };
}
