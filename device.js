(()=>{
'use strict'
const enc=new TextEncoder(),abc=a=>btoa(String.fromCharCode(...a)),bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const vault='basaer.private.v1'
async function notes(op,p){
 if(!crypto.subtle)return 'unsupported'
 let record=JSON.parse(localStorage.getItem(vault)||'null')
 if(!record&&op==='open')return 'empty'
 if(op==='create'&&record)return 'exists'
 const salt=record?bytes(record.s):crypto.getRandomValues(new Uint8Array(16))
 const material=await crypto.subtle.importKey('raw',enc.encode(p.pass),'PBKDF2',false,['deriveKey'])
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 if(record){
 const plain=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(record.i)},key,bytes(record.c)))
 if(op==='open')return 'ok:'+plain
 if(plain!==p.old)return 'conflict'
 }
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(p.note))
 localStorage.setItem(vault,JSON.stringify({s:abc(salt),i:abc(iv),c:abc(new Uint8Array(cipher))}))
 return 'saved'
}
async function notify(p){
 if(!('Notification'in window)||Notification.permission!=='granted')return 'denied'
 const o={body:p.body,tag:p.id,lang:'ar',dir:'rtl',icon:'icons/Icon-192.png'}
 try{new Notification(p.title,o)}catch{
 const reg=await navigator.serviceWorker?.getRegistration()
 if(!reg)return 'denied'
 await reg.showNotification(p.title,o)}
 return 'ok'
}
function calendar(events){
 const stamp=t=>new Date(t).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
 const esc=t=>t.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[,;]/g,m=>'\\'+m)
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Mishkat//Reminders//AR','CALSCALE:GREGORIAN']
 for(const e of events)lines.push('BEGIN:VEVENT','UID:'+e.id+'@basaer','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(e.at),'DTEND:'+stamp(e.at+60000),'SUMMARY:'+esc(e.title),'DESCRIPTION:'+esc(e.body),'TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT0S','DESCRIPTION:'+esc(e.title+' '+e.body),'END:VALARM','END:VEVENT')
 lines.push('END:VCALENDAR','')
 const content=lines.map(l=>{let s='',n=0;for(const ch of l){const b=enc.encode(ch).length;if(n+b>73){s+='\r\n ';n=1}n+=b;s+=ch}return s}).join('\r\n')
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([content],{type:'text/calendar;charset=utf-8'}));link.download='Mishkat.ics';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);return 'ok'
}
window.basaerDevice=async(op,raw)=>{
 const p=JSON.parse(raw)
 if(op==='permission')return 'Notification'in window?Notification.requestPermission():'unsupported'
 if(op==='notify')return notify(p)
 if(op==='calendar')return calendar(p)
 if(op==='exists')return localStorage.getItem(vault)?'yes':'no'
 if(['create','save','open'].includes(op))return notes(op,p)
 if(op==='studio')return window.basaerStudio(p)
 return 'unsupported'
}
})()
