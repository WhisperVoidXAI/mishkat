// Offline support and the install card. Not part of the Android compatibility mode.
(() => {
'use strict'
if ('serviceWorker' in navigator && location.hostname !== 'localhost' || new URLSearchParams(location.search).has('sw'))
  navigator.serviceWorker.register('sw.js').catch(console.error)

const seen = 'mishkat.install'
const installed = () => navigator.standalone === true ||
  matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches
if (installed()) { navigator.storage?.persist?.().catch(() => {}); return }
try { if (localStorage.getItem(seen)) return } catch { return }

let prompt = null, card = null
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; if (card) fill() })
addEventListener('appinstalled', close)

function steps() {
  const ua = navigator.userAgent
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  if (/FBAN|FBAV|Instagram|Line\/|Snapchat|TikTok/.test(ua))
    return ['افتح الرابط في ' + (ios ? 'Safari' : 'Chrome') + ' من قائمة هذا التطبيق، ثم ثبّته من هناك.']
  if (ios) return ['اضغط زر المشاركة في المتصفح.', 'اختر «إضافة إلى الشاشة الرئيسية».', 'اضغط «إضافة».']
  if (/Android/.test(ua)) return ['افتح قائمة المتصفح (⋮).', 'اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».']
  if (/Firefox\//.test(ua)) return ['افتح هذا الرابط في Chrome أو Edge لتثبيته على جهازك.']
  if (/Macintosh/.test(ua) && !/Chrome|Edg/.test(ua)) return ['من شريط القوائم افتح «ملف».', 'اختر «إضافة إلى Dock».']
  return ['اضغط أيقونة التثبيت في شريط العنوان، أو افتح قائمة المتصفح.', 'اختر «تثبيت مشكاة» أو «تثبيت هذا الموقع كتطبيق».']
}
function close() { try { localStorage.setItem(seen, '1') } catch {} card?.remove(); card = null }
function el(tag, text, css) { const x = document.createElement(tag); x.textContent = text; x.style.cssText = css || ''; return x }
function fill() {
  const btn = 'font:inherit;border-radius:14px;padding:10px 18px;cursor:pointer;'
  card.replaceChildren(el('b', 'ثبّت مشكاة على جهازك', 'display:block;font-size:18px;color:#f8dfa3'))
  if (!prompt) {
    const list = el('ol', '', 'margin:8px 0;padding-inline-start:22px')
    for (const s of steps()) list.append(el('li', s, 'margin:4px 0'))
    card.append(list)
  } else card.append(el('p', 'يفتح من أيقونته كأي تطبيق، ويعمل المصحف دون إنترنت بعد أول تحميل.', 'margin:8px 0'))
  const row = el('div', '', 'display:flex;gap:8px;margin-top:10px')
  if (prompt) {
    const go = el('button', 'تثبيت', btn + 'border:0;background:#efcf89;color:#073727;font-weight:bold')
    go.onclick = async () => { const p = prompt; prompt = null; await p.prompt(); close() }
    row.append(go)
  }
  const no = el('button', prompt ? 'ليس الآن' : 'فهمت', btn + 'border:1px solid #d9bf81;background:transparent;color:#fffaf0')
  no.onclick = close
  row.append(no); card.append(row)
}
const timer = setInterval(() => {
  if (document.getElementById('loading-screen')) return
  clearInterval(timer)
  card = document.createElement('section')
  card.dir = 'rtl'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'تثبيت مشكاة')
  card.style.cssText = 'position:fixed;z-index:900;inset-inline:12px;bottom:calc(96px + env(safe-area-inset-bottom));max-width:420px;margin:auto;padding:16px 18px;border-radius:20px;border:1px solid #d9bf81;background:#073d2b;color:#fffaf0;font:16px/1.6 system-ui,Tahoma,Arial,sans-serif;box-shadow:0 10px 34px #0007'
  fill(); document.body.append(card)
}, 700)
})()
