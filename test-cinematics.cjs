// Offline, deterministic tests for the actual release code. No network, real timers, or game saves.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const doc=read('EMPIREON_v87_79_Grouped_Missile_Base.html');
const cinema=doc.match(/<script id="empireon-cinema-v8773">([\s\S]*?)<\/script>/)[1];
function extract(start,end){
 const from=doc.indexOf(start),to=doc.indexOf(end,from+1);
 assert(from>=0&&to>from,start);return doc.slice(from,to);
}
const playbackKey='empireon-capture-playback-1';
const nodes={},events={},media=new Map(),pending=new Set(),defaults={[playbackKey]:'first'};
let nonce=0,current,reduce=false,playMode='ok',ctx,last,voice=0,gains=0,sounds=0;
const run=src=>vm.runInContext(src,ctx),noop=()=>{};
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.open=false;this.readyState=0;}
 append(...items){this.children.push(...items);}
 appendChild(item){this.append(item);if(item.tag==='script')current=item;}
 replaceChildren(...items){this.children=items;}
 querySelector(tag){if(tag==='select')return this.children[0].children[1];return this.button??=new Element(tag);}
 remove(){} setAttribute(){} removeAttribute(){} focus(){} pause(){} load(){}
 showModal(){assert(!this.open);this.open=true;}
 close(){this.open=false;}
 play(){last=this;assert(media.has(this.src));if(playMode==='policy'&&!this.muted)return Promise.reject(Object.assign(new Error('sound'),{name:'NotAllowedError'}));if(playMode==='deny')return Promise.reject(new Error('autoplay'));if(playMode==='ok'||playMode==='policy')this.onplaying();return Promise.resolve();}
}
for(const id of ['emp-films','civi-city-conquest-dialog',...Array.from(doc.matchAll(/ id="(ef-[\w-]+)"/g),x=>x[1])])nodes[id]=new Element('div');
const screen=nodes['civi-city-conquest-dialog'], gallery=nodes['emp-films'];
const document={head:new Element('head'),getElementById:id=>nodes[id],createElement:tag=>new Element(tag),get currentScript(){return current;}};
const win={requestIdleCallback:f=>f(),matchMedia:()=>({matches:reduce}),addEventListener:(k,f)=>{events[k]=f;}};
ctx=vm.createContext({console,performance,window:win,document,Blob,atob,Image:class{complete=true;naturalWidth=960;},
 URL:{createObjectURL:b=>{const id='film-'+(++nonce);media.set(id,b);return id;},revokeObjectURL:id=>media.delete(id)},
 localStorage:{getItem:k=>defaults[k],setItem:(k,v)=>defaults[k]=v},
 setTimeout:f=>{pending.add(f);return f;},clearTimeout:f=>pending.delete(f),
 civiLanguage:'he',civi84Text:(he,en)=>ctx.civiLanguage==='he'?he:en,civiText:v=>v,civiStopUnitAudio:()=>voice++,gameStarted:true,gameSessionToken:1,isAnimatingAction:false,
 musicAudio:{muted:false},soundEnabled:true,effectsVolume:.7,playerCivKey:'ROME',turnNumber:42,playerGoldPool:50,BUILDINGS:{WALLS:{cost:55}},cities:[],
 humanCivilizations:[],TECHNOLOGIES:{TOOLS:{era:1},MASONRY:{era:2},STEAM:{era:4}},CIVILIZATIONS:{ROME:{name:'Rome'},JAPAN:{name:'Japan'},ENGLAND:{name:'England'},AMERICA:{name:'America'}},
 getCivilizationTechSet:key=>new Set([key==='ROME'?'STEAM':'MASONRY']),setCivGold:noop,recordHistoryEvent:noop,showMsg:noop,updateUI:noop,drawGame:noop,
 updateVision:noop,civiRefreshSelection:noop,playSound:()=>sounds++,civiFinishDomination:()=>false,buildActionQueue:noop,actionQueue:[],handleActionQueueEmpty:noop,queueNext:noop,
 showConquestTechChoice:(c,owner,finish)=>{gains++;finish();},units:[],unitAttacksRemaining:()=>1,UNIT_DOMAINS:{LAND:'land'},isInterceptionOnly:()=>false,
 worldHexDistance:()=>1,aiCivilizations:[],isTechResearchable:()=>false,recordIncomingCityAttack:noop,awardUnitExperience:noop,civiCityScenes:[]});
