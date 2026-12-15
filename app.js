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
const menu=$('#menu'),links=$('#links')
function toggle(open){menu.setAttribute('aria-expanded',open);menu.textContent=open?'Close':'Menu';links.classList.toggle('open',open)}
menu.onclick=()=>toggle(!links.classList.contains('open'))
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})
let switching=false
all('a[href^="#"]').forEach(a=>a.onclick=async e=>{
 if(e.ctrlKey||e.metaKey)return
 e.preventDefault();toggle(false);if(switching)return
 const page=$(a.hash),wipe=$('#wipe')
 switching=true;beep(320);wipe.firstChild.textContent=a.hash==='#top'?'Vijaya S Rao':page.querySelector('h2')?.lastChild?.previousSibling?.textContent||'Vijaya S Rao'
 const slide=(from,to)=>wipe.animate([{transform:'translateY('+from+'%)'},{transform:'translateY('+to+'%)'}],{duration:330,easing:'cubic-bezier(.72,0,.22,1)',fill:'forwards'}).finished
 if(!window.still){wipe.style.visibility='visible';await slide(100,0)}
 if(location.hash!==a.hash)history.pushState(null,'',a.hash)
 page.scrollIntoView();page.setAttribute('tabindex','-1');page.focus({preventScroll:true});page.removeAttribute('tabindex')
 if(!window.still)await slide(0,-100);wipe.style.visibility='hidden';wipe.getAnimations().forEach(a=>a.cancel())
 switching=false
})
let observer=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
 if(!isIntersecting)return
 if(!window.still)target.animate([{opacity:0,transform:'translateY(34px)'},{opacity:1,transform:'none'}],{duration:650,easing:'ease-out'})
 observer.unobserve(target)
}),{threshold:0})
all('h2,.job,article,.degree,.ceh,.credentials li').forEach(n=>observer.observe(n))
all('article').forEach(card=>{
 card.onpointermove=e=>{if(window.still||e.pointerType==='touch')return
 const r=card.getBoundingClientRect()
 card.style.setProperty('--rx',(0.5-(e.clientY-r.y)/r.height)*9+'deg')
 card.style.setProperty('--ry',((e.clientX-r.x)/r.width-.5)*12+'deg')}
 card.onpointerleave=()=>card.removeAttribute('style')
})
function update(){
 $('.progress').style.transform='scaleX('+scrollY/(document.documentElement.scrollHeight-innerHeight)+')'
 let current
 all('main section').forEach(s=>{if(s.getBoundingClientRect().top<innerHeight*.36)current=s.id})
 all('#links a').forEach(a=>a.classList.toggle('active',a.hash==='#'+current))
}
addEventListener('scroll',update,{passive:true});update()
