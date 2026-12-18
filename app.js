'use strict';
const gate = document.getElementById('gate');
function message(text, retry = false) {
  gate.removeAttribute('data-busy');
  document.getElementById('message').textContent = text;
  const reload = document.getElementById('reload');
  reload.hidden = !retry;
  reload.onclick = () => location.reload();
}
window.addEventListener('hashchange', () => location.reload());

async function readFile(name, key, progress) {
  const response = await fetch(name, {credentials:'omit', referrerPolicy:'no-referrer'});
  if (!response.ok) throw Error('Download failed');
  const length = Number(response.headers.get('Content-Length'));
  let bytes;
  if (progress && response.body && length > 0) {
    const reader = response.body.getReader();
    // The CDN may report a gzip length while the browser yields decoded bytes.
    const chunks = [];
    progress.max = length;
    progress.value = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      chunks.push(value);
      progress.value += value.byteLength;
    }
    bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
    progress.value = length;
  } else {
    bytes = new Uint8Array(await response.arrayBuffer());
  }
  return crypto.subtle.decrypt({
    name:'AES-GCM', iv:bytes.subarray(0,12), additionalData:new TextEncoder().encode(name)
  }, key, bytes.subarray(12));
}

async function unlock() {
  const secret = location.hash.slice(1);
  if (!/^[a-zA-Z0-9_-]{43}$/.test(secret)) {
    message('هالظرف خاص. افتح الرابط الكامل اللي وصلك.');
    return;
  }
  if (!window.crypto?.subtle) {
    message('افتح الرابط بمتصفّح حديث من خلال HTTPS.');
    return;
  }
  try {
    const raw = atob(secret.replace(/-/g,'+').replace(/_/g,'/')+'=');
    const key = await crypto.subtle.importKey('raw', Uint8Array.from(raw,c=>c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']);
    const page = new TextDecoder().decode(await readFile('letter.bin',key));
    const split = page.indexOf('\n');
    document.title = page.slice(0,split);
    gate.insertAdjacentHTML('afterend',page.slice(split+1));
    gate.remove();
    setup(key);
  } catch (error) {
    if (error.name === 'OperationError') message('الرابط مش كامل. افتحه من الرسالة الأصلية.');
    else message('ما قدرنا نحمّل الظرف. تأكّد من الاتصال بالإنترنت.', true);
  }
}
function setup(key) {

'use strict';
const $=id=>document.getElementById(id);
const letter=$('letter'),screenEl=$('screen'),video=$('film'),answer=$('answer');
let timer,playingNow=false;
for(let i=0;i<32;i++){
 const speck=document.createElement('i');
 speck.style.cssText='left:'+((i*37.1+7)%100)+'%;top:'+((i*i*3.1+7)%93)+'%;--duration:'+(4+(i%7))+'s;--delay:-'+(i*1.25)+'s;--s:'+(i%4===0?3:1.8)+'px';
 document.querySelector('.fireflies').append(speck)
}
function wake(){
 clearTimeout(timer);screenEl.classList.remove('quiet');
 if(!video.paused)timer=setTimeout(()=>screenEl.classList.add('quiet'),2700)
}
function start(){
 if(playingNow)return;
 playingNow=true;
 letter.classList.add('opening');letter.inert=true;
 screenEl.hidden=false;$('error').hidden=true;$('resume').hidden=true;

 screenEl.getBoundingClientRect();screenEl.classList.add('visible');
 playWhenReady();
 wake();video.focus({preventScroll:true})
}
function finish(ended){
 playingNow=false;video.pause();clearTimeout(timer);
 screenEl.classList.remove('visible','quiet','playing');screenEl.hidden=true;
 letter.inert=false;letter.classList.remove('opening');
 $('invitation').hidden=ended;$('ending').hidden=!ended;$('seal').hidden=ended;
 if(ended)$('again').focus({preventScroll:true});
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
}
answer.addEventListener('click',start);
$('seal').onclick=start;$('again').onclick=start;
$('home').onclick=$('back').onclick=()=>finish(false);
$('resume').onclick=()=>video.play().catch(()=>{$('error').hidden=false});
video.onplaying=()=>{$('resume').hidden=true;screenEl.classList.add('playing');wake()};
video.onpause=()=>screenEl.classList.remove('quiet','playing');
video.onerror=()=>{$('resume').hidden=true;$('error').hidden=false};
video.onended=()=>finish(true);
for(const evt of ['pointermove','pointerdown','focusin','keydown'])screenEl.addEventListener(evt,wake);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&playingNow&&!document.fullscreenElement)finish(false)});

  let fetching = false;
  const loading = $('loading'), trouble = $('trouble');
  function playWhenReady() {
    if (!video.hasAttribute('src')) {
      if (!fetching) loadFilm();
      return;
    }
    video.currentTime = 0;
    video.play().catch(() => { if (playingNow && !video.error) $('resume').hidden = false; });
  }
  async function loadFilm() {
    if (fetching || video.hasAttribute('src')) return;
    fetching = true;
    trouble.hidden = true;
    loading.hidden = false;
    $('progress').removeAttribute('value');
    try {
      const film = await readFile('film.bin',key,$('progress'));
      const url = URL.createObjectURL(new Blob([film], {type:'video/mp4'}));
      $('open').href = url;
      video.src = url;
      if (playingNow) playWhenReady();
    } catch {
      trouble.hidden = false;
    } finally {
      fetching = false;
      loading.hidden = true;
    }
  }
  $('retry').onclick = loadFilm;
  loadFilm();
}
unlock();
