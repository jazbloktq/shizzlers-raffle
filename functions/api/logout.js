import { cookie } from '../lib/auth.js';

export async function onRequestGet() {
  return new Response(null, { status: 302, headers: { Location: '/', 'Set-Cookie': cookie('sess', '', 0) } });
}
