/**
 * Client-side encryption for sensitive healthcare data
 * Uses AES-256-GCM for authenticated encryption
 *
 * SECURITY NOTES:
 * - Encryption key stored in localStorage (persists across browser restarts)
 * - Uses Web Crypto API (FIPS 140-2 compliant in modern browsers)
 * - This is defense-in-depth; not a substitute for server-side security
 * - For production, key derivation from user credentials (post-database migration)
 */

const ENCRYPTION_ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256; // AES-256
const IV_LENGTH = 12; // 96 bits recommended for GCM
const SESSION_KEY_NAME = 'auditready_encryption_key';

/**
 * Check if Web Crypto API encryption is available
 */
export function isEncryptionAvailable(): boolean {
  return !!(
    typeof window !== 'undefined' &&
    window.crypto &&
    window.crypto.subtle
  );
}

/**
 * Generate a new encryption key or retrieve existing from localStorage.
 * Storing in localStorage (not sessionStorage) ensures encrypted carer data
 * survives browser close/reopen — critical for multi-session pilot use.
 */
async function getOrCreateEncryptionKey(): Promise<CryptoKey> {
  // Try to retrieve existing key from localStorage
  const storedKeyData = localStorage.getItem(SESSION_KEY_NAME);

  if (storedKeyData) {
    try {
      const keyData = JSON.parse(storedKeyData);
      const importedKey = await crypto.subtle.importKey(
        'jwk',
        keyData,
        { name: ENCRYPTION_ALGORITHM, length: KEY_LENGTH },
        true,
        ['encrypt', 'decrypt']
      );
      return importedKey;
    } catch (error) {
      console.warn('Failed to import stored key, generating new one:', error);
      // Fall through to generate new key
    }
  }

  // Generate new key
  const key = await crypto.subtle.generateKey(
    {
      name: ENCRYPTION_ALGORITHM,
      length: KEY_LENGTH,
    },
    true, // extractable
    ['encrypt', 'decrypt']
  );

  // Persist in localStorage so it survives browser restarts
  const exportedKey = await crypto.subtle.exportKey('jwk', key);
  localStorage.setItem(SESSION_KEY_NAME, JSON.stringify(exportedKey));

  return key;
}

/**
 * Encrypt plaintext data
 * @param plaintext - The data to encrypt (will be converted to string if not already)
 * @returns Base64-encoded encrypted data with IV prepended
 */
export async function encryptData(plaintext: string): Promise<string> {
  if (!isEncryptionAvailable()) {
    console.warn('Encryption not available, storing data unencrypted');
    return plaintext;
  }

  try {
    const key = await getOrCreateEncryptionKey();

    // Generate random IV (Initialization Vector)
    const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));

    // Encode plaintext as UTF-8
    const encodedText = new TextEncoder().encode(plaintext);

    // Encrypt
    const ciphertext = await crypto.subtle.encrypt(
      {
        name: ENCRYPTION_ALGORITHM,
        iv: iv,
      },
      key,
      encodedText
    );

    // Combine IV + ciphertext
    const combined = new Uint8Array(iv.length + ciphertext.byteLength);
    combined.set(iv, 0);
    combined.set(new Uint8Array(ciphertext), iv.length);

    // Convert to base64 for storage
    return arrayBufferToBase64(combined);
  } catch (error) {
    console.error('Encryption failed:', error);
    throw new Error('Failed to encrypt data');
  }
}

/**
 * Decrypt encrypted data
 * @param encryptedData - Base64-encoded encrypted data with IV prepended
 * @returns Decrypted plaintext
 */
export async function decryptData(encryptedData: string): Promise<string> {
  if (!isEncryptionAvailable()) {
    console.warn('Encryption not available, returning data as-is');
    return encryptedData;
  }

  try {
    const key = await getOrCreateEncryptionKey();

    // Decode base64 to bytes
    const combined = base64ToArrayBuffer(encryptedData);

    // Extract IV and ciphertext
    const iv = combined.slice(0, IV_LENGTH);
    const ciphertext = combined.slice(IV_LENGTH);

    // Decrypt
    const decrypted = await crypto.subtle.decrypt(
      {
        name: ENCRYPTION_ALGORITHM,
        iv: iv,
      },
      key,
      ciphertext
    );

    // Decode UTF-8
    return new TextDecoder().decode(decrypted);
  } catch (error) {
    console.error('Decryption failed:', error);
    throw new Error('Failed to decrypt data - data may be corrupted or key mismatch');
  }
}

/**
 * Clear the encryption key from localStorage.
 * This will make existing encrypted data unrecoverable — only call on full data wipe.
 */
export function clearEncryptionKey(): void {
  localStorage.removeItem(SESSION_KEY_NAME);
}

/**
 * Re-encrypt data with a new key
 * Useful for key rotation scenarios
 */
export async function reEncryptData(encryptedData: string): Promise<string> {
  // Decrypt with old key
  const plaintext = await decryptData(encryptedData);

  // Clear old key
  clearEncryptionKey();

  // Encrypt with new key
  return await encryptData(plaintext);
}

// Helper functions for base64 encoding/decoding

function arrayBufferToBase64(buffer: Uint8Array): string {
  let binary = '';
  const len = buffer.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(buffer[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): Uint8Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Test encryption/decryption functionality
 * @returns true if encryption is working correctly
 */
export async function testEncryption(): Promise<boolean> {
  if (!isEncryptionAvailable()) {
    return false;
  }

  try {
    const testData = 'Test data for encryption validation';
    const encrypted = await encryptData(testData);
    const decrypted = await decryptData(encrypted);
    return decrypted === testData;
  } catch (error) {
    console.error('Encryption test failed:', error);
    return false;
  }
}
