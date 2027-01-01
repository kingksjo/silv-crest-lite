// A single clock drives both the circuit and the oscilloscope.
// Each change records an edge. The voltage between edges is analytic.
const scope=(()=>{
 const canvas=$('plot'), ctx=canvas.getContext('2d'), phaseInput=$('phase');
 const colors=getComputedStyle(document.documentElement);
 const traceColors=['--input','--frost'].map(k=>colors.getPropertyValue(k).trim());
 const span=720, peak=220*Math.SQRT2;
 let w=0,h=0,clock=state.phase,events=[],probe=null,drag=null;
 const value=(mode,deg)=>mode===0?0:mode===1?Math.max(0,sin(deg)):sin(deg);
 function record(reset=false){
  if(reset){events=[];clock=state.phase;probe=null}
  const input=state.ac?2:0,output=circuit.active?state.speed:0;
  const prev=events.at(-1);
  if(prev&&prev.input===input&&prev.output===output)return;
  if(state.paused)events=[];
  if(events.length&&prev.start===clock)events.pop();
  events.push({start:events.length?clock:-Infinity,input,output});
 }
 function progress(delta){
  if(probe!==null){clock=probe;events=[];probe=null;record()}
  clock+=delta;
  while(events.length>1&&events[1].start<clock-span)events.shift();
 }
 function resize(){
  const r=canvas.getBoundingClientRect(),dpr=Math.min(3,devicePixelRatio||1);
  w=r.width;h=r.height;
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  if(events.length)plot();
 }
 const voltage=v=>(Math.round(v*peak)>0?'+':'')+Math.round(v*peak)+' V';
 function plot(){
  if(!w||!h||!events.length)return;
  const probing=probe!==null;
  const t=probing?probe:clock;
  const current=events.at(-1);
  const layers=probing?[{...current,start:-Infinity}]:events;
  const left=clock-span,right=clock;
  const px=deg=>3+(w-6)*(deg-left)/span;
  const amplitude=h*.196;
  ctx.clearRect(0,0,w,h);
  ctx.lineWidth=1;
  ctx.strokeStyle='#2a2b2c';ctx.beginPath();
  for(let i=0;i<=16;i++){
   const x=Math.round(3+(w-6)*i/16)+.5;
   ctx.moveTo(x,1);ctx.lineTo(x,h-1);
  }
  for(let i=0;i<=4;i++){const y=Math.floor(i*h/4)+.5;ctx.moveTo(2,y);ctx.lineTo(w-2,y)}
  ctx.stroke();
  ctx.strokeStyle='#464849';ctx.beginPath();
  for(const y of [.25,.75]){ctx.moveTo(3,y*h);ctx.lineTo(w-3,y*h)}
  ctx.stroke();
  ctx.lineJoin='round';ctx.lineCap='round';
  const x=px(t);
  if(probing||state.paused){
   ctx.strokeStyle='#979ca0';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();
  }
  for(const [row,channel] of ['input','output'].entries()){
   const center=h*(row*.5+.25);
   const y=(mode,d)=>center-amplitude*value(mode,d);
   ctx.strokeStyle=traceColors[row];ctx.lineWidth=row?2.1:1.8;ctx.beginPath();
   for(let i=0;i<layers.length;i++){
    const mode=layers[i][channel],from=Math.max(left,layers[i].start),to=Math.min(right,layers[i+1]?.start??right);
    if(to<from)continue;
    ctx.lineTo(px(from),y(mode,from));
    if(mode)for(let j=Math.floor(from/3)*3+3;j<to;j+=3)ctx.lineTo(px(j),y(mode,j));
    ctx.lineTo(px(to),y(mode,to));
   }
   ctx.stroke();
   ctx.fillStyle=traceColors[row];ctx.beginPath();ctx.arc(x,y(current[channel],t),3,0,Math.PI*2);ctx.fill();
  }
  write($('inputV'),voltage(value(current.input,t)));
  write($('reading'),voltage(value(current.output,t)));
  write($('traceMode'),probing?'Probe':state.paused?'Paused':'Live');
  if(+phaseInput.value!==Math.round(state.phase))phaseInput.value=Math.round(state.phase);
 }
 function sample(d){
  probe=d;
  control({phase:((d%360)+360)%360,paused:true});
 }
 function move(e){
  const r=canvas.getBoundingClientRect();
  sample(clock-span+Math.min(1,Math.max(0,(e.clientX-r.left-3)/(r.width-6)))*span);
 }
 phaseInput.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  e.preventDefault();phaseInput.focus({preventScroll:true});drag=e.pointerId;phaseInput.setPointerCapture(drag);move(e);
 });
 phaseInput.onpointermove=e=>{if(drag===e.pointerId)move(e)};
 phaseInput.onlostpointercapture=()=>{drag=null};
 phaseInput.oninput=()=>{
  if(drag!==null)return;
  const d=+phaseInput.value;
  let candidate=Math.floor((probe??clock)/360)*360+d;
  if(candidate>clock)candidate-=360;
  if(candidate<clock-span)candidate+=360;
  sample(candidate);
 };
 new ResizeObserver(resize).observe(canvas);
 return {record,progress,plot,finishProbe:()=>{if(probe!==null)progress(0)}};
})();
