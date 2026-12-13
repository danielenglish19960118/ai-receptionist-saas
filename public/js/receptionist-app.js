import {DEFAULT_SETTINGS,validateLead,validateBooking,replyFor,leadsToCsv,analytics} from './receptionist-core.js';
const KEY='garfield_receptionist_v1';
let state=load();
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.settings)return s;}catch(e){}
  return {settings:structuredClone(DEFAULT_SETTINGS),leads:[],bookings:[],conversations:[]};}
function save(){localStorage.setItem(KEY,JSON.stringify(state));}
const $=id=>document.getElementById(id);
function el(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;}
function addMsg(text,who){const d=el('div',text,'msg '+who);$('chat').append(d);$('chat').scrollTop=1e9;
  state.conversations.push({id:crypto.randomUUID(),who,text,createdAt:new Date().toISOString()});save();renderStats();}
async function maybeSync(lead,booking){
  const s=state.settings;
  if(s.webhookUrl){try{await fetch(s.webhookUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'new_lead',lead,booking})});}catch(e){}}
  if(s.supabaseUrl&&s.supabaseAnonKey){try{await fetch(`${s.supabaseUrl.replace(/\/$/,'')}/rest/v1/leads`,{method:'POST',
    headers:{apikey:s.supabaseAnonKey,Authorization:`Bearer ${s.supabaseAnonKey}`,'Content-Type':'application/json',Prefer:'return=minimal'},
    body:JSON.stringify({name:lead.name,email:lead.email,phone:lead.phone,notes:lead.intent,channel_source:'web_receptionist'})});}catch(e){}}
}
function submitLead(withBooking){
  const f=new FormData($('leadForm'));const lead=Object.fromEntries(['name','email','phone','intent'].map(k=>[k,f.get(k)]));
  const v=validateLead(lead);let booking=null;
  if(!v.ok){$('formErr').textContent=Object.values(v.errors)[0];return;}
  if(withBooking){const b=validateBooking({service:f.get('service'),date:f.get('date'),time:f.get('time')},state.settings.services);
    if(!b.ok){$('formErr').textContent=Object.values(b.errors)[0];return;}booking={id:crypto.randomUUID(),...b.value,leadEmail:v.value.email,createdAt:new Date().toISOString()};}
  $('formErr').textContent='';
  const saved={id:crypto.randomUUID(),...v.value,status:'new',source:'web',createdAt:new Date().toISOString()};
  state.leads.unshift(saved);if(booking)state.bookings.unshift(booking);save();maybeSync(saved,booking);
  addMsg(booking?`Booked: ${booking.service} on ${booking.date} at ${booking.time}. We sent the details to ${saved.email} (demo).`:`Thanks ${saved.name}, your details are saved. We will follow up at ${saved.email}.`,'bot');
  renderAll();
}
function renderStats(){const a=analytics(state.leads,state.bookings,state.conversations);$('stats').replaceChildren(
  ...[['Leads',a.totalLeads],['Bookings',a.totalBookings],['Messages',a.totalConversations],['Lead conversion',a.conversionRate+'%']]
  .map(([k,v])=>{const d=el('div');d.append(el('div',String(v),'stat'),el('div',k,'muted'));return d;}));}
let tab='leads',query='';
function table(headers,rows){const t=el('table');const tr=el('tr');headers.forEach(h=>tr.append(el('th',h)));t.append(tr);
  rows.forEach(r=>{const row=el('tr');r.forEach(c=>{const td=el('td');if(c instanceof Node)td.append(c);else td.textContent=c??'';row.append(td);});t.append(row);});return t;}
