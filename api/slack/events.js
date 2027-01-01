import crypto from 'node:crypto';
export const config = { api: { bodyParser: false } };
async function botToken(teamId) {
  if (process.env.SLACK_BOT_TOKEN) return process.env.SLACK_BOT_TOKEN;
  if (!teamId || !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  const r = await fetch(`${process.env.SUPABASE_URL}/rest/v1/slack_installations?team_id=eq.${encodeURIComponent(teamId)}&select=access_token&limit=1`, { headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}` } }).catch(() => null);
  if (!r || !r.ok) { console.error('token lookup failed', r && r.status); return null; }
  const rows = await r.json().catch(() => []);
  return rows[0] && rows[0].access_token;
}
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  const ts = req.headers['x-slack-request-timestamp'];
  const sig = req.headers['x-slack-signature'];
  if (process.env.SLACK_SIGNING_SECRET && ts && sig) {
    const mine = 'v0=' + crypto.createHmac('sha256', process.env.SLACK_SIGNING_SECRET).update(`v0:${ts}:${raw}`).digest('hex');
    const a = Buffer.from(mine), b = Buffer.from(sig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(401).end();
  }
  let body = {};
  try { body = JSON.parse(raw || '{}'); } catch { return res.status(400).end(); }
  if (body.type === 'url_verification') return res.status(200).json({ challenge: body.challenge });
  const e = body.event || {};
  if ((e.type === 'app_mention' || e.type === 'message') && !e.bot_id && e.channel) {
    const token = await botToken(body.team_id);
    if (!token) { console.error('no bot token for team', body.team_id); return res.status(200).end(); }
    const text = 'Hello! Garfield AI Receptionist here. I can answer visitor questions, help with booking, and hand off to a human. Reply /help for options. (AI assistant, demo limits apply)';
    const r = await fetch('https://slack.com/api/chat.postMessage', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ channel: e.channel, text, thread_ts: e.thread_ts || e.ts }) });
    const data = await r.json().catch(() => ({}));
    if (!data.ok) console.error('chat.postMessage failed', data.error);
  }
  return res.status(200).end();
}
