// Node.js 24. Offline gameplay tests with simulated browser APIs.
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
 run('('+checks.toString()+')()','atlas-checks');
}catch(e){console.error(e.stack.slice(-1350));process.exitCode=1;}
function checks(){
for(const [key,v] of Object.entries({'cfg-mapsize':'small','cfg-difficulty':'normal','cfg-player-civ':'EGYPT','cfg-water':'55','cfg-rivals':'3','cfg-mapstyle':'continent'}))document.getElementById(key).value=v;
syncMapConfig=()=>{};
updateUI=()=>{};drawGame=()=>{};showMsg=()=>{};initAudio=()=>{};playSound=()=>{};updateActionQueueBar=()=>{};centerCameraOn=()=>{};startNewGameFromConfig(false);
queueConstructionCompletion=()=>{};
const el=id=>document.getElementById(id);
const home={name:'Thebes',id:71,civKey:playerCivKey,col:8,row:8,population:11,buildings:[],allocation:{growth:.25,gold:.25,production:.25,science:.25},productionQueue:[],productionProgress:0,foodStored:0};
const worker={...units[0],id:75,civKey:playerCivKey,type:UNITS.WORKER,col:9,row:8,status:'active',hp:10,movesLeft:2,transportId:null,workerProject:null,automation:null,plannedRoute:null};
units=[worker];cities=[home];selectedUnit=worker;selectedCity=null;
for(const p of getHexesInRange(8,8,7))Object.assign(map[p.col][p.row],{terrain:TERRAIN.PLAINS,improvement:null,resource:null,hasRoad:false,hasRailroad:false,hasBulletTrain:false,hasFiberOptic:false,hasOilPipeline:false,falloutUntil:0});
unlockedTechs.add('STEAM_POWER');unlockedTechs.add('TELECOMMUNICATIONS');
const track=map[9][8];
assert(workerBuildProblem(worker,'BULLET_TRAIN',track));
assert.equal(connectionJobType(track,'BULLET_TRAIN'),'ROAD');
applyWorkerInfrastructure(track,'ROAD');
assert(workerBuildProblem(worker,'BULLET_TRAIN',track));
assert.equal(connectionJobType(track,'BULLET_TRAIN'),'RAILROAD');
applyWorkerInfrastructure(track,'RAILROAD');
track.improvement='FARM';track.hasFiberOptic=true;
assert.equal(connectionJobType(track,'BULLET_TRAIN'),'BULLET_TRAIN');
assert.equal(workerProjectTurns(worker,'BULLET_TRAIN'),2);
assert(IMPROVEMENTS.BULLET_TRAIN.desc.includes('2 turns'));
assert.match(workerCommandsHTML(worker),/Bullet Train<small>2 turns/);
assert(beginWorkerProject(worker,'BULLET_TRAIN','improvement',true));
assert(advanceWorkerProject(worker));assert(!advanceWorkerProject(worker));assert.equal(railLevel(track),1);
worker.workerProject.total=3;restoreWorkerProjects();assert.equal(worker.workerProject.total,2);assert.equal(worker.workerProject.progress,1);
const legacy={...worker.workerProject,total:3,progress:2};
turnNumber++;assert(advanceWorkerProject(worker));assert.equal(railLevel(track),3);
assert.equal(getUnitMoveCost(worker,9,8),0);assert(track.hasFiberOptic);assert.equal(track.improvement,'FARM');
track.hasBulletTrain=false;worker.workerProject=legacy;restoreWorkerProjects();
assert(!worker.workerProject);assert.equal(railLevel(track),3);assert.equal(track.improvement,'FARM');
console.log('PASS rail prerequisites, upgrade stages, 2 turns, old project progress, stacked improvements');
{
 const second={...home,id:72,name:'Alexandria',col:17,buildings:['SPACEPORT'],productionQueue:[]};
 cities.push(second);unlockedTechs.add('SPACE_EXPLORATION');selectedUnit=null;
 const previous=renderCityProductionGroups;
 let catalog=[];
 renderCityProductionGroups=(box,kind,items)=>{if(kind==='unit')catalog=items;};
 civiRenderCityScene=()=>{};refreshCommandUI=()=>{};updateCityYieldDisplay=()=>{};
 function satellite(city){
  selectedCity=city;catalog=[];
  updateBeforeNationalWonders();
  assert(catalog.length);
  function match(e){return e.innerHTML.includes('data-civi-unit="SPY_SATELLITE"')?e:e.children.map(match).find(Boolean);}
  return catalog.map(x=>match(x.card)).find(Boolean);
 }
 assert(satellite(home).disabled);assert(!satellite(second).disabled);
 spySatelliteCivs.add('JAPAN');assert(satellite(second));
 second.productionQueue.push({type:'unit',key:'SPY_SATELLITE',cost:1000});
 assert(satellite(second));godFinishProductionForCity(second);
 assert(spySatelliteCivs.has(playerCivKey));assert(!satellite(second));assert(!satellite(home));
 assert(basicUnitProductionProblem(second,'SPY_SATELLITE'));
 const stored=JSON.parse(serializeSaveData(makeSaveData()));
 spySatelliteCivs.clear();applySaveData(stored);
 assert(!satellite(cities[1]));assert(!satellite(cities[0]));
 renderCityProductionGroups=previous;spySatelliteCivs.clear();
 console.log('PASS satellite cards before launch, after launch in all cities, other player and save reload');
}
{
 selectedCity=cities[0];
 const types=['FARM','MODERN_FARM','HYDROPONIC_FARM','PLANTATION','FISH_FARM','ADVANCED_FISH_FARM'];
 const ring=getNeighbors(selectedCity.col,selectedCity.row);
 const paint=civiDrawFarm,world=[],local=[];
 let onWorld=true;
 civiDrawFarm=(g,type,x,y,z)=>{
  const result=paint(g,type,x,y,z);
  if(result)(onWorld?world:local).push(type);
  return result;
 };
 for(const [i,p] of ring.entries()){
  const t=map[p.col][p.row];t.improvement=types[i];if(i>3)t.terrain=TERRAIN.SHALLOW_WATER;
  t.hasRoad=t.hasFiberOptic=t.hasRailroad=t.hasBulletTrain=false;
  drawImprovement(t,{x:100,y:100});
 }
 onWorld=false;renderCityTerritory(true);
 assert.deepEqual(world,types);assert.deepEqual(local.sort(),types.slice().sort());
 civiDrawFarm=paint;
 console.log('PASS shared world/city renderer for six distinct farm types');
}
{
 const a={...home,population:5},b={...home,id:73,name:'Rome',civKey:'ROME',col:13,population:11};
 const unseen={...b,id:74,name:'Hidden',col:20,civKey:'ENGLAND'};
 cities=[a,b,unseen];playerExploredHexes=new Set();playerVisibleHexes=new Set();
 for(const p of getHexesInRange(10,8,8)){
  const k=fogKey(p.col,p.row);playerExploredHexes.add(k);playerVisibleHexes.add(k);
 }
 playerExploredHexes.delete('13,9');playerVisibleHexes.delete('13,9');
 fogRestore({format:1});fogCaptureVisible();civi8712AfterVision();
 civiLanguage='he';richSyncAtlasControls();richMiniMap();
 assert.equal(richAtlas.mode,'terrain');assert.equal(richAtlas.claims.size,0);
 assert.equal(el('atlas-control').textContent,'אזורי חום');
 richSetAtlasMode('control');assert.equal(el('atlas-control').getAttribute('aria-pressed'),'true');
 assert.equal(richAtlas.claims.get('8,8').city.civKey,playerCivKey);
 assert(!richAtlas.claims.has('8,10'));assert(!richAtlas.claims.has('13,9'));assert(!richAtlas.claims.has('17,8'));
 const first=richAtlas.claims;camera.x+=7;richMiniMap();assert.equal(richAtlas.claims,first);
 a.population=11;fogCaptureVisible();richMiniMap();
 assert.equal(richAtlas.claims.get('8,10').city.id,a.id);
 assert.equal(richAtlas.claims.get('10,8').city.id,a.id);assert.equal(richAtlas.claims.get('11,8').city.id,b.id);
 assert.equal(richAtlas.claims.get('13,8').city.civKey,'ROME');
 playerVisibleHexes.delete('13,8');civi8712AfterVision();b.civKey='JAPAN';b.population=1;
 fogCaptureVisible();richMiniMap();
 const hidden=richAtlas.claims.get('13,8');assert(hidden.city.fogRemembered);
 assert.equal(hidden.city.civKey,'ROME');assert.equal(hidden.radius,3);
 playerVisibleHexes.add('13,8');civi8712AfterVision();fogCaptureVisible();richMiniMap();
 assert.equal(richAtlas.claims.get('13,8').city.civKey,'JAPAN');assert.equal(richAtlas.claims.get('13,8').radius,1);
 assert(!richAtlas.claims.has('15,8'));
 console.log('PASS control, cached redraw, growth, overlap, unknown tiles, last-known city and recapture');
 const zoom=camera.zoom;
 for(const size of [1,2,1]){
  if(size!==richAtlas.size)richToggleAtlasSize();
  assert.equal(mini.width,368*size);assert.equal(mini.height,246*size);assert.equal(camera.zoom,zoom);
  assert.equal(el('rich-atlas').dataset.size,String(size));
  mini.getBoundingClientRect=()=>({left:111,top:203,width:184*size,height:123*size});
  for(const [col,row] of [[8,8],[13,8],[8,9],[0,1],[MAP_WIDTH-1,MAP_HEIGHT-1]]){
   const p=hexToWorldPixel(col,row),{ox,oy,s}=mini._richTransform;
   const event={clientX:111+(ox+p.x*s)/2,clientY:203+(oy+p.y*s)/2};
   mini.listeners.pointermove(event);
   if(col===13&&row===8)assert(el('atlas-readout').textContent.includes('Rome'));
   mini.listeners.click(event);
   assert(Math.abs(camera.x+p.x*zoom-canvas.width/2)<.001);
   assert(Math.abs(camera.y+p.y*zoom-canvas.height/2)<.001);
  }
  mini.listeners.pointerleave();
 }
 assert.equal(localStorage.getItem('empireon.atlas.mode'),'control');assert.equal(localStorage.getItem('empireon.atlas.size'),'1');
 civiLanguage='en';richSyncAtlasControls();assert.equal(el('atlas-control').textContent,'Heat map');
 richSetAtlasMode('terrain');assert.equal(richAtlas.claims.size,0);
 console.log('PASS minimap navigation at both sizes, camera zoom, tooltips, localization and preferences');
}
}

