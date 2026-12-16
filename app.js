const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s)
let enabled=false,audio,modeIndex=0,bus,beat=0,timer
const sound=$('#sound')
function note(f,duration,volume,delay=0,type='sine'){
 if(!enabled||audio.state!=='running')return
 const osc=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime+delay
 osc.frequency.value=f;osc.type=type
 gain.gain.setValueAtTime(0,at)
 gain.gain.linearRampToValueAtTime(volume,at+.022)
 gain.gain.exponentialRampToValueAtTime(.0001,at+duration)
 osc.connect(gain).connect(bus);osc.start(at);osc.stop(at+duration+.03)
}
function beep(f=480){note(f,.35,.18);note(f*1.5,.28,.10,.075)}
function pulse(){
 if(!enabled||!video.paused||document.hidden)return
 const root=[146.83,116.54,174.61,130.81][Math.floor(beat/8)%4]
 if(beat%4===0)note(root,2.8,.17,0,'triangle')
 note(root*[2,3,4,3,6,4,3,4][beat%8],1.1,.073)
 beat++
}
function syncSound(){
 clearInterval(timer)
 if(!bus)return
 const play=enabled&&video.paused&&!document.hidden
 bus.gain.setTargetAtTime(play?1:0,audio.currentTime,.025)
 if(play){pulse();timer=setInterval(pulse,360)}
}
sound.onclick=async()=>{
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)()
   bus=audio.createGain();bus.connect(audio.destination)
  }
  if(!enabled)await audio.resume()
  enabled=!enabled
  syncSound()
  if(enabled){beep(440);note(880,.8,.12,.17)}
  sound.innerHTML='<span>▂▅▃▆</span> Sound '+(enabled?'on':'off')
  sound.setAttribute('aria-pressed',enabled)
 }catch{enabled=false;sound.textContent='Sound unavailable'}
}
function motion(state){
 window.still=state;document.body.classList.toggle('still',state)
 $('#motion').textContent=state?'▷ Motion':'Ⅱ Motion'
 if(state)document.getAnimations().filter(a=>a.effect?.target!==$('#wipe')).forEach(a=>a.cancel())
}
motion(matchMedia('(prefers-reduced-motion: reduce)').matches)
$('#motion').onclick=()=>motion(!window.still)
window.changeMode=step=>{
 window.mode=modeIndex=(modeIndex+step+3)%3;$('#mode').textContent='0'+(modeIndex+1)+' / 03'
 $('.machine').style.setProperty('--fallback','url(assets/mode'+modeIndex+'.webp?v=sentinel)');beep(390+modeIndex*150)
 window.dispatchEvent(new Event('mode'))
}
window.changeMode(0)
all('[data-step]').forEach(b=>b.onclick=()=>window.changeMode(+b.dataset.step))
const machine=$('.machine')
machine.onkeyup=e=>{if(!machine.classList.contains('loaded')&&['Enter',' '].includes(e.key))window.changeMode(1)}
window.addEventListener('load',()=>{if(!machine.classList.contains('loaded')){
 $('.hint span').textContent='Tap to switch'
 machine.setAttribute('aria-label','Change computer screen')
}})
machine.onclick=()=>{if(!machine.classList.contains('loaded'))window.changeMode(1)}
machine.onmousemove=e=>{if(!window.still&&!machine.classList.contains('loaded'))machine.style.transform='perspective(900px) rotateY('+(e.offsetX/machine.clientWidth-.5)*22+'deg)'}
machine.onmouseleave=()=>machine.style.transform=''
all('article').forEach(card=>{
 card.onpointermove=e=>{if(window.still||e.pointerType==='touch')return
 const r=card.getBoundingClientRect()
 card.style.setProperty('--rx',(0.5-(e.clientY-r.y)/r.height)*9+'deg')
 card.style.setProperty('--ry',((e.clientX-r.x)/r.width-.5)*12+'deg')}
 card.onpointerleave=()=>card.removeAttribute('style')
})
const viewer=$('#viewer')
const docs={crypto:'Cryptography and Network Security',ml:'Introduction to Machine Learning',ai:'AI · Search Methods for Problem Solving',python:'Programming in Python',textron:'Textron India internship',juego:'Juego Studios internship',degree:'Provisional B.E. certificate'}
const shots={game:'Naada Aata',home:'Live pitch map',practice:'Varisai practice'}
let collection=docs,selected
function showFile(key,group=docs){
 collection=group;selected=key
 const title=group[key],img=$('.paper img')
 img.alt=title;img.src='assets/'+(group===docs?'proof/':'')+key+'.png'
 $('#caption').textContent=title
 $('.pager span').textContent=(Object.keys(group).indexOf(key)+1)+' / '+Object.keys(group).length
 if(!viewer.open)viewer.showModal()
 $('.paper').classList.remove('big');$('#zoom').textContent='＋'
 $('.paper').scrollTo(0,0);beep(460)
}
$('.album').innerHTML='<h3>Document gallery</h3>'+Object.entries(docs).map(([k,v])=>'<button data-doc="'+k+'"><img loading="lazy" alt="" src="assets/proof/'+k+'.png"><span>'+v+'</span></button>').join('')
all('[data-doc]').forEach(b=>b.onclick=()=>showFile(b.dataset.doc))
$('#zoom').onclick=()=>$('#zoom').textContent=$('.paper').classList.toggle('big')?'−':'＋'
$('.paper img').onclick=()=>$('#zoom').click()
$('#viewer .close').onclick=()=>viewer.close()
function step(d){const keys=Object.keys(collection);showFile(keys[(keys.indexOf(selected)+d+keys.length)%keys.length],collection)}
all('.pager button').forEach((b,i)=>b.onclick=()=>step(i?1:-1))
all('[data-shot]').forEach(b=>b.onclick=()=>showFile(b.dataset.shot,shots))
const video=$('video')
video.addEventListener('play',syncSound)
video.addEventListener('pause',syncSound)
document.addEventListener('visibilitychange',syncSound)
all('[data-film]').forEach(b=>b.onclick=()=>{
 const file='assets/swara'+b.dataset.film
 if(!video.src.endsWith(file+'.mp4')){
  video.poster=file+'.jpg';video.src=file+'.mp4'
  if(!window.still)video.animate([{transform:'perspective(800px) rotateY(-25deg) scale(.85)',opacity:.2},{}],{duration:450})
 }
 all('[data-film]').forEach(t=>t.setAttribute('aria-pressed',t===b))
 video.play().catch(()=>{})
})
const links=[...all('footer a')],pages=[...all('section')]
let at=-1
function menu(open){
 $('footer').classList.toggle('open',open)
 $('#menu').setAttribute('aria-expanded',open)
}
$('#menu').onclick=()=>menu(!$('footer').classList.contains('open'))
function render(dir){
 const i=Math.max(0,links.findIndex(a=>a.hash===location.hash))
 menu(false)
 if(i===at)return
 if(viewer.open)viewer.close()
 video.pause()
 const d=dir||Math.sign(i-at)
 pages.forEach((p,j)=>{
  p.inert=i!==j
  p.classList.toggle('active',i===j)
  links[j].setAttribute('aria-current',i===j?'page':'false')
  p.getAnimations().forEach(a=>a.cancel())
  if(at<0||window.still||j!==at&&i!==j)return
  const frame={visibility:'visible',transform:'perspective(1200px) translate3d(0,0,0)',opacity:1}
  const far={visibility:'visible',transform:'perspective(1200px) translate3d('+((j===i?1:-1)*d*105)+'%,12%,-450px) rotateY('+((j===i?-1:1)*d*38)+'deg) rotateZ('+d*9+'deg)',opacity:0}
  p.animate(j===i?[far,frame]:[frame,far],{duration:j===i?780:480,easing:'cubic-bezier(.21,.75,.18,1)'})
 })
 if(at>=0&&!window.still) $('.world').animate([{transform:'scale(1)'},{transform:'scale(1.38) rotate('+(-d*6)+'deg)'},{transform:'scale(1)'}],{duration:820})
 at=i;pages[i].scrollTop=0
 document.body.classList.toggle('inside',i!==0)
 $('.world').style.filter='hue-rotate('+[0,44,-23,-62,18,-42,72,5][i]+'deg)'
 $('#menu').textContent='0'+(i+1)+' / 08 · '+links[i].textContent+' ☰'
 pages[i].tabIndex=-1;pages[i].focus({preventScroll:true})
}
function route(hash,d){
 if(hash!==location.hash)history.pushState(null,'',hash)
 render(d);beep(330)
}
function moveByScene(d){route(links[(at+d+links.length)%links.length].hash,d)}
$('#prev').onclick=()=>moveByScene(-1)
$('#next').onclick=()=>moveByScene(1)
all('a[href^="#"]').forEach(a=>a.onclick=e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();route(a.hash)}})
addEventListener('hashchange',()=>render())
addEventListener('keydown',e=>{
 if($("#photo").open)return
 if(viewer.open){if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1);return}
 if(e.key==='Escape')return $('footer').classList.contains('open')?menu(false):route('#top')
 if(e.target.closest('video,.machine'))return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')moveByScene(e.key==='ArrowRight'?1:-1)
})
let touch
$('main').ontouchstart=e=>touch=e.target.closest('video,.machine')?null:e.touches[0]
$('main').ontouchend=e=>{
 if(!touch)return
 const dx=e.changedTouches[0].clientX-touch.clientX
 if(Math.abs(dx)>65&&Math.abs(dx)>2*Math.abs(e.changedTouches[0].clientY-touch.clientY))moveByScene(dx<0?1:-1)
}
render()

