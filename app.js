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
// Original 96 BPM score. Schedule ahead against the audio clock to avoid animation jitter.
let echo,noise,nextTick
function setupScore(){
 echo=audio.createDelay(1)
 echo.delayTime.value=.46875
 const feedback=audio.createGain(),tone=audio.createBiquadFilter()
 feedback.gain.value=.29;tone.frequency.value=2100
 echo.connect(tone).connect(feedback);feedback.connect(echo);feedback.connect(bus)
 noise=audio.createBuffer(1,Math.floor(audio.sampleRate*.3),audio.sampleRate)
 const samples=noise.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
}
function voice(at,f,len,vol,wave='sine',end=0,delay=false){
 const o=audio.createOscillator(),g=audio.createGain()
 o.type=wave;o.frequency.setValueAtTime(f,at)
 if(end)o.frequency.exponentialRampToValueAtTime(end,at+len*.58)
 g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+.008)
 g.gain.exponentialRampToValueAtTime(.0001,at+len)
 o.connect(g).connect(bus);if(delay)g.connect(echo)
 o.start(at);o.stop(at+len+.01)
}
function hiss(at,len,cut,level){
 const n=audio.createBufferSource(),g=audio.createGain(),hp=audio.createBiquadFilter()
 hp.type='highpass';hp.frequency.value=cut;n.buffer=noise
 g.gain.setValueAtTime(level,at);g.gain.exponentialRampToValueAtTime(.0001,at+len)
 n.connect(hp).connect(g).connect(bus);n.start(at);n.stop(at+len)
}
function pulse(){
 if(!enabled||!video.paused||document.hidden)return
 if(nextTick<audio.currentTime-.15)nextTick=audio.currentTime
 while(nextTick<audio.currentTime+.13){
  const i=beat%16,bar=Math.floor(beat/16)%8,at=nextTick
  const root=55*2**([0,0,-4,-4,3,3,-2,-1][bar]/12)
  if(i===0||i===10||i===6&&bar%2)voice(at,157,.36,.35,'sine',44)
  if([0,3,6,8,10,14].includes(i)){
   voice(at,root,.5,.23);voice(at,root*2,.36,.10,'triangle')
  }
  if(i===4||i===12){hiss(at,.21,1200,.095);voice(at,218,.16,.085,'sine',114)}
  if(i%4===2||bar%2&&i===15)hiss(at,.09,6600,.085)
  if(i===0)for(const n of [4,6,8.02])voice(at,root*n,3.1,.033,'triangle')
  if([1,5,7,11,14].includes(i)){
   const semitones=[0,7,12,15,19,12,7,3][(bar+i)%8]
   voice(at,root*4*2**(semitones/12),.56,.064,'triangle',0,true)
  }
  if(bar%4===3&&i>11)voice(at,1350+i*61,.05,.028,'sine',750,true)
  nextTick+=60/96/4;beat++
 }
}
function syncSound(){
 clearInterval(timer)
 if(!bus)return
 const play=enabled&&video.paused&&!document.hidden
 bus.gain.setTargetAtTime(play?1:0,audio.currentTime,.025)
 if(play){nextTick=audio.currentTime+.04;pulse();timer=setInterval(pulse,55)}
}
sound.onclick=async()=>{
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)()
   bus=audio.createGain();bus.connect(audio.destination);setupScore()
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
 $('.machine').style.setProperty('--fallback','url(assets/mode'+modeIndex+'.webp?v=verified)');beep(390+modeIndex*150)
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
const docs={crypto:'Cryptography and Network Security',ml:'Introduction to Machine Learning',ai:'AI · Search Methods for Problem Solving',python:'Programming in Python',textron:'Textron India internship',juego:'Juego Studios internship'}
const demos={'nmap-report':'Nmap Mobile App · Fictional sample report',wireatlas:'WireAtlas · Synthetic training diagram'}
all('[data-demo]').forEach(b=>b.onclick=()=>showFile(b.dataset.demo,demos))
const shots={game:'Naada Aata',home:'Live pitch map',practice:'Varisai practice'}
let collection=docs,selected
function showFile(key,group=docs){
 collection=group;selected=key
 const title=group[key],img=$('.paper img')
 img.alt=title;img.src='assets/'+(group===docs||group===certificates?'proof/':'')+key+(group===shots?'-1748.jpg':'.png')
 if(group===certificates)selectCertificate(key)
 $('#caption').textContent=title+(group===shots?' · Swara 1.7.48 (browser reference)':'')
 $('.pager span').textContent=(Object.keys(group).indexOf(key)+1)+' / '+Object.keys(group).length
 if(!viewer.open)viewer.showModal()
 $('.paper').classList.remove('big');$('#zoom').textContent='＋'
 $('.paper').scrollTo(0,0);beep(460)
}
const certificateChoices=[...all('[data-certificate]')]
const certificateEntries=Object.fromEntries(certificateChoices.map(button=>[button.dataset.certificate,{
 title:button.querySelector('strong').textContent, detail:button.dataset.detail, hasImage:button.hasAttribute('data-image')
}]))
const certificateKeys=Object.keys(certificateEntries)
const certificates=Object.fromEntries(certificateKeys.filter(key=>certificateEntries[key].hasImage).map(key=>[key,certificateEntries[key].title]))
const certificateGallery=$('#certificate-gallery')
const certificateImage=$('.certificate-image')
const certificateMedia=$('.certificate-media')
let certificateIndex=certificateKeys.indexOf(certificateChoices.find(button=>button.getAttribute('aria-pressed')==='true').dataset.certificate)
function selectCertificate(key){
 certificateIndex=certificateKeys.indexOf(key)
 const {title,detail,hasImage}=certificateEntries[key],img=certificateImage.querySelector('img')
 certificateMedia.hidden=!hasImage
 if(hasImage){
  img.src='assets/proof/'+key+'.png'
  img.alt=title+' certificate'
  certificateImage.setAttribute('aria-label','Enlarge '+title+' certificate')
 }else{
  img.removeAttribute('src')
  img.alt=''
 }
 $('.certificate-status strong').textContent=title
 $('.certificate-detail').textContent=detail
 $('.certificate-image-note').hidden=hasImage
 $('.certificate-count').textContent=(certificateIndex+1)+' / '+certificateKeys.length
 certificateChoices.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.certificate===key)))
}
function stepCertificate(direction){
 selectCertificate(certificateKeys[(certificateIndex+direction+certificateKeys.length)%certificateKeys.length])
}
all('[data-certificate-step]').forEach(button=>button.addEventListener('click',()=>stepCertificate(Number(button.dataset.certificateStep))))
certificateChoices.forEach(button=>button.addEventListener('click',event=>{
 selectCertificate(button.dataset.certificate)
 if(event.detail>0)certificateGallery.scrollIntoView({block:'nearest'})
}))
certificateImage.addEventListener('click',()=>showFile(certificateKeys[certificateIndex],certificates))
let certificateTouch
let ignoreCertificateClick=false
certificateGallery.addEventListener('touchstart',event=>{
 ignoreCertificateClick=false
 certificateTouch=event.touches.length===1?event.touches[0]:null
},{passive:true})
certificateGallery.addEventListener('touchend',event=>{
 if(!certificateTouch)return
 const touch=event.changedTouches[0]
 const dx=touch.clientX-certificateTouch.clientX,dy=touch.clientY-certificateTouch.clientY
 certificateTouch=null
 if(Math.abs(dx)<45||Math.abs(dx)<2*Math.abs(dy))return
 ignoreCertificateClick=true
 stepCertificate(dx<0?1:-1)
},{passive:true})
certificateGallery.addEventListener('touchcancel',()=>{certificateTouch=null})
certificateImage.addEventListener('click',event=>{
 if(ignoreCertificateClick&&event.detail>0){
  ignoreCertificateClick=false
  event.stopImmediatePropagation()
 }
},true)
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
  video.poster=file+(b.dataset.film==='4'?'-1748.jpg':'.jpg');video.src=file+'.mp4'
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
 if(at>=0)window.scoutReact?.()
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
 window.terminalLine(links[i].textContent)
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
 if(document.querySelector('#photo[open],#cloneFallback[open]'))return
 if(viewer.open){if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1);return}
 if(e.key==='Escape')return $('footer').classList.contains('open')?menu(false):route('#top')
 if(e.target.closest('.certificate-gallery,.certificate-choice')&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault()
  stepCertificate(e.key==='ArrowRight'?1:-1)
  return
 }
 if(e.target.closest('video,.machine'))return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')moveByScene(e.key==='ArrowRight'?1:-1)
})
let touch
$('main').ontouchstart=e=>touch=e.target.closest('video,.machine,.certificate-gallery,.certificate-choice')?null:e.touches[0]
$('main').ontouchend=e=>{
 if(!touch)return
 const dx=e.changedTouches[0].clientX-touch.clientX
 if(Math.abs(dx)>65&&Math.abs(dx)>2*Math.abs(e.changedTouches[0].clientY-touch.clientY))moveByScene(dx<0?1:-1)
}
render()

