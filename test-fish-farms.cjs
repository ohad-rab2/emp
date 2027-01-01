// Offline game-engine tests with simulated browser APIs. Run with Node.js 24.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const page=fs.readFileSync(require('path').join(__dirname,'EMPIREON_v87_79_Grouped_Missile_Base.html'),'utf8');
const ids=new Map(),events={},noop=()=>{},storage=new Map(),win={};
const canvas=new Proxy({measureText:()=>({width:70}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),getImageData:()=>({data:[]})},{get:(t,k)=>k in t?t[k]:noop});
class E{
 constructor(tag='div'){Object.assign(this,{id:'',tagName:tag.toUpperCase(),nodeType:1,innerHTML:'',textContent:'',dataset:{},children:[],value:'',style:{setProperty:noop,removeProperty:noop},classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},open:false,readyState:0,offsetWidth:250,offsetHeight:140,width:1280,height:720,clientWidth:1280,clientHeight:720,options:[],files:[]});}
 addEventListener(){} removeEventListener(){} getContext(){return canvas;}
 appendChild(e){this.children.push(e);e.parentElement=this;return e;}
 append(...a){for(const x of a)this.appendChild(x);} replaceChildren(...a){this.children=[];this.append(...a);}
 setAttribute(k,v){this[k]=v;} getAttribute(k){return this[k]||null;} hasAttribute(){return false;} removeAttribute(k){delete this[k];}
 getClientRects(){return [];}getBoundingClientRect(){return {top:0,left:0,width:120,height:30};}
 contains(){return false;}closest(){return null;}matches(){return false;}querySelectorAll(){return [];}querySelector(s){return dom.getElementById(this.id+'_'+s);}
 toDataURL(){return 'data:image/jpeg;base64,stub';}cloneNode(){return new E();}focus(){}blur(){}remove(){}click(){}insertAdjacentHTML(){}insertBefore(){}pause(){}load(){}play(){this.onplaying?.();return Promise.resolve();}
 showModal(){this.open=true;}close(){this.open=false;}
}
const dom=Object.assign(new E(),{head:new E(),body:new E(),documentElement:new E(),createElement:t=>new E(t),createTextNode:t=>({nodeType:3,textContent:t}),getElementById:id=>{if(!ids.has(id))ids.set(id,Object.assign(new E(),{id}));return ids.get(id);}});
Object.assign(win,{assert,window:win,globalThis:win,self:win,console,document:dom,Element:E,HTMLInputElement:E,HTMLButtonElement:E,HTMLSelectElement:E,HTMLElement:E,Node:{TEXT_NODE:3,ELEMENT_NODE:1},setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,cancelAnimationFrame:noop,requestIdleCallback:f=>f(),addEventListener:(k,f)=>{events[k]=f},removeEventListener:noop,performance,queueMicrotask:noop,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},matchMedia:()=>({matches:false,addEventListener:noop}),navigator:{userAgent:'local'},location:{href:'https://local.invalid/',protocol:'https:'},innerWidth:1280,innerHeight:720,devicePixelRatio:1,Audio:E,Image:E,Blob,URL,atob,btoa,structuredClone,crypto,TextEncoder,TextDecoder,MutationObserver:class{observe(){}disconnect(){}},ResizeObserver:class{observe(){}},Worker:undefined,alert:noop,confirm:()=>false,fetch:()=>{throw Error('Unexpected network call')}});
dom.getElementById('civi-bug-form').elements=new Proxy({},{get:(t,k)=>dom.getElementById("field"+k)});
const ctx=vm.createContext(win);const run=(s,n)=>vm.runInContext(s,ctx,{filename:n,timeout:25000});
try{
 let i=0;for(const [_,js] of page.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))run(js,'script'+(++i));
 console.log('Scripts booted',i);
 run('('+checks.toString()+')()','fish-farm-checks');
}catch(e){console.error(e.stack.slice(-1100));process.exitCode=1;}
function checks(){
for(const [key,v] of Object.entries({'cfg-mapsize':'small','cfg-difficulty':'normal','cfg-player-civ':'EGYPT','cfg-water':'55','cfg-rivals':'3','cfg-mapstyle':'continent'}))document.getElementById(key).value=v;
syncMapConfig=()=>{};
updateUI=()=>{};drawGame=()=>{};showMsg=()=>{};initAudio=()=>{};playSound=()=>{};updateActionQueueBar=()=>{};centerCameraOn=()=>{};startNewGameFromConfig(false);
queueConstructionCompletion=()=>{};
function setupWater(owner=playerCivKey){
 const home={...cities[0],name:'Inland',id:71,civKey:owner,col:8,row:8,population:11,buildings:[],allocation:{growth:1,gold:0,production:0,science:0},productionQueue:[],foodStored:0};
 const worker={...units[0],id:75,civKey:owner,type:UNITS.WORKER,col:9,row:8,status:'active',hp:10,movesLeft:2,transportId:null,workerProject:null,automation:null,plannedRoute:null};
 units=[worker];cities=[home];selectedCity=null;selectedUnit=worker;
 for(const p of getHexesInRange(8,8,6))Object.assign(map[p.col][p.row],{terrain:TERRAIN.PLAINS,improvement:null,resource:null,hasRoad:false,railLevel:0,falloutUntil:0});
 const near=map[10][8],far=map[11][8],outside=map[12][8];
 near.terrain=TERRAIN.SHALLOW_WATER;far.terrain=TERRAIN.DEEP_WATER;outside.terrain=TERRAIN.DEEP_WATER;
 aiLandCache={map:null,groups:null};
 return {worker,home,near,far,outside};
}
function walk(worker,tile){
 const route=findOptimalPath(worker,tile.col,tile.row,false);
 assert(route.length);
 worker.plannedRoute=route;
 hideLongWorkerOrders=true;
 runHiddenWorkerOrders();
 assert.equal(worker.col,tile.col);
 assert.equal(worker.row,tile.row);
 worker.status='active';
}
function tick(worker){
 turnNumber++;assert(advanceWorkerProject(worker));
 assert(!advanceWorkerProject(worker),'max one progress per turn');
}
{
 const {worker,home,near,far,outside}=setupWater();
 unlockedTechs.clear();
 assert(!home.buildings.length&&!aiCoastal(home));
 assert.equal(civiCityRadius(home),3);
 assert(cityControlsWater(home));
 for(const tile of [near,far]){
  assert.equal(fishFarmCityAt(tile),home);
  assert(canUnitEnterTile(worker,tile.col,tile.row));
  assert(civiOrderReach(worker).has(fogKey(tile.col,tile.row)));
  assert.equal(getUnitMoveCost(worker,tile.col,tile.row),1);
  assert.match(workerBuildProblem(worker,'FISH_FARM',tile),/Aquaculture/);
  assert(!autoImprovementForTile(worker,tile,home));
  for(const u of [{...worker,type:UNITS.WARRIOR},{...worker,transportId:9},{...worker,automation:{mode:'road'}}])assert(!canUnitEnterTile(u,tile.col,tile.row));
 }
 assert.equal(findOptimalPath(worker,far.col,far.row,true).length,2);
 assert(!canUnitEnterTile(worker,outside.col,outside.row));
 assert(!findOptimalPath(worker,outside.col,outside.row,true).length);
 assert(!canUnitEnterTile({...worker,type:UNITS.GALLEY},far.col,far.row));
 units.push({...worker,id:80,civKey:aiCivilizations[0].civKey,type:UNITS.GALLEY,col:near.col});
 assert(!canUnitEnterTile(worker,near.col,near.row));units.pop();
 home.population=5;
 assert(!cityControlsWater(home));assert(!canUnitEnterTile(worker,near.col,near.row));
 home.population=6;
 assert(canUnitEnterTile(worker,near.col,near.row));assert(!canUnitEnterTile(worker,far.col,far.row));
 home.population=11;
 walk(worker,near);
 assert(fishingWorkerIsAtSea(worker));assert(!workerCommandsHTML(worker).includes("buildImprovement('FISH_FARM')"));
 assert(!beginWorkerProject(worker,'FISH_FARM','improvement',true));
 unlockedTechs.add('SEAFARING');unlockedTechs.add('AQUACULTURE');
 assert(workerCommandsHTML(worker).includes("buildImprovement('FISH_FARM')"));
 assert(!workerCommandsHTML(worker).includes('buildCity()'));
 assert(workerBuildProblem(worker,'ROAD',near));assert(workerBuildProblem(worker,'FARM',near));
 assert(workerBuildProblem(worker,'FISH_FARM',outside));assert(workerBuildProblem(worker,'FISH_FARM',map[9][8]));
 console.log('PASS inland movement, radius, research, hidden route, command buttons, unit and enemy restrictions');
 const base=cityTerritorySummary(home).food;
 const before=calculateCityIncome(home).food;
 selectedUnit=worker;buildImprovement('FISH_FARM');
 assert.equal(worker.workerProject.total,3);
 tick(worker);assert.equal(worker.workerProject.progress,1);
 const save=JSON.parse(serializeSaveData(makeSaveData()));applySaveData(save);
 const w=units.find(u=>u.id===75),site=map[10][8],c=cities.find(x=>x.id===71);
 assert.equal(w.workerProject.progress,1);assert.equal(fishFarmCityAt(site),c);
 tick(w);assert(!site.improvement);tick(w);
 assert.equal(site.improvement,'FISH_FARM');assert.equal(cityTerritorySummary(c).food,base+2);
 assert(Math.abs(calculateCityIncome(c).food-before-2)<1e-7);
 assert.equal(fishFarmProjectAt(w,site),null);
 unlockedTechs.add('ADVANCED_AQUACULTURE');
 assert.equal(fishFarmProjectAt(w,site),'ADVANCED_FISH_FARM');
 assert.equal(autoImprovementForTile(w,site,c),'ADVANCED_FISH_FARM');
 w.movesLeft=2;w.status='active';assert(beginWorkerProject(w,'ADVANCED_FISH_FARM','improvement',true));
 assert.equal(w.workerProject.total,4);
 for(let i=0;i<4;i++)tick(w);
 assert.equal(site.improvement,'ADVANCED_FISH_FARM');
 assert.equal(cityTerritorySummary(c).food,base+4);assert(Math.abs(calculateCityIncome(c).food-before-4)<1e-7);
 assert.equal(fishFarmProjectAt(w,site),null);
 const other={...c,col:13,id:72};cities.push(other);
 assert.equal(fishFarmCityAt(site),c);assert.equal(cityTileYields(site,other).food,site.terrain.food);
 other.col=10;other.row=9;other.civKey=aiCivilizations[0].civKey;
 assert.equal(fishFarmCityAt(site),other);
 assert(!canUnitEnterTile(w,10,8));assert.equal(cityTileYields(site,c).food,site.terrain.food);
 assert.equal(cityTileYields(site,other).food,site.terrain.food+4);
 site.improvement=null;assert(workerBuildProblem(w,'FISH_FARM',site));
 console.log('PASS build and upgrade, mid-project save/load, income +2/+4, overlap and change of control');
}
{
 const {worker,home,near,far}=setupWater();
 unlockedTechs=new Set(['SEAFARING','AQUACULTURE']);
 worker.automation={mode:'develop',cityId:home.id,completed:0,paused:false,target:null};
 const jobs=workerAutomationJobs(worker);
 assert.equal(jobs.filter(j=>j.type==='FISH_FARM').length,2);
 assert.equal(chooseWorkerAutomationJob(worker).col,near.col);
 hideLongWorkerOrders=true;runHiddenWorkerOrders();
 assert.equal(worker.workerProject.type,'FISH_FARM');assert.equal(worker.col,near.col);
 for(let i=0;i<3;i++)tick(worker);
 assert.equal(near.improvement,'FISH_FARM');assert.equal(worker.automation.completed,1);
 worker.status='active';worker.movesLeft=2;runHiddenWorkerOrders();
 assert.equal(worker.col,far.col);assert.equal(worker.workerProject.type,'FISH_FARM');
 for(let i=0;i<3;i++)tick(worker);
 assert.equal(far.improvement,'FISH_FARM');assert.equal(worker.automation.completed,2);
 assert.equal(cityTileYields(far,home).food,far.terrain.food+2);
 console.log('PASS automatic city development, shallow water to deep water');
}
{
 const ai=aiCivilizations[0];ai.unlockedTechs=new Set(['SEAFARING','AQUACULTURE']);
 const {worker,home,near,far}=setupWater(ai.civKey);
 assert(!aiCoastal(home));assert(cityControlsWater(home));assert.equal(aiWorkerJob(ai,worker).type,'FISH_FARM');
 near.improvement='FISH_FARM';far.improvement='FISH_FARM';
 ai.unlockedTechs.add('ADVANCED_AQUACULTURE');assert.equal(aiWorkerJob(ai,worker).type,'ADVANCED_FISH_FARM');
 const description=civiText(TECHNOLOGIES.AQUACULTURE.desc,'he');assert(description.includes('ללא נמל'));
 assert(civiText(CIVI_HELP_IMPROVEMENTS.FISH_FARM[2],'en').includes('No port'));
 console.log('PASS AI selection, Hebrew and English instructions');
}
}
