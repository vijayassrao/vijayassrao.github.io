import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
const host=document.querySelector('.machine'), hero=document.querySelector('.hero'),tau=Math.PI*2
const scene=new T.Scene(),cam=new T.OrthographicCamera(-4,4,3.5,-3.5,.1,80)
cam.position.set(0,4,16);cam.lookAt(0,0,0)
const canvas=document.createElement('canvas')
const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true})
if(gl) startScene()
function startScene(){
const ext=gl.getExtension('WEBGL_debug_renderer_info')
const low=ext&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true,preserveDrawingBuffer:true})
renderer.shadowMap.enabled=!low;renderer.shadowMap.type=T.PCFSoftShadowMap
const root=new T.Group();scene.add(root)
const unit=new T.Group();root.add(unit);unit.position.set(0,-2.07,-.6)
scene.add(new T.HemisphereLight(0xfffffa,0x30ffd9,1.65))
function light(x,y,z,power,color){
 let l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);return l}
let sun=light(-5,9,6,2.05,0xfff9ed);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:30})
sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.014;sun.shadow.bias=-.0002
light(2,4,-6,2,0x75faff)
const shell=0x486369,edge=0x1b4240,ink=0x242522,red=0x48ff89
function mesh(geo,mat,x,y,z,g=unit){
 let m=new T.Mesh(geo,mat);g.add(m);m.position.set(x,y,z);m.receiveShadow=m.castShadow=true;return m}
const cache={}
function box(x,y,z,w,h,d,r=.025,col=shell,g=unit){
 const k=[w,h,d,r].join()
 return mesh(cache[k]??=(Math.min(w,h,d)<.055?new T.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,low?1:2,r)),col.isMaterial?col:new T.MeshStandardMaterial({color:col}),x,y,z,g)}
function tex(w,h){
 let c=document.createElement('canvas');c.width=w;c.height=h
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return [c.getContext('2d'),t]}
function label(text,x,y,z,w,h,g=unit){
 let [c,t]=tex(512,100);c.fillStyle='#c2ffdb';c.font='bold 86px monospace';c.textAlign='center';c.fillText(text,256,80,509)
 let l=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true}),x,y,z,g);l.castShadow=false;return l}
box(0,.13,0,3.05,.26,2.42,.095,ink)
box(0,.28,0,3.27,.31,2.54,.075,edge)
box(0,2.19,-.12,3.42,3.77,2.49,.22,0x192e34)
box(0,2.21,.93,3.48,3.81,.58,.17,ink)
box(0,2.21,1.08,3.56,3.88,.54,.16)
for(let side of [-1,1]){
 for(let i=0;i<14;i++){
  box(1.71*side,3.43,-1.04+i*.116,.024,.62,.059,.011,0x46443f)
  box(1.71*side,.84,-1.04+i*.116,.024,.56,.057,.01,0x46443f)
 }
 for(let i=0;i<13;i++)box(side*(.31+i*.097),4.078,-.28,.052,.016,1.43,.008,ink)
}
box(0,2.58,1.35,3.16,2.67,.115,.055,edge)
box(0,2.58,1.395,3.015,2.53,.115,.055,0x575650)
box(0,2.58,1.45,2.92,2.42,.14,.07,0x171916)
const [ctx,texture]=tex(640,512)
let face=box(0,2.58,1.51,2.8,2.29,.15,.075,new T.MeshBasicMaterial({map:texture}))
face.castShadow=false;texture.wrapT=T.ClampToEdgeWrapping;texture.repeat.set(.985,.985);texture.offset.set(.0075,.0075)
box(.72,.91,1.36,1.47,.145,.062,.03,edge);box(.72,.925,1.4,1.36,.069,.021,.01,ink)
box(1.24,.685,1.37,.32,.105,.075,.02,red)
for(let i=0;i<8;i++)box(-1.39+.078*i,.73,1.355,.032,.26,.021,.009,ink)
label('SOC-01',-1.16,1.065,1.36,.56,.115)
box(-.705,1.06,1.366,.085,.085,.015,.007,new T.MeshBasicMaterial({color:0x4eff97}))
for(let i=0;i<3;i++)box(1.33-i*.105,3.997,1.347,.077,.138,.01,.003,[red,0xe5a13e,ink][i])
for(let i=0;i<12;i++)box(0,3.55-i*.09,-1.368,2.66,.04,.016,.008,ink)
box(0,1.1,-1.38,1.66,.44,.07,.03,ink)
let kb=new T.Group();unit.add(kb);kb.position.set(-.21,.15,2.5);kb.rotation.x=.08
box(0,0,0,3.89,.24,1.34,.085,shell,kb);box(0,.118,0,3.68,.046,1.16,.02,ink,kb)

