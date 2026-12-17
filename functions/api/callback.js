import { sign, getCookie, cookie } from '../lib/auth.js';

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!code || !state || state !== getCookie(request, 'oauth_state')) {
    return new Response('Login failed. Go back and try again.', { status: 400 });
  }
  const tok = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.DISCORD_CLIENT_ID,
      client_secret: env.DISCORD_CLIENT_SECRET,
      grant_type: 'authorization_code',
      code,
      redirect_uri: url.origin + '/api/callback',
    }),
  });
  if (!tok.ok) return new Response('Discord login failed. Go back and try again.', { status: 400 });
  const { access_token } = await tok.json();
  const meRes = await fetch('https://discord.com/api/users/@me', { headers: { Authorization: 'Bearer ' + access_token } });
  if (!meRes.ok) return new Response('Could not read your Discord profile.', { status: 400 });
  const me = await meRes.json();

  const ok = me.id === env.ADMIN_DISCORD_ID || (await env.DB.prepare('SELECT 1 FROM allowed WHERE id = ?').bind(me.id).first());
  if (!ok) {
    return new Response(null, { status: 302, headers: { Location: '/?denied=1', 'Set-Cookie': cookie('oauth_state', '', 0) } });
  }

  await env.DB.prepare(
    'INSERT INTO users (id, name, avatar) VALUES (?1, ?2, ?3) ON CONFLICT(id) DO UPDATE SET name = ?2, avatar = ?3'
  ).bind(me.id, me.global_name || me.username, me.avatar || null).run();

  const sess = await sign({ id: me.id, exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 14 }, env.SESSION_SECRET);
  const headers = new Headers({ Location: '/' });
  headers.append('Set-Cookie', cookie('sess', sess, 60 * 60 * 24 * 14));
  headers.append('Set-Cookie', cookie('oauth_state', '', 0));
  return new Response(null, { status: 302, headers });
}
