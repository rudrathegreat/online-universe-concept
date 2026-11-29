import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const screen=document.querySelector('#pulsar');
let renderer, scene, camera, controls, star, field, frame, last;
function init(){
 renderer=new THREE.WebGLRenderer({canvas:document.querySelector('#pulsar-scene'),antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight);
 scene=new THREE.Scene(); scene.background=new THREE.Color(0x080b12);
 new THREE.TextureLoader().load('eso0932a.jpg',t=>{t.colorSpace=THREE.SRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping;scene.background=t;scene.backgroundIntensity=.3});
 camera=new THREE.PerspectiveCamera(45,innerWidth/innerHeight,.1,100); camera.position.set(6,4,9);
 controls=new OrbitControls(camera,renderer.domElement); controls.enableDamping=true; controls.minDistance=3; controls.maxDistance=25;
 scene.add(new THREE.AmbientLight(0x789bc8,1.5)); const light=new THREE.PointLight(0xb9eaff,80); light.position.set(3,4,5); scene.add(light);
 star=new THREE.Group(); scene.add(star);
 const surfaceTexture=new THREE.TextureLoader().load('pulsar-texture.png',t=>{const canvas=document.createElement('canvas');canvas.width=t.image.width;canvas.height=t.image.height;const ctx=canvas.getContext('2d');ctx.filter='saturate(10%)';ctx.drawImage(t.image,0,0);t.image=canvas;t.needsUpdate=true}); surfaceTexture.colorSpace=THREE.SRGBColorSpace;
 const sphere=new THREE.Mesh(new THREE.SphereGeometry(1,64,48),new THREE.MeshStandardMaterial({map:surfaceTexture,emissive:0xffffff,emissiveMap:surfaceTexture,emissiveIntensity:2,roughness:.55})); star.add(sphere);
 field=new THREE.Group(); field.rotation.z=.35; star.add(field);
 // The beams share the tilted magnetic axis and rotate with the star.
 const beamGeometry=new THREE.CylinderGeometry(1.15,.08,5,48,1,true);
 const beamMaterial=new THREE.ShaderMaterial({
  transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending,
  vertexShader:`varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec2 vUv; void main(){float fade=pow(1.0-vUv.y,1.5);gl_FragColor=vec4(0.35,0.75,1.0,fade*0.22);}`
 });
 for(const direction of [1,-1]){
  const beam=new THREE.Mesh(beamGeometry,beamMaterial);
  beam.position.y=direction*3.5;
  if(direction<0) beam.rotation.z=Math.PI;
  field.add(beam);
 }
 for(let a=0;a<16;a++) for(const extent of [1.8,2.6,3.5,4.5]){
  const pts=[]; const start=Math.asin(Math.sqrt(1/extent));
  for(let j=0;j<=120;j++){const theta=start+(Math.PI-2*start)*j/120; const r=extent*Math.sin(theta)**2; const phi=a*Math.PI*2/16; pts.push(new THREE.Vector3(r*Math.sin(theta)*Math.cos(phi),r*Math.cos(theta),r*Math.sin(theta)*Math.sin(phi)))}
  field.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x65bfff,transparent:true,opacity:.28,depthWrite:false})));
 }
 window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
}
function animate(now){if(screen.classList.contains('hidden'))return; const dt=last===undefined?0:Math.min((now-last)/1000,.1);last=now;star.rotation.y+=dt*.45;controls.update();renderer.render(scene,camera);frame=requestAnimationFrame(animate)}
document.querySelector('#launch-pulsar').addEventListener('click',()=>{document.querySelector('#home').classList.add('hidden');screen.classList.remove('hidden');if(!renderer)init();last=undefined;frame=requestAnimationFrame(animate)});
document.querySelector('#pulsar-back').addEventListener('click',()=>{cancelAnimationFrame(frame);screen.classList.add('hidden');document.querySelector('#home').classList.remove('hidden')});



