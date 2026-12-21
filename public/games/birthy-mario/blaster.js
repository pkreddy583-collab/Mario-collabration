// Original arcade challenge stages, using shared child-friendly combat mechanics.
export const BLASTER_LEVELS=['assault','fortress','foundry','citadel'];
export const BLASTER_LENGTHS={assault:22600,fortress:24200,foundry:23200,citadel:25100};
export const BLASTER_NAMES={assault:'Jungle Assault',fortress:'Frozen Fortress',foundry:'Molten Foundry',citadel:'Orbital Citadel'};
export const BLASTER_THEME={
 assault:{index:0,step:680,wall:false,accent:'#ffc76b'},
 fortress:{index:1,step:650,wall:true,accent:'#7ee7ff'},
 foundry:{index:2,step:625,wall:true,accent:'#ff985c'},
 citadel:{index:3,step:620,wall:true,accent:'#c89bff'}
};
export const WEAPONS=[
 {name:'Star blaster',color:'#ffdb70',rate:.40,speed:900,damage:1,spread:[0],radius:9},
 {name:'Rapid blaster',color:'#ffb264',rate:.14,speed:1050,damage:1,spread:[0],radius:7},
 {name:'Tri-spread',color:'#6fffd4',rate:.42,speed:850,damage:1,spread:[-.22,0,.22],radius:9},
 {name:'Laser beam',color:'#73deff',rate:.24,speed:1750,damage:2,spread:[0],radius:6,pierce:true},
 {name:'Energy cannon',color:'#f5a1ff',rate:.60,speed:660,damage:4,spread:[0],radius:20},
 {name:'Homing stars',color:'#f7f68c',rate:.35,speed:700,damage:2,spread:[0],radius:11,homing:true}
];
export const bossPhase=o=>o.hp/o.maxHp>2/3?1:o.hp/o.maxHp>1/3?2:3;
export function robotGeometry(o){
 return o.robotKind==='boss'?(o.wall?{height:245,halfWidth:122}:{height:185,halfWidth:80}):o.robotKind==='mini'?{height:52,halfWidth:31}:o.robotKind==='scout'?{height:56,halfWidth:37}:o.robotKind==='drone'?{height:74,halfWidth:45}:{height:86,halfWidth:49};
}
export function robotCenter(o){return o.y-robotGeometry(o).height*.53;}
export function chooseBlasterAngle(origin,face,objects,forcedUp=false){
 if(forcedUp)return -.68;
 const targets=objects.filter(o=>o.robotKind&&!o.hit&&!o.taken&&(o.x-origin.x)*face>20&&(o.x-origin.x)*face<650&&Math.abs(robotCenter(o)-origin.y)<440);
 // Deal with close ground threats first; otherwise lead a flying target
 // with a shallow or steep diagonal. No extra gesture is required.
 targets.sort((a,b)=>Math.hypot(a.x-origin.x,robotCenter(a)-origin.y)+(a.flying?0:-90)-Math.hypot(b.x-origin.x,robotCenter(b)-origin.y)-(b.flying?0:-90));
 const target=targets[0];if(!target)return 0;
 const dy=robotCenter(target)-origin.y,dx=Math.abs(target.x-origin.x);
 if(!target.flying&&!target.wall&&Math.abs(dy)<45)return 0;
 return Math.max(-1.05,Math.min(.65,Math.atan2(dy,dx)));
}
export function blasterVelocity(face,speed,angle=0,spread=0){const a=angle+Math.atan(spread);return {vx:face*Math.cos(a)*speed,vy:Math.sin(a)*speed};}
export function buildBlasterWorld(level,ground=665,players=1){
 const theme=BLASTER_THEME[level],end=BLASTER_LENGTHS[level],o=[];
 const enemy=(x,kind,y=ground)=>{const boss=kind==='boss',flying=['drone','scout'].includes(kind),wall=boss&&theme.wall,maxHp=boss?([75,92,105,120][theme.index])+Math.max(0,players-1)*15:kind==='turret'?5:['scout','mini','drone'].includes(kind)?2:3;return {type:'enemy',robotKind:kind,x,base:x,y,baseY:y,hp:maxHp,maxHp,flying,wall,guardian:boss,face:-1,dodged:[],bumped:[],nextThrow:0};};
 for(let n=0,x=1050;x<end-2200;n++,x+=theme.step){
   const h=n%4===1?145:95; o.push({type:'platform',x:x+200,y:ground-h,w:230+(n%3)*38,h:42});
   const kind=n%5===3?'turret':n%3===1?'drone':'rover';
   o.push(enemy(x,kind,kind==='drone'?ground-135-(n%3)*35:ground));
   if(n%3===0)o.push(enemy(x+300,'mini'));
   if(n%4===1)o.push(enemy(x+275,'scout',ground-220-(theme.index%2)*50));
   if(n%9===0)o.push({type:'capsule',kind:'mech',x:x+420,y:ground-65});
   if(n%3===0)o.push({type:'capsule',kind:'weapon',x:x-290,y:ground-56});
   if(n%4===1)o.push({type:'capsule',kind:'health',x:x+380,y:ground-56});
   if(n%5===2)o.push({type:'capsule',kind:'shield',x:x-250,y:ground-56});
   if(n%9===6)o.push({type:'capsule',kind:'life',x:x+365,y:ground-55});
   if(n%3===2)o.push({type:'capsule',kind:'power',x:x+390,y:ground-56});
   if(n%4===2)o.push({type:'kickbrick',x:x-145,y:ground-76,w:72,h:76,spent:false,bump:0});
 }
 o.push({type:'capsule',kind:'health',x:end-1850,y:ground-55},{type:'capsule',kind:'power',x:end-1500,y:ground-55},{type:'capsule',kind:'shield',x:end-1100,y:ground-55},enemy(end-475,'boss'));
 return o;
}
export function damageRobot(o,amount){if(o.hit)return false;o.hp=Math.max(0,o.hp-amount);return o.hp===0;}
export function canFinishBlaster(objects){return objects.some(o=>o.robotKind==='boss'&&o.hit);}