// Keep local previews separate from the public image deployed with the site.
const portrait=$('#portrait'),photo=$('#photo'),resetPhoto=$('#resetPhoto')
let publishedPortrait=portrait.getAttribute('src')
let previewURL
if(!publishedPortrait){
 const published=new Image()
 published.onload=()=>{
  publishedPortrait=published.src
  if(!previewURL){portrait.src=publishedPortrait;portrait.hidden=false}
 }
 published.src='assets/profile.jpg'
}
function photoStore(action,file){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('portfolio-photos',1)
  request.onupgradeneeded=()=>request.result.createObjectStore('photos')
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
   const db=request.result
   const tx=db.transaction('photos',action==='get'?'readonly':'readwrite')
   const store=tx.objectStore('photos')
   const task=action==='put'?store.put(file,'preview'):store[action]('preview')
   tx.oncomplete=()=>{db.close();resolve(task.result)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
async function preview(file,save){
 const url=URL.createObjectURL(file)
 try{
  const image=new Image()
  image.src=url
  await image.decode()
  if(save)await photoStore('put',file)
 }catch(error){URL.revokeObjectURL(url);throw error}
 if(previewURL)URL.revokeObjectURL(previewURL)
 previewURL=url
 portrait.src=url
 portrait.hidden=false
 resetPhoto.hidden=false
}
photoStore('get').then(file=>file&&preview(file,false)).catch(()=>{})
function photoOptions(){if(location.hash==='#photo'&&!photo.open)photo.showModal()}
$('#choosePhoto').onclick=()=>photo.showModal()
$('#photo button').onclick=()=>photo.close()
photo.onclose=()=>{if(location.hash==='#photo')history.replaceState(null,'','#top')}
$('#photo input').onchange=async e=>{
 const file=e.target.files[0]
 e.target.value=''
 if(!file)return
 const status=$('#photo [role=status]')
 status.textContent=''
 if(!['image/jpeg','image/webp','image/png'].includes(file.type)){
  status.textContent='Choose a JPG, PNG or WebP image.'
  return
 }
 try{await preview(file,true);photo.close()}
 catch{status.textContent='Could not save the photo. Check the image and browser storage settings.'}
}
resetPhoto.onclick=async()=>{
 try{await photoStore('delete')}
 catch{$('#photo [role=status]').textContent='Could not remove this preview.';return}
 URL.revokeObjectURL(previewURL)
 previewURL=null
 resetPhoto.hidden=true
 if(publishedPortrait)portrait.src=publishedPortrait
 else{portrait.removeAttribute('src');portrait.hidden=true}
 photo.close()
}
addEventListener('hashchange',photoOptions)
photoOptions()
