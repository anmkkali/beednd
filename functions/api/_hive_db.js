const BLOCKED_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.uk',
  'yahoo.co.in',
  'ymail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'aol.com',
  'proton.me',
  'protonmail.com',
  'zoho.com',
  'gmx.com',
  'mail.com',
  'yandex.com',
  'mailinator.com',
  'tempmail.com',
  'guerrillamail.com',
  '10minutemail.com',
  'yopmail.com',
]);

let schemaInitialized = false;

export async function ensureHiveTables(db) {
  if (!db || schemaInitialized) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS brand_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      brand_name TEXT NOT NULL,
      brand_domain TEXT NOT NULL DEFAULT '',
      website_url TEXT NOT NULL DEFAULT '',
      designation TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT 'Global / Worldwide',
      plan_tier TEXT NOT NULL DEFAULT 'starter',
      plan_status TEXT NOT NULL DEFAULT 'free_launch',
      card_brand TEXT NOT NULL DEFAULT '',
      card_last4 TEXT NOT NULL DEFAULT '',
      auto_renew INTEGER NOT NULL DEFAULT 0,
      is_verified INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      last_login_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS auth_otps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      otp_hash TEXT NOT NULL,
      payload_json TEXT NOT NULL DEFAULT '{}',
      expires_at TEXT NOT NULL,
      used_at TEXT
    )`,
    `CREATE TABLE IF NOT EXISTS brand_sessions (
      session_token TEXT PRIMARY KEY,
      account_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS hive_deals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      account_id INTEGER NOT NULL,
      submission_id INTEGER NOT NULL DEFAULT 0,
      brand_id TEXT NOT NULL DEFAULT '',
      deal_slug TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      badge_text TEXT NOT NULL DEFAULT '',
      code TEXT NOT NULL DEFAULT '',
      claim_url TEXT NOT NULL,
      source_url TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT 'Global / Worldwide',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS deal_analytics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      deal_slug TEXT NOT NULL DEFAULT '',
      brand_id TEXT NOT NULL DEFAULT '',
      event_type TEXT NOT NULL,
      country TEXT NOT NULL DEFAULT 'XX',
      created_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_deal_analytics_brand ON deal_analytics(brand_id, event_type)`,
    `CREATE INDEX IF NOT EXISTS idx_deal_analytics_slug ON deal_analytics(deal_slug, event_type)`,
  ];

  for (const sql of statements) {
    await db.prepare(sql).run();
  }
  try {
    await db.prepare("ALTER TABLE brand_accounts ADD COLUMN password_hash TEXT NOT NULL DEFAULT ''").run();
  } catch {}
  schemaInitialized = true;
}

export async function hashPassword(password, existingSaltHex = '') {
  const saltBytes = existingSaltHex
    ? new Uint8Array(existingSaltHex.match(/.{2}/g).map((b) => parseInt(b, 16)))
    : crypto.getRandomValues(new Uint8Array(16));
  const saltHex = Array.from(saltBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(String(password)),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  const hashHex = Array.from(new Uint8Array(bits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${saltHex}:${hashHex}`;
}

export async function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [saltHex] = storedHash.split(':');
  const check = await hashPassword(password, saltHex);
  return check === storedHash;
}

export function isBlockedPublicEmail(email) {
  const parts = String(email || '').trim().toLowerCase().split('@');
  if (parts.length !== 2 || !parts[1]) return true;
  return BLOCKED_EMAIL_DOMAINS.has(parts[1]);
}

export function extractDomain(input) {
  try {
    const raw = String(input || '').trim();
    const url = raw.includes('://') ? new URL(raw) : new URL(`https://${raw}`);
    return url.hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

export function slugifyBrand(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export async function sha256Hex(value) {
  const bytes = new TextEncoder().encode(String(value));
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function parseCookie(request, name) {
  const header = request.headers.get('Cookie') || '';
  const pairs = header.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return '';
}

export function buildSessionCookie(token, maxAgeSeconds = 60 * 60 * 24 * 30) {
  return `beednd_hive_session=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

export function clearSessionCookie() {
  return 'beednd_hive_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
}

export async function getSessionAccount(request, db) {
  if (!db) return null;
  await ensureHiveTables(db);
  const token = parseCookie(request, 'beednd_hive_session');
  if (!token) return null;
  const now = new Date().toISOString();
  const row = await db
    .prepare(
      `SELECT a.* FROM brand_sessions s
       JOIN brand_accounts a ON a.id = s.account_id
       WHERE s.session_token = ?1 AND s.expires_at > ?2
       LIMIT 1`
    )
    .bind(token, now)
    .first();
  return row || null;
}
