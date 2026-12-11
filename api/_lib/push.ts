// Owlget Web Push — free, standard, no push vendor.
//
// Implements the two open standards behind browser push alerts with
// WebCrypto only (no dependency, no paid service):
//   * VAPID (RFC 8292): the server identifies itself to the browser's
//     push service with an ES256 JWT signed by the owner's VAPID
//     private key; the matching public key is what the browser used
//     as `applicationServerKey` when it subscribed.
//   * Message encryption (RFC 8291, aes128gcm content encoding,
//     RFC 8188): each payload is encrypted to the subscription's own
//     p256dh/auth keys, so the push service (Google/Mozilla/Apple)
//     only ever relays ciphertext.
//
// Keys are the usual base64url pair every VAPID tool produces:
// public = 65-byte uncompressed P-256 point, private = 32-byte scalar.
// The owner can generate a pair in Admin (generateVapidKeyPair) or
// paste their own / set VAPID_PUBLIC_KEY + VAPID_PRIVATE_KEY env vars.

type SubtleKey = Awaited<ReturnType<typeof crypto.subtle.importKey>>;
type SubtleKeyPair = { publicKey: SubtleKey; privateKey: SubtleKey };

export type VapidKeys = { publicKey: string; privateKey: string; subject: string };
export type PushSubscriptionKeys = { endpoint: string; p256dh: string; auth: string };
export type PushPayload = { title: string; body: string; url?: string; tag?: string };
export type PushSendResult =
  | { ok: true; status: number }
  | { ok: false; status: number | null; expired: boolean; error: string };

const enc = new TextEncoder();

export function base64UrlEncode(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function base64UrlDecode(text: string): Uint8Array {
  const padded = text.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (text.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** A VAPID public key is a 65-byte uncompressed P-256 point (0x04…). */
export function isValidVapidPublicKey(key: string): boolean {
  try {
    const raw = base64UrlDecode(key.trim());
    return raw.length === 65 && raw[0] === 0x04;
  } catch {
    return false;
  }
}

/** A VAPID private key is the 32-byte P-256 scalar, base64url. */
export function isValidVapidPrivateKey(key: string): boolean {
  try {
    return base64UrlDecode(key.trim()).length === 32;
  } catch {
    return false;
  }
}

/** Generate a fresh VAPID key pair (owner one-tap in Admin). */
export async function generateVapidKeyPair(): Promise<{ publicKey: string; privateKey: string }> {
  const pair = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as SubtleKeyPair;
  const rawPublic = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const jwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  if (!jwk.d) throw new Error("Key generation failed — try again.");
  return { publicKey: base64UrlEncode(rawPublic), privateKey: jwk.d };
}

async function importVapidPrivateKey(keys: VapidKeys): Promise<SubtleKey> {
  const raw = base64UrlDecode(keys.publicKey);
  const x = base64UrlEncode(raw.slice(1, 33));
  const y = base64UrlEncode(raw.slice(33, 65));
  return crypto.subtle.importKey(
    "jwk",
    { kty: "EC", crv: "P-256", x, y, d: keys.privateKey, ext: true },
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"],
  );
}

/** RFC 8292 VAPID authorization header value for one push endpoint. */
export async function vapidAuthorization(keys: VapidKeys, endpoint: string): Promise<string> {
  const aud = new URL(endpoint).origin;
  const header = base64UrlEncode(enc.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = base64UrlEncode(
    enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: keys.subject })),
  );
  const signingInput = `${header}.${claims}`;
  const key = await importVapidPrivateKey(keys);
  const sig = new Uint8Array(
    await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(signingInput)),
  );
  return `vapid t=${signingInput}.${base64UrlEncode(sig)}, k=${keys.publicKey}`;
}

