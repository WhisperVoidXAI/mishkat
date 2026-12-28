window.basaerSession=async function(p){
 const R=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!R||!('processLocally' in R.prototype)||!R.available||await R.available({langs:['ar-SA'],processLocally:true})!=='available')return 'unsupported'
 const norm=t=>t.normalize('NFD').replace(/[\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g,'').replace(/[ٱآإأ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[^ء-ي]/g,'')
 const keys=p.rows.map(a=>norm(a[0]))
 return new Promise(resolve=>{
 const box=document.createElement('dialog');box.dir='rtl'
 box.style.cssText='background:#0b1b17;color:#f9e7c0;border:1px solid #cdaf6e;border-radius:22px;padding:18px;width:min(580px,86vw);font:18px/1.7 Tahoma,Arial;max-height:78vh'
 const add=(tag,txt)=>{const el=document.createElement(tag);el.textContent=txt;box.appendChild(el);return el}
 const button=(txt,fn)=>{const el=add('button',txt);el.style.cssText='background:#124432;color:white;border-radius:18px;padding:9px 16px;margin:4px;font:inherit;cursor:pointer;border:1px solid #d7bf88';el.onclick=fn;return el}
 const r=new R();r.lang='ar-SA';r.processLocally=true;r.interimResults=false;r.continuous=true
 const log=new Set();let active=-1,closed=false
 const stop=()=>{if(closed)return;closed=true;r.abort();document.removeEventListener('visibilitychange',hide);box.remove();resolve('log:'+Array.from(log).join(','))}
 function hide(){if(document.hidden)stop()}
 document.addEventListener('visibilitychange',hide)
 box.oncancel=ev=>{ev.preventDefault();stop()}
 button('إنهاء الجلسة',stop)
 const msg=add('p','الميكروفون يعمل • مطابقة تجريبية، تأكد بنفسك من الموضع.')
 const result=add('b',''),translation=add('p','');translation.dir='auto'
 const save=button('أضف إلى سجل الجلسة',()=>{if(active>=0){log.add(active+1);save.textContent='أُضيفت إلى السجل'}});save.hidden=true
 add('p',p.edition)
 r.onresult=event=>{
 const fragment=norm(event.results[event.results.length-1][0].transcript)
 const candidates=[]
 if(fragment.length>=10)for(let i=0;i<keys.length;i++){
 if(keys[i].includes(fragment)||(keys[i].length>=12&&fragment.endsWith(keys[i])))candidates.push(i)
 }
 active=candidates.length===1?candidates[0]:-1;save.hidden=active<0;save.textContent='أضف إلى سجل الجلسة'
 result.textContent='';translation.textContent=''
 if(active<0){msg.textContent=candidates.length?'أكثر من موضع محتمل. ننتظر عبارة أخرى.':'لا توجد مطابقة فريدة. واصل التلاوة.';return}
 msg.textContent='موضع محتمل • راجع المطابقة'
 result.textContent=p.rows[active][1];translation.textContent=p.rows[active][2]
 }
 r.onerror=()=>{msg.textContent='توقّف التعرّف. تأكد من دعم العربية والإذن.'}
 r.onend=()=>{if(!closed)msg.textContent='توقّف الميكروفون. أنهِ الجلسة للعودة إلى السجل.'}
 document.body.appendChild(box)
 try{box.showModal();r.start()}catch{stop()}
 })
}
