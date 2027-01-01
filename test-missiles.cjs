// Offline game-engine tests with simulated browser APIs. Run with Node.js 24.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const page=fs.readFileSync(require('path').join(__dirname,'EMPIREON_v87_79_Grouped_Missile_Base.html'),'utf8');
const ids=new Map(),events={},noop=()=>{},storage=new Map(),win={};
const canvas=new Proxy({measureText:()=>({width:70}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),getImageData:()=>({data:[]})},{get:(t,k)=>k in t?t[k]:noop});
class E{
 constructor(tag='div'){Object.assign(this,{id:'',tagName:tag.toUpperCase(),nodeType:1,innerHTML:'',textContent:'',dataset:{},children:[],value:'',style:{setProperty:noop,removeProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},open:false,readyState:0,offsetWidth:250,offsetHeight:140,width:1280,height:720,clientWidth:1280,clientHeight:720,options:[],files:[]});}
 addEventListener(k,f){(this.listeners??={})[k]=f;} removeEventListener(){} getContext(){return canvas;}
 appendChild(e){this.children.push(e);e.parentElement=this;return e;}
 append(...a){for(const x of a)this.appendChild(x);} replaceChildren(...a){this.children=[];this.append(...a);}
 setAttribute(k,v){this[k]=v;} getAttribute(k){return this[k]||null;} hasAttribute(){return false;} removeAttribute(k){delete this[k];}
 getClientRects(){return [];}getBoundingClientRect(){return {top:0,left:0,width:this.width,height:this.height};}
 contains(){return false;}closest(){return null;}matches(){return false;}querySelectorAll(){return [];}querySelector(s){return dom.getElementById(this.id+'_'+s);}
 toDataURL(){return 'data:image/jpeg;base64,stub';}cloneNode(){return new E();}focus(){}blur(){}remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(n=>n!==this);}click(){this.onclick?.();}insertAdjacentHTML(){}insertBefore(){}pause(){}load(){}play(){this.onplaying?.();return Promise.resolve();}
 showModal(){this.open=true;}close(){this.open=false;}
}
const dom=Object.assign(new E(),{head:new E(),body:new E(),documentElement:new E(),createElement:t=>new E(t),createTextNode:t=>({nodeType:3,textContent:t}),getElementById:id=>{if(!ids.has(id))ids.set(id,Object.assign(new E(),{id}));return ids.get(id);}});
Object.assign(win,{assert,window:win,globalThis:win,self:win,console,document:dom,Element:E,HTMLInputElement:E,HTMLButtonElement:E,HTMLSelectElement:E,HTMLElement:E,Node:{TEXT_NODE:3,ELEMENT_NODE:1},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,cancelAnimationFrame:noop,requestIdleCallback:f=>f(),addEventListener:(k,f)=>{events[k]=f},removeEventListener:noop,performance,queueMicrotask:noop,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},matchMedia:()=>({matches:false,addEventListener:noop}),navigator:{userAgent:'local'},location:{href:'https://local.invalid/',protocol:'https:'},innerWidth:1280,innerHeight:720,devicePixelRatio:1,Audio:E,Image:E,Blob,URL,atob,btoa,structuredClone,crypto,TextEncoder,TextDecoder,MutationObserver:class{observe(){}disconnect(){}},ResizeObserver:class{observe(){}},Worker:undefined,alert:noop,confirm:()=>false,fetch:()=>{throw Error('Unexpected network call')}});
dom.getElementById('civi-bug-form').elements=new Proxy({},{get:(t,k)=>dom.getElementById("field"+k)});
const ctx=vm.createContext(win);const run=(s,n)=>vm.runInContext(s,ctx,{filename:n,timeout:25000});
try{
 let i=0;for(const [_,js] of page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))run(js,'script'+(++i));
 console.log('Scripts booted',i);
 run('('+checks.toString()+')()','missile-map-checks');
}catch(e){console.error(e.stack.slice(-1100));process.exitCode=1;}
function checks(){
for(const [key,v] of Object.entries({'cfg-mapsize':'small','cfg-difficulty':'normal','cfg-player-civ':'EGYPT','cfg-water':'55','cfg-rivals':'3','cfg-mapstyle':'continent'}))document.getElementById(key).value=v;
syncMapConfig=()=>{};updateUI=()=>{};drawGame=()=>{};showMsg=()=>{};initAudio=()=>{};playSound=()=>{};updateActionQueueBar=()=>{};centerCameraOn=()=>{};startNewGameFromConfig(false);
updateVision=()=>{};playUnitAttackAudio=()=>{};recordHistoryEvent=()=>{};let visual=[];
addStrategicEffect=e=>visual.push(e);attemptAutomaticInterception=()=>({intercepted:false});collectingIncomingAttacks=false;
const enemy=aiCivilizations[0].civKey,own=playerCivKey;
const base=map[6][6],target={col:10,row:10},near=getNeighbors(10,10)[0],far={col:14,row:14};
const missile=()=>({...units[0],id:501,civKey:own,type:UNITS.ICBM,col:6,row:6,hp:1,transportId:null});
const make=(id,p,civKey=enemy)=>({id,...p,civKey,type:UNITS.TANK,hp:85,transportId:null});
let m=missile(),direct=make(502,target),side=make(503,near),outside=make(504,far),friendly=make(505,target,own);
const town={...cities[0],id:777,name:'Target',civKey:enemy,...target,population:8,buildings:['WALLS'],productionProgress:100};
const nearbyTown={...town,id:778,name:'Nearby',...near};
cities=[town,nearbyTown];units=[m,direct,side,outside,friendly];selectedUnit=m;
civiFutureOwnedMissileBases=()=>[base];nuclearHistory=[];playerExploredHexes=new Set();playerVisibleHexes=new Set();
for(const p of getHexesInRange(target.col,target.row,2)){playerVisibleHexes.add(fogKey(p.col,p.row));playerExploredHexes.add(fogKey(p.col,p.row));}
const t=map[10][10];Object.assign(t,{terrain:TERRAIN.PLAINS,improvement:'FARM',hasRoad:true,falloutUntil:0});
const legal=civiIcbmSelectableTargets(m);
assert(legal.has(fogKey(target.col,target.row)));assert(legal.has(fogKey(near.col,near.row)));assert(!legal.has(fogKey(far.col,far.row)));
const result=civiFutureMissileResult(m,target.col,target.row,true);
assert(result&&!result.intercepted);assert.equal(direct.hp,25);assert.equal(side.hp,60);assert.equal(outside.hp,85);assert.equal(friendly.hp,85);
assert.equal(town.population,7);assert.equal(town.productionProgress,55);assert.equal(town.buildings[0],'WALLS');assert.equal(nearbyTown.population,8);
assert.equal(t.improvement,'FARM');assert(t.hasRoad);assert.equal(t.falloutUntil,0);assert(!units.includes(m));assert.equal(visual.at(-1).type,'conventionalExplosion');
assert(civiNuclearLimitReached(own));nuclearHistory=[];
m=missile();units.push(m);attemptAutomaticInterception=()=>({intercepted:true,source:base});
assert(civiFutureMissileResult(m,target.col,target.row,true).intercepted);assert.equal(direct.hp,25);assert.equal(town.population,7);assert.equal(visual.at(-1).type,'interceptorFlight');
// Test the actual map dialog: target markers, click, explicit confirm, invalid click and cancel.
nuclearHistory=[];m=missile();units.push(m);let chosen=null;
civiShowIcbmFlight=(u,p)=>{assert.equal(u,m);chosen=p;};
civiOpenIcbmTargetMap(m);
const dialog=document.body.children.find(x=>x.id==='civi-icbm-target-map');assert(dialog?.open);
const view=dialog.children[3],canvas=view.children[0],confirm=dialog.children[5].children[1];
assert(confirm.disabled);assert(!chosen);
const scale=Math.min((view.clientWidth-20)/(HEX_WIDTH*(MAP_WIDTH+2)),(view.clientHeight-20)/(HEX_SIZE*(1.5*MAP_HEIGHT+2)),4000/(HEX_WIDTH*(MAP_WIDTH+2)),4000/(HEX_SIZE*(1.5*MAP_HEIGHT+2)));
const ox=canvas.width/2-HEX_WIDTH*MAP_WIDTH*scale/2,oy=canvas.height/2-HEX_SIZE*1.5*MAP_HEIGHT*scale/2;
const pt=hexToWorldPixel(target.col,target.row);
canvas.listeners.click({clientX:ox+pt.x*scale,clientY:oy+pt.y*scale});assert(!confirm.disabled);assert(!chosen);
canvas.listeners.click({clientX:-100,clientY:-100});assert(confirm.disabled);
canvas.listeners.click({clientX:ox+pt.x*scale,clientY:oy+pt.y*scale});assert(!confirm.disabled);
confirm.onclick();assert.equal(chosen.col,target.col);assert.equal(chosen.row,target.row);assert(!dialog.open);

// The physical base itself can now be clicked, even when no missile is stationed.
Object.assign(base,{terrain:TERRAIN.PLAINS,improvement:'MISSILE_BASE',missileBaseOwner:own});
playerVisibleHexes.add(fogKey(base.col,base.row));playerExploredHexes.add(fogKey(base.col,base.row));
units=units.filter(u=>u!==m);nuclearHistory=[];
assert.equal(civiMissileBaseInfo(base).missiles.length,0);assert(civiMissileBaseInfo(base).active);
assert(civiInspectMissileBase(base));
assert(document.getElementById('terrain-info-title').textContent.includes('Missile Base'));
let panel=document.getElementById('terrain-info-improvement');
const groups=()=>panel.children.filter(el=>el.dataset.missileType);
const group=type=>groups().find(el=>el.dataset.missileType===type);
const count=type=>Number(group(type).children[0].children[2].textContent);
const action=type=>group(type).children[1];
assert(panel.children.some(el=>el.textContent.includes('No missiles stationed')));
assert.equal(groups().length,2);
assert.equal(count('icbm'),0);assert.equal(count('nuclear_missile'),0);
assert(action('icbm').disabled);assert(action('nuclear_missile').disabled);
const stock=Array.from({length:50},(_,i)=>({...missile(),id:1000+i}));
const nuclear={...missile(),id:2000,type:UNITS.NUCLEAR_MISSILE};
units.push(...stock,nuclear);
assert(civiInspectMissileBase(base));
assert.equal(groups().length,2);assert.equal(count('icbm'),50);assert.equal(count('nuclear_missile'),1);
assert.equal(panel.children.filter(el=>el.tagName==='BUTTON'&&el.textContent.includes('Select unit')).length,0);
assert(!action('icbm').disabled);assert(!action('nuclear_missile').disabled);
let launchId=null,nuclearId=null,selectedId=null;
selectUnitForOrders=u=>{selectedId=u.id;return true;};
window.civiFutureLaunchICBM=id=>launchId=id;beginNuclearLaunch=u=>nuclearId=u.id;
action('icbm').onclick();assert.equal(launchId,stock[0].id);assert.equal(selectedId,launchId);
action('nuclear_missile').onclick();assert.equal(nuclearId,nuclear.id);assert.equal(selectedId,nuclearId);
// An older open panel chooses the next live missile, never a stale ID.
const oldAction=action('icbm');units=units.filter(u=>u!==stock[0]);
oldAction.onclick();assert.equal(launchId,stock[1].id);
units=units.filter(u=>!stock.includes(u));
launchId=null;oldAction.onclick();assert.equal(launchId,null);
assert.equal(count('icbm'),0);assert(action('icbm').disabled);
units.push(...stock);assert(civiInspectMissileBase(base));
const previousVisible=civiFutureVisibleTargets;civiFutureVisibleTargets=()=>[];
assert(civiInspectMissileBase(base));assert(action('icbm').disabled);assert(!action('nuclear_missile').disabled);
civiFutureVisibleTargets=previousVisible;
nuclearHistory=[{kind:'icbm',turn:turnNumber,civKey:own}];
assert(civiInspectMissileBase(base));assert(action('icbm').disabled);assert(action('nuclear_missile').disabled);
nuclearHistory=[];
base.missileBaseOwner=enemy;assert(civiInspectMissileBase(base));assert.equal(groups().length,0);
base.missileBaseOwner=own;civiFutureOwnedMissileBases=()=>[];
assert(civiInspectMissileBase(base));assert(action('icbm').disabled);assert(action('nuclear_missile').disabled);
civiFutureOwnedMissileBases=()=>[base];
// Non-missile units at the installation can still be selected.
units.push(make(2001,base,own));assert(civiInspectMissileBase(base));
assert(panel.children.some(el=>el.tagName==='BUTTON'&&el.textContent.includes('Select unit')));
isMovingMode=isRangedAttackMode=isNuclearLaunchMode=isDisembarkMode=false;mapOrderMode=null;
isAnimatingAction=false;pixelToHex=()=>({col:base.col,row:base.row});civiRequestMapPaint=()=>{};
handleCanvasClick(0,0);assert(document.getElementById('terrain-info-title').textContent.includes('Missile Base'));assert.equal(selectedUnit,null);
assert.match(IMPROVEMENTS.MISSILE_BASE.desc,/Work: 5 turns/);assert(!IMPROVEMENTS.MISSILE_BASE.desc.includes('7 turns'));
console.log('PASS two fixed groups with zero or 50 missiles, both launch actions, stale inventory, no targets, launch limit, foreign/inactive base, ordinary units, actual map click, construction time');
console.log('PASS conventional damage, intact improvements, no fallout, separate effects, interception, visibility, map target click and explicit confirmation');
}
