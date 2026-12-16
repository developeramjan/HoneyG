// Zero-plaintext PBKDF2-HMAC-SHA256 Master Password verifier.
// No plaintext passcode is ever stored in source code, bundles, or storage.

interface MasterVaultRecord {
  v: 1;
  iterations: number;
  saltHex: string;
  hashHex: string;
}

const VAULT_STORAGE_KEY = 'mk_erp_master_vault_v1';

// Precomputed PBKDF2-HMAC-SHA256 (600,000 iterations, 16-byte random salt).
const DEFAULT_VAULT: MasterVaultRecord = {
  v: 1,
  iterations: 600_000,
  saltHex: '533058ace54ebdea9b99e12d8b780885',
  hashHex: '8266ad5a76d14313f09b4ad2baae9b64c5cfe2c65cc3644ac0ad3c4dd16005ad',
};

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const clean = hex.trim();
  const buffer = new ArrayBuffer(clean.length / 2);
  const out = new Uint8Array(buffer);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function derivePbkdf2Sha256(
  secret: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number
): Promise<Uint8Array<ArrayBuffer>> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return new Uint8Array(bits);
}

function loadActiveVault(): MasterVaultRecord {
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return DEFAULT_VAULT;
    const parsed = JSON.parse(raw) as Partial<MasterVaultRecord>;
    if (
      parsed.v === 1 &&
      typeof parsed.iterations === 'number' &&
      parsed.iterations >= 100_000 &&
      typeof parsed.saltHex === 'string' &&
      parsed.saltHex.length === 32 &&
      typeof parsed.hashHex === 'string' &&
      parsed.hashHex.length === 64
    ) {
      return parsed as MasterVaultRecord;
    }
  } catch {
    // Fall back to default verifier if storage is unavailable
  }
  return DEFAULT_VAULT;
}

export async function verifyMasterPasscode(input: string): Promise<boolean> {
  const normalized = input.trim();
  if (!normalized || typeof crypto === 'undefined' || !crypto.subtle) {
    return false;
  }
  const vault = loadActiveVault();
  const saltBytes = hexToBytes(vault.saltHex);
  const expectedBytes = hexToBytes(vault.hashHex);
  const derivedBytes = await derivePbkdf2Sha256(
    normalized,
    saltBytes,
    vault.iterations
  );
  return constantTimeEqual(derivedBytes, expectedBytes);
}

export async function rotateMasterPasscode(
  currentPasscode: string,
  nextPasscode: string
): Promise<{ ok: boolean; error?: string }> {
  const cleanNext = nextPasscode.trim();
  if (cleanNext.length < 6) {
    return {
      ok: false,
      error: 'নতুন মাস্টার পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।',
    };
  }

  const validCurrent = await verifyMasterPasscode(currentPasscode);
  if (!validCurrent) {
    return {
      ok: false,
      error: 'বর্তমান মাস্টার পাসওয়ার্ড সঠিক নয়।',
    };
  }

  const saltBuffer = new ArrayBuffer(16);
  const saltBytes = new Uint8Array(saltBuffer);
  crypto.getRandomValues(saltBytes);
  const derivedBytes = await derivePbkdf2Sha256(cleanNext, saltBytes, 600_000);

  const nextVault: MasterVaultRecord = {
    v: 1,
    iterations: 600_000,
    saltHex: bytesToHex(saltBytes),
    hashHex: bytesToHex(derivedBytes),
  };

  try {
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(nextVault));
  } catch {
    return {
      ok: false,
      error: 'ব্রাউজার স্টোরেজে নতুন এনক্রিপ্টেড কী সংরক্ষণ করা যায়নি।',
    };
  }

  return { ok: true };
}
