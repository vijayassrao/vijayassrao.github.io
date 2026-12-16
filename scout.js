// Articulated mascot. Each step is timed to its distance across the grid.
(()=>{
 const canvas=document.querySelector('#scout'),c=canvas.getContext('2d'),video=document.querySelector('video')
 let loading=document.readyState!=='complete',buffering=false,until=0,walk=0,clock=0,last=0,x=0,side=1,phase='arrive',wait=0
 const mint='#76ffe5',purple='#a793ff',ink='#111437'
 const react=()=>until=performance.now()+1150
 window.scoutReact=react
 addEventListener('load',()=>{loading=false;react()})
 for(const event of ['waiting','seeking','loadstart'])video.addEventListener(event,()=>{if(!video.paused)buffering=true})
 for(const event of ['playing','seeked','pause','ended','error','canplay','emptied'])video.addEventListener(event,()=>buffering=false)
 document.querySelectorAll('[data-film],[data-shot],[data-doc],.machine').forEach(b=>b.addEventListener('click',react))
 function path(d,fill,stroke,width=3){
  const p=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
 }
 function oval(x,y,w,h,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
 }
 function limb(d,tint){path(d,null,tint,15);path(d,null,ink,10)}
 function draw(active,moving){
  const stride=moving?Math.sin(walk):0,bob=moving?Math.abs(Math.cos(walk))*4:Math.sin(clock*3)*1.6
  c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,160,170);c.lineJoin=c.lineCap='round'
  c.translate(80,0);c.scale(side,1)
  oval(0,158,42,6,'#060e32aa');oval(0,156,30,2,'#52fbdc77')
  for(const k of [-1,1]){
   const dx=k*(9+stride*13),dy=moving?Math.max(0,k*Math.cos(walk))*9:0
   limb('M'+k*8+' 123 L'+(dx*.65+3)+' 137 L'+dx+' '+(150-dy),k===1?mint:purple)
   oval(dx+4,151-dy,10,5,k===1?mint:purple)
  }
  c.translate(0,bob)
  path('M-18 92L-24 123Q0 132 24 123L17 92Z','#443795',purple)
  path('M-7 109L0 118 8 109',null,mint,4)
  limb('M-18 101L'+(-26-stride*10)+' 119',purple)
  c.save();c.translate(0,78);c.rotate(active?-.18:Math.sin(clock*2)*.045)
  const g=c.createLinearGradient(-35,-36,29,24);g.addColorStop(0,'#936dff');g.addColorStop(1,'#222568')
  path('M-36 7Q-33 -31 0 -40Q30 -32 36 7L25 24Q0 35 -25 24Z',g,mint,3)
  path('M-27 5Q-20 -14 4 -19Q28 -12 31 6Q28 22 4 22Q-26 22 -27 5Z','#080c2c','#a68cff',2)
  c.shadowColor=mint;c.shadowBlur=10
  for(const a of [-7,15])oval(a+(active?4:1),active?-2:4,4,clock%3.6<.14?1:7,mint)
  c.restore()
  limb(active?'M20 104L29 116L16 96':'M20 103L'+(25+stride*9)+' 120',mint)
  if(active){
   oval(28,38,3,3,'#ebfaff');oval(35,31,4,4,'#ebfaff');oval(47,17,26,13,'#e7fff9')
   for(let i=0;i<3;i++)oval(36+i*11,17-3*Math.sin(clock*9-i),3,3,'#35286c')
  }
 }
 function frame(ms){
  requestAnimationFrame(frame)
  if(window.still||document.hidden){canvas.style.visibility='hidden';last=ms;return}
  if(ms-last<30)return
  const dt=Math.min(.08,(ms-last)/1000);last=ms;clock+=dt
  const active=loading||buffering||ms<until
  canvas.classList.toggle('thinking',active)
  canvas.classList.toggle('buffering',buffering)
  const width=canvas.offsetWidth,inside=document.body.classList.contains('inside')
  const stop=inside ? (innerWidth<760 ? .11 : .036) : (innerWidth<760 ? .12 : .47)
  const speed=width*.78/innerWidth
  if(active){phase='arrive';wait=0}
  const goal=phase==='arrive'?stop:1+width/innerWidth
  let distance=Math.max(0,goal-x)
  let advance=Math.min(distance,dt*speed)
  if(active)x=stop
  else if(phase!=='rest')x+=advance
  if(phase==='arrive'&&x>=stop){phase='rest';wait=0}
  if(phase==='rest'&&!active&&(wait+=dt)>2.1){phase='leave'}
  if(phase==='leave'&&x>=goal){side*=-1;x=-width/innerWidth;phase='arrive'}
  walk+=advance*innerWidth/width*16
  canvas.style.visibility='visible'
  canvas.style.transform='translateX('+((side===1?x:1-x)*innerWidth-width/2)+'px)'
  draw(active,phase!=='rest'&&!active)
 }
 requestAnimationFrame(frame)
})()