const photo=$('#photo')
// Use the Contact section as the single source for the profile links.
for(const link of all('#contact .emails a,#contact .actions a')){
 const copy=link.cloneNode(true)
 copy.className=link.hasAttribute('download')?link.className:''
 const group=link.hasAttribute('download')?'actions':link.href.startsWith('mailto:')?'emails':'socials'
 let row=photo.querySelector('.'+group)
 if(!row){
  row=document.createElement('div')
  row.className=group
  $('.profileLinks').append(row)
 }
 row.append(copy)
}
$('.profileLinks').append($('#photo .actions'))
function openProfile(){
 menu(false)
 photo.showModal()
 photo.scrollTop=0
 if(!window.still)photo.animate([{opacity:0,transform:'translate(-3%, -3%) scale(.92)'},{opacity:1,transform:'none'}],{duration:240,easing:'ease-out'})
}
$('#viewPhoto').onclick=openProfile
$('#photo button').onclick=()=>photo.close()
photo.onclick=e=>{if(e.target===photo)photo.close()}
function syncPortrait(){
 if(location.hash==='#photo'){
  history.replaceState(null,'','#top')
  openProfile()
 }
 else if(photo.open)photo.close()
}

addEventListener('hashchange',syncPortrait)
syncPortrait()

const fallback=$('#cloneFallback')
$('#cloneFallback button').onclick=()=>fallback.close()
// An unpinned repository URL follows the current default branch on every clone.
all(':is(#projects,.practice) a[href^="https://github.com/vijayassrao/"]').forEach(link=>{
 const match=link.pathname.match(/^\/vijayassrao\/([a-z0-9_.-]+?)\/?$/i)
 if(!match||link.search||link.hash)return
 const repo=match[1].replace(/\.git$/i,'')
 if(!repo||repo.toLowerCase()==='vijayassrao.github.io')return
 const command='git clone https://github.com/vijayassrao/'+repo+'.git'
 const toolsRow=link.parentElement.closest('.projectLinks')
 const actions=toolsRow||document.createElement('div')
 actions.classList.add('repoActions')
 const copy=document.createElement('button')
 copy.type='button'
 copy.className='clone'
 copy.title='Clone the latest code from the default branch'
 copy.setAttribute('aria-live','polite')
 const reset=()=>{
  copy.textContent='Copy latest clone'
  copy.setAttribute('aria-label','Copy git clone command for the latest '+repo+' code')
 }
 reset()
 if(toolsRow)actions.append(copy)
 else{
  link.before(actions)
  actions.append(link,copy)
 }
 let timer
 copy.onclick=async()=>{
  clearTimeout(timer)
  try{
   await navigator.clipboard.writeText(command)
   copy.textContent='Copied ✓'
   copy.setAttribute('aria-label','Copied clone command for '+repo)
   timer=setTimeout(reset,2100)
  }catch{
   reset()
   const field=$('#cloneFallback textarea')
   field.value=command
   fallback.showModal()
   field.focus()
   field.select()
  }
 }
})
