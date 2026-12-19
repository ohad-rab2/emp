// Offline, deterministic tests for the actual release code. No network, real timers, or game saves.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const doc=read('EMPIREON_v87_63_Cinematics.html'),bundle=read('EMPIREON_Medieval_01.js');
const cinema=doc.match(/<script id="empireon-cinema-v8763">([\s\S]*?)<\/script>/)[1];
function extract(start,end){
 const from=doc.indexOf(start),to=doc.indexOf(end,from+1);
 assert(from>=0&&to>from,start);return doc.slice(from,to);
}
const nodes={},events={},media=new Map(),pending=new Set(),defaults={};
let nonce=0,current,reduce=false,playMode='ok',ctx,last,voice=0,gains=0,sounds=0;
const run=src=>vm.runInContext(src,ctx),noop=()=>{};
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.open=false;this.readyState=3;}
 append(...items){this.children.push(...items);}
 appendChild(item){this.append(item);if(item.tag==='script')current=item;}
 replaceChildren(...items){this.children=items;}
 querySelector(tag){return this.button??=new Element(tag);}
 remove(){} setAttribute(){} removeAttribute(){} focus(){} pause(){} load(){}
 showModal(){assert(!this.open);this.open=true;}
 close(){this.open=false;}
 play(){last=this;assert(media.has(this.src));if(playMode==='deny')return Promise.reject(new Error('autoplay'));if(playMode==='ok')this.onplaying();return Promise.resolve();}
}
for(const id of ['emp-films','civi-city-conquest-dialog',...Array.from(doc.matchAll(/ id="(ef-[\w-]+)"/g),x=>x[1])])nodes[id]=new Element('div');
const screen=nodes['civi-city-conquest-dialog'], gallery=nodes['emp-films'];
const document={head:new Element('head'),getElementById:id=>nodes[id],createElement:tag=>new Element(tag),get currentScript(){return current;}};
const win={requestIdleCallback:f=>f(),matchMedia:()=>({matches:reduce}),addEventListener:(k,f)=>{events[k]=f;}};
ctx=vm.createContext({console,window:win,document,Blob,atob,Image:class{complete=true;naturalWidth=960;},
 URL:{createObjectURL:b=>{const id='film-'+(++nonce);media.set(id,b);return id;},revokeObjectURL:id=>media.delete(id)},
 localStorage:{getItem:k=>defaults[k],setItem:(k,v)=>defaults[k]=v},
 setTimeout:f=>{pending.add(f);return f;},clearTimeout:f=>pending.delete(f),
 civiLanguage:'he',civi84Text:he=>he,civiText:v=>v,civiStopUnitAudio:()=>voice++,gameStarted:true,gameSessionToken:1,isAnimatingAction:false,
 musicAudio:{muted:false},soundEnabled:true,effectsVolume:.7,playerCivKey:'ROME',turnNumber:42,playerGoldPool:50,BUILDINGS:{WALLS:{cost:55}},cities:[],
 humanCivilizations:[],TECHNOLOGIES:{TOOLS:{era:1},MASONRY:{era:2},STEAM:{era:4}},CIVILIZATIONS:{ROME:{name:'Rome'},JAPAN:{name:'Japan'},ENGLAND:{name:'England'},AMERICA:{name:'America'}},
 getCivilizationTechSet:key=>new Set([key==='ROME'?'STEAM':'MASONRY']),setCivGold:noop,recordHistoryEvent:noop,showMsg:noop,updateUI:noop,drawGame:noop,
 updateVision:noop,playSound:()=>sounds++,civiFinishDomination:()=>false,buildActionQueue:noop,actionQueue:[],handleActionQueueEmpty:noop,queueNext:noop,
 showConquestTechChoice:(c,owner,finish)=>{gains++;finish();},units:[],unitAttacksRemaining:()=>1,UNIT_DOMAINS:{LAND:'land'},isInterceptionOnly:()=>false,
 worldHexDistance:()=>1,aiCivilizations:[],isTechResearchable:()=>false,recordIncomingCityAttack:noop,awardUnitExperience:noop,civiCityScenes:[]});