for(let row=0;row<5;row++)for(let i=0;i<16;i++){
 if(row==4&&i>3&&i<11)continue
 let wide=row==4&&i==3,hot=(!i&&!row)||(i==15&&row==2)
 let key=box(-1.695+.226*(wide?6.5:i),.198,(row-2)*.224,wide?1.787:.21,.14,.204,.032,hot?red:i<2||i>13||row==4?0x22cb88:0x22313a,kb)

 if(!wide)box(key.position.x,.269,key.position.z,.06,.004,.017,.001,hot?shell:0x7bffbf,kb)
}
box(2.39,.15,2.21,.69,.3,1.04,.148,edge)
box(2.39,.23,2.206,.68,.28,1.013,.136,shell)
box(2.39,.365,2.04,.47,.06,.29,.03,0x938d81)
function cable(points,r){
 let curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
 mesh(new T.TubeGeometry(curve,120,r,10),new T.MeshStandardMaterial({color:ink}),0,0,0)}
cable([[2.39,.15,1.8],[2.95,.075,1.24],[3.01,.07,.28],[2.14,.07,-.44],[1.85,.08,-1.7],[.73,1,-1.43]],.038)
cable([[-1.66,.15,2.03],[-2.13,.08,1.3],[-2.32,.06,.95],[-2.12,.07,-.2],[-1.78,.09,-1.7],[0,1,-1.45]],.042)
const floor=mesh(new T.PlaneGeometry(30,30),new T.ShadowMaterial({opacity:.19}),0,-2.1,0,scene);floor.rotation.x=-Math.PI/2;floor.castShadow=false;floor.visible=false
for(let [x,z,w,d] of [[.28,0,6.5,5.3],[-.2,2.5,5.5,2.6],[2.39,2.2,1.2,1.6]]){
 let [c,t]=tex(128,128),grad=c.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'#271c0dbb');grad.addColorStop(.6,'#271c0d55');grad.addColorStop(1,'#271c0d00');c.fillStyle=grad;c.fillRect(0,0,128,128)
 let m=mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}),x,.004,z,unit);m.castShadow=false;m.rotation.x=-Math.PI/2
}
// Batch repeated keys, legends and vents into a handful of GPU draws.
for(const group of [unit,kb]){
 const batches=new Map()
 for(const m of group.children){
  if(!m.material?.isMeshStandardMaterial)continue
  const id=m.geometry.uuid+m.material.color.getHex()
  if(!batches.has(id))batches.set(id,[])
  batches.get(id).push(m)
 }
 for(const ms of batches.values()){
  if(ms.length<3)continue
  const batch=new T.InstancedMesh(ms[0].geometry,ms[0].material,ms.length)
  ms.forEach((m,i)=>{m.updateMatrix();batch.setMatrixAt(i,m.matrix);group.remove(m)})
  batch.castShadow=batch.receiveShadow=true
  group.add(batch)
 }
}
let asleep=false
const emblem=new Image()
emblem.onload=()=>{dirty=true}
emblem.src='assets/sentinel.svg?v=verified'
let dirty=true;let mx=0,my=0,drag=0,dy=0,start=null,spin=0,last=0,time=0,scroll=0
function display(t,mode){
 const c=ctx;let bg=c.createLinearGradient(0,0,130,512);bg.addColorStop(0,'#0e3b2c');bg.addColorStop(.5,'#021613');bg.addColorStop(1,'#021a19');c.fillStyle=bg;c.fillRect(0,0,640,512)
 c.fillStyle='#60fff7';c.shadowColor='#00ffee';c.shadowBlur=15
 if(mode===0){
 c.font='17px monospace'
 for(let i=0;i<19;i++){
  const y=48+i*21
  c.fillStyle=i%4?'#71ecff66':'#6dff9999'
  c.shadowBlur=0
  for(let j of [0,1])c.fillText(((i+11)*731+Math.floor(t*4)+j*7).toString(2).slice(-8),36+480*j,y)
 }
 if(emblem.naturalWidth){
  c.shadowBlur=18;c.shadowColor='#00cd69'
  c.drawImage(emblem,132+mx*22,48+my*15+Math.sin(t*2)*8,376,376)
 }
 }else if(mode===1){
 c.font='bold 30px monospace';['> boot sentinel','> loading splunk','[OK] monitoring','[OK] network online','> '+(t%1<.5?'_':'')].forEach((v,i)=>c.fillText(v.slice(0,Math.max(0,Math.floor((t%9)*20-i*17))),62,126+i*62))
 }else{
 for(let i=0;i<32;i++){let h=16+Math.abs(Math.sin(i*.34+t*3)*Math.cos(i*.1-t))*234;c.fillRect(82+i*15,249-h/2,10,h)}
 }
 c.shadowBlur=0;c.fillStyle='#63eaff';c.font='18px monospace';c.fillText(['SENTINEL','TERMINAL','WAVEFORM'][mode],36,468);c.fillText('0'+(mode+1)+'/03',539,468)
 c.fillStyle='#0003';for(let i=0;i<512;i+=5)c.fillRect(0,i,640,2)
 texture.needsUpdate=true
}
function resize(){dirty=true;let w=host.clientWidth,h=host.clientHeight;renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,(low?650:1250)/w));renderer.setSize(w,h);let size=Math.max(5.95,7.45*h/w);cam.top=size/2;cam.bottom=-size/2;cam.right=size*w/h/2;cam.left=-cam.right;cam.updateProjectionMatrix()}
new ResizeObserver(resize).observe(host)
host.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY,drag,dy];host.setPointerCapture(e.pointerId)})
host.addEventListener('pointermove',e=>{if(start){dirty=true;drag=start[2]+(e.clientX-start[0])*.012;dy=T.MathUtils.clamp(start[3]+(e.clientY-start[1])*.004,-.24,.35)}})
host.addEventListener('pointerup',e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])<6)window.changeMode(1);start=null})
host.onpointercancel=()=>start=null
host.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();window.changeMode(1)}else if(e.key==='ArrowLeft'||e.key==='ArrowRight')dirty=true,drag+=e.key==='ArrowLeft'?-.35:.35}
window.addEventListener('pointermove',e=>{asleep=false;mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1})
document.documentElement.onpointerleave=()=>{asleep=true;mx=my=0}
window.addEventListener('mode',()=>{dirty=true;spin=window.still?0:1;time=window.still?5:0;drag=dy=0})
function frame(ms){
 requestAnimationFrame(frame)
 if((window.still&&!dirty)||hero.inert||document.hidden||scrollY>hero.offsetHeight||ms-last<(low?60:24))return
 let dt=Math.min(.25,(ms-last)/1000);last=ms
 if(!window.still)time+=dt;else spin=0
 scroll=window.still?0:scrollY/hero.offsetHeight
 spin=Math.max(0,spin-dt*1.18)
 let f=window.still?1:1-Math.exp(-dt*7)
 root.rotation.y+=(-.46+drag+(window.still?0:mx*.28+Math.sin(time*.85)*.14)+scroll*1.9-root.rotation.y)*f
 unit.rotation.y=spin*spin*(3-2*spin)*tau
 root.rotation.x+=(dy+(window.still?0:my*.09)+scroll*.25-root.rotation.x)*f
 root.position.y=.22+(window.still?0:.12*Math.sin(time*1.8))
 root.position.x=-.08
 display(window.still?5:time,window.mode||0)
 renderer.render(scene,cam);dirty=false
}
resize();host.appendChild(renderer.domElement);frame(100);host.classList.add('loaded')

}
