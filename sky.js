(()=>{
const canvas=document.querySelector('#sky'),c=canvas.getContext('2d')
let w,h,t=0,last=0,px=0,aim=0,streams=[]
function resize(){
 const r=Math.min(1.5,devicePixelRatio)
 w=innerWidth;h=innerHeight
 canvas.width=w*r;canvas.height=h*r;canvas.style.width=w+'px';canvas.style.height=h+'px';c.scale(r,r)
 streams=Array.from({length:Math.ceil(w/21)+2},(_,i)=>({
  x:i*21-18,y:Math.random()*(h+360),speed:38+Math.random()*88,
  digits:Math.floor(10+Math.random()*16),seed:Math.random()*50
 }))
 draw()
}
function line(a,b,d,e){c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke()}
function draw(){
 c.clearRect(0,0,w,h)
 const mobile=w<=760||w/h<=.8
 const x=w*(mobile?.5:.73),y=h*.78
 c.font='bold 14px monospace'
 for(const s of streams){
  const a=s.x+px*s.speed*.15
  const b=(s.y+t*s.speed)%(h+420)
  const alpha=!mobile&&a>w*.07&&a<w*.45?.24:.75
  for(let i=0;i<s.digits;i++){
   const u=b-i*18
   if(u<0||u>y)continue
   c.globalAlpha=alpha*(i===0?1:.62)*(1-i/s.digits)*Math.min(1,(y-u)/95)
   c.fillStyle=i===0?'#ccfff4':s.seed%3<1?'#77fe70':'#32ff8a'
   const n=Math.floor(Math.sin(s.seed+i*91+Math.floor(t*(i===0?8:.6)))*5271)
   c.fillText('01A379F40126'[Math.abs(n)%12],a,u)
  }
 }
 c.globalAlpha=1
 c.save();c.translate(x,h*(mobile?.63:.49))
 const radius=Math.min(w*(mobile?.41:.225),h*.34)
 for(let k=0;k<4;k++){
  c.rotate((k%2?-.53:.34)*t)
  c.lineWidth=k===2?3:1.2
  c.strokeStyle=['#2effda99','#55ff8185','#66ff94b0','#32ffda66'][k]
  c.setLineDash([[2,8],[134,77,12,21],[55,120,8,20],[1,4]][k])
  c.beginPath();c.arc(0,0,radius*(.87+k*.068),0,Math.PI*2);c.stroke()
 }
 c.restore()
 c.strokeStyle='#44ffb588';c.lineWidth=1.3;line(0,y,w,y)
 c.strokeStyle='#18ba7899';c.lineWidth=1
 for(let i=-30;i<31;i++)line(x+i*w*.013,y,x+i*w*.13+px*50,h)
 for(let i=0;i<14;i++){
  const a=y+(h-y)*Math.pow((i+t*1.35%1)/14,2.5)
  line(0,a,w,a)
 }
}
function tick(ms){
 requestAnimationFrame(tick)
 if(window.still||ms-last<33)return
 t+=Math.min(.1,(ms-last)/1000);last=ms;px+=(aim-px)*.07;draw()
}
addEventListener('pointermove',e=>aim=e.clientX/w-.5)
addEventListener('resize',resize);resize();requestAnimationFrame(tick)
})()
