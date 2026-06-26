/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const ALGORITHM = 'AES-GCM';
const PBKDF2_ITERATIONS = 100000;
const KEY_LENGTH_BITS = 256;
const FIXED_SALT = new TextEncoder().encode('lendswift_fixed_secure_salt_value');

/**
 * Derives a CryptoKey for AES-GCM from a static password passphrase.
 */
async function deriveKey(passphrase: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const rawKey = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: FIXED_SALT,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    rawKey,
    { name: ALGORITHM, length: KEY_LENGTH_BITS },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts a plaintext string into a base64 encoded payload holding both initialization vector and ciphertext.
 */
export async function encryptData(plaintext: string, passphrase = 'lendswift-static-passphrase-gcm-key'): Promise<string> {
  try {
    const key = await deriveKey(passphrase);
    // 12 bytes IV is standard and highly performant for AES-GCM
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const plaintextBytes = new TextEncoder().encode(plaintext);

    const ciphertextBuffer = await window.crypto.subtle.encrypt(
      {
        name: ALGORITHM,
        iv
      },
      key,
      plaintextBytes
    );

    const ciphertextBytes = new Uint8Array(ciphertextBuffer);
    
    // Create combined array: [IV (12) | Ciphertext (n)]
    const combined = new Uint8Array(iv.length + ciphertextBytes.length);
    combined.set(iv, 0);
    combined.set(ciphertextBytes, iv.length);

    // Convert binary to base64
    let binary = '';
    for (let i = 0; i < combined.byteLength; i++) {
      binary += String.fromCharCode(combined[i]);
    }
    return btoa(binary);
  } catch (error) {
    console.error('LendSwift core encryption failure:', error);
    throw new Error('Secure encryption failure');
  }
}

/**
 * Decrypts a base64 encoded payload housing IV and ciphertext back into plaintext.
 */
export async function decryptData(encryptedBase64: string, passphrase = 'lendswift-static-passphrase-gcm-key'): Promise<string> {
  try {
    const key = await deriveKey(passphrase);
    
    // Decode base64
    const binaryString = atob(encryptedBase64);
    const combined = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      combined[i] = binaryString.charCodeAt(i);
    }

    if (combined.length < 13) {
      throw new Error('Encrypted payload too short to contain IV and ciphertext');
    }

    const iv = combined.slice(0, 12);
    const ciphertext = combined.slice(12);

    const decryptedBuffer = await window.crypto.subtle.decrypt(
      {
        name: ALGORITHM,
        iv
      },
      key,
      ciphertext
    );

    return new TextDecoder().decode(decryptedBuffer);
  } catch (error) {
    console.error('LendSwift core decryption failure:', error);
    throw new Error('Draft payload is corrupted, unreadable, or invalid passphrase used');
  }
}
