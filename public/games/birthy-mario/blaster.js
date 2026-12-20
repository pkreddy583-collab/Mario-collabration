// Original arcade challenge stages; no external game layouts or characters.
export const BLASTER_LEVELS=['assault','fortress'];
export const BLASTER_LENGTHS={assault:22600,fortress:24200};
export const WEAPONS=[
 {name:'Star blaster',color:'#ffdb70',rate:.40,speed:900,damage:1,spread:[0],radius:9},
 {name:'Rapid blaster',color:'#ffb264',rate:.14,speed:1050,damage:1,spread:[0],radius:7},
 {name:'Tri-spread',color:'#6fffd4',rate:.42,speed:850,damage:1,spread:[-.22,0,.22],radius:9},
 {name:'Laser beam',color:'#73deff',rate:.24,speed:1750,damage:2,spread:[0],radius:6,pierce:true},
 {name:'Energy cannon',color:'#f5a1ff',rate:.60,speed:660,damage:4,spread:[0],radius:20},
 {name:'Homing stars',color:'#f7f68c',rate:.35,speed:700,damage:2,spread:[0],radius:11,homing:true}
];
export const bossPhase=o=>o.hp/o.maxHp>2/3?1:o.hp/o.maxHp>1/3?2:3;
export function buildBlasterWorld(level,ground=665,players=1){
 const frozen=level==='fortress',end=BLASTER_LENGTHS[level],o=[];
 const enemy=(x,kind,y=ground)=>{const boss=kind==='boss',maxHp=boss?(frozen?105:75)+Math.max(0,players-1)*15:kind==='turret'?5:kind==='drone'?2:3;return {type:'enemy',robotKind:kind,x,base:x,y,baseY:y,hp:maxHp,maxHp,flying:kind==='drone',guardian:boss,face:-1,dodged:[],bumped:[],nextThrow:0}};
 for(let n=0,x=1050;x<end-2000;n++,x+=740){
   const h=n%4===1?145:95; o.push({type:'platform',x:x+200,y:ground-h,w:230+(n%3)*38,h:42});
   const kind=n%5===3?'turret':n%3===1?'drone':'rover';
   o.push(enemy(x,kind,kind==='drone'?ground-125:ground));
   if(frozen&&n%4===3)o.push(enemy(x+370,'drone',ground-180));
   if(n%3===0)o.push({type:'capsule',kind:'weapon',x:x-290,y:ground-56});
   if(n%5===1)o.push({type:'capsule',kind:'health',x:x+380,y:ground-56});
   if(n%6===2)o.push({type:'capsule',kind:'shield',x:x-250,y:ground-56});
   if(n%9===6)o.push({type:'capsule',kind:'life',x:x+365,y:ground-55});
   if(n%3===2)o.push({type:'capsule',kind:'power',x:x+390,y:ground-56});
   if(n%4===2)o.push({type:'kickbrick',x:x-145,y:ground-76,w:72,h:76,spent:false,bump:0});
 }
 o.push({type:'capsule',kind:'health',x:end-1850,y:ground-55},{type:'capsule',kind:'power',x:end-1500,y:ground-55},{type:'capsule',kind:'shield',x:end-1100,y:ground-55},enemy(end-475,'boss'));
 return o;
}
export function damageRobot(o,amount){if(o.hit)return false;o.hp=Math.max(0,o.hp-amount);return o.hp===0;}
export function canFinishBlaster(objects){return objects.some(o=>o.robotKind==='boss'&&o.hit);}