async function hkdf(ikm: Uint8Array, salt: Uint8Array, info: Uint8Array, length: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", ikm.buffer as ArrayBuffer, "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt: salt.buffer as ArrayBuffer, info: info.buffer as ArrayBuffer },
    key,
    length * 8,
  );
  return new Uint8Array(bits);
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/**
 * RFC 8291 aes128gcm encryption of one payload to one subscription.
 * Returns the exact request body a push service expects:
 * salt(16) || record-size uint32 || key-id length || sender public
 * key || AES-128-GCM ciphertext (payload + 0x02 final-record pad).
 */
export async function encryptPushPayload(sub: PushSubscriptionKeys, payload: string): Promise<Uint8Array> {
  const uaPublic = base64UrlDecode(sub.p256dh);
  const authSecret = base64UrlDecode(sub.auth);
  if (uaPublic.length !== 65 || uaPublic[0] !== 0x04) throw new Error("Subscription p256dh key is malformed.");
  if (authSecret.length < 16) throw new Error("Subscription auth secret is malformed.");

  const ephemeral = (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, [
    "deriveBits",
  ])) as SubtleKeyPair;
  const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", ephemeral.publicKey));
  const uaKey = await crypto.subtle.importKey(
    "raw",
    uaPublic.buffer as ArrayBuffer,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );
  const ecdhSecret = new Uint8Array(
    await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, ephemeral.privateKey, 256),
  );

  // RFC 8291 §3.3: combine the ECDH secret with the auth secret.
  const keyInfo = concatBytes([enc.encode("WebPush: info"), new Uint8Array([0]), uaPublic, asPublic]);
  const ikm = await hkdf(ecdhSecret, authSecret, keyInfo, 32);

  // RFC 8188 aes128gcm key/nonce derivation from a random salt.
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(ikm, salt, concatBytes([enc.encode("Content-Encoding: aes128gcm"), new Uint8Array([0])]), 16);
  const nonce = await hkdf(ikm, salt, concatBytes([enc.encode("Content-Encoding: nonce"), new Uint8Array([0])]), 12);

  const aesKey = await crypto.subtle.importKey("raw", cek.buffer as ArrayBuffer, { name: "AES-GCM" }, false, ["encrypt"]);
  const plaintext = concatBytes([enc.encode(payload), new Uint8Array([0x02])]);
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv: nonce.buffer as ArrayBuffer, tagLength: 128 },
      aesKey,
      plaintext.buffer as ArrayBuffer,
    ),
  );

  const header = new Uint8Array(16 + 4 + 1 + asPublic.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, 4096);
  header[20] = asPublic.length;
  header.set(asPublic, 21);
  return concatBytes([header, ciphertext]);
}

/**
 * Send one push message. `expired` is true when the push service says
 * the subscription is gone (404/410) — the caller deletes that row.
 * Never throws for a network/HTTP failure; the result says what
 * happened so the UI can report it honestly.
 */
export async function sendWebPush(
  keys: VapidKeys,
  sub: PushSubscriptionKeys,
  payload: PushPayload,
  ttlSeconds = 24 * 3600,
): Promise<PushSendResult> {
  let body: Uint8Array;
  let authorization: string;
  try {
    body = await encryptPushPayload(sub, JSON.stringify(payload));
    authorization = await vapidAuthorization(keys, sub.endpoint);
  } catch (e) {
    return { ok: false, status: null, expired: false, error: e instanceof Error ? e.message : "Push encryption failed." };
  }
  let res: Response;
  try {
    res = await fetch(sub.endpoint, {
      method: "POST",
      headers: {
        Authorization: authorization,
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        TTL: String(ttlSeconds),
        Urgency: "normal",
      },
      body: body.buffer as ArrayBuffer,
    });
  } catch {
    return { ok: false, status: null, expired: false, error: "Could not reach the browser's push service." };
  }
  if (res.status >= 200 && res.status < 300) return { ok: true, status: res.status };
  const expired = res.status === 404 || res.status === 410;
  return {
    ok: false,
    status: res.status,
    expired,
    error: expired
      ? "This device's push subscription has expired and was removed."
      : `The push service refused the message (HTTP ${res.status}).`,
  };
}
