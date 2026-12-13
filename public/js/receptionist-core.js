// Garfield AI Receptionist - shared core logic (browser + Node tests).
export const DEFAULT_SETTINGS = {
  businessName: 'Garfield AI Receptionist',
  tagline: '24/7 lead capture and booking for busy local businesses',
  hours: 'Mon-Fri 9:00-18:00',
  services: ['Free consultation', 'Standard appointment', 'Premium session'],
  faqs: [
    { q: 'What are your hours?', a: 'We are open Mon-Fri 9:00-18:00.' },
    { q: 'Where are you located?', a: 'Ask us in chat and we will send directions, or book a call and we will confirm details.' },
    { q: 'How much does it cost?', a: 'Pricing depends on the service. Book a free consultation and we will give you an exact quote with no obligation.' },
    { q: 'Can I reschedule?', a: 'Yes. Reply with your name and new preferred time and we will update your booking.' }
  ],
  webhookUrl: '',
  supabaseUrl: '',
  supabaseAnonKey: ''
};
export function escapeHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
export function validateLead(lead={}){
  const errors={};
  const name=String(lead.name||'').trim();
  const email=String(lead.email||'').trim();
  const phone=String(lead.phone||'').trim();
  const intent=String(lead.intent||'').trim();
  if(name.length<2)errors.name='Please enter your name.';
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))errors.email='Please enter a valid email address.';
  if(phone && !/^[+()\-.\s\d]{7,20}$/.test(phone))errors.phone='Please enter a valid phone number.';
  if(intent.length<3)errors.intent='Tell us briefly what you need.';
  return {ok:Object.keys(errors).length===0,errors,value:{name,email,phone,intent}};
}
const INTENTS=[
  ['booking',['book','booking','appointment','schedule','reserve','visit']],
  ['pricing',['price','pricing','cost','how much','fee','quote']],
  ['hours',['hours','open','close','when are you']],
  ['location',['where','location','address','directions','located']],
  ['handoff',['human','person','agent','call me','talk to','someone']],
  ['reschedule',['reschedule','change my','cancel']],
  ['greeting',['hello','hi','hey','good morning','good afternoon']]
];
export function matchIntent(message='',faqs=DEFAULT_SETTINGS.faqs){
  const text=String(message).toLowerCase();
  for(const [intent,keys] of INTENTS){ if(keys.some(k=>text.includes(k))) {
    const faq=faqs.find(f=>keys.some(k=>f.q.toLowerCase().includes(k.split(' ')[0])));
    return {intent,faq:faq||null};
  }}
  const words=new Set(text.split(/[^a-z0-9]+/).filter(w=>w.length>3));
  let best=null,bestScore=0;
  for(const faq of faqs){const score=faq.q.toLowerCase().split(/[^a-z0-9]+/).filter(w=>words.has(w)).length; if(score>bestScore){bestScore=score;best=faq;}}
  return {intent:best?'faq':'unknown',faq:best};
}
export function validateBooking(b={},services=DEFAULT_SETTINGS.services,now=new Date()){
  const errors={};
  if(!services.includes(b.service))errors.service='Please choose a service.';
  const when=new Date(`${b.date||''}T${b.time||''}:00`);
  if(!b.date||!b.time||Number.isNaN(when.getTime()))errors.datetime='Please choose a date and time.';
  else if(when.getTime()<=now.getTime())errors.datetime='Please choose a future date and time.';
  return {ok:Object.keys(errors).length===0,errors,value:{service:b.service||'',date:b.date||'',time:b.time||''}};
}
function csvCell(v){const s=String(v??'');return /[",\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s;}
export function leadsToCsv(leads=[]){
  const rows=[['id','created_at','name','email','phone','intent','status','source']];
  for(const l of leads)rows.push([l.id,l.createdAt,l.name,l.email,l.phone,l.intent,l.status,l.source]);
  return rows.map(r=>r.map(csvCell).join(',')).join('\n')+'\n';
}
export function analytics(leads=[],bookings=[],conversations=[]){
  const byStatus={}; for(const l of leads)byStatus[l.status||'new']=(byStatus[l.status||'new']||0)+1;
  return {totalLeads:leads.length,totalBookings:bookings.length,totalConversations:conversations.length,
    conversionRate:conversations.length?Math.round(leads.length/conversations.length*100):0,byStatus};
}
export function replyFor(message,settings=DEFAULT_SETTINGS){
  const {intent,faq}=matchIntent(message,settings.faqs);
  if(intent==='greeting')return{intent,text:`Hello! Welcome to ${settings.businessName}. I can answer questions, capture your details, or book an appointment. What can I do for you?`};
  if(intent==='booking')return{intent,text:'Great, let us book you in. Please share your name, email, what you need, and pick a service, date, and time in the booking form.'};
  if(intent==='handoff')return{intent,text:'Of course. Please leave your name, email, and phone number, and a human will follow up shortly during business hours.'};
  if(faq)return{intent,text:faq.a};
  return{intent,text:`Thanks for asking. I noted that for the ${settings.businessName} team. Leave your name and email and we will reply with details, or ask about hours, pricing, location, or booking.`};
}