assert(doc.includes('captureJournal:civiFilms.save()')&&doc.includes('civiFilms.restore(data.captureJournal)'));
assert.equal(doc.match(/onclick="civiFilms.open\(\)"/g).length,2);
run(cinema+'\n'+extract('function cityPanoramaEra(city){','function cityPanoramaLayout(')+
 doc.match(/function getHumanTurnOrder\(\) \{[^\n]+/)[0]+'\n'+
 extract('function civiQueueCityLoss(city,from,to,e){','const civiEventsResetBefore=')+
 extract('function completeCityConquest(city, unit, mode, onComplete) {','function executeDirectCombatOrMove(')+
 extract('function civiAISiegeCity(u,city){','updateVision();return true;\n}')+'updateVision();return true;\n}');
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
 events.load();assert.equal(current.src,'EMPIREON_Medieval_01.js');
 current.onerror();make();assert.equal(gains,1);clean();assert.equal(film.save().entries[0].era,2);
 film.open();run(bundle);
 assert.equal(current.src,'EMPIREON_Ancient_02.js');assert(nodes['ef-view'].disabled);
 const baseOnly={era:2,unit:'swordsman',to:'ROME',walls:true};
 const ancient={era:1,unit:'catapult',to:'ASSYRIA',walls:false};
 assert(film.play(baseOnly,noop,true));last.onended();clean();
 assert(!film.play(ancient,noop,true));current.onerror();assert(!nodes['ef-view'].disabled);
 assert(film.play(baseOnly,noop,true));last.onended();clean();
 nodes['ef-view'].onclick();assert.equal(current.src,'EMPIREON_Ancient_02.js');
 run(read('EMPIREON_Ancient_02.js'));
 assert.equal(current.src,'EMPIREON_Bronze_03.js');assert(nodes['ef-view'].disabled);
 const scout={...ancient,unit:'scout'};
 assert(!film.play(scout,noop,true));current.onerror();assert(!nodes['ef-view'].disabled);
 assert(film.play(ancient,noop,true));last.onended();clean();
 nodes['ef-view'].onclick();assert.equal(current.src,'EMPIREON_Bronze_03.js');
 run(read('EMPIREON_Bronze_03.js'));
 const musket={era:3,walls:false,unit:'musketman',to:'ENGLAND'};
 assert.equal(current.src,'EMPIREON_Gunpowder_04.js');assert(nodes['ef-view'].disabled);
 assert(!film.play(musket,noop,true));current.onerror();assert(!nodes['ef-view'].disabled);
 for(const entry of [baseOnly,ancient,scout]){assert(film.play(entry,noop,true));last.onended();clean();}
 nodes['ef-view'].onclick();assert.equal(current.src,'EMPIREON_Gunpowder_04.js');
 run(read('EMPIREON_Gunpowder_04.js'));assert.equal(nodes['ef-strip'].children.length,8);
 assert.equal(nodes['ef-form'].children[0].children[1].children.length,5);
 assert.deepEqual([...film.route(musket)],[0,31,32,33,35,36,37,7,8]);
 for(const era of [1,2,3,4])assert.deepEqual([...film.route({...musket,era,unit:'rifleman'})],[...film.route({...musket,era})]);
 assert.deepEqual([...film.route({...musket,era:4,walls:true,unit:'cannon'})],[0,38,13,34,35,39,40,7,8]);
 assert.equal(film.route({...musket,era:5}),null);
 assert.equal(film.route({...musket,era:4,unit:'tank'}),null);
 assert.equal(nodes['ef-form'].children[1].children[1].children.length,8);
 assert.deepEqual([...film.route(scout)],[0,16,26,29,30,17,18,7,23]);
 for(const unit of ['guard','warrior'])assert.deepEqual([...film.route({...ancient,unit})],[0,16,26,27,30,17,18,7,23]);
 for(const unit of ['swordsman','pikeman','city_guard'])assert.deepEqual([...film.route({...ancient,unit})],[0,16,2,3,4,17,18,7,23]);
 assert.deepEqual([...film.route(ancient)],[0,16,13,14,4,17,18,7,23]);
 assert.deepEqual([...film.route({...ancient,walls:true})],[...film.route(ancient)]);
 assert.deepEqual([...film.route({...ancient,era:2})],[0,10,13,14,4,5,6,7,23]);
 const civs=['ENGLAND','JAPAN','ROME','AMERICA','MONGOLIA','TURKEY','EGYPT','ASSYRIA','INCA','PERSIA'];
 assert.equal(nodes['ef-form'].children[2].children[1].children.length,10);
 let n=0;
 const files=new Set();
 for(const scene of ['0','1','ancient','powder','industrial'])for(const type of ['swordsman','horseman','catapult','warrior','archer','scout','musketman','cannon'])for(const to of civs){
  const params={era:({ancient:1,powder:3,industrial:4})[scene]||2,walls:scene==='1',unit:type,to};
  assert(film.play(params,noop,true));assert(screen.open&&ctx.musicAudio.muted&&ctx.isAnimatingAction);assert.equal(last.volume,.7);
  const b=media.get(last.src);assert.equal(b.type,'video/mp4');assert(b.size>2100000);
  const buf=Buffer.from(await b.arrayBuffer());
  let boxes=[],p=0;while(p<buf.length){let size=buf.readUInt32BE(p);assert(size>7);boxes.push(buf.toString('ascii',p+4,p+8));p+=size;}
  assert.equal(p,buf.length);assert.equal(boxes.filter(x=>x==='moof').length,8);
  const name=[scene,type,to].join('-')+'.mp4';
  if(process.env.EMPIREON_QA_DIR)fs.writeFileSync(path.join(process.env.EMPIREON_QA_DIR,name),buf);
  files.add(require('crypto').createHash('sha256').update(buf).digest('hex'));n++;last.onended();clean();assert(media.size<=2);
 }
 assert.equal(files.size,400);assert.equal(film.save().seen.length,0);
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
 const saved=JSON.parse(JSON.stringify(film.save()));assert.deepEqual(saved.seen,['ROME/win']);assert.equal(saved.entries.at(-1).era,2);
 film.reset();film.restore(saved);make();clean();assert.equal(gains,3);
 film.open();const replay=nodes['ef-log'].children[0].children[1];replay.onclick();assert(screen.open);last.onended();assert.equal(gains,3);
 setting('all');gallery.close();
 make('destroy');clean();assert.equal(gains,4);assert.equal(ctx.cities.length,0);
 make('capture',unit('ROME','tank'));clean();assert.equal(gains,5);
 assert.equal(film.route({era:2,to:'UNKNOWN',unit:'swordsman'}),null);
 assert.deepEqual([...film.route({era:1,to:'AMERICA',unit:'archer'})],[0,16,26,28,30,17,18,7,19]);
 assert.deepEqual([...film.route({era:2,to:'AMERICA',unit:'swordsman',walls:true})],[0,1,2,3,4,5,6,7,19]);
 assert.equal(film.route({era:6,to:'ENGLAND',unit:'horseman'}),null);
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
 film.open();setting('journal');gallery.close();assert(!film.play(film.save().entries[0],noop));film.open();setting('off');assert.equal(media.size,0);gallery.close();
 setting('all');run(bundle);setting('off');run(read('EMPIREON_Ancient_02.js'));assert.equal(media.size,0);
 film.reset();film.restore({entries:[{},null,1],seen:[undefined,'bad']});assert.equal(film.save().entries.length,0);
 console.log('PASS • '+n+' film assemblies, controls, conquest, AI loss, grouped losses, silent fallback, save/restore, journal, skip, missing data, blocked playback, stalls, session change, no duplicate rewards.');
}
test().catch(e=>{console.error(e);process.exitCode=1;});
