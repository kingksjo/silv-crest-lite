const txt=(x,y,value,cls='sub')=>'<text class="'+cls+'" x="'+x+'" y="'+y+'">'+value+'</text>';
const path=(d,cls='shape')=>'<path d="'+d+'" class="'+cls+'"/>';
const ring=(r,x=0,y=0)=>'<circle r="'+r+'" cx="'+x+'" cy="'+y+'" class="metal"/>';
const transform=(x,y,svg,angle=0)=>'<g transform="translate('+x+' '+y+') rotate('+angle+')">'+svg+'</g>';
const node=(id,x,y,zone,body,rect)=>'<g class="unit" id="node-'+id+'" data-ref="'+id+'" data-zone="'+zone+'" role="button" tabindex="0" aria-label="'+id+' '+parts[id][0]+'"><g transform="translate('+x+' '+y+')"><rect class="hit" x="'+rect[0]+'" y="'+rect[1]+'" width="'+rect[2]+'" height="'+rect[3]+'" rx="9"/>'+body+'</g></g>';
const dot=(x,y,net)=>'<circle class="joint" data-zone="'+net+'" cx="'+x+'" cy="'+y+'" r="4.5"/>';
const terminal=(id,x,top,base)=>node(id,x,top,'inlet',ring(5)+ring(5,0,base-top)+txt(0,-29,'X1','mark')+txt(0,28,'L')+txt(0,base-top-16,'N'),[-23,-46,46,base-top+60]);
const zone=(x,end,y,name)=>'<path class="zline" d="M'+x+' '+y+'H'+end+'"/><text class="zone" x="'+x+'" y="'+(y-12)+'" style="text-anchor:start">'+name+'</text>';
const defs='<defs><linearGradient id="steel" x1="0" y1="0" x2="1" y2=".85"><stop stop-color="#f4f7fc"/><stop offset=".34" stop-color="#94a6b4"/><stop offset=".65" stop-color="#596a7a"/><stop offset="1" stop-color="#d6e6f4"/></linearGradient><radialGradient id="well"><stop stop-color="#414d59"/><stop offset=".68" stop-color="#1b2631"/><stop offset="1" stop-color="#0e141b"/></radialGradient><linearGradient id="hub"><stop stop-color="#8497a7"/><stop offset=".46" stop-color="#e9f0f4"/><stop offset="1" stop-color="#667a8c"/></linearGradient></defs>';
function source(x,y){
 return node('V1',x,y,'source',ring(28)+path('M-18 0Q-9 -22 0 0T18 0')+
 txt(0,-45,'V1','mark').replace('x="0"','x="-31"')+txt(0,54,'AC').replace('x="0"','x="-29"'),[-48,-64,90,130]);
}
function fuse(x,y){
 return node('F1',x,y,'line',txt(0,-29,'F1','mark')+'<rect x="-21" y="-8" width="42" height="16" class="metal"/><g id="fuseLink"></g>'+txt(0,34,'Fuse'),[-36,-46,72,94]);
}
function cap(x,y){
 return node('C1',x,y,'cap',path('M-16 -5H16M-16 5H16')+txt(40,-2,'C1','mark')+txt(44,18,'EMI'),[-24,-28,92,60]);
}
function contact(id,x,y,net,label,mode='button'){
 const extra=mode==='button'?'<path class="shape" id="press-'+id+'"/>':mode==='thermal'?path('M-11 -16h6v-9H5v9h6'):'<path class="shape" d="M0 -5V-18m-7 0h14m-7-3v-5" stroke-dasharray="3 3"/>';
 return node(id,x,y,net,txt(0,-39,id,'mark')+extra+'<path id="arm-'+id+'" class="shape"/>'+ring(4,-24,0)+ring(4,24,0)+txt(0,33,label),[-46,-58,92,106]);
}
function diode(x,y,flip){
 return node('D1',x,y,'diode',txt(0,-39,'D1','mark')+transform(0,0,path('M-24 0H24M13 -16V16')+'<path d="M-13 -15V15L13 0Z" fill="currentColor"/>',flip?180:0)+txt(0,35,'Diode'),[-44,-58,88,106]);
}
function field(x,y){
 return node('L1',x,y,'motor',txt(0,-37,'L1','mark')+path('M-39 0h5c0-23 17-23 17 0 0-23 17-23 17 0 0-23 17-23 17 0 0-23 17-23 17 0h5')+txt(0,28,'Field coil'),[-56,-56,112,98]);
}
function motor(x,y){
 let brushes='<rect x="-46" y="-7" width="9" height="14" class="metal"/><rect x="-7" y="37" width="14" height="9" class="metal"/>';
 return node('M1',x,y,'motor',txt(0,-71,'M1','mark')+txt(0,-51,'Armature')+ring(36)+brushes+
 '<g id="rotor">'+Array.from({length:12},(_,k)=>transform(0,0,'<path stroke="currentColor" stroke-width="3.6" d="M-5 -29Q0 -30 5 -29"/>',k*30)).join('')+'</g>'+
 '<text y="9" style="font:600 26px Arial;fill:currentColor">M</text>',[-51,-92,101,143]);
}
function coupling(x,y){
 return node('CPL1',x,y,'shaft',txt(0,-34,'CPL1','mark')+path('M-11 -16H-3V16H-11ZM3 -16H11V16H3Z')+'<g id="shaftMark"><path d="M-10 0h6M4 0h6" stroke="currentColor" stroke-width="3"/></g>'+txt(0,39,'Drive'),[-31,-52,62,105]);
}
function blades(x,y,r=1){
 const blade='<path d="M-6 -5C-23 -27 -5 -43 29 -41Q7 -31 8 -6Z" fill="url(#steel)" stroke="#d3dfe8" stroke-width=".9"/><path d="M8 -6Q7 -31 29 -41Q2 -32 3 -10Z" fill="#f3f8fd" opacity=".82"/>';
 const ticks=Array.from({length:48},(_,i)=>'<path transform="rotate('+i*7.5+')" d="M0 -67v'+(i%4===0?6:3)+'" stroke="'+(i%4===0?'#adbcca':'#526476')+'" stroke-width="1.3"/>').join('');
 return node('B1',x,y,'shaft',txt(0,-(r*67+21),'B1','mark')+'<g transform="scale('+r+')">'+ticks+'<circle r="55" stroke="#48596a" stroke-width="2" fill="url(#well)"/><circle r="51" fill="none" stroke="#6b7d8b" stroke-width=".8"/><g id="blades">'+[0,90,180,270].map(a=>transform(0,0,blade,a)).join('')+'<circle r="12" fill="url(#hub)" stroke="#0d1319" stroke-width="2"/><path fill="#21313d" d="M-7 0l3.5 -6h7L7 0l-3.5 6h-7Z"/><circle r="3" fill="currentColor"/></g></g>'+txt(0,67*r+25,'Four blades'),[-(r*67+5),-(r*67+40),r*134+10,r*134+78]);
}
let mobile=false,view='circuit';
function draw(){
 let base='',partsSVG='',particles='';
 mobile=matchMedia('(max-width:700px)').matches;
 const wire=(zone,d,branch='both')=>{
  base+='<path class="wire conductor" data-zone="'+zone+'" d="'+d+'"/>';
  if(branch)particles+='<path d="'+d+'" data-branch="'+branch+'"/>';
 };
 const mech=d=>{base+='<path class="shape conductor" data-zone="shaft" d="'+d+'" style="stroke-width:1.8"/>'};
 const svg=$('diagram');
 if(!mobile){
  svg.setAttribute('viewBox','0 0 1120 431');
  base+=zone(28,369,48,'01   INPUT & PROTECTION')+zone(392,654,48,'02   SPEED SELECTOR')+zone(682,1092,48,'03   MOTOR & DRIVE');
  wire('source','M64 216V131H128');wire('inlet','M128 131H175');wire('line','M217 131H252');
  wire('cap','M252 131V244M252 254V362',null);
  wire('line','M252 131H296');wire('guard','M344 131H393');
  wire('top','M393 131H441','low');wire('lo','M489 131H565','low');wire('diode','M613 131H659V205','low');
  wire('bottom','M393 131V279H502','high');wire('hi','M550 279H659V205','high');
  wire('join','M659 205H708');wire('motor','M756 205H809');wire('motor','M855 251V362H776');
  wire('neutral','M698 362H64V272');
  base+=dot(252,131,'line')+dot(252,362,'neutral')+dot(393,131,'guard')+dot(659,205,'join');
  mech('M891 202H919M891 208H919M941 202H978M941 208H978');
  partsSVG=source(64,244)+terminal('X1',128,131,362)+fuse(196,131)+cap(252,249)+contact('S0',320,131,'guard','Interlock','lid')+
    contact('S1',465,131,'lo','Low')+diode(589,131,false)+contact('S2',526,279,'hi','High')+
    contact('TH1',732,205,'motor','Thermal','thermal')+field(737,362)+motor(855,205)+coupling(930,205)+blades(1034,205);
  base+=txt(978,340,'MECHANICAL','tiny')+txt(978,361,'OUTPUT','tiny');
 }else{
  svg.setAttribute('viewBox','0 0 470 784');
  base+=zone(16,454,39,'01   INPUT & PROTECTION')+zone(162,399,301,'02   SPEED SELECTOR')+zone(103,454,544,'03   MOTOR & DRIVE');
  wire('source','M50 148V104H121');wire('inlet','M121 104H175');wire('line','M217 104H265');
  wire('cap','M265 104V183M265 193V247H140',null);
  wire('line','M265 104H336');wire('guard','M384 104H431V370');
  wire('top','M431 370H365','low');wire('lo','M317 370H228','low');wire('diode','M180 370H112V415','low');
  wire('bottom','M431 370V470H282','high');wire('hi','M234 470H112V415','high');
  wire('join','M112 415V511H81V615H97');wire('motor','M145 615H170V642H191');wire('motor','M237 688V722H184');
  wire('neutral','M106 722H50V270H140V247H50V204');
  base+=dot(265,104,'line')+dot(140,247,'neutral')+dot(431,370,'guard')+dot(112,415,'join');
  mech('M273 639H300M273 645H300M322 639H358M322 645H358');
  partsSVG=source(50,176)+terminal('X1',121,104,247)+fuse(196,104)+cap(265,188)+contact('S0',360,104,'guard','Interlock','lid')+
    contact('S1',341,370,'lo','Low')+diode(204,370,true)+contact('S2',258,470,'hi','High')+
    contact('TH1',121,615,'motor','Thermal','thermal')+field(145,722)+motor(237,642)+coupling(311,642)+blades(406,642,.84);
 }
 const content=defs+base+'<g id="dots" class="particles">'+particles+'</g>'+partsSVG;
 svg.innerHTML='<g id="electric">'+content+'</g><g id="mechanical">'+mechanical(mobile)+'</g>';
 for(const el of svg.querySelectorAll('#mechanical .unit'))el.id='mot-'+el.dataset.ref;
 applyView();
 svg.querySelectorAll('.unit').forEach(el=>{
  const id=el.dataset.ref;
  el.addEventListener('click',()=>{if(!dragged)choose(id,true)});
  el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(id,true)}});
  el.onpointerenter=()=>$('item-'+id).classList.add('hovered');
  el.onpointerleave=()=>$('item-'+id).classList.remove('hovered');
 });
}
function mechanical(small){
 const label=(id,x,y,title,d)=>'<g class="mechanism unit" data-ref="'+id+'" role="button" tabindex="0" aria-label="Inspect '+parts[id][0]+'">'+
 path(d,'lead')+transform(x,y,'<rect class="hit" x="-53" y="-26" width="106" height="50" rx="6"/>'+txt(0,-5,id,'mark')+txt(0,15,title))+'</g>';
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 
 
 const stator=repeat(2,i=>transform(0,0,
  '<path d="M-75 -118Q0 -178 75 -118L48 -82Q0 -109 -48 -82Z" fill="#31404c" stroke="#8495a4" stroke-width="2"/>'+
  repeat(8,k=>'<rect x="-56" y="'+(-134+k*4.8)+'" width="112" height="4.6" rx="2.3" fill="url(#copper)" stroke="#553322" stroke-width=".8"/>')+
  '<path d="M-53 -88Q0 -120 53 -88L47 -75Q0 -100 -47 -75Z" fill="#657888" stroke="#919eaa"/>',180*i));
 const rotor='<g id="rotorFace"><circle r="81" fill="#394753" stroke="#9dadbc" stroke-width="2"/>'+
  repeat(12,i=>transform(0,0,'<path d="M-12 -76H12L8 -57H-8Z" fill="#1a2229" stroke="#0c1116" stroke-width="1"/><path d="M-6 -74H6L4 -60H-4Z" fill="url(#copper)"/>',30*i))+
  '<circle r="54" fill="#12161b"/>'+repeat(12,i=>transform(0,0,'<path class="bar" d="M-12.2 -49 A50.5 50.5 0 0 1 12.2 -49 L6 -25Q0 -27 -6 -25Z" fill="url(#copper)"/>',30*i))+
  '<circle r="24" fill="url(#steel)"/><path d="M-11 -7L0 -13 11 -7 11 7 0 13 -11 7Z" fill="#17212a"/><circle r="6" fill="#adbdc8"/></g>';
 const brush=repeat(2,i=>transform(0,0,'<rect x="50" y="-13" width="42" height="26" fill="#2b333b" stroke="#afbac6" stroke-width="1.5"/><path d="M56 -13v26" id="face'+i+'" stroke-width="6"/><path d="M93 0h5l4 -8 6 16 6 -16 6 16 6 -16 5 8h13" stroke="#abc1cb" fill="none" stroke-width="2"/><path d="M86 -17h50v34H86" stroke="#6b8092" stroke-width="2" fill="none"/>',i*180));
 const end=zone(17,453,34,'01   END VIEW  /  COMMUTATOR')+
  transform(235,213,'<circle r="154" fill="url(#well)" stroke="#506374" stroke-width="3"/><circle r="146" stroke="#334659" fill="none" stroke-width="5"/>'+stator+rotor+brush+
  '<g style="font:bold 15px var(--mono)"><text id="north" y="-107"></text><text id="south" y="120"></text></g>')+
  label('L1',66,84,'Field coil','M115 100H144L195 108')+
  label('M1',401,84,'Armature','M351 100H331L287 160')+
  label('BR1',65,343,'Brushes','M90 319L122 288L158 225')+
  label('K1',405,343,'Copper bars','M368 319L318 291L269 241');
 const drive=zone(17,453,34,'02   SIDE VIEW  /  BLADE DRIVE')+
  '<g transform="translate(234 0)">'+
  '<path d="M-55 67h110v58H-55Z" fill="#293946" stroke="#788a97" stroke-width="1.7"/>'+
  '<rect x="-12" y="51" width="24" height="280" rx="4" fill="url(#hub)"/>'+
  '<path d="M-54 77h34v40h-34zM20 77h34v40H20z" fill="#10171c" stroke="#b1c2ce" stroke-width="4"/>'+
  repeat(2,i=>'<circle cx="'+(i?37:-37)+'" cy="97" r="12" fill="url(#steel)"/>')+
  '<rect x="-41" y="148" width="82" height="53" rx="6" fill="url(#steel)" stroke="#ced6df" stroke-width="1.3"/>'+
  '<g id="splines">'+repeat(8,i=>'<path stroke="#1e3040" d="M0 153v42"/>')+'</g>'+
  '<path d="M-41 174H41" stroke="#10151b" stroke-width="3"/>'+
  '<path d="M-169 221L-159 324Q-158 357 -122 357H122Q158 357 159 324L169 221" stroke="#798b9a" stroke-width="4" fill="none"/>'+
  '<path d="M-173 221h346" stroke="#4a606f" stroke-width="5"/>'+
  '<rect x="-17" y="224" width="34" height="111" rx="6" fill="url(#hub)"/>'+
  repeat(4,i=>'<path class="knife" d="M0 -4Q77 -1 137 -14Q114 1 0 6Z" fill="url(#steel)" stroke="#c1d0d8" stroke-width="1.4"/>')+
  '<circle cy="338" r="9" fill="url(#steel)"/></g>'+
  label('MB1',74,89,'Bearing','M126 90H176L196 97')+
  label('CPL1',397,172,'Coupling','M346 172H276')+
  label('B1',72,175,'Blades','M94 200L145 241L207 266')+
  txt(234,384,'ROTATION  /  ILLUSTRATIVE','tiny');
 return '<defs><linearGradient id="copper"><stop stop-color="#925c37"/><stop offset=".45" stop-color="#edb57a"/><stop offset="1" stop-color="#9e653c"/></linearGradient></defs>'+
 (small?transform(0,0,end)+transform(0,390,drive):transform(41,19,end)+transform(610,19,drive)+'<path d="M560 43V392" stroke="#394653" stroke-dasharray="3 6"/>');
}
function animateMotor(v){
 const a=state.angle,rad=a*Math.PI/180,live=Math.abs(v)>.0001;
 const plus=live?'#ffcc70':'#647381',minus=live?'#66dce6':'#647381';
 const c=v>0?plus:minus,d=v>0?minus:plus;
 $('rotorFace').setAttribute('transform','rotate('+a+')');
 $('face0').setAttribute('stroke',d);$('face1').setAttribute('stroke',c);
 for(const [i,bar] of bars.entries()){
  const pos=(Math.round(a/30)+i)%12;
  bar.setAttribute('fill',pos===3?d:pos===9?c:'url(#copper)');
 }
 for(const [i,id] of ['north','south'].entries()){
  const pole=$(id);write(pole,!live?'–':(v>0)!==!!i?'N':'S');pole.style.fill='#0f151b';pole.style.fontWeight='bold';
 }
 for(const [i,k] of knives.entries()){
  const theta=rad+i*Math.PI/2,depth=Math.sin(theta);
  k.setAttribute('transform','translate(0 '+(254+19*i+depth*3)+') scale('+Math.cos(theta)+' 1)');
  k.style.opacity=.8+depth*.2;
 }
 for(const [i,k] of splines.entries()){
  const theta=rad+i*Math.PI/4;
  k.setAttribute('transform','translate('+38*Math.cos(theta)+' 0)');k.style.opacity=.72*Math.max(0,Math.sin(theta));
 }
 write($('torque'),live?'Field energized':state.velocity?'Coasting':'Stationary');
}