function renderTab(){const body=$('tabBody');body.replaceChildren();
  if(tab==='leads'){const search=document.createElement('input');search.placeholder='Search leads...';search.value=query;
    search.oninput=()=>{query=search.value;renderTab();const s=$('tabBody input');s.focus();s.setSelectionRange(s.value.length,s.value.length);};
    body.append(search);
    const rows=state.leads.filter(l=>JSON.stringify(l).toLowerCase().includes(query.toLowerCase())).map(l=>{
      const sel=document.createElement('select');['new','contacted','qualified','won','lost'].forEach(s=>{const o=el('option',s);o.value=s;o.selected=l.status===s;sel.append(o);});
      sel.onchange=()=>{l.status=sel.value;save();renderStats();};
      return [l.createdAt.slice(0,16).replace('T',' '),l.name,l.email,l.phone,l.intent,sel];});
    body.append(rows.length?table(['Created','Name','Email','Phone','Intent','Status'],rows):el('p','No leads yet. Submit the booking form or load sample data.','muted'));}
  if(tab==='bookings')body.append(state.bookings.length?table(['Service','Date','Time','Lead email'],state.bookings.map(b=>[b.service,b.date,b.time,b.leadEmail])):el('p','No bookings yet.','muted'));
  if(tab==='conversations')body.append(state.conversations.length?table(['Time','Who','Message'],state.conversations.slice(-50).map(c=>[c.createdAt.slice(11,16),c.who,c.text])):el('p','No conversations yet.','muted'));
  if(tab==='settings'){const s=state.settings;const form=el('form');
    const fields=[['businessName','Business name'],['tagline','Tagline'],['hours','Hours'],['webhookUrl','Sales-alert webhook URL (optional)'],['supabaseUrl','Supabase URL (optional)'],['supabaseAnonKey','Supabase anon key (optional)']];
    fields.forEach(([k,label])=>{const l=el('label',label);const i=document.createElement('input');i.name=k;i.value=s[k]||'';l.append(i);form.append(l);});
    const svc=el('label','Services (one per line)');const ta=document.createElement('textarea');ta.name='services';ta.rows=4;ta.value=s.services.join('\n');svc.append(ta);form.append(svc);
    const faq=el('label','FAQs (Question | Answer per line)');const ft=document.createElement('textarea');ft.name='faqs';ft.rows=6;
    ft.value=s.faqs.map(f=>`${f.q} | ${f.a}`).join('\n');faq.append(ft);form.append(faq);
    form.append(el('p','Demo mode is fully offline. Webhook/Supabase sync only runs if you fill those fields.','muted'));
    const btn=el('button','Save settings');form.append(btn);
    form.onsubmit=e=>{e.preventDefault();const f=new FormData(form);
      fields.forEach(([k])=>s[k]=String(f.get(k)||'').trim());
      s.services=String(f.get('services')).split('\n').map(x=>x.trim()).filter(Boolean);
      s.faqs=String(f.get('faqs')).split('\n').map(line=>{const[a,...b]=line.split('|');return{q:(a||'').trim(),a:b.join('|').trim()};}).filter(f=>f.q&&f.a);
      save();renderAll();};body.append(form);}
}
function renderAll(){$('bizName').textContent=state.settings.businessName;$('tagline').textContent=state.settings.tagline;
  $('hoursLine').textContent='Hours: '+state.settings.hours;
  $('serviceSel').replaceChildren(...state.settings.services.map(s=>{const o=el('option',s);o.value=s;return o;}));
  renderStats();renderTab();}
$('sendBtn').onclick=()=>{const v=$('chatInput').value.trim();if(!v)return;$('chatInput').value='';addMsg(v,'user');
  setTimeout(()=>addMsg(replyFor(v,state.settings).text,'bot'),250);};
$('chatInput').addEventListener('keydown',e=>{if(e.key==='Enter')$('sendBtn').click();});
$('leadForm').onsubmit=e=>{e.preventDefault();submitLead(true);};
$('leadOnlyBtn').onclick=()=>submitLead(false);
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;
  document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x===b));renderTab();});
$('csvBtn').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([leadsToCsv(state.leads)],{type:'text/csv'}));a.download='leads.csv';a.click();};
$('seedBtn').onclick=()=>{state.leads.unshift({id:crypto.randomUUID(),name:'Sample Lead',email:'sample@example.com',phone:'+1 555 010 2030',intent:'Needs a quote this week',status:'new',source:'sample',createdAt:new Date().toISOString()});save();renderAll();};
$('clearBtn').onclick=()=>{state.leads=[];state.bookings=[];state.conversations=[];save();renderAll();};
renderAll();addMsg(replyFor('hello',state.settings).text,'bot');
