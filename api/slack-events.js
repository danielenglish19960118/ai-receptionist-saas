const crypto = require('crypto');
module.exports.config = { api: { bodyParser: false } };
async function raw(req){const c=[];for await(const x of req)c.push(x);return Buffer.concat(c).toString('utf8');}
async function tokenFor(team){
  const url=process.env.SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY||process.env.SUPABASE_ANON_KEY;
  if(url&&key&&team){try{const r=await fetch(url.replace(/\/$/,'')+'/rest/v1/slack_installations?team_id=eq.'+encodeURIComponent(team)+'&select=bot_token',{headers:{apikey:key,Authorization:'Bearer '+key}});const j=await r.json();if(Array.isArray(j)&&j[0]&&j[0].bot_token)return j[0].bot_token;}catch(e){}}
  return process.env.SLACK_BOT_TOKEN||'';
}
module.exports = async (req,res)=>{
  if(req.method!=='POST'){res.status(200).json({ok:true,service:'garfield-slack-events'});return;}
  const body=await raw(req);
  const secret=process.env.SLACK_SIGNING_SECRET||'';
  if(secret){
    const ts=req.headers['x-slack-request-timestamp'], sig=req.headers['x-slack-signature']||'';
    if(!ts||Math.abs(Date.now()/1000-Number(ts))>300){res.status(401).json({error:'stale'});return;}
    const mine='v0='+crypto.createHmac('sha256',secret).update('v0:'+ts+':'+body).digest('hex');
    if(sig.length!==mine.length||!crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(mine))){res.status(401).json({error:'bad signature'});return;}
  }
  let p={};try{p=JSON.parse(body);}catch(e){}
  if(p.type==='url_verification'){res.status(200).json({challenge:p.challenge});return;}
  const ev=p.event||{};
  res.status(200).json({ok:true});
  if(ev.bot_id||ev.subtype||!ev.channel||!ev.user)return;
  if(ev.type!=='app_mention'&&!(ev.type==='message'&&ev.channel_type==='im'))return;
  const token=await tokenFor(p.team_id);
  if(!token)return;
  const text='Hi <@'+ev.user+'>, Garfield here. I received: "'+String(ev.text||'').replace(/<@[A-Z0-9]+>/g,'').trim().slice(0,500)+'" — a human can take over anytime, or ask me about leads, booking, pricing, or status.';
  await fetch('https://slack.com/api/chat.postMessage',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({channel:ev.channel,text,thread_ts:ev.thread_ts||ev.ts})}).catch(()=>{});
  if(process.env.SLACK_WEBHOOK_URL){await fetch(process.env.SLACK_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:'Garfield Slack activity in team '+(p.team_id||'')+' channel '+ev.channel+': '+String(ev.text||'').slice(0,500)})}).catch(()=>{});}
};
