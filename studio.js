window.basaerStudio=async function(p){
if(p.mode==='live')return window.basaerSession(p)
if(p.mode==='speech'){
 const R=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!R||!('processLocally' in R.prototype)||!R.available||await R.available({langs:['ar-SA'],processLocally:true})!=='available')return 'unsupported'
 return new Promise(resolve=>{
 const r=new R();r.lang='ar-SA';r.processLocally=true;r.interimResults=false;r.continuous=false
 const limit=setTimeout(()=>r.abort(),15000)
 r.onresult=e=>resolve('phrase:'+e.results[0][0].transcript)
 r.onerror=()=>resolve('error');r.onend=()=>{clearTimeout(limit);resolve('close')};r.start()
 })
}
if(!navigator.mediaDevices)return 'unsupported'
const audio=p.mode==='voice',mirror=p.mode==='mirror'
const s=await navigator.mediaDevices.getUserMedia(audio?{audio:true}:{video:{facingMode:mirror?'user':'environment'}})
return new Promise(resolve=>{
const box=document.createElement('dialog')
let ctx,rec,frame,closed=false,urls=[]
function done(value){
if(closed)return
closed=true;cancelAnimationFrame(frame);if(rec?.state==='recording')rec.stop();s.getTracks().forEach(t=>t.stop());ctx?.close();urls.forEach(u=>URL.revokeObjectURL(u));box.remove();document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',hide);resolve(value)
}
function hide(){if(document.hidden)done('close')}
document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',hide)
try{
box.dir='rtl';box.style.cssText='width:min(90vw,600px);max-height:86vh;overflow:auto;background:#091611;color:#fff8de;border:1px solid #dec38d;border-radius:24px;font:17px/1.75 Tahoma,Arial;padding:15px'
function add(tag,label='',click=null){
 const a=document.createElement(tag);a.textContent=label;a.style.cssText='box-sizing:border-box;max-width:100%;display:block;margin:6px auto;white-space:pre-wrap'
 if(click){a.onclick=click;a.style.cssText+=';background:#164c38;color:#fff4cf;border:1px solid #bb995d;font:inherit;padding:7px 15px;border-radius:20px;cursor:pointer'}
 box.appendChild(a);return a
}
document.body.appendChild(box);box.oncancel=e=>{e.preventDefault();done('close')};box.showModal()
add('button','إغلاق وإيقاف '+(audio?'الميكروفون':'الكاميرا'),()=>done('close'))
if(document.hidden)return done('close')
if(!audio){
 const v=add('video');v.muted=true;v.playsInline=true;v.srcObject=s;v.style.width='100%';v.style.maxHeight='58vh';if(mirror)v.style.transform='scaleX(-1)';v.play().catch(()=>done('error'))
 if(!mirror){
 const choice=add('select');choice.style.cssText='position:relative;margin:-55px 10% 22px;width:80%;padding:10px;border-radius:12px;font:inherit;color:#ffe7af;background:#091611ee'
 p.verses.forEach((a,i)=>choice.add(new Option(a.label,i)))
 const info=add('p',p.verses[0].tafsir);choice.onchange=()=>info.textContent=p.verses[choice.selectedIndex].tafsir
 add('button','الآية والترجمة',()=>done('ayah:'+p.verses[choice.selectedIndex].id))
 }else add('p','شاهد حركة شفتيك أثناء التمرين. لا يُحفظ الفيديو.')
 return
}
ctx=new AudioContext();const source=ctx.createMediaStreamSource(s),meter=ctx.createAnalyser()
source.connect(meter);meter.fftSize=2048
const buf=new Float32Array(meter.fftSize),samples=[],saved=[]
const status=add('p','سجّل محاولتين لنفس المقطع، حتى ٣٠ ثانية لكل منهما.')
const canvas=add('canvas');canvas.width=540;canvas.height=145;const pen=canvas.getContext('2d')
function draw(c,arr){
 c.fillStyle='#08110e';c.fillRect(0,0,540,145)
 arr.forEach(([time,power])=>{c.fillStyle=power<.015?'#8c8373':'#ebcf87';const h=Math.max(2,Math.min(138,power*500));c.fillRect(time*18,72-h/2,2,h)})
}
let start,prev
function measure(){
 if(closed||rec.state!=='recording')return
 meter.getFloatTimeDomainData(buf)
 const t=(performance.now()-start)/1000,power=Math.sqrt(buf.reduce((a,v)=>a+v*v,0)/buf.length)
 samples.push([t,power]);status.textContent=t.toFixed(1)+' ثانية';draw(pen,samples)
 if(t>=30)rec.stop();else frame=requestAnimationFrame(measure)
}
const btn=add('button','ابدأ التسجيل',async()=>{
try{
 if(rec?.state==='recording'){rec.stop();return}
 await ctx.resume();if(closed)return
 rec=new MediaRecorder(s);const pieces=[];rec.ondataavailable=e=>pieces.push(e.data);rec.onerror=()=>done('error')
 rec.onstop=()=>{
 if(closed)return
 cancelAnimationFrame(frame)
 const url=URL.createObjectURL(new Blob(pieces,{type:rec.mimeType}));urls.push(url)
 const dur=(performance.now()-start)/1000
 let quiet=0,run=0
 for(let i=1;i<samples.length;i++){if(samples[i][1]<.015)run+=samples[i][0]-samples[i-1][0];else{if(run>=.35)quiet+=run;run=0}}
 if(run>=.35)quiet+=run
 saved.push(dur)
 add('p','المحاولة '+saved.length+' • '+dur.toFixed(1)+' ث • هدوء تقريبي '+quiet.toFixed(1)+' ث')
 const graph=add('canvas');graph.width=540;graph.height=145;draw(graph.getContext('2d'),samples)
 const player=add('audio');player.controls=true;player.src=url
 btn.textContent='تسجيل المحاولة الثانية';status.textContent='الهدوء يعني إشارة منخفضة لمدة ٠٫٣٥ ث أو أكثر، ولا يحدد صحة الوقف.'
 if(saved.length===2){btn.remove();canvas.remove();s.getTracks().forEach(t=>t.stop());add('p','فرق المدة '+Math.abs(saved[1]-saved[0]).toFixed(1)+' ثانية. استمع للمحاولتين قبل الخروج.')}
 }
 box.querySelectorAll('audio').forEach(a=>a.pause());samples.length=0;start=performance.now();rec.start();btn.textContent='إيقاف';measure()
}catch{done('error')}
})
}catch{done('error')}
})
}