// No external data. Exercise the same movement and save functions used in the game.
if(!process.exitCode){
 assert.match(page,/option value="islands" selected/);
 assert.match(page,/option value="cylinder" selected/);
 run('('+cylinderChecks.toString()+')()','cylinder-checks');
}
function cylinderChecks(){
 const opt=(key,v)=>document.getElementById('cfg-'+key).value=v;
 const start=(topology,style='islands',water=60)=>{
  opt('topology',topology);opt('mapstyle',style);opt('water',String(water));opt('mapsize','small');opt('rivals','3');
  freshWorldSeed=()=>193173;startNewGameFromConfig(false);assert.equal(mapTopology,topology);assert.equal(mapStyle,style);
 };
 start('flat');
 const w=MAP_WIDTH,h=MAP_HEIGHT;
 const west={col:0,row:1},east={col:w-1,row:1};
 assert(!getNeighbors(0,1).some(q=>q.col===east.col));
 assert.equal(worldHexDistance(west,east),w-1);
 const legacy=JSON.parse(serializeSaveData(makeSaveData()));
 delete legacy.mapTopology;delete legacy.mapGeneration.topology;
 start('cylinder');
 assert.equal(mapGeneration.waterPercent,60);
 assert.equal(map.flat().filter(isSeaTerrain).length,Math.round(w*(h-2)*.6));
 for(const c of map)for(const r of [0,h-1]){
  assert.equal(c[r].terrain.id,TERRAIN.MOUNTAIN.id);assert(!c[r].resource&&!c[r].hasRiver);
  assert(isSeaTerrain(c[r===0?1:h-2]));
 }
 for(const origin of [west,east,{col:w-1,row:2},{col:0,row:h-1},{col:0,row:0}]){
  const {col,row}=origin;
  const seen=new Set([fogKey(col,row)]),queue=[{col,row,n:0}];
  for(const p of queue){
   assert.equal(worldHexDistance(origin,p),p.n);
   const near=getNeighbors(p.col,p.row);
   assert.equal(near.length,(p.row===0||p.row===h-1)?4:6);
   for(const q of near){
    assert(isValidHex(q.col,q.row));const id=fogKey(q.col,q.row);
    if(!seen.has(id)){seen.add(id);queue.push({...q,n:p.n+1});}
   }
  }
  assert.equal(seen.size,w*h);
  const inRange=getHexesInRange(col,row,5);
  assert.equal(inRange.length,queue.filter(p=>p.n<=5).length);
  assert.equal(inRange.length,new Set(inRange.map(p=>fogKey(p.col,p.row))).size);
 }
 assert.equal(civiKeyboardNeighbor(west,3).col,east.col);
 assert.equal(civiKeyboardNeighbor(east,0).col,west.col);
 assert(!civiKeyboardNeighbor({col:0,row:0},1));
 assert.equal(worldHexDistance(west,east),1);
 assert.equal(flightHexLine(east,{col:1,row:1}).map(p=>p.col).join(','),[w-1,0,1].join(','));
 const vessel={...units[0],...east,id:334402,type:UNITS.WARSHIP,status:'active',movesLeft:8,hp:35};
 units.push(vessel);unlockedTechs.add('NAVIGATION');unlockedTechs.add('MOUNTAIN_ENGINEERING');
 assert(!workerCanOccupySite(units[0],map[0][0]));
 assert(!canUnitEnterTile(vessel,0,0));
 for(const r of [1,h-2])for(const dir of [1,-1]){
  vessel.row=r;vessel.col=0;
  for(let i=0;i<w;i++){
   const dest=(vessel.col+dir+w)%w;
   const path=findMovementPath(vessel,dest,r);
   assert.equal(path.length,1);assert.equal(path[0].col,dest);assert.equal(path[0].row,r);
   vessel.col=dest;
  }
  assert.equal(vessel.col,0);
 }
 vessel.col=w-1;vessel.row=1;updateVision();
 assert(playerVisibleHexes.has('0,1'));
 const route=findOptimalPath(vessel,2,1,true);
 assert.equal(route.length,3);
 assert.equal(civiOrderReach(vessel).get('0,1').path.length,1);
 const pos=civi8711WorldPoint({from:east,path:[west]},.5);
 assert(Math.abs(pos.x-hexToWorldPixel(east.col,1).x-HEX_WIDTH/2)<.001);
 for(const zoom of [.2,.825,1.5]){
  camera.zoom=zoom;camera.x=20;camera.y=20;
  for(const v of [west,east])for(const k of [-4,-1,0,1,3]){
   const q=civiRawPixel(v.col+k*w,v.row),p=pixelToHex(q.x,q.y);
   assert.equal(p.col,v.col);assert.equal(p.row,v.row);
  }
 }
 vessel.plannedRoute=route;
 const save=JSON.parse(serializeSaveData(makeSaveData()));assert.equal(save.mapTopology,'cylinder');
 applySaveData(legacy);
 assert.equal(mapTopology,'flat');assert.equal(getHexesInRange(0,1,1).length,4);
 assert.equal(worldHexDistance(west,east),w-1);
 applySaveData(save);assert.equal(mapTopology,'cylinder');
 assert.equal(getHexesInRange(0,1,1).length,7);
 assert.equal(units.find(u=>u.id===vessel.id).plannedRoute.length,3);
 assert.equal(map[0][0].terrain.id,TERRAIN.MOUNTAIN.id);
 start('cylinder','continent',30);assert(civiPolar(0));assert.equal(worldHexDistance(west,east),1);
 start('flat','islands',90);assert(!civiPolar(0));assert.equal(worldHexDistance(west,east),w-1);
 assert.equal(map.flat().filter(isSeaTerrain).length,Math.round(w*h*.9));
 console.log('PASS cylinder, flat, polar lanes, both directions, distances, wrapped vision, keyboard, flight, projection and legacy save fallback');
}


