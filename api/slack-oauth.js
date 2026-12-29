// Garfield Slack OAuth install callback (ESM; package.json has "type": "module").
// Slack redirects here with ?code=... after install; this exchanges the code at
// oauth.v2.access and upserts the workspace into Supabase.
//
// Supabase note: create table `slack_installations` before installing, e.g.
//   team_id text primary key, team_name text, bot_token text,
//   bot_user_id text, scope text, authed_user_id text,
//   incoming_webhook_url text, incoming_webhook_channel text,
//   updated_at timestamptz default now()
// Enable RLS with no public policies; only the server (service-role key)
// should read/write bot_token. api/slack-events.js reads bot_token by team_id.
// Required env (server-side only, never commit values): SLACK_CLIENT_ID,
// SLACK_CLIENT_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// (or SUPABASE_ANON_KEY). Redirect URI must match the Slack app config.

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);
}

export default async function handler(req, res) {
  const code = req.query && req.query.code;
  const clientId = process.env.SLACK_CLIENT_ID || '';
  const clientSecret = process.env.SLACK_CLIENT_SECRET || '';
  if (!code) {
    res.status(200).send('<h1>Garfield Slack install</h1><p>Missing code. Start install from Slack.</p>');
    return;
  }
  if (!clientId || !clientSecret) {
    res.status(500).send('<h1>Install failed</h1><p>Slack credentials are not configured on the server.</p>');
    return;
  }
  const redirect = 'https://ai-receptionist-saas-ivory.vercel.app/api/slack-oauth';
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    code,
    redirect_uri: redirect,
  });
  const r = await fetch('https://slack.com/api/oauth.v2.access', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  const j = await r.json().catch(() => ({ ok: false, error: 'bad_response' }));
  if (!j.ok) {
    res.status(400).send('<h1>Install failed</h1><p>Slack error: ' + escapeHtml(j.error || 'unknown') + '</p>');
    return;
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (url && key && j.team && j.team.id) {
    const row = {
      team_id: j.team.id,
      team_name: j.team.name || null,
      bot_token: j.access_token || null,
      bot_user_id: j.bot_user_id || null,
      scope: j.scope || null,
      authed_user_id: (j.authed_user && j.authed_user.id) || null,
      incoming_webhook_url: (j.incoming_webhook && j.incoming_webhook.url) || null,
      incoming_webhook_channel: (j.incoming_webhook && j.incoming_webhook.channel) || null,
      updated_at: new Date().toISOString(),
    };
    await fetch(url.replace(/\/$/, '') + '/rest/v1/slack_installations?on_conflict=team_id', {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify(row),
    }).catch(() => {});
  }
  const teamName = j.team && j.team.name ? escapeHtml(j.team.name) : 'your workspace';
  res.status(200).send(
    '<h1>Garfield installed</h1><p>Garfield AI Executive is installed in ' +
      teamName + '. DM Garfield or @mention it in a channel.</p>'
  );
}
