import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const screen=document.querySelector('#pulsar');
let renderer, scene, camera, controls, star, field, frame, last, radiationMaterial;
let zoomTarget, pinchDistance;
const touchPoints=new Map(), zoomEaseTime=.18, zoomOffset=new THREE.Vector3();
function changeZoom(factor){const distance=camera.position.distanceTo(controls.target);zoomTarget=THREE.MathUtils.clamp((zoomTarget??distance)*factor,controls.minDistance,controls.maxDistance)}
function setupZoom(){
 const canvas=renderer.domElement; controls.enableZoom=false;
 canvas.addEventListener('wheel',e=>{if(!controls.enabled)return;e.preventDefault();const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1);changeZoom(Math.exp(THREE.MathUtils.clamp(delta,-500,500)*.001))},{passive:false});
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});pinchDistance=undefined});
 canvas.addEventListener('pointermove',e=>{if(!controls.enabled||!touchPoints.has(e.pointerId))return;touchPoints.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touchPoints.size!==2){pinchDistance=undefined;return}const [a,b]=touchPoints.values();const distance=Math.hypot(a.x-b.x,a.y-b.y);if(pinchDistance&&distance)changeZoom(pinchDistance/distance);pinchDistance=distance});
 const endTouch=e=>{touchPoints.delete(e.pointerId);pinchDistance=undefined};canvas.addEventListener('pointerup',endTouch);canvas.addEventListener('pointercancel',endTouch);
}
function init(){
 renderer=new THREE.WebGLRenderer({canvas:document.querySelector('#pulsar-scene'),antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight);
 scene=new THREE.Scene(); scene.background=new THREE.Color(0x080b12);
 new THREE.TextureLoader().load('eso0932a.jpg',t=>{t.colorSpace=THREE.SRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping;scene.background=t;scene.backgroundIntensity=.3});
 camera=new THREE.PerspectiveCamera(45,innerWidth/innerHeight,.1,100); camera.position.set(6,4,9);
 controls=new OrbitControls(camera,renderer.domElement); controls.enableDamping=true; controls.minDistance=3; controls.maxDistance=25; setupZoom();
 scene.add(new THREE.AmbientLight(0x789bc8,1.5)); const light=new THREE.PointLight(0xb9eaff,80); light.position.set(3,4,5); scene.add(light);
 star=new THREE.Group(); scene.add(star);
 const surfaceTexture=new THREE.TextureLoader().load('pulsar-texture.png',t=>{const canvas=document.createElement('canvas');canvas.width=t.image.width;canvas.height=t.image.height;const ctx=canvas.getContext('2d');ctx.filter='saturate(10%)';ctx.drawImage(t.image,0,0);t.image=canvas;t.needsUpdate=true}); surfaceTexture.colorSpace=THREE.SRGBColorSpace;
 const sphere=new THREE.Mesh(new THREE.SphereGeometry(1,64,48),new THREE.MeshStandardMaterial({map:surfaceTexture,emissive:0xffffff,emissiveMap:surfaceTexture,emissiveIntensity:2,roughness:.55})); star.add(sphere);
 field=new THREE.Group(); field.rotation.z=.35; star.add(field);
 // Particles keep the direction of the magnetic axis when they were emitted.
 const particleCount=40000;
 const particleData=new Float32Array(particleCount*3);
 for(let i=0;i<particleCount;i++){
  particleData[i*3]=Math.random();
  particleData[i*3+1]=Math.random()*Math.PI*2;
  particleData[i*3+2]=Math.sqrt(Math.random());
 }
 const particleGeometry=new THREE.BufferGeometry();
 particleGeometry.setAttribute('position',new THREE.BufferAttribute(particleData,3));
 radiationMaterial=new THREE.ShaderMaterial({
  uniforms:{time:{value:0}}, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
  vertexShader:`uniform float time; varying float vFade;
   void main(){
    float direction=position.x<0.5 ? 1.0 : -1.0;
    float progress=fract(position.x*2.0+time*0.10666667);
    float radius=(0.1+progress*0.7)*position.z;
    vec3 p=vec3(cos(position.y)*radius,direction*(1.0+progress*24.0),sin(position.y)*radius);
    float tilt=0.35;
    p=vec3(cos(tilt)*p.x-sin(tilt)*p.y,sin(tilt)*p.x+cos(tilt)*p.y,p.z);
    float launchAngle=(time-progress/0.10666667)*0.45;
    p=vec3(cos(launchAngle)*p.x+sin(launchAngle)*p.z,p.y,-sin(launchAngle)*p.x+cos(launchAngle)*p.z);
    vec4 viewPosition=modelViewMatrix*vec4(p,1.0);
    gl_Position=projectionMatrix*viewPosition;
    gl_PointSize=clamp(132.0/-viewPosition.z,6.6,33.0);
    vFade=1.0-smoothstep(0.7,1.0,progress);
   }`,
  fragmentShader:`varying float vFade; void main(){float distanceFromCenter=length(gl_PointCoord-0.5);float core=1.0-smoothstep(0.0,0.13,distanceFromCenter);float halo=pow(max(0.0,1.0-distanceFromCenter*2.0),1.7);gl_FragColor=vec4(mix(vec3(0.35,0.75,1.0),vec3(0.9,1.0,1.0),core),max(core,halo*0.6)*vFade);}`
 });
 const radiation=new THREE.Points(particleGeometry,radiationMaterial);
 radiation.frustumCulled=false;
 scene.add(radiation);
 for(let a=0;a<16;a++) for(const extent of [1.8,2.6,3.5,4.5]){
  const pts=[]; const start=Math.asin(Math.sqrt(1/extent));
  for(let j=0;j<=120;j++){const theta=start+(Math.PI-2*start)*j/120; const r=extent*Math.sin(theta)**2; const phi=a*Math.PI*2/16; pts.push(new THREE.Vector3(r*Math.sin(theta)*Math.cos(phi),r*Math.cos(theta),r*Math.sin(theta)*Math.sin(phi)))}
  field.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x65bfff,transparent:true,opacity:.28,depthWrite:false})));
 }
 window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
}
const speeds=[0,0.1,0.5,1,2,5,10,100], timeEaseTime=.45;
let speedIndex=3, effectiveSpeed=speeds[speedIndex], elapsed=0, displayedSecond=-1;
const speedDisplay=document.querySelector('#pulsar-speed');
const timeDisplay=document.querySelector('#pulsar-time');
function changeSpeed(direction){
 speedIndex=Math.max(0,Math.min(speeds.length-1,speedIndex+direction));
 speedDisplay.textContent=speeds[speedIndex]===0?'Paused':`${speeds[speedIndex]}\u00d7`;
 document.querySelector('#pulsar-slower').disabled=speedIndex===0;
 document.querySelector('#pulsar-faster').disabled=speedIndex===speeds.length-1;
}
function updateClock(){
 const seconds=Math.floor(elapsed);
 if(seconds===displayedSecond)return;
 displayedSecond=seconds;
 const day=Math.floor(seconds/86400), hours=Math.floor(seconds%86400/3600), minutes=Math.floor(seconds%3600/60), remainder=seconds%60;
 timeDisplay.textContent=`${day.toLocaleString()}d ${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')}:${String(remainder).padStart(2,'0')}`;
}
document.querySelector('#pulsar-slower').addEventListener('click',()=>changeSpeed(-1));
document.querySelector('#pulsar-faster').addEventListener('click',()=>changeSpeed(1));
window.addEventListener('keydown',e=>{
 if(screen.classList.contains('hidden')||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='['||e.key===']'){e.preventDefault();changeSpeed(e.key===']'?1:-1)}
});
function animate(now){if(screen.classList.contains('hidden'))return; const dt=last===undefined?0:Math.min((now-last)/1000,.1);last=now;const targetSpeed=speeds[speedIndex], timeDecay=Math.exp(-dt/timeEaseTime);const simulatedDt=targetSpeed*dt+(effectiveSpeed-targetSpeed)*timeEaseTime*(1-timeDecay);effectiveSpeed=targetSpeed+(effectiveSpeed-targetSpeed)*timeDecay;elapsed+=simulatedDt;updateClock();star.rotation.y+=simulatedDt*.45;radiationMaterial.uniforms.time.value+=simulatedDt;controls.update();if(zoomTarget!==undefined){zoomOffset.copy(camera.position).sub(controls.target);const distance=zoomOffset.length();const nextDistance=Math.exp(THREE.MathUtils.lerp(Math.log(distance),Math.log(zoomTarget),1-Math.exp(-dt/zoomEaseTime)));camera.position.copy(controls.target).addScaledVector(zoomOffset,nextDistance/distance)}renderer.render(scene,camera);frame=requestAnimationFrame(animate)}
document.querySelector('#launch-pulsar').addEventListener('click',()=>{document.querySelector('#home').classList.add('hidden');screen.classList.remove('hidden');if(!renderer)init();last=undefined;frame=requestAnimationFrame(animate)});
document.querySelector('#pulsar-back').addEventListener('click',()=>{cancelAnimationFrame(frame);touchPoints.clear();pinchDistance=undefined;screen.classList.add('hidden');document.querySelector('#home').classList.remove('hidden')});