assert(doc.includes('captureJournal:civiFilms.save()')&&doc.includes('civiFilms.restore(data.captureJournal)'));
assert.equal(doc.match(/onclick="civiFilms.open\(\)"/g).length,2);
run(extract("let mapTopology='flat';","function civiNearColumn(")+cinema+'\n'+extract('function cityPanoramaEra(city){','function cityPanoramaLayout(')+
 doc.match(/function getHumanTurnOrder\(\) \{[^\n]+/)[0]+'\n'+
 extract('function civiQueueCityLoss(city,from,to,e){','const civiEventsResetBefore=')+
 extract('function completeCityConquest(city, unit, mode, onComplete) {','function executeDirectCombatOrMove(')+
 extract('function civiAISiegeCity(u,city){','updateVision();return true;\n}')+'updateVision();return true;\n}');
run(doc.match(/<script id="empireon-media-v8773">([\s\S]*?)<\/script>/)[1]);
const film=run('civiFilms');
const city=(owner='ENGLAND')=>({id:1,name:'Ravenna',civKey:owner,col:2,row:3,population:11,buildings:['WALLS']});
const unit=(owner='ROME',type='horseman')=>({type:{type,attack:5,domain:'land'},civKey:owner,hp:2,col:1,row:3});
function make(mode='capture',u=unit()){
 const c=city();ctx.cities=[c];ctx.units=[u];ctx.completeCityConquest(c,u,mode,noop);return c;
}
function clean(){
 assert(!screen.open);assert(!ctx.isAnimatingAction);assert(!ctx.musicAudio.muted);assert.equal(pending.size,0);
}
function setting(value){
 const picker=nodes['ef-mode'].children[0].children[1];picker.value=value;picker.onchange();
}
function simulateKey(key){events.keydown({key,preventDefault:noop,stopImmediatePropagation:noop});}
async function test(){
 const disable=nodes['ef-no-more'],skip=nodes['ef-skip'];
 const picker=()=>nodes['ef-mode'].querySelector('select');
 assert.equal(defaults[playbackKey],'all','migrate first-only preference');
 // Automatic capture must also succeed before any idle preload or cache warmup.
 make('capture',unit('ROME','tank'));assert(screen.open);assert(!disable.hidden);
 // A modern attacker conquers a medieval city; the ACTUAL played bytes must use
 // the defender's old walls, retreat and burning rooftops, even after ownership changes.
 const mixed=film.save().entries.at(-1);
 assert.equal(mixed.from,'ENGLAND');assert.equal(mixed.to,'ROME');assert.equal(mixed.era,2);assert.equal(mixed.unit,'tank');
 assert.equal(ctx.cities[0].civKey,'ROME');
 assert.deepEqual([...film.route(mixed)],[0,1,42,43,44,5,6,7,15]);
 const expected=Buffer.concat([0,1,42,43,44,5,6,7,15].map(i=>Buffer.from(run('empireonFilmSource().raw['+i+']'),'base64')));
 assert.deepEqual(Buffer.from(await media.get(last.src).arrayBuffer()),expected);
 assert(nodes['ef-caption'].textContent.includes('ימי הביניים'));
 for(const era of [1,2,3,4,5,6]){
  const savedTech=ctx.getCivilizationTechSet;
  ctx.TECHNOLOGIES.QA={era};
  ctx.getCivilizationTechSet=key=>new Set([key==='ENGLAND'?'QA':'STEAM']);
  const c=city(),u=unit('ROME','tank'),ev=film.snapshot(c,u);
  c.civKey='ROME';
  assert.equal(ev.era,era);assert.equal(ev.unit,'tank');
  const defenderShots=[[16,17,18],[1,5,6],[31,36,37],[38,39,40],[41,45,46],[50,51,52]][era-1];
  assert.deepEqual([film.route(ev)[1],film.route(ev)[5],film.route(ev)[6]],defenderShots);
  ctx.getCivilizationTechSet=savedTech;
 }

 assert.equal(disable.textContent,'אל תציג יותר סרטוני כיבוש');assert.equal(skip.textContent,'דילוג');
 skip.onclick();clean();assert.equal(gains,1);assert.equal(defaults[playbackKey],'all');
 film.reset();events.load();film.preload();
 assert.equal(film.inspect().fragments,52);assert(film.inspect().header);assert.equal(film.inspect().failed,0);
 assert(film.inspect().capacity>=5&&film.inspect().capacity<=10);
 // Multiple nearby units should be considered even if none is currently selected.
 const beforeCities=ctx.cities,beforeUnits=ctx.units;
 ctx.cities=[city()];ctx.units=['warrior','archer','swordsman','horseman','catapult','cannon','infantry','tank'].map(k=>unit('ROME',k));
 Object.assign(ctx,{civiIsCaptureUnit:()=>true,selectedUnit:ctx.units[1],fogKey:(x,y)=>x+','+y,unitAnimations:new Map(),playerVisibleHexes:new Set()});
 film.reset();film.nearby();assert.equal(film.inspect().prepared,0,'hidden city must not be predicted');
 ctx.playerVisibleHexes.add('2,3');film.nearby();assert.equal(film.inspect().prepared,Math.min(8,film.inspect().capacity));
 const made=nonce;film.nearby();assert.equal(nonce,made,'duplicate forecasts must reuse URLs');
 film.target(ctx.cities[0],ctx.selectedUnit);assert.equal(nonce,made,'selected attack already warm');
 film.reset();assert.equal(media.size,0);assert.equal(film.inspect().fragments,52);
 ctx.cities=beforeCities;ctx.units=beforeUnits;delete ctx.playerVisibleHexes;
 film.open();
 assert.equal(current,undefined);
 assert.deepEqual(picker().children.map(e=>e.value),['all','journal','off']);
 assert.equal(nodes['ef-mode'].children[0].children[1].value,'all');
 assert.equal(nodes['ef-form'].children[0].children[1].children.length,7);
 assert.equal(nodes['ef-form'].children[1].children[1].children.length,14);
 assert.equal(nodes['ef-strip'].children.length,8);
 assert(nodes['ef-status'].textContent.includes('8.875'));
 assert.equal(nodes['ef-form'].children[0].children[1].value,'future');
 assert.equal(nodes['ef-form'].children[1].children[1].value,'tank');
 const ancient={era:1,unit:'catapult',to:'ASSYRIA',walls:false},scout={...ancient,unit:'scout'};
 const musket={era:3,walls:false,unit:'musketman',to:'ENGLAND'};
 assert.deepEqual([...film.route(musket)],[0,31,32,33,35,36,37,7,8]);
 for(const era of [1,2,3,4])assert.deepEqual([...film.route({...musket,era,unit:'rifleman'})],[...film.route({...musket,era})]);
 assert.deepEqual([...film.route({...musket,era:4,walls:true,unit:'cannon'})],[0,38,13,34,35,39,40,7,8]);
 assert.deepEqual([...film.route({...musket,era:5})],[0,41,32,33,35,45,46,7,8]);
 assert.deepEqual([...film.route({...musket,era:4,unit:'tank'})],[0,38,42,43,44,39,40,7,8]);
 assert.deepEqual([...film.route({...musket,era:2,walls:true,unit:'tank'})],[0,1,42,43,44,5,6,7,8]);
 assert.deepEqual([...film.route({...musket,era:6,unit:'new_ground_unit'})],[0,50,32,33,35,51,52,7,8]);
 assert.deepEqual([...film.route(scout)],[0,16,26,29,30,17,18,7,23]);
 for(const unit of ['guard','warrior'])assert.deepEqual([...film.route({...ancient,unit})],[0,16,26,27,30,17,18,7,23]);
 for(const unit of ['swordsman','pikeman','city_guard'])assert.deepEqual([...film.route({...ancient,unit})],[0,16,2,3,4,17,18,7,23]);
 assert.deepEqual([...film.route(ancient)],[0,16,13,14,4,17,18,7,23]);
 assert.deepEqual([...film.route({...ancient,walls:true})],[...film.route(ancient)]);
 assert.deepEqual([...film.route({...ancient,era:2})],[0,10,13,14,4,5,6,7,23]);
 const civs=['ENGLAND','JAPAN','ROME','AMERICA','MONGOLIA','TURKEY','EGYPT','ASSYRIA','INCA','PERSIA'];
 assert.equal(nodes['ef-form'].children[2].children[1].children.length,10);
 const flags=[8,9,15,19,20,21,22,23,24,25];
 const types={warrior:[26,27,30],guard:[26,27,30],scout:[26,29,30],archer:[26,28,30],
 swordsman:[2,3,4],city_guard:[2,3,4],pikeman:[2,3,4],horseman:[11,12,4],catapult:[13,14,4],
 musketman:[32,33,35],rifleman:[32,33,35],cannon:[13,34,35],infantry:[47,48,44],
 mechanized_infantry:[47,48,44],tank:[42,43,44],light_tank:[42,43,44],heavy_artillery:[49,48,44],modern_artillery:[42,43,44]};
 const settings=[null,[16,17,18],[10,5,6],[31,36,37],[38,39,40],[41,45,46],[50,51,52]];
 let routes=0;
 for(let era=1;era<=6;era++)for(const walls of [true,false])for(const [unit,shots] of Object.entries(types))for(const [i,to] of civs.entries()){
  const [city,army,fire]=settings[era];
  const e={era,walls,unit,to};
  assert.deepEqual([...film.route(e)],[0,era===2&&walls?1:city,...shots,army,fire,7,flags[i]]);
  routes++;
 }
 assert.equal(routes,2160);
 let n=0;
 const files=new Set();
 for(const scene of ['0','1','ancient','powder','industrial','modern','future'])for(const type of ['swordsman','horseman','catapult','warrior','archer','scout','musketman','cannon','tank','infantry','heavy_artillery'])for(const to of civs){
  const params={era:({ancient:1,powder:3,industrial:4,modern:5,future:6})[scene]||2,walls:scene==='1',unit:type,to};
  assert(film.play(params,noop,true));assert(screen.open&&ctx.musicAudio.muted&&ctx.isAnimatingAction);assert.equal(last.volume,.7);
  const b=media.get(last.src);assert.equal(b.type,'video/mp4');assert(b.size>2100000);
  const buf=Buffer.from(await b.arrayBuffer());
  let boxes=[],p=0;while(p<buf.length){let size=buf.readUInt32BE(p);assert(size>7);boxes.push(buf.toString('ascii',p+4,p+8));p+=size;}
  assert.equal(p,buf.length);assert.equal(boxes.filter(x=>x==='moof').length,8);
  const name=[scene,type,to].join('-')+'.mp4';
  if(process.env.EMPIREON_QA_DIR)fs.writeFileSync(path.join(process.env.EMPIREON_QA_DIR,name),buf);
  files.add(require('crypto').createHash('sha256').update(buf).digest('hex'));n++;last.onended();clean();assert(media.size<=film.inspect().capacity);
 }
 assert.equal(files.size,770);assert(!('seen' in film.save()));
 const fields=nodes['ef-form'].children;
 for(const [idx,val] of [[0,'industrial'],[1,'cannon'],[2,'AMERICA']]){let select=fields[idx].children[1];select.value=val;select.onchange();}
 nodes['ef-view'].onclick();assert(screen.open);
 if(process.env.EMPIREON_QA_DIR){
  const video=Buffer.from(await media.get(last.src).arrayBuffer());
  assert.deepEqual(video,fs.readFileSync(path.join(process.env.EMPIREON_QA_DIR,'industrial-cannon-AMERICA.mp4')));
 }
 last.onended();clean();
 for(const [idx,val] of [[0,'walls'],[1,'catapult'],[2,'JAPAN']]){let select=fields[idx].children[1];select.value=val;select.onchange();}
 nodes['ef-view'].onclick();assert(screen.open);simulateKey('Escape');assert(gallery.open);simulateKey('Escape');assert(!gallery.open);
 const c=make();assert.equal(c.civKey,'ROME');assert.equal(c.population,5);assert(screen.open);
 const late=last.onended;simulateKey(' ');late();clean();assert.equal(gains,2);
 const saved=JSON.parse(JSON.stringify(film.save()));saved.seen=['ROME/win'];assert.equal(saved.entries.at(-1).era,2);
 film.reset();film.restore(saved);make();assert(screen.open);assert(!disable.hidden);
 for(const key of ['Tab',' ','Enter']){
  let stopped=false;
  events.keydown({target:disable,key,stopImmediatePropagation:()=>stopped=true,preventDefault:()=>assert.fail('button keyboard navigation blocked')});
  assert(stopped&&screen.open);
 }
 const oldFinish=last.onended,oldClick=disable.onclick;
 disable.onclick();oldFinish();oldClick();clean();assert.equal(gains,3);
 assert.equal(defaults[playbackKey],'journal');assert(disable.hidden);assert.equal(disable.onclick,null);
 assert.equal(film.save().entries.length,2);
 film.reset();film.restore(saved);
 assert(!film.play(saved.entries[0],noop));clean();
 film.open();assert.equal(picker().value,'journal');
 const replay=nodes['ef-log'].children[0].children[1];replay.onclick();assert(screen.open);assert(disable.hidden);last.onended();assert.equal(gains,3);
 setting('all');assert.equal(defaults[playbackKey],'all');gallery.close();
 make('destroy');clean();assert.equal(gains,4);assert.equal(ctx.cities.length,0);
 make('capture',unit('ROME','tank'));assert(screen.open);last.onended();clean();assert.equal(gains,5);
 const tankSave=JSON.parse(JSON.stringify(film.save()));assert.equal(tankSave.entries.at(-1).unit,'tank');
 film.reset();film.restore(tankSave);film.open();
 const exact=nodes['ef-log'].children[0].children[1];assert.equal(exact.textContent,'צפייה');
 exact.onclick();assert(screen.open);last.onended();gallery.close();clean();assert.equal(gains,5);
 const olderSave=JSON.parse(JSON.stringify(tankSave));olderSave.entries.at(-1).unit='new_ground_unit';
 film.reset();film.restore(olderSave);film.open();
 const closest=nodes['ef-log'].children[0].children[1];assert(closest.textContent.includes('הקרובה'));
 closest.onclick();assert(screen.open);last.onended();gallery.close();clean();assert.equal(gains,5);
 let finished=0;playMode='policy';assert(film.play(tankSave.entries.at(-1),()=>finished++));
 await new Promise(r=>setImmediate(r));assert(screen.open);assert(last.muted);assert(!nodes['ef-unmute'].hidden);
 nodes['ef-unmute'].onclick();assert(!last.muted);last.onended();clean();assert.equal(finished,1);playMode='ok';
 assert.equal(film.route({era:2,to:'UNKNOWN',unit:'swordsman'}),null);
 assert.deepEqual([...film.route({era:1,to:'AMERICA',unit:'archer'})],[0,16,26,28,30,17,18,7,19]);
 assert.deepEqual([...film.route({era:2,to:'AMERICA',unit:'swordsman',walls:true})],[0,1,2,3,4,5,6,7,19]);
 assert.deepEqual([...film.route({era:6,to:'ENGLAND',unit:'horseman'})],[0,50,11,12,4,51,52,7,8]);
 reduce=true;make();clean();assert.equal(gains,6);reduce=false;
 playMode='deny';make();await new Promise(r=>setImmediate(r));clean();assert.equal(gains,7);
 playMode='wait';make();for(const fn of [...pending])fn();clean();assert.equal(gains,8);
 playMode='ok';make();last.onwaiting();for(const fn of [...pending])fn();clean();assert.equal(gains,9);
 make();const ended=last.onended;ctx.gameSessionToken++;ctx.isAnimatingAction=false;film.reset();ended();assert.equal(gains,9);clean();
 ctx.playerCivKey='ENGLAND';const u=unit('JAPAN','catapult');const a=city(),b=city(),d=city('AMERICA');ctx.units=[u];ctx.cities=[a,b,d];
 u.type.domain='air';ctx.civiAISiegeCity(u,a);assert.equal(a.civKey,'ENGLAND');assert.equal(film.save().entries.length,0);
 u.type.domain='land';ctx.civiAISiegeCity(u,a);ctx.civiAISiegeCity(u,b);ctx.civiAISiegeCity(u,d);
 assert.equal(film.save().entries.length,2);assert.equal(ctx.civiCityScenes.length,2);
 let losses=0;assert(ctx.civiPresentCityLosses(()=>losses++));assert.equal(ctx.civiCityScenes.length,0);
 last.onended();clean();assert.equal(losses,1);assert(!ctx.civiPresentCityLosses(noop));
 ctx.civiLanguage='en';film.open();nodes['ef-view'].onclick();
 assert(screen.open&&!disable.hidden);assert.equal(disable.textContent,'Don’t show conquest films again');
 assert.equal(screen.dir,'ltr');disable.onclick();clean();assert(gallery.open);assert.equal(picker().value,'journal');
 assert.equal(defaults[playbackKey],'journal');gallery.close();assert(!film.play(film.save().entries[0],noop));
 ctx.civiLanguage='he';film.open();setting('off');assert.equal(media.size,0);assert.equal(film.inspect().fragments,0);gallery.close();
 assert(!film.play(musket,noop,true));assert(!film.play(musket,noop));
 // A single corrupt soldier clip must not replace the city, flag, wheel or officer.
 run("const bank=empireonFilmSource(); bank.raw[34]='invalid';bank.raw[1]=null;empireonFilmSource=()=>bank;");
 setting('all');assert.deepEqual([...film.route({...musket,era:2,walls:true})],[0,10,32,33,35,5,6,7,8]);
 assert.deepEqual([...film.route({...musket,unit:'cannon'})],[0,31,13,14,35,36,37,7,8]);
 assert(film.play({...musket,unit:'cannon'},noop));last.onended();clean();
 assert.deepEqual([...film.route({...musket,unit:'tank'})],[0,31,42,43,44,36,37,7,8]);
 assert(film.play({...musket,unit:'tank'},noop));last.onended();clean();
 setting('off');assert.equal(media.size,0);assert.equal(film.inspect().fragments,0);
 // If medieval fire footage is missing, select a coherent nearby era rather than mixing eras.
 run("bank.raw[6]=null;");
 setting('all');
 assert.deepEqual([...film.route({...musket,era:2,walls:true,unit:'tank'})],[0,16,42,43,44,17,18,7,8]);
 setting('off');
 film.reset();film.restore({entries:[{},null,1],seen:[undefined,'bad']});assert.equal(film.save().entries.length,0);
 // Boot a new player with each selection from browser storage. Do not reuse in-memory mode.
 const reload=()=>run('(()=>{'+cinema+';return civiFilms;})()');
 for(const pref of ['off','journal','all',null]){
  defaults[playbackKey]=pref;
  const fresh=reload();fresh.open();assert.equal(picker().value,pref||'all');gallery.close();
  const active=pref==null||pref==='all';
  assert.equal(fresh.play(musket,noop),active);
  if(active){assert(screen.open);assert.equal(screen.dir,'rtl');disable.onclick();assert.equal(defaults[playbackKey],'journal');}
  assert(!fresh.play(musket,noop));assert.equal(fresh.play(musket,noop,true),pref!=='off');
  if(pref!=='off'){assert(disable.hidden);last.onended();}
  clean();fresh.reset();
 }
 ctx.localStorage={getItem:()=>{throw Error('blocked')},setItem:()=>{throw Error('blocked')}};
 const privateMode=reload();assert(privateMode.play(musket,noop));disable.onclick();clean();assert(!privateMode.play(musket,noop));privateMode.reset();
 console.log('PASS • shared preload, multiple forecast targets and cleanup, '+routes+' era, unit, wall and flag combinations, '+n+' unique film assemblies, opt-out, migration, keyboard, storage, settings, reload, conquest, AI loss, grouped losses, silent fallback, save/restore, journal, skip, missing data, blocked playback, stalls, session change, no duplicate rewards.');
}
test().catch(e=>{console.error(e);process.exitCode=1;});
