// Simulates the real release script and both sides of browser navigation; no network.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const page=fs.readFileSync(path.join(__dirname,'EMPIREON_v87_79_Grouped_Missile_Base.html'),'utf8');
const script=page.match(/<script id="empireon-auto-update-v8777">([\s\S]*?)<\/script>/)[1],root='https://ohad-rab2.github.io/emp/';
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'latest-version.json'),'utf8'));
assert.equal(manifest.version,'87.79');assert.equal(manifest.file,'EMPIREON_v87_79_Grouped_Missile_Base.html');
const revision='12345678-1234-1234-1234-123456789abc',storage=new Map();
let saves=0,loads=[],navigation=[],requests=[],candidate={protocol:1,version:'87.80',file:'EMPIREON_v87_80_Test.html'},failure='',msg=[];
function setup(version=manifest.version,file=manifest.file){
 const location={href:root+file,origin:new URL(root).origin,pathname:'/emp/'+file,replace:url=>navigation.push(url),reload:()=>navigation.push('reload')};
 const ctx={CIVI_VERSION:version,civiLanguage:'en',URL,AbortSignal,Date,console,location,gameSessionToken:1,gameStarted:true,empireonTutorial:false,isAnimatingAction:false,document:{body:{inert:false}},pendingTechPopup:false,currentResearch:'TOOLS',unlockedTechs:new Set(),
  getNextResearchableTechs:()=>[],setTimeout:()=>{},showMsg:t=>msg.push(t),
  sessionStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>{if(failure==='storage')throw Error('blocked');storage.set(k,v)},removeItem:k=>storage.delete(k)},
  window:{addEventListener(){},confirm:()=>false,empireonOpenMenu(){},openLoadMenu(){},empireonSaves:{saveForUpgrade:async()=>{saves++;return failure==='save'?null:revision;},resumeUpgrade:async r=>{if(failure==='load')throw Error('no save');loads.push(r);}}},
  fetch:async(url,opts)=>{requests.push([url,opts]);if(failure==='offline')throw Error('offline');if(opts.method==='HEAD')return{ok:failure!=='head'};return{ok:true,json:async()=>candidate};}
 };
 const c=vm.createContext(ctx);const updater=vm.runInContext(script+'\nciviReleaseUpdater',c);return{ctx,updater};
}
(async()=>{
 const {ctx,updater:u}=setup();
 assert(u.newer('87.100','87.99'));assert(!u.newer('87.76','87.77'));assert(!u.newer('87.77','87.77.0'));assert(!u.newer('bad','87.77'));
 assert(!u.validFile('87.79','../evil.html'));assert(!u.validFile('87.79','EMPIREON_v87_70_Thing.html'));
 candidate=manifest;assert.equal(await u.check(),false);assert.equal(saves,0);assert(!ctx.document.body.inert);
 candidate={protocol:1,version:'87.80',file:'https://evil.example/a.html'};assert.equal(await u.check(),false);assert.equal(saves,0);
 candidate={protocol:1,version:'87.80',file:'EMPIREON_v87_80_Test.html'};
 for(const f of ['offline','head','save','storage']){failure=f;assert.equal(await u.check(),false);assert.equal(navigation.length,0);assert(!ctx.document.body.inert);assert(!ctx.isAnimatingAction);assert.equal(storage.size,0);}
 failure='';ctx.empireonTutorial=true;assert.equal(await u.check(),false);ctx.empireonTutorial=false;
 assert.equal(await u.check(),true);assert.equal(navigation.at(-1),root+candidate.file+'?release=87.80');assert.equal(storage.size,1);
 assert(requests.some(([url,opts])=>url.startsWith(root+'latest-version.json?')&&opts.cache==='no-store'));assert(requests.some(([url,opts])=>url.includes(candidate.file)&&opts.method==='HEAD'));
 const next=setup(candidate.version,candidate.file);next.ctx.gameStarted=false;
 assert.equal(await next.updater.resume(),true);assert.deepEqual(loads,[revision]);assert.equal(storage.size,0);assert(!next.ctx.document.body.inert);
 assert.equal(await next.updater.resume(),false);
 // Local files were intentionally excluded; cannot silently jump origin or lose token identity.
 const local=setup();local.ctx.location.href='file:///tmp/'+manifest.file;assert.equal(await local.updater.check(),false);
 console.log('PASS: version ordering, manifest validation, no-cache lookup, deployment check, offline/failed save/storage, same-origin handoff, one-time exact resume, and local/tutorial bypass');
})().catch(e=>{console.error(e);process.exitCode=1});
