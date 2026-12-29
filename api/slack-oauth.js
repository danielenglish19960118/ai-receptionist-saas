module.exports = async (req,res)=>{
  const code=req.query&&req.query.code;
  const clientId=process.env.SLACK_CLIENT_ID||'', clientSecret=process.env.SLACK_CLIENT_SECRET||'';
  if(!code){res.status(200).send('<h1>Garfield Slack install</h1><p>Missing code. Start install from Slack.</p>');return;}
  if(!clientId||!clientSecret){res.status(500).send('<h1>Install failed</h1><p>Slack credentials are not configured on the server.</p>');return;}
  const redirect='https://ai-receptionist-saas-ivory.vercel.app/api/slack-oauth';
  const body=new URLSearchParams({client_id:clientId,client_secret:clientSecret,code,redirect_uri:redirect});
  const r=await fetch('https://slack.com/api/oauth.v2.access',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body});
  const j=await r.json().catch(()=>({ok:false,error:'bad_response'}));
  if(!j.ok){res.status(400).send('<h1>Install failed</h1><p>Slack error: '+String(j.error||'unknown')+'</p>');return;}
  const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY||process.env.SUPABASE_ANON_KEY;
  if(url&&key&&j.team&&j.team.id){
    const row={team_id:j.team.id,team_name:j.team.name||null,bot_token:j.access_token||null,bot_user_id:j.bot_user_id||null,scope:j.scope||null,authed_user_id:(j.authed_user&&j.authed_user.id)||null,incoming_webhook_url:(j.incoming_webhook&&j.incoming_webhook.url)||null,incoming_webhook_channel:(j.incoming_webhook&&j.incoming_webhook.channel)||null,updated_at:new Date().toISOString()};
    await fetch(url.replace(/\/$/,'')+'/rest/v1/slack_installations?on_conflict=team_id',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'},body:JSON.stringify(row)}).catch(()=>{});
  }
  res.status(200).send('<h1>Garfield installed</h1><p>Garfield AI Executive is installed in '+(j.team&&j.team.name?j.team.name:'your workspace')+'. DM Garfield or @mention it in a channel.</p>');
};
