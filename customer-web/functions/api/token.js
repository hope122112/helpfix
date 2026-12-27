let cachedKey;
let cachedPem;

function bytes(value) {
  return new TextEncoder().encode(value);
}

function concat(...parts) {
  const output = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

function asn1Length(length) {
  if (length < 128) return Uint8Array.of(length);
  const values = [];
  for (let value = length; value > 0; value >>>= 8) values.unshift(value & 255);
  return Uint8Array.of(0x80 | values.length, ...values);
}

function asn1(tag, content) {
  return concat(Uint8Array.of(tag), asn1Length(content.length), content);
}

function decodePem(pem) {
  const match = pem.trim().match(/^-----BEGIN ([A-Z ]+)-----([\s\S]*?)-----END \1-----$/);
  if (!match) throw new Error('JAAS_PRIVATE_KEY is not a PEM private key.');
  const der = Uint8Array.from(atob(match[2].replace(/\s/g, '')), (char) => char.charCodeAt(0));
  if (match[1] === 'PRIVATE KEY') return der;
  if (match[1] !== 'RSA PRIVATE KEY') throw new Error('JAAS_PRIVATE_KEY must be an RSA private key.');

  const algorithm = Uint8Array.of(
    0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00,
  );
  const version = Uint8Array.of(0x02, 0x01, 0x00);
  return asn1(0x30, concat(version, algorithm, asn1(0x04, der)));
}

function base64Url(input) {
  let binary = '';
  for (const byte of input) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

async function signingKey(pem) {
  if (!cachedKey || cachedPem !== pem) {
    cachedKey = crypto.subtle.importKey(
      'pkcs8',
      decodePem(pem),
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['sign'],
    );
    cachedPem = pem;
  }
  return cachedKey;
}

async function createToken(room, name, env) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', kid: env.JAAS_KEY_ID, typ: 'JWT' };
  const payload = {
    aud: 'jitsi',
    iss: 'chat',
    sub: env.JAAS_APP_ID,
    room,
    nbf: now - 5,
    exp: now + 3600,
    context: {
      user: { id: crypto.randomUUID(), name, moderator: false },
      features: { recording: false, livestreaming: false, transcription: false },
    },
  };
  const message = `${base64Url(bytes(JSON.stringify(header)))}.${base64Url(bytes(JSON.stringify(payload)))}`;
  const key = await signingKey(env.JAAS_PRIVATE_KEY);
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, bytes(message));
  return `${message}.${base64Url(new Uint8Array(signature))}`;
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get('Origin');
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ error: 'This request must come from the support site.' }, { status: 403 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const room = typeof body.room === 'string' ? body.room : '';
  const name = typeof body.name === 'string' ? body.name.trim().slice(0, 60) : '';
  if (!/^helpfix-[a-f0-9]{32}$/.test(room) || !name) {
    return Response.json({ error: 'The room or display name is invalid.' }, { status: 400 });
  }
  if (!env.JAAS_APP_ID || !env.JAAS_KEY_ID || !env.JAAS_PRIVATE_KEY) {
    return Response.json({ error: 'Support calling is not configured yet.' }, { status: 503 });
  }

  try {
    const token = await createToken(room, name, env);
    return Response.json({ appId: env.JAAS_APP_ID, token }, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return Response.json({ error: 'Could not authorize the support room.' }, { status: 500 });
  }
}
