let bars=[],knives=[],splines=[];
let circuit=model(state),last=0,travel=0,zoom=1,pan={x:0,y:0},grab=null,dragged=false;
const note={
 V1:'The cyan curve is the AC supply voltage.',
 X1:'Off releases both contacts. It does not unplug the cord.',
 C1:'The filter is across the input, outside the speed selector.',
 F1:'Test Fuse blown to disconnect everything downstream.',
 S0:'Test Lid open to interrupt both speed paths.',
 TH1:'Test Overheat to open the contact ahead of M1.',
 S1:'Select I · Low to close the upper contact.',
 S2:'Select II · High to bypass the diode.',
 D1:'Use the step button to inspect the blocked half-cycle.',
 L1:'The field and the armature carry the same current.',
 BR1:'The brush faces change color with current direction.',
 K1:'Watch the highlighted copper bars pass under each brush.',
 MB1:'The outer housing stays still as the shaft rotates.',
 M1:'The armature rotates inside the field winding.',
 CPL1:'The marks on the coupling move with the rotor.',
 B1:'Choose Off to watch the spindle coast to rest.'
};
for(const el of document.querySelectorAll('[data-icon]'))el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon));
$('count').textContent=Object.keys(parts).length;
$('inventory').innerHTML=groups.map(([label,refs])=>'<section><h3>'+label+'</h3>'+refs.map(ref=>{
 const [name,basis]=parts[ref];
 return '<button id="item-'+ref+'" data-id="'+ref+'" class="'+(basis==='Assumed'?'assumed':'')+'" aria-label="'+name+', '+ref+', '+basis+'" title="'+name+' · '+basis+'">'+icon(ref)+'<span>'+name+'</span><code>'+ref+'</code></button>';
}).join('')+'</section>').join('');
document.querySelectorAll('nav button').forEach(el=>{
 const id=el.dataset.id;
 el.onclick=()=>{
  if(!$('node-'+id)&&view==='circuit')switchView('motor',id);
  else if(!$('mot-'+id)&&view==='motor')switchView('circuit',id);
  choose(id,true);if(zoom>1)centerOn(id);
 };
 el.onpointerenter=()=>document.querySelectorAll('[data-ref='+id+']').forEach(b=>b.classList.add('over'));
 el.onpointerleave=()=>document.querySelectorAll('[data-ref='+id+']').forEach(b=>b.classList.remove('over'));
});
const leg=[
 ['feed','Cyan line — AC available on this feed.'],['loop','Gold line — selected drive path, including the return. Dots disappear when D1 blocks current.'],
 ['idle','Gray line — inactive in this model. It does not imply a safe conductor.'],['flow','Moving dots — simplified conventional current, reversed on the negative half-cycle at high speed.'],
 ['shaft','Parallel lines — mechanical torque transfer.'],['junction','Filled dot — conductors joined.'],['terminal','Open circle — terminal or switch contact.'],
 ['open','Separated contacts — interrupted path. A red symbol marks the simulated fault.'],['D1','Triangle pointing toward a bar — diode. Forward current can pass toward the bar.']
];
$('legendList').innerHTML=leg.map(([id,msg])=>'<div>'+(icons[id]?icon(id):'<i class="sample '+id+'"></i>')+'<span>'+msg+'</span></div>').join('');
function guide(openLegend){
 $('guide').showModal();$('guide').scrollTop=0;if(openLegend)$('legendTitle').scrollIntoView({block:'start'});
}
$('mobilePart').onclick=()=>$('mobilePart').hidden=true;
$('notes').onclick=$('more').onclick=()=>guide(false);$('key').onclick=()=>guide(true);
$('close').onclick=()=>$('guide').close();
$('guide').onclick=e=>{if(e.target===$('guide'))$('guide').close()};
function choose(id,user=false){
 state.part=id;$('mobilePart').hidden=true;
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id));
 document.querySelectorAll('.unit').forEach(el=>el.classList.toggle('selected',el.dataset.ref===id));
 const [name,basis,desc]=parts[id];
 $('symbol').innerHTML=icon(id);$('ref').textContent=id+'  /  '+basis;$('name').textContent=name;
 $('status').textContent=circuit.states[id];$('explain').textContent=desc;
 $('now').innerHTML=icon('fault')+'<span>'+(state.fault||!circuit.active||['S1','D1','S2'].includes(id)?circuit.flow:note[id])+'</span>';
 paint();
 if(user&&matchMedia('(max-width:900px)').matches){
   $('mobilePart').hidden=false;
   $('mobilePart').innerHTML='<b>'+id+' · '+name+' · '+basis+'</b><span>'+desc+'</span>'+icon('close');
 }
}
function wave(fn){
 let d='';
 for(let i=0;i<=360;i+=2)d+=(i?'L':'M')+(i*500/360).toFixed(2)+' '+(50-42*fn(i)).toFixed(2);
 return d;
}
function update(){
 circuit=model(state);
 const {ac,speed,fault}=state,{nets,contacts,summary,active}=circuit;
 $('power').setAttribute('aria-checked',ac);
 document.querySelectorAll('[data-speed]').forEach(b=>{
  b.setAttribute('aria-pressed',+b.dataset.speed===speed);b.disabled=!ac&&b.dataset.speed!=='0';
 });
 $('fault').value=fault;$('scenario').textContent=$('fault').selectedOptions[0].textContent;
 $('fault').parentElement.classList.toggle('failed',!!fault);
 $('live').textContent=summary;$('live').className='live '+(!ac?'stopped':fault?'failed':active?'':'stopped');
 for(const el of document.querySelectorAll('[data-zone]')){
   el.dataset.net=el.dataset.ref===fault?'break':nets[el.dataset.zone];
 }
 for(const id of Object.keys(parts))$('item-'+id).classList.toggle('tripped',id===fault);
 for(const id of ['S0','S1','S2','TH1']){
   const closed=contacts[id],arm=$('arm-'+id);
   arm.setAttribute('d',closed?'M-24 0H24':'M-24 0L24 -19');
   if($('press-'+id))$('press-'+id).setAttribute('d',closed?'M-12 -17H12M0 -17V0':'M-12 -27H12M0 -27V-10');
   if(id==='TH1')arm.previousElementSibling.setAttribute('d',closed?'M-11 -16h6v-9H5v9h6':'M-11 -23h6v-7H5v7h6');
 }
 $('fuseLink').innerHTML=path(contacts.F1?'M-21 0H21':'M-21 0H-8L-4 -4M4 4L8 0H21');
 $('dots').querySelectorAll('path').forEach(p=>p.style.display=(p.dataset.branch==='both'||circuit[p.dataset.branch])?'':'none');
 $('waveIn').setAttribute('d',wave(deg=>ac?sin(deg):0));$('waveOut').setAttribute('d',wave(circuit.voltage));
 $('waveOut').style.strokeDasharray=active?'8 4':'none';
 $('pause').innerHTML=icon(state.paused?'play':'pause');
 $('pause').setAttribute('aria-pressed',state.paused);
 $('pause').title=state.paused?'Resume animation':'Pause animation';
 $('pause').setAttribute('aria-label',$('pause').title);
 choose(state.part);
}
function control(changes){
 Object.assign(state,changes);
 
 update();
}
$('power').onclick=()=>control({ac:!state.ac,speed:0});
document.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>control({speed:+b.dataset.speed}));
$('fault').onchange=e=>{
 const fault=e.target.value;if(view==='motor')switchView('circuit',fault||'D1');
 control({fault,speed:fault?state.speed:0,part:fault||'D1'});
 if(zoom>1)centerOn(state.part);
};
$('pause').onclick=()=>control({paused:!state.paused});
$('phase').oninput=e=>control({paused:true,phase:+e.target.value});
$('step').onclick=()=>{advance(1/3);control({paused:true})};
$('reset').onclick=()=>{
 travel=0;view='circuit';applyView();setZoom(1);
 control({ac:true,speed:1,phase:48,angle:0,velocity:.54,fault:'',part:'D1',paused:matchMedia('(prefers-reduced-motion: reduce)').matches});
};
function advance(dt){
 // Integrate an illustrative inertial response independently of the rendering frame rate.
 const n=Math.max(1,Math.ceil(dt*120));
 for(let i=0;i<n;i++){
   const delta=dt/n;
   state.phase=(state.phase+90*delta)%360;
   const value=circuit.voltage(state.phase);
   travel=(travel+value*delta*87)%28.1;
   const target=circuit.active?(circuit.low?.53:1):0;
   state.velocity+=(target-state.velocity)*(1-Math.exp(-delta*(target?3.8:2.2)));
   if(!target&&state.velocity<.01)state.velocity=0;
   state.angle=(state.angle+state.velocity*delta*190)%360;
 }
}
function write(el,value){if(el.textContent!==value)el.textContent=value}
function paint(){
 const {phase,velocity,angle}=state;
 const v=circuit.voltage(phase),a=state.ac?sin(phase):0;
 const conducting=Math.abs(v)>.0001;if(view==='motor')animateMotor(v);
 $('dots').style.strokeDashoffset=-travel;
 $('dots').style.opacity=conducting?Math.min(1,Math.abs(v)*4):0;
 $('rotor').setAttribute('transform','rotate('+angle+')');
 $('blades').setAttribute('transform','rotate('+angle+')');
 $('shaftMark').setAttribute('transform','translate(0 '+(Math.sin(angle*Math.PI/180)*11)+')');
 $('cursor').setAttribute('transform','translate('+(phase*500/360)+' 0)');
 $('inDot').setAttribute('cy',50-42*a);$('outDot').setAttribute('cy',50-42*v);
 if(+$('phase').value!==Math.round(phase))$('phase').value=Math.round(phase);
 write($('angle'),Math.round(phase)+'°');
 write($('reading'),'Motor '+(v>.002?'+':'')+Math.round(v*220*Math.SQRT2)+' V');
 write($('direction'),!circuit.active?'No drive':conducting?(v>0?'Positive half':'Negative half'):Math.abs(a)<.0001?'Zero crossing':'D1 blocking');
 if(state.part==='D1'&&circuit.low&&circuit.active)write($('status'),conducting?'Passing':'Blocking');
 if(['CPL1','B1','K1','MB1'].includes(state.part))write($('status'),circuit.active?circuit.states[state.part]:velocity?'Coasting':'At rest');
}
function frame(time){
 const dt=Math.min(.06,(time-last)/1000);last=time;
 if(!state.paused&&!document.hidden&&!$('guide').open){advance(dt);paint()}
 requestAnimationFrame(frame);
}
const vp=$('viewport'),diagram=$('diagram');
function setZoom(next){
 zoom=Math.max(1,Math.min(3,next));
 const xBound=(zoom-1)*vp.clientWidth/2,yBound=(zoom-1)*vp.clientHeight/2;
 pan.x=Math.max(-xBound,Math.min(xBound,pan.x));pan.y=Math.max(-yBound,Math.min(yBound,pan.y));
 diagram.style.transform='translate('+pan.x+'px,'+pan.y+'px) scale('+zoom+')';
 $('scale').textContent=Math.round(100*zoom)+'%';$('minus').disabled=zoom<=1;$('plus').disabled=zoom>=3;
 vp.classList.toggle('expanded',zoom>1);
}
function centerOn(ref){
 const r=$((view==='circuit'?'node-':'mot-')+ref).getBoundingClientRect(),box=vp.getBoundingClientRect();
 pan.x+=box.x+box.width/2-r.x-r.width/2;pan.y+=box.y+box.height/2-r.y-r.height/2;setZoom(zoom);
}
$('scale').onclick=$('fit').onclick=()=>setZoom(1);
$('plus').onclick=()=>{setZoom(zoom+.5);centerOn(state.part)};
$('minus').onclick=()=>setZoom(zoom-.5);
vp.onpointerdown=e=>{dragged=false;if(zoom>1)grab={id:e.pointerId,x:e.clientX,y:e.clientY,start:{...pan}}};
vp.onpointermove=e=>{
 if(!grab||e.pointerId!==grab.id)return;
 let x=e.clientX-grab.x,y=e.clientY-grab.y;if(!dragged&&Math.hypot(x,y)<4)return;
 dragged=true;vp.setPointerCapture(e.pointerId);vp.classList.add('dragging');
 pan={x:grab.start.x+x,y:grab.start.y+y};setZoom(zoom);
};
vp.onpointercancel=vp.onpointerup=()=>{grab=null;vp.classList.remove('dragging')};
new ResizeObserver(()=>{if(mobile!==matchMedia('(max-width:700px)').matches){draw();update();setZoom(1)}else setZoom(zoom)}).observe(vp);
draw();setZoom(1);update();requestAnimationFrame(frame);
function applyView(){
 const isCircuit=view==='circuit';
 $('circuitTab').setAttribute('aria-pressed',isCircuit);$('detailTab').setAttribute('aria-pressed',!isCircuit);
 $('electric').style.display=isCircuit?'':'none';$('mechanical').style.display=isCircuit?'none':'';
 $('wires').hidden=!isCircuit;$('motorKey').hidden=isCircuit;
 $('diagram').setAttribute('aria-label',isCircuit?'Functional circuit. Inspect any symbol for its role.':'Illustrative universal motor end view and side view of the blade drive.');
 bars=Array.from(document.querySelectorAll('.bar'));knives=Array.from(document.querySelectorAll('.knife'));splines=Array.from(document.querySelectorAll('#splines path'));
}
function switchView(which,id){
 view=which;applyView();setZoom(1);choose(id);
}
$('motorGuide').onclick=()=>guide(false);
$('detailTab').onclick=()=>switchView('motor',$('mot-'+state.part)?state.part:'K1');
$('circuitTab').onclick=()=>switchView('circuit',$('node-'+state.part)?state.part:'M1');
