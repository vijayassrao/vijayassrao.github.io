// Draw the mountain silhouettes once per resize. Animate only the lights and grid.
(()=>{
const canvas=document.querySelector('#sky'),c=canvas.getContext('2d'),land=document.createElement('canvas'),g=land.getContext('2d')
let w,h,y,x,t=0,last=0,px=0,aim=0
const stars=Array.from({length:175},()=>[Math.random(),Math.random()*.71,Math.random()*2])
function resize(){
 const r=Math.min(1.5,devicePixelRatio)
 w=innerWidth;h=innerHeight;y=h*.725;x=w*(w/h<.81?.5:.73)
 canvas.width=w*r;canvas.height=h*r;canvas.style.width=w+'px';canvas.style.height=h+'px';c.scale(r,r)
 land.width=canvas.width;land.height=canvas.height;g.scale(r,r)
 let seed=238
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 for(let k=0;k<3;k++){
  let points=[]
  for(let i=-5;i<=64;i++){
   const u=i/60
   const v=(.035+.24*Math.abs(u-.65)+.055*Math.sin(i*.76+k*3)+.06*random())*(1-k*.24)
   points.push([w*u,y-h*Math.max(.01,v)])
  }
  const grad=g.createLinearGradient(0,y-h*.22,0,y)
  grad.addColorStop(0,['#a232ad','#652599','#34145f'][k]);grad.addColorStop(1,['#f969ac','#a339b0','#301065'][k])
  g.fillStyle=grad;g.beginPath();g.moveTo(-w*.1,y)
  for(const [a,b] of points)g.lineTo(a,b)
  g.lineTo(1.1*w,y);g.fill()
  for(let i=1;i<points.length;i++){
   let [a,b]=points[i],[d,e]=points[i-1]
   g.beginPath();g.moveTo(a,b);g.lineTo(d,e);g.lineTo(a-w*.065,y)
   g.fillStyle=b<e?'#29065331':'#ff95d21c';g.fill()
  }
 }
 const floor=g.createLinearGradient(0,y,0,h)
 floor.addColorStop(0,'#8b299b');floor.addColorStop(.24,'#411080');floor.addColorStop(1,'#160736')
 g.fillStyle=floor;g.fillRect(0,y,w,h-y)
 draw()
}
function line(a,b,d,e){c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke()}
function draw(){
 c.clearRect(0,0,w,h)
 for(const [u,v,s] of stars){
  const a=(w*u+px*s*10+t*1.6*s+w)%w,b=v*h
  c.globalAlpha=.65+.35*Math.sin(t*2+u*70)
  c.fillStyle='#fff9dd';c.fillRect(a,b,s,s)
  if(s>1.92){
   c.save();c.translate(a,b);c.rotate(Math.sin(t+v)*.22)
   c.scale(.55+s*.24,.8+s*.4)
   c.beginPath();c.moveTo(0,-10);c.quadraticCurveTo(1,-1,8,0);c.quadraticCurveTo(1,1,0,10);c.quadraticCurveTo(-1,1,-8,0);c.quadraticCurveTo(-1,-1,0,-10);c.fill();c.restore()
  }
 }
 c.globalAlpha=1
 for(let i=0;i<3;i++){
  const u=((t*.09+.33*i)%1),a=w*(1.1-u),b=h*(.05+u*.52)
  const trail=c.createLinearGradient(a,b,a+120,b-44);trail.addColorStop(0,'#fff9d6');trail.addColorStop(1,'#ff9dea00')
  c.strokeStyle=trail;c.lineWidth=1.6;line(a,b,a+120,b-44)
 }
 c.drawImage(land,0,0,w,h)
 c.strokeStyle='#ff6bdae0';c.lineWidth=2;line(0,y,w,y)
 c.strokeStyle='#ec5afd99';c.lineWidth=1.1
 for(let i=-30;i<31;i++)line(x+i*w*.009,y,x+i*w*.13+px*50,h)
 for(let i=0;i<16;i++){
  const a=y+(h-y)*Math.pow((i+t*1.35%1)/16,2.5)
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
