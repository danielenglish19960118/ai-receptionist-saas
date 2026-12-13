/* Garfield AI Receptionist embeddable widget.
   Usage: <script src="https://YOUR-DOMAIN/widget.js" data-business="Your Business"
     data-color="#f59e0b" data-webhook-url=""></script>
   Demo mode makes no network calls. A webhook is only called if data-webhook-url is set. */
(function(){'use strict';var s=document.currentScript;if(!s)return;
var business=s.getAttribute('data-business')||'Garfield AI Receptionist';
var color=s.getAttribute('data-color')||'#f59e0b';var webhook=s.getAttribute('data-webhook-url')||'';
var btn=document.createElement('button');btn.textContent='Chat with us';
btn.style.cssText='position:fixed;right:20px;bottom:20px;z-index:99999;background:'+color+';border:0;border-radius:999px;padding:14px 20px;font-weight:800;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.2)';
var panel=document.createElement('div');
panel.style.cssText='position:fixed;right:20px;bottom:84px;z-index:99999;width:min(360px,92vw);background:#fff;border-radius:18px;box-shadow:0 20px 60px rgba(0,0,0,.25);padding:18px;font-family:system-ui,Arial,sans-serif;display:none';
var title=document.createElement('strong');title.textContent=business;
var intro=document.createElement('p');intro.textContent='Hi! Leave your name, email, and what you need. We reply during business hours.';
function field(label,type){var l=document.createElement('label');l.textContent=label;l.style.display='block';l.style.margin='8px 0';
 var i=document.createElement('input');i.type=type||'text';i.style.cssText='width:100%;padding:10px;border:1px solid #d0d5dd;border-radius:10px;margin-top:4px';l.append(i);panel.append(l);return i;}
panel.append(title,intro);
var name=field('Name'),email=field('Email','email'),need=field('What do you need?');
var msg=document.createElement('p');var send=document.createElement('button');send.textContent='Send';
send.style.cssText='background:'+color+';border:0;border-radius:999px;padding:11px 18px;font-weight:800;cursor:pointer';
send.onclick=function(){var lead={name:name.value.trim(),email:email.value.trim(),intent:need.value.trim(),source:'widget',createdAt:new Date().toISOString()};
 if(lead.name.length<2||!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(lead.email)||lead.intent.length<3){msg.textContent='Please add your name, a valid email, and a short message.';return;}
 try{var k='garfield_widget_leads';var arr=JSON.parse(localStorage.getItem(k)||'[]');arr.push(lead);localStorage.setItem(k,JSON.stringify(arr));}catch(e){}
 if(webhook){fetch(webhook,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'new_lead',lead:lead})}).catch(function(){});}
 msg.textContent='Thanks '+lead.name+', we will follow up at '+lead.email+'.';};
panel.append(msg,send);btn.onclick=function(){panel.style.display=panel.style.display==='none'?'block':'none';};
document.body.append(btn,panel);})();
