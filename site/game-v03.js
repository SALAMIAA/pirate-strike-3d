(() => {
'use strict';
const style=document.createElement('style');style.textContent=`#strategy-panel{position:fixed;bottom:16px;left:16px;z-index:30;max-width:min(440px,calc(100vw - 32px));padding:13px 16px;background:rgba(7,23,35,.88);border:1px solid #cda95b;border-radius:12px;color:#f7e6bc;font:13px/1.5 system-ui,sans-serif;box-shadow:0 4px 22px #0008}#strategy-panel button{border:1px solid #b89b57;background:#644b27;color:white;border-radius:6px;padding:6px 9px;cursor:pointer;margin:3px}#strategy-panel button:focus-visible{outline:2px solid white}#strategy-panel small{display:block;color:#b4d7e0}#strategy-panel label{display:inline-block;margin:5px}#strategy-panel input{vertical-align:middle}`;document.head.append(style);
const panel=document.createElement('section');panel.id='strategy-panel';panel.innerHTML=`<b>⚓ STRATEGIC COMMAND v0.3</b><small id="str-status" aria-live="polite">Loading ships...</small><div><button id="str-mute" type="button">🔇 Ambient: Off</button><label>Volume <input id="str-volume" type="range" min="0" max="100" value="35"></label></div><small id="str-audio">Seagull and music tracks pending. Browser audio starts after first tap.</small>`;document.body.append(panel);
const status=panel.querySelector('#str-status'),audioStatus=panel.querySelector('#str-audio'),mute=panel.querySelector('#str-mute'),volume=panel.querySelector('#str-volume');
let audioEnabled=false;const sounds=['seagulls.mp3','music.mp3'].map(n=>{const a=new Audio('./assets/audio/'+n);a.loop=true;a.preload='none';return a});
function syncAudio(){sounds.forEach((a,i)=>{a.volume=audioEnabled?(Number(volume.value)/100)*(i===0?.8:.55):0;if(audioEnabled)a.play().catch(()=>{audioStatus.textContent='Audio files not supplied yet or playback blocked. Tap to retry.'});else a.pause()});mute.textContent=audioEnabled?'🔊 Ambient: On':'🔇 Ambient: Off'}
mute.addEventListener('click',()=>{audioEnabled=!audioEnabled;syncAudio()});volume.addEventListener('input',syncAudio);
// Browsers forbid unprompted playback. Attempt only after the first genuine user gesture.
window.addEventListener('pointerdown',()=>{if(audioEnabled)syncAudio()},{once:true});
let selected=null,units=[],last=performance.now(),t=0;
const targets=[[-30,26],[-16,26],[-2,26],[12,26],[26,26]];
function boot(){const game=window.PIRATE_STRIKE,world=window.OCEAN;if(!game||!world){setTimeout(boot,250);return}
const {camera,controls,ocean}=world;
const init=()=>{
  const ships=game.shipModels||[];
  if(ships.length<5){status.textContent='Waiting for original ships: '+ships.length+'/5';setTimeout(init,350);return}
  units=ships.slice(0,5).map((mesh,i)=>{mesh.position.set(targets[i][0],0,targets[i][1]);mesh.rotation.set(0,Math.PI,0);return {mesh,goal:null,heading:Math.PI,base:0}});
  status.textContent='Click a ship to select, then click open sea to move.';
  // ship-wreck is a decorative object, not a sixth combat unit: reposition it away from the formation.
  const wreck=game.assetsToPlace.find(x=>x.name==='ship-wreck.glb');
  // Already loaded by v0.2; find its mesh via the scene children, matching initial coordinates.
  world.ocean.mesh.parent?.traverse(o=>{if(o.isGroup&&Math.abs(o.position.x-20)<.01&&Math.abs(o.position.z+8)<.01){o.position.set(60,0,-48)}});
  const rayPoint=(ev)=>{const ndcx=ev.clientX/window.innerWidth*2-1,ndcy=1-ev.clientY/window.innerHeight*2;const origin=camera.position.clone(),end=origin.clone().set(ndcx,ndcy,.5).unproject(camera),dir=end.sub(origin).normalize();if(Math.abs(dir.y)<.0001)return null;const d=-origin.y/dir.y;if(d<0||d>1500)return null;return origin.addScaledVector(dir,d)};
  document.addEventListener('pointerup',ev=>{if(ev.target.closest('#strategy-panel,#pirate-ui,.lil-gui'))return;if(ev.button!==0)return;
   let best=null,dist=85;for(const unit of units){const screen=unit.mesh.position.clone().project(camera);const dx=(screen.x-(ev.clientX/window.innerWidth*2-1))*window.innerWidth/2,dy=(screen.y-(1-ev.clientY/window.innerHeight*2))*window.innerHeight/2;const d=Math.hypot(dx,dy);if(d<dist){dist=d;best=unit}}
   if(best){selected=best;status.textContent='Ship selected. Click open water to give a move order.';return}
   if(!selected)return;const point=rayPoint(ev);if(!point)return;
   if(Math.abs(point.x)>150||Math.abs(point.z)>150){status.textContent='Destination outside navigation area.';return}
   selected.goal={x:point.x,z:point.z};status.textContent=`Moving ship to ${point.x.toFixed(0)}, ${point.z.toFixed(0)}.`;
  });
  function tick(now){requestAnimationFrame(tick);const dt=Math.min((now-last)/1000,.05);last=now;t+=dt;
   const waveTime=ocean.uniforms?.uTime?.value??t;
   for(const u of units){const m=u.mesh;
    if(u.goal){const dx=u.goal.x-m.position.x,dz=u.goal.z-m.position.z,d=Math.hypot(dx,dz);if(d<1){u.goal=null}else{const step=Math.min(d,dt*4);m.position.x+=dx/d*step;m.position.z+=dz/d*step;const heading=Math.atan2(dx,dz);u.heading+=Math.atan2(Math.sin(heading-u.heading),Math.cos(heading-u.heading))*Math.min(1,dt*2.2)}}
    const sample=ocean.surfaceSample(m.position.x,m.position.z,waveTime,{});
    const alpha=Math.min(1,dt*3.5);
    m.position.y+=(sample.h+u.base-m.position.y)*alpha;
    const pitch=Math.atan2(-sample.nz,Math.max(.3,sample.ny));const roll=Math.atan2(sample.nx,Math.max(.3,sample.ny));
    m.rotation.x+=(pitch-m.rotation.x)*alpha;m.rotation.z+=(roll-m.rotation.z)*alpha;
    m.rotation.y+=Math.atan2(Math.sin(u.heading-m.rotation.y),Math.cos(u.heading-m.rotation.y))*Math.min(1,dt*2.2);
   }
  }
  requestAnimationFrame(tick);
 };init();
}boot();
})();
