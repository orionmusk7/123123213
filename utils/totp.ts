
/**
 * Simple TOTP implementation using built-in Crypto API
 * Generates a 6-digit code based on a 30-second interval.
 */

function base32ToUint8Array(base32: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const cleanBase32 = base32.toUpperCase().replace(/=+$/, '');
  const len = cleanBase32.length;
  const res = new Uint8Array(Math.floor((len * 5) / 8));
  let bits = 0;
  let val = 0;
  let index = 0;

  for (let i = 0; i < len; i++) {
    const char = cleanBase32[i];
    const charVal = alphabet.indexOf(char);
    if (charVal === -1) continue;
    val = (val << 5) | charVal;
    bits += 5;
    if (bits >= 8) {
      res[index++] = (val >> (bits - 8)) & 0xff;
      bits -= 8;
    }
  }
  return res;
}

export async function generateTOTP(secret: string): Promise<string> {
  if (!secret || secret.trim() === '') return '------';
  
  try {
    const key = base32ToUint8Array(secret);
    const epoch = Math.floor(Date.now() / 1000);
    const counter = Math.floor(epoch / 30);
    
    // Counter to 8-byte buffer (big endian)
    const counterBuffer = new Uint8Array(8);
    let tmp = counter;
    for (let i = 7; i >= 0; i--) {
      counterBuffer[i] = tmp & 0xff;
      tmp >>= 8;
    }

    const cryptoKey = await window.crypto.subtle.importKey(
      'raw',
      key,
      { name: 'HMAC', hash: 'SHA-1' },
      false,
      ['sign']
    );

    const hmac = await window.crypto.subtle.sign('HMAC', cryptoKey, counterBuffer);
    const hmacResult = new Uint8Array(hmac);
    const offset = hmacResult[hmacResult.length - 1] & 0xf;
    const binary =
      ((hmacResult[offset] & 0x7f) << 24) |
      ((hmacResult[offset + 1] & 0xff) << 16) |
      ((hmacResult[offset + 2] & 0xff) << 8) |
      (hmacResult[offset + 3] & 0xff);

    const otp = (binary % 1000000).toString();
    return otp.padStart(6, '0');
  } catch (e) {
    return 'ERR!';
  }
}

export function getTOTPTimeRemaining(): number {
  return 30 - (Math.floor(Date.now() / 1000) % 30);
}
