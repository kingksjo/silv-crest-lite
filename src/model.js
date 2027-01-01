'use strict';
const $=id=>document.getElementById(id);
const icons={
 scheme:'<path d="M4 12h5m6 0h5M9 8l6 4-6 4zM15 7v10M4 5v3m16-3v3M4 16v3m16-3v3"/>',
 engine:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 3.5V8m0 8v4.5M3.5 12H8m8 0h4.5"/>',
 panel:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m7-11-3 3 3 3"/>',
 power:'<path d="M12 2v9m-5-6a9 9 0 1 0 10 0"/>',

 book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
 reset:'<path d="M4 5v6h6M4 11a8.5 8.5 0 1 1 2 7"/>',
 fault:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',
 chevron:'<path d="m6 9 6 6 6-6"/>',next:'<path d="m9 5 7 7-7 7"/>',
 step:'<path d="m5 5 11 7-11 7zM19 5v14"/>',pause:'<path stroke-width="3.6" d="M8 5v14M16 5v14"/>',
 play:'<path fill="currentColor" d="M6 4v16l13-8z"/>',
 minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',
 fit:'<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',close:'<path d="M5 5l14 14M19 5 5 19"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.3"/>',
 V1:'<circle cx="12" cy="12" r="9.5"/><path d="M5.5 12q3-8 6.5 0t6.5 0"/>',
 X1:'<path d="M7 3v6M14 3v6M4 9h13v2a6.5 6.5 0 0 1-13 0zM10.5 18v1a3 3 0 0 0 3 3H20"/>',
 F1:'<path d="M1 12h22M5 8h14v8H5z"/>',
 C1:'<path d="M1 12h8m6 0h8M9 5v14m6-14v14"/>',
 S0:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3"/>',
 S1:'<rect x="3" y="10" width="18" height="10" rx="2"/><path d="M7 10V5h10v5M12 13v4"/>',
 S2:'<rect x="3" y="10" width="18" height="10" rx="2"/><path d="M7 10V5h10v5m-7 3v4m4-4v4"/>',
 D1:'<path d="M1 12h6M7 5v14l10-7zM17 5v14M17 12h6"/>',
 TH1:'<path d="M9 13V5a3 3 0 0 1 6 0v8a5 5 0 1 1-6 0zM12 9v8M18 5h2m-2 4h2"/><circle cx="12" cy="17" r="1"/>',
 L1:'<path d="M1 14h2c0-7 4.5-7 4.5 0 0-7 4.5-7 4.5 0 0-7 4.5-7 4.5 0 0-7 4.5-7 4.5 0h2"/>',
 BR1:'<path d="M2 8h7v8H2zM15 8h7v8h-7zM12 5v14M2 12h7m6 0h7"/>',
 K1:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v5m0 8v5m-9-9h5m8 0h5M6 6l3 3m6 6 3 3M6 18l3-3m6-6 3-3"/>',
 MB1:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path stroke-width="3" d="M5 12h.1M19 12h.1M12 5v.1M12 19v.1"/>',
 M1:'<circle cx="12" cy="12" r="9"/><path d="M8 16V8l4 5 4-5v8M1 12h2m18 0h2"/>',
 CPL1:'<path d="M1 10h6v4H1m22-4h-6v4h6M7 5h3v14H7zm7 0h3v14h-3z"/>',
 B1:[0,90,180,270].map(a=>'<path transform="rotate('+a+' 12 12)" d="M10 10Q10 3 17 2q-4 4-3 8z"/>').join('')+'<circle cx="12" cy="12" r="2"/>',
 junction:'<path d="M1 12h22M12 3v9"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/>',
 terminal:'<path d="M2 12h7M15 12h7"/><circle cx="12" cy="12" r="3"/>',
 open:'<path d="M2 16h4l12-8M18 16h4"/><circle cx="6" cy="16" r="1.6"/><circle cx="18" cy="16" r="1.6"/>'
};
const icon=id=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">'+icons[id]+'</svg>';
const groups=[
 ['Supply',['V1','X1','C1']],['Protection',['F1','S0','TH1']],['Speed control',['S1','D1','S2']],['Motor & drive',['L1','M1','BR1','K1','MB1','CPL1','B1']]
];
const parts={
 V1:['AC source','Nameplate','The external supply is represented by a single sinusoidal source. One 50 Hz cycle takes 20 milliseconds. Its actual waveform was not measured.'],
 X1:['Power cord','Visible','The cord brings power to the detachable motor head. The two terminal circles mark the electrical boundary of the processor. L and N are illustrative conductor labels.'],
 C1:['EMI capacitor','Assumed','An across-line capacitor can limit electrical noise from the brushes. It sits in parallel with the motor circuit. Only voltage is indicated here. Its small reactive current is omitted.'],
 F1:['Input fuse','Assumed','An input fuse can open the circuit during excessive current. The fault selector demonstrates a blown fuse. No current threshold or clearing time is assumed.'],
 S0:['Lid interlock','Assumed','A mechanical switch could interrupt the motor circuit when the head is lifted. The exterior photos cannot establish whether this safety device exists.'],
 TH1:['Thermal switch','Assumed','A normally closed thermal protector could open if the motor overheats. The overheat test opens it directly. Temperature and cooling time are unknown.'],
 S1:['Low button','Button visible','The upper branch represents the first speed button. Closing S1 routes the supply through D1. The actual internal contacts and branch wiring are unknown.'],
 D1:['Speed diode','Assumed','On Low, the diode passes the positive half of each AC cycle and blocks the negative half. On High, S2 bypasses the diode and both halves reach the motor.'],
 S2:['High button','Button visible','The second speed button selects a direct path around D1. The drive receives both halves of the AC waveform. This example releases S1 whenever S2 closes.'],
 L1:['Field winding','Assumed','In a universal motor the field winding is in series with the armature. Reversing the current reverses both magnetic fields, keeping the torque in the same direction.'],
 M1:['Armature','Assumed','This example uses a brushed motor. Brushes feed the rotating commutator, which switches the armature coils as the rotor turns. The motor type has not been verified.'],
 BR1:['Brush pair','Assumed','Spring pressure holds two stationary carbon brushes against the spinning commutator. Their contact faces transfer current into and out of the rotating armature.'],
 K1:['Commutator','Assumed','Insulated copper bars turn under the stationary brushes. This mechanical switching changes which rotor coils carry current as the armature moves.'],
 MB1:['Shaft bearing','Assumed','A bearing supports the rotor shaft and keeps it aligned with the drive. The number, type and position of the actual bearings are unknown.'],
 CPL1:['Coupling','Visible','The toothed socket under the motor head engages the spindle. The twin lines show mechanical transfer. Actual gearing and the shaft speed are unknown.'],
 B1:['Blade assembly','Visible','Four curved blades rotate together at different heights in the bowl. The plan view shows the shaft turning and coasting. Direction, speed and inertia are illustrative.']
};
const state={ac:true,speed:1,fault:'',part:'D1',phase:48,paused:matchMedia('(prefers-reduced-motion: reduce)').matches,angle:0,velocity:.54};
const sin=deg=>Math.sin(deg*Math.PI/180);
function model(s){
 const intact=id=>s.fault!==id;
 const fused=s.ac&&intact('F1'),guard=fused&&intact('S0');
 const branch=guard&&s.speed>0,active=branch&&intact('TH1');
 const low=s.speed===1,high=s.speed===2;
 const voltage=deg=>active?(low?Math.max(0,sin(deg)):sin(deg)):0;
 const hot=v=>v?'hot':'idle',route=(v,run)=>run?'drive':hot(v);
 const series=route(s.ac,active), protectedLine=route(fused,active),common=route(guard,active);
 const out=active?'drive':'idle';
 const nets={source:series,inlet:series,line:protectedLine,cap:hot(fused),guard:common,
  top:route(guard,active&&low),bottom:route(guard,active&&high),lo:route(guard&&low,active&&low),
  diode:active&&low?'drive':'idle',hi:route(guard&&high,active&&high),
  join:route(branch,active),motor:out,shaft:out,neutral:out};
 const contacts={F1:intact('F1'),S0:intact('S0'),S1:low,S2:high,TH1:intact('TH1')};
 const states={V1:s.ac?'On':'Off',X1:s.ac?'Powered':'Off',C1:fused?'Connected':'Unpowered',F1:intact('F1')?'Intact':'Blown',
  S0:intact('S0')?'Closed':'Open',TH1:intact('TH1')?'Closed':'Tripped',S1:low?'Closed':'Open',S2:high?'Closed':'Open',
  D1:!low?(high?'Bypassed':'Idle'):active?'Half wave':'Idle',
  BR1:active?'Conducting path':'Idle',K1:active?'Rotating':'At rest',MB1:active?'Rotating':'At rest',L1:active?'In series':'Idle',M1:active?(low?'Low':'High'):'Unpowered',CPL1:active?'Engaged':'At rest',B1:active?(low?'Low':'High'):'At rest'};
 const summary=!s.ac?'Supply off':s.fault?({TH1:'Thermal trip',F1:'Fuse open',S0:'Lid open'})[s.fault]:!active?'Motor off':low?'Low speed':'High speed';
 const flow=!s.ac?'Power is disconnected.':s.fault?({F1:'F1 interrupts the input before the capacitor.',S0:'S0 opens the path to both buttons.',TH1:'TH1 breaks the circuit before the motor.'})[s.fault]:
 !active?'Both speed contacts are open. The input remains live.':low?'S1 closed · D1 passes one half-cycle.':'S2 closed · Both half-cycles reach M1.';
 return {fused,guard,active,low,high,nets,contacts,states,voltage,summary,flow};
}
