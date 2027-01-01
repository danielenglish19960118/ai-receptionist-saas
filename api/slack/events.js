// Garfield Slack Events endpoint (Vercel serverless). Env: SLACK_SIGNING_SECRET, SLACK_BOT_TOKEN
const crypto=require('crypto');
module.exports=async(req,res)=>{
  if(req.method!=='POST')return res.status(405).end();
  const raw=JSON.stringify(req.body||{});
  const ts=req.headers['x-slack-request-timestamp'], sig=req.headers['x-slack-signature'];
  if(process.env.SLACK_SIGNING_SECRET&&ts&&sig){
    const base=`v0:${ts}:${raw}`;
    const mine='v0='+crypto.createHmac('sha256',process.env.SLACK_SIGNING_SECRET).update(base).digest('hex');
    if(!crypto.timingSafeEqual(Buffer.from(mine),Buffer.from(sig)))return res.status(401).end();
  }
  const b=req.body||{};
  if(b.type==='url_verification')return res.json({challenge:b.challenge});
  const e=b.event||{};
  if((e.type==='app_mention'||e.type==='message')&&!e.bot_id&&e.channel){
    const text='Hello! Garfield AI Receptionist here. I can answer visitor questions, help with booking, and hand off to a human. Reply /help for options. (AI assistant, demo limits apply)';
    if(process.env.SLACK_BOT_TOKEN){
      await fetch('https://slack.com/api/chat.postMessage',{method:'POST',headers:{Authorization:`Bearer ${process.env.SLACK_BOT_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify({channel:e.channel,text,thread_ts:e.ts})}).catch(()=>{});
    }
  }
  return res.status(200).end();
};