// V87.73. Validate the physical terrain independently of the generator's counters.
if(!process.exitCode)run('('+coastChecks.toString()+')()','natural-coast-checks');
function coastChecks(){
 const option=(key,v)=>document.getElementById('cfg-'+key).value=String(v);
 option('topology','cylinder');option('mapsize','medium');option('water',60);option('mapstyle','islands');
 freshWorldSeed=()=>164944;
 startNewGameFromConfig(false);
 assert.equal(mapGeneration.islandCount,6);
 assert.equal(map.flat().filter(isSeaTerrain).length,2040);
 assert.equal(mapGeneration.lakeCount,2);
 const fingerprint=()=>map.map(c=>c.map(t=>t.terrain.id).join('')).join('|');
 const before=fingerprint(),save=JSON.parse(serializeSaveData(makeSaveData()));
 startNewGameFromConfig(false);assert.equal(fingerprint(),before);
 applySaveData(save);assert.equal(fingerprint(),before);assert.equal(mapGeneration.lakeCount,2);
 // A historical one-cell strait must stay visibly open all along its centreline.
 for(const row of [1,MAP_HEIGHT-2]){
  const samples=[];
  for(let c=-4;c<=MAP_WIDTH+4;c++)for(let r=0;r<MAP_HEIGHT;r++)if(Math.abs(r-row)<=3){
   samples.push({...hexToWorldPixel(c,r),land:r!==row});
  }
  const zero=hexToWorldPixel(0,row);
  for(let x=zero.x;x<zero.x+civiWorldSpan();x+=4)assert(civi8723Field(x,zero.y,samples)<0);
 }
 let checks=0,lakes=0,seams=0;
 for(const shape of ['flat','cylinder'])for(const size of ['small','medium','large','huge'])for(const pct of [40,60,90]){
  mapTopology=shape;
  [MAP_WIDTH,MAP_HEIGHT]=worldDimensions(size);
  worldSeed=164944+pct;worldRandomIndex=0;
  const w=MAP_WIDTH,h=MAP_HEIGHT,wrap=civiCylindrical(),count=pct===40?10:pct===60?4:7;
  const playable=w*(h-(wrap?2:0)),target=playable-Math.round(playable*pct/100);
  const {owner:a,lakeTiles,lakeCount}=civiLandMask(count,target);
  const near=i=>civiNeighborView(i%w,Math.floor(i/w)).map(p=>p.row*w+p.col);
  const groups=[],seas=[],visited=new Uint8Array(w*h);
  for(let i=0;i<a.length;i++){
   if(wrap&&(i<3*w||i>=(h-3)*w))assert.equal(a[i],0);
   if(wrap&&i%w===0&&a[i]&&a[i+w-1])seams++;
   if(visited[i])continue;
   const q=[i];visited[i]=1;
   for(const j of q)for(const k of near(j)){
    if(!visited[k]&&Boolean(a[k])===Boolean(a[j])){visited[k]=1;q.push(k);}
   }
   (a[i]?groups:seas).push(q);
  }
  assert.equal(groups.length,count);
  assert.equal(groups.reduce((s,g)=>s+g.length,0),target);
  assert.equal(seas.length,1+lakeCount);
  const ocean=new Set(seas.shift());
  assert.equal(seas.reduce((s,g)=>s+g.length,0),lakeTiles);
  for(const sea of seas){
   assert(sea.length>=5&&sea.length<=10);
   for(const i of sea)for(const j of near(i))for(const k of near(j))assert(!ocean.has(k));
   const id=a[sea.flatMap(near).find(i=>a[i])];
   assert(groups.some(g=>a[g[0]]===id&&g.length>=310));
   lakes++;
  }
  // A run as long as a side of the old bounding rectangles is a regression.
  for(let r=2;r<h-2;r++)for(const delta of [-w,w]){
   let length=0;
   for(let j=0;j<w;j++){
    const i=j+r*w;
    length=a[i]&&!a[i+delta]?length+1:0;
    assert(length<18);
   }
  }
  checks++;
 }
 assert(seams>0&&lakes>0);
 console.log('PASS',checks,'seeded coastline fixtures, polar lanes, connected islands, inland lakes, repeatability and saved terrain');
}
