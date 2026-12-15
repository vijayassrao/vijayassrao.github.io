const $=s=>document.querySelector(s),all=s=>document.querySelectorAll(s)
let enabled=false,audio,modeIndex=0
function beep(f=480){
 if(!enabled)return
 audio??=new AudioContext()
 const osc=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime
 osc.frequency.value=f;osc.type='sine';gain.gain.setValueAtTime(.045,at);gain.gain.exponentialRampToValueAtTime(.0001,at+.18)
 osc.connect(gain).connect(audio.destination);osc.start();osc.stop(at+.2)
}
$('#sound').onclick=e=>{enabled=!enabled;e.currentTarget.innerHTML='<span>▂▅▃▆</span> Sound '+(enabled?'on':'off');beep()}
function motion(state){
 window.still=state;document.body.classList.toggle('still',state)
 $('#motion').textContent=state?'> Play motion':'|| Pause motion'
 if(state)document.getAnimations().filter(a=>a.effect?.target!==$('#wipe')).forEach(a=>a.cancel())
}
motion(matchMedia('(prefers-reduced-motion: reduce)').matches)
$('#motion').onclick=()=>motion(!window.still)
window.changeMode=step=>{
 window.mode=modeIndex=(modeIndex+step+3)%3;$('#mode').textContent='0'+(modeIndex+1)+' / 03'
 $('.machine').style.setProperty('--fallback','url(assets/mode'+modeIndex+'.webp)');beep(390+modeIndex*150)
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
const panel=$('#window'),pane=$('.pane'),hero=$('.hero'),viewer=$('#viewer')
const docs={crypto:'Cryptography and Network Security',ml:'Introduction to Machine Learning',ai:'AI · Search Methods for Problem Solving',python:'Programming in Python',textron:'Textron India internship',juego:'Juego Studios internship',degree:'Provisional B.E. certificate'}
const shots={game:'Naada Aata',home:'Live pitch map',practice:'Varisai practice'}
let screen='game',collection=docs,selected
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
function shot(key){
 screen=key;const img=$('.phone img');img.src='assets/'+key+'.png';img.alt=shots[key]
 all('[data-shot]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.shot===key))
 if(!window.still)img.animate([{transform:'translateX(12%)',opacity:.3},{transform:'none',opacity:1}],{duration:300})
}
all('[data-shot]').forEach(b=>b.onclick=()=>{shot(b.dataset.shot);if(innerWidth<=980)$('.phone').scrollIntoView({block:'nearest',behavior:window.still?'instant':'smooth'});beep(550)})
$('.phone').onclick=()=>showFile(screen,shots)
shot(screen)
function openApp(){
 const key=location.hash.slice(1)
 const link=Array.from(all('.dock a')).find(a=>a.hash==='#'+key)||$('.dock a')
 const home=link.hash==='#top'
 if(viewer.open)viewer.close()
 all('.dock a').forEach(a=>a.setAttribute('aria-current',a===link?'page':'false'))
 all('.pane section').forEach(s=>s.hidden='#'+s.id!==link.hash)
 panel.hidden=home;hero.inert=!home;hero.style.visibility=home?'visible':'hidden'
 document.body.classList.toggle('inside',!home)
 $('#windowName').textContent=link.textContent
 pane.scrollTop=0
 if(!window.still)(home?hero:panel).animate([{opacity:0,transform:home?'scale(1.04)':'translateY(10vh) scale(.75) rotateX(15deg)'},{opacity:1,transform:'none'}],{duration:420,easing:'cubic-bezier(.17,.86,.32,1)'})
 if(!home)$('#window .close').focus({preventScroll:true})
 window.scrollTo(0,0)
}
function route(hash){
 if(hash!==location.hash)history.pushState(null,'',hash)
 openApp();beep(330)
}
all('a[href^="#"]').forEach(a=>a.onclick=e=>{if(!e.metaKey&&!e.ctrlKey){e.preventDefault();route(a.hash)}})
$('#window .close').onclick=()=>route('#top')
$('#expand').onclick=()=>panel.classList.toggle('wide')
addEventListener('popstate',openApp)
addEventListener('keydown',e=>{
 if(viewer.open){if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1);return}
 if(e.key==='Escape'&&!panel.hidden)route('#top')
})
openApp()
