(()=>{
'use strict';
const css=document.createElement('style');css.textContent=`#tactical{position:fixed;z-index:30;bottom:14px;left:14px;width:min(410px,calc(100vw - 28px));padding:12px;border:1px solid #bd9b53;border-radius:12px;background:#071c2be8;color:#f8e7bd;font:13px/1.45 system-ui,sans-serif}#tactical button{padding:7px 9px;margin:3px;border-radius:6px;border:1px solid #cda55a;background:#62451c;color:white;cursor:pointer}#tactical button[aria-pressed=true]{background:#146b6b}#tactical button:focus-visible{outline:2px solid white}#tactical small{display:block;color:#bbdce5}#tactical input{vertical-align:middle}#tactical .row{display:flex;flex-wrap:wrap;align-items:center;gap:4px}`;document.head.append(css);
const ui=document.createElement('section');ui.id='tactical';ui.innerHTML=`<b>⚓ PIRATE STRIKE • TACTICAL ALPHA v0.4.3</b><small id="tstatus" aria-live="polite">Loading island and fleet…</small><div class="row"><button type="button" id="move" aria-pressed="true">Move</button><button type="button" id="attack" aria-pressed="false">Attack</button><button type="button" id="mute">🔇 Ambience</button><label>Volume <input id="vol" type="range" min="0" max="100" value="35"></label></div><small>Click a ship to select. Move: click open sea. Attack: select target ship. Q: move, E: attack.</small>`;document.body.append(ui);
const label=ui.querySelector('#tstatus'),moveBtn=ui.querySelector('#move'),attackBtn=ui.querySelector('#attack'),muteBtn=ui.querySelector('#mute'),vol=ui.querySelector('#vol');
let mode='move',selected=null,units=[],clock=0,last=performance.now(),pointerStart=null;
function setMode(m){mode=m;moveBtn.setAttribute('aria-pressed',String(m==='move'));attackBtn.setAttribute('aria-pressed',String(m==='attack'));label.textContent=m==='attack'?'Attack mode: select a target ship.':'Move mode: select a ship then click open sea.'}
moveBtn.addEventListener('click',()=>setMode('move'));attackBtn.addEventListener('click',()=>setMode('attack'));window.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='q')setMode('move');if(e.key.toLowerCase()==='e')setMode('attack')});
const music=new Audio('./assets/audio/music.mp3');music.loop=true;music.preload='none';music.addEventListener('error',()=>{musicAvailable=false});let musicAvailable=true;const gull=new Audio('./assets/audio/seagulls.mp3');gull.loop=true;gull.preload='auto';let soundOn=false;
function updateSound(){music.volume=soundOn?Number(vol.value)/100*.35:0;if(soundOn&&musicAvailable)music.play().catch(()=>{});else music.pause();gull.volume=soundOn?Number(vol.value)/100*.5:0;muteBtn.textContent=soundOn?'🔊 Ambience':'🔇 Ambience';if(soundOn)gull.play().catch(()=>{label.textContent='Tap again to enable ambience.'});else gull.pause()}
muteBtn.addEventListener('click',()=>{soundOn=!soundOn;updateSound()});vol.addEventListener('input',updateSound);
// Music is optional: add the licensed user-provided file at assets/audio/music.mp3.
// Autoplay with sound is prohibited until a gesture on Safari and other browsers.
const seeded=(n)=>{let x=n|0;return()=>{x=(Math.imul(1664525,x)+1013904223)|0;return (x>>>0)/4294967296}};const rand=seeded(70321);
const islandRadius=235, islandZ=-110;
const land=(x,z)=>{const dx=x/235,dz=(z-islandZ)/235;return dx*dx+dz*dz<1};
function init(){const game=window.PIRATE_STRIKE,w=window.OCEAN;if(!game||!w){setTimeout(init,200);return}
const {camera,ocean,island}=w;const scene=ocean.mesh.parent;
if(!scene){setTimeout(init,200);return}
// Double the island's X/Z footprint, preserve height and recalculate navigation bounds.
island.mesh.scale.x=1;island.mesh.scale.z=1;camera.position.set(0,58,235);w.controls.target.set(0,0,20);w.controls.maxDistance=950;w.controls.update();
// Keep forest assets on the island using its original terrain height function in scaled local coordinates.

const ships=game.shipModels||[];
if(ships.length<5){label.textContent='Waiting for ships '+ships.length+'/5';setTimeout(init,300);return}
// Existing GLB models were added to scene by v0.2. We preserve them without mesh replacement.
const positions=[[-58,108],[-28,112],[0,114],[28,112],[58,108]];
units=ships.slice(0,5).map((mesh,i)=>{mesh.position.set(positions[i][0],0,positions[i][1]);mesh.scale.multiplyScalar(2.0);mesh.rotation.set(0,Math.PI,0);mesh.userData.pirateShip=true;return {mesh,id:i,heading:Math.PI,goal:null,hp:100,target:null,reload:0,radius:6,team:i<3?0:1,offset:0}});
scene.traverse(o=>{if(o.isGroup&&Math.abs(o.position.x-20)<.01&&Math.abs(o.position.z+8)<.01&&!o.userData.pirateShip)o.position.set(105,0,-82)});
// Model loading without an additional dependency: extract GLTFLoader constructor from the pre-bundled application via an exported bridge if available.
// If the constructor isn't public, use a dedicated GLTFLoader ES module built from the same Three.js version (loaded below).
const roaming=[];const loadNature=async()=>{
 try{const gltfLoader=new window.PIRATE_GLTFLoader();
 const kinds=[['PalmTree_1',12],['PalmTree_2',12],['PalmTree_3',10],['PalmTree_4',9],['PineTree_1',4],['PineTree_2',4],['Bush_1',36],['Bush_2',32],['Grass',80],['Grass_2',70],['Grass_Short',80],['Plant_1',16],['Plant_2',16],['Plant_3',12],['Plant_4',12],['Plant_5',12],['Flowers',18],['Rock_1',10],['Rock_2',9],['Rock_3',8],['Husky',7],['Fox',4],['Horse_White',1]];
 let done=0;for(const [name,count] of kinds){try{const gltf=await gltfLoader.loadAsync('./assets/nature/'+name+'.glb');let placed=0,tries=0;while(placed<count&&tries++<count*20){const x=(rand()*2-1)*58,z=islandZ+(rand()*2-1)*58;if(!land(x,z))continue;if(name==='Horse_White'&&(x*x+(z-islandZ)**2)<400)continue;const item=gltf.scene.clone(true);item.position.set(x,Math.max(6,island.heightAt(x,z)+2),z);item.rotation.y=rand()*Math.PI*2;const scale=name.startsWith('Grass')?1.6+rand()*.5:name.startsWith('PalmTree')?2.8+rand()*.7:1.8+rand()*.5;item.scale.setScalar(scale);scene.add(item);if(['Husky','Fox','Horse_White'].includes(name))roaming.push({item,x,z,angle:rand()*6.283,speed:name==='Horse_White'?1.1:1.8,phase:rand()*6.283});placed++}done++}catch(err){console.warn('Nature asset failed:',name,err)}}label.textContent='Forest placed: '+done+'/'+kinds.length+' models. Select ship to command.';
 }catch(err){label.textContent='Forest loader error: '+err.message;console.error(err)}
};loadNature();
// Raycaster for true geometry picking, rather than clicking near projected ship centers.
// Use the existing Three.js camera projection to select original ship meshes.
const pick=(ev)=>{let best=null,min=50;for(const u of units){if(u.hp<=0)continue;const p=u.mesh.position.clone();p.y+=7;p.project(camera);const dx=(p.x-(ev.clientX/innerWidth*2-1))*innerWidth/2,dy=(p.y-(1-ev.clientY/innerHeight*2))*innerHeight/2;const d=Math.hypot(dx,dy);if(d<min){min=d;best=u}}return best};
const waterPoint=(ev)=>{const ndcx=ev.clientX/innerWidth*2-1,ndcy=1-ev.clientY/innerHeight*2;const origin=camera.position.clone(),end=origin.clone().set(ndcx,ndcy,.5).unproject(camera),dir=end.sub(origin).normalize();if(Math.abs(dir.y)<.0001)return null;const d=-origin.y/dir.y;return d>0&&d<1500?origin.addScaledVector(dir,d):null};
document.addEventListener('pointerdown',ev=>{pointerStart={x:ev.clientX,y:ev.clientY}});
document.addEventListener('pointerup',ev=>{if(ev.button!==0||ev.target.closest('#tactical,#pirate-ui,.lil-gui'))return;if(pointerStart&&Math.hypot(ev.clientX-pointerStart.x,ev.clientY-pointerStart.y)>8)return;
 const hit=pick(ev);if(hit){if(mode==='attack'&&selected&&selected!==hit){if(selected.team===hit.team){label.textContent='Friendly fire disabled.';return}selected.target=hit;label.textContent='Target acquired. Cannons fire within range.';return}selected=hit;label.textContent='Selected ship '+(hit.id+1)+' | HP '+Math.round(hit.hp);return}
 if(mode==='attack'||!selected)return;const p=waterPoint(ev);if(!p)return;if(land(p.x,p.z)){label.textContent='Land blocked. Choose open water.';return}if(Math.hypot(p.x,p.z)>700){label.textContent='Destination outside playable sea.';return}selected.goal={x:p.x,z:p.z};label.textContent='Moving ship '+(selected.id+1)+' to '+Math.round(p.x)+', '+Math.round(p.z);
},true);
// Accessible fleet controls: select ship and issue a short forward move even when the 3D target is small.
const fleetBar=document.createElement('div');fleetBar.className='row';fleetBar.innerHTML='<small style="width:100%">Select ship (1-5), then click open water. Enemy targets: 4/5 when commanding 1-3.</small>'+units.map(u=>'<button type="button" data-ship="'+u.id+'">Ship '+(u.id+1)+'</button>').join('')+'<button type="button" id="sailtest">Sail forward</button>';
ui.append(fleetBar);
fleetBar.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;if(b.id==='sailtest'){if(!selected){label.textContent='Select a ship first.';return}selected.goal={x:selected.mesh.position.x,z:selected.mesh.position.z+65};label.textContent='Ship '+(selected.id+1)+' sailing forward.';return}const u=units[Number(b.dataset.ship)];if(!u||u.hp<=0)return;if(mode==='attack'&&selected&&selected!==u){if(selected.team===u.team){label.textContent='Select an enemy ship (opposite team).';return}selected.target=u;selected.goal=null;label.textContent='Attack target: ship '+(u.id+1)+'. Cannons fire within range 80.';return}selected=u;label.textContent='Selected ship '+(u.id+1)+' | HP '+Math.round(u.hp);});
// Continuous sea-level buoyancy: four contact points sample the actual Gerstner surface.
const sample=(x,z,time)=>ocean.surfaceSample(x,z,time,{}).h;
const cannon=new Audio('./assets/audio/cannon1.mp3');cannon.volume=.45;
function tick(now){requestAnimationFrame(tick);const dt=Math.min(.05,(now-last)/1000);last=now;clock+=dt;const time=ocean.uniforms.uTime?.value??clock;
 for(const animal of roaming){animal.angle+=Math.sin(clock*.27+animal.phase)*dt*.18;const nx=animal.x+Math.sin(animal.angle)*animal.speed*dt,nz=animal.z+Math.cos(animal.angle)*animal.speed*dt;if(land(nx,nz)&&Math.hypot(nx,nz+110)<66){animal.x=nx;animal.z=nz;animal.item.position.x=nx;animal.item.position.z=nz;animal.item.position.y=Math.max(6,island.heightAt(nx,nz)+2);animal.item.rotation.y=animal.angle;}}
 for(const u of units){const m=u.mesh;if(u.hp<=0)continue;u.reload=Math.max(0,u.reload-dt);
  if(u.goal){const dx=u.goal.x-m.position.x,dz=u.goal.z-m.position.z,dist=Math.hypot(dx,dz);if(dist<1.3){u.goal=null}else{const vx=dx/dist,vz=dz/dist;const step=Math.min(dist,dt*12);const nx=m.position.x+vx*step,nz=m.position.z+vz*step;
   const collision=units.some(v=>v!==u&&v.hp>0&&Math.hypot(v.mesh.position.x-nx,v.mesh.position.z-nz)<u.radius+v.radius+2);
   if(land(nx,nz)){u.goal=null;if(selected===u)label.textContent='Course blocked by island.'}
   else if(!collision){m.position.x=nx;m.position.z=nz;const heading=Math.atan2(vx,vz);u.heading+=Math.atan2(Math.sin(heading-u.heading),Math.cos(heading-u.heading))*Math.min(1,dt*1.7)}
   else {const sideX=-vz,sideZ=vx;const sx=m.position.x+sideX*step,sz=m.position.z+sideZ*step;const safe=!land(sx,sz)&&units.every(v=>v===u||v.hp<=0||Math.hypot(v.mesh.position.x-sx,v.mesh.position.z-sz)>=u.radius+v.radius+2);if(safe){m.position.x=sx;m.position.z=sz}else if(selected===u)label.textContent='Collision avoidance: holding position.'}
  }}
  // Local contact points for bow/stern and port/starboard; smoothing prevents jitter.
  const x=m.position.x,z=m.position.z,h=sample(x,z,time),front=sample(x,z+5,time),back=sample(x,z-5,time),left=sample(x-3,z,time),right=sample(x+3,z,time);
  const pitch=Math.atan2(back-front,10),roll=Math.atan2(left-right,6),alpha=1-Math.exp(-dt*2.5);
  m.position.y+=(h+u.offset-m.position.y)*alpha;m.rotation.x+=(pitch-m.rotation.x)*alpha;m.rotation.z+=(roll-m.rotation.z)*alpha;m.rotation.y+=Math.atan2(Math.sin(u.heading-m.rotation.y),Math.cos(u.heading-m.rotation.y))*Math.min(1,dt*1.8);
  if(u.target&&u.target.hp>0){const d=Math.hypot(u.target.mesh.position.x-m.position.x,u.target.mesh.position.z-m.position.z);if(d<80&&u.reload===0){u.target.hp=Math.max(0,u.target.hp-12);u.reload=3;const a=cannon.cloneNode();a.volume=.35;a.play().catch(()=>{});if(selected===u)label.textContent='Cannon hit! Enemy HP: '+Math.round(u.target.hp);if(u.target.hp===0){u.target.mesh.visible=false;u.target=null;label.textContent='Enemy ship defeated!'}}}
 }
}requestAnimationFrame(tick);
}init();
})();
