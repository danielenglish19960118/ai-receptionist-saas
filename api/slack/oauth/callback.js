// Garfield Slack OAuth callback. Env: SLACK_CLIENT_ID, SLACK_CLIENT_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
export default async function handler(req, res) {
  const code = req.query && req.query.code;
  if (!code) return res.status(400).send('Missing code');
  const r = await fetch('https://slack.com/api/oauth.v2.access', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code, client_id: process.env.SLACK_CLIENT_ID || '', client_secret: process.env.SLACK_CLIENT_SECRET || '', redirect_uri: 'https://ai-receptionist-saas-ivory.vercel.app/api/slack/oauth/callback' }) });
  const data = await r.json().catch(() => ({ ok: false }));
  if (!data.ok) return res.status(400).send('Slack OAuth failed: ' + (data.error || 'unknown'));
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const s = await fetch(`${process.env.SUPABASE_URL}/rest/v1/slack_installations`, { method: 'POST', headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ team_id: data.team && data.team.id, team_name: data.team && data.team.name, bot_token: data.access_token, bot_user_id: data.bot_user_id, scope: data.scope }) }).catch(() => null);
    if (!s || !s.ok) console.error('installation store failed', s && s.status);
  }
  return res.status(200).send('Garfield installed. You can close this tab and DM Garfield in Slack.');
}
