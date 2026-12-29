/* Anonymous cloud saves and bug reports. Bundled inside the standalone HTML. */
(() => {
  'use strict';
  const project = 'https://fcuijevvmjvjsaajonyb.supabase.co';
  const publicKey = 'sb_publishable_inkAdkKhgFtS9bhH4mppzw_iaRHunj-';
  const sessionKey = 'empireon.cloud.session.v1';
  const table = '/rest/v1/saved_games';
  const saveTimeout = 60000;
  const message = (en, he) => typeof civiLanguage !== 'undefined' && civiLanguage === 'he' ? he : en;
  const changed = () => Error(message('The slot changed. Reopen the list before trying again.', 'תא השמירה השתנה. יש לפתוח את הרשימה מחדש.'));
  let sessionRequest;
  let invalidSession = false;

  function savedIdentity() {
    return JSON.parse(localStorage.getItem(sessionKey) || 'null');
  }
  async function request(path, {method='GET', body, token, prefer, timeout=30000}={}) {
    const headers = {apikey:publicKey};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    if (prefer) headers.Prefer = prefer;
    const response = await fetch(project + path, {method, headers, cache:'no-store',
      body:body === undefined || typeof body === 'string' ? body : JSON.stringify(body), signal:AbortSignal.timeout(timeout)});
    const raw = await response.text();
    let data;
    try { data = raw ? JSON.parse(raw) : null; } catch {}
    if (!response.ok) {
      const error = Error(data?.error_code || data?.code || 'HTTP ' + response.status);
      error.status = response.status;
      throw error;
    }
    if (raw && data === undefined) throw Error('Invalid database response');
    return data;
  }
  function identity() {
    if (sessionRequest) return sessionRequest;
    const establish = async () => {
      const old = savedIdentity();
      if (old?.access_token && old.expires_at > Date.now()/1000 + 60) return old;
      // Refuse to create an unreachable identity if the browser blocks token storage.
      if (!old) {
        localStorage.setItem(sessionKey + '.check', '1');
        localStorage.removeItem(sessionKey + '.check');
      }
      let result;
      try {
        result = old?.refresh_token
          ? await request('/auth/v1/token?grant_type=refresh_token', {method:'POST', body:{refresh_token:old.refresh_token}})
          : await request('/auth/v1/signup', {method:'POST', body:{data:{}}});
      } catch (error) {
        if (old?.refresh_token && [400,401,403].includes(error.status)) invalidSession = true;
        throw error;
      }
      if (!result?.access_token || !result.refresh_token || !result.user?.id) throw Error('Missing identity');
      const value = {access_token:result.access_token, refresh_token:result.refresh_token,
        expires_at:result.expires_at || Math.floor(Date.now()/1000)+(result.expires_in || 3600), user:{id:result.user.id}};
      localStorage.setItem(sessionKey, JSON.stringify(value));
      invalidSession = false;
      return value;
    };
    sessionRequest = (navigator.locks ? navigator.locks.request(sessionKey, establish) : establish())
      .finally(() => { sessionRequest = undefined; });
    return sessionRequest;
  }
  async function database(query, options) {
    const body = options?.body;
    const payload = body === undefined || typeof body === 'string' ? body : JSON.stringify(body);
    const session = await identity();
    return request(table + query, {...options, body:payload, token:session.access_token});
  }
  async function submitBugReport(description, diagnostics) {
    const session = await identity();
    await request('/rest/v1/bug_reports', {
      method: 'POST',
      token: session.access_token,
      prefer: 'return=minimal',
      body: {
        user_id: session.user.id,
        bug_description: description,
        bug_data: diagnostics,
        game_version: CIVI_VERSION
      }
    });
  }
  function describe(error) {
    if (invalidSession) return message('This player session has expired.', 'פג תוקף הזיהוי של השחקן.');
    if (error.message === '23505') return changed().message;
    if (error.name === 'TimeoutError') return message('The cloud request timed out. Try again.', 'תם הזמן שהוקצב לבקשה לענן. אפשר לנסות שוב.');
    if (error.status === 413) return message('The cloud rejected the save because it is too large.', 'הענן דחה את השמירה בגלל גודלה.');
    if (error.status || error instanceof TypeError) {
      return message('Cannot reach cloud saves. Try again in a moment.', 'השמירות בענן אינן זמינות כרגע. אפשר לנסות שוב בעוד רגע.');
    }
    return error.message;
  }
  function snapshot() {
    const data = makeSaveData();
    data.version = 25;
    data.gameHistory = gameHistory;
    data.historyEvents = historyEvents;
    return data;
  }
  function compactTileMap(map) {
    function compactTile(tile) {
      if (!tile || typeof tile !== 'object') return tile;
      const compact = Object.create(null);
      // The array position already stores coordinates. The loader restores false and null defaults.
      for (const key of Object.keys(tile)) {
        if (key !== 'col' && key !== 'row' && tile[key] !== false && tile[key] !== null) compact[key] = tile[key];
      }
      return compact;
    }
    return map.map(column => Array.isArray(column) ? column.map(compactTile) : compactTile(column));
  }
  const packedHistoryMaps = new WeakMap();
  function compactHistorySnapshot(snapshot) {
    if (!Array.isArray(snapshot?.map)) return snapshot;
    // The game replaces chronicle snapshots and never modifies their tiles.
    if (!packedHistoryMaps.has(snapshot.map)) packedHistoryMaps.set(snapshot.map, compactTileMap(snapshot.map));
    return {...snapshot, map:packedHistoryMaps.get(snapshot.map)};
  }
  // V87.59. Offload compaction, JSON and gzip. A worker never receives a
  // session, a database credential or a network request. It only builds a body.
  function packRow(row,historyPacked=false) {
    const state={...row.state,map:compactTileMap(row.state.map)};
    if (!historyPacked && Array.isArray(state.gameHistory)) state.gameHistory=state.gameHistory.map(compactHistorySnapshot);
    return {...row,state};
  }
  function record(state,slot) {
    return {slot,name:String(state.saveName || 'EMPIREON').slice(0,200),
      turn_number:state.turnNumber ?? 1,game_version:CIVI_VERSION,schema_version:1,
      revision:crypto.randomUUID(),state};
  }
  function startEncoder() {
    let history=new Map();
    self.onmessage=async event=>{
      try {
        const {row,refs,updates}=event.data;
        if(refs){
          const current=new Map(updates.map(([id,s])=>[id,compactHistorySnapshot(s)]));
          row.state.gameHistory=refs.map(id=>{
            const snapshot=current.get(id) || history.get(id);
            if(!snapshot)throw Error('Missing history snapshot');
            current.set(id,snapshot);
            return snapshot;
          });
          history=current;
        }
        self.postMessage(await encodeLocal(packRow(row,true)));
      } catch {self.postMessage(null);}
    };
  }
  let encoder=null,encoderBusy=false,encoderDisabled=false,serial=0;
  let recentHistory=new WeakMap();
  function createEncoder(){
    const script=['"use strict";','const packedHistoryMaps=new WeakMap();',
      compactTileMap.toString(),compactHistorySnapshot.toString(),packRow.toString(),
      encodeLocal.toString(),startEncoder.toString(),'startEncoder();'].join('\n');
    const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
    try{return new Worker(url);}finally{URL.revokeObjectURL(url);}
  }
  function encodeRecord(row){
    const local=source=>encodeLocal(packRow(source));
    if(encoderDisabled||encoderBusy||typeof Worker!=='function'||typeof structuredClone!=='function'||
       typeof URL.createObjectURL!=='function'||typeof CompressionStream!=='function'||typeof DecompressionStream!=='function')return local(row);
    let stable,packet,next;
    try{
      if(!encoder)encoder=createEncoder();
      // The live map is already copied by makeSaveData. History snapshots
      // are immutable. Clone the remaining mutable values once for recovery
      // even if the player loads another game before the worker replies.
      const {gameHistory:history,map,...live}=row.state;
      stable={...row,state:{...structuredClone(live),map,gameHistory:Array.isArray(history)?history.slice():history}};
      const updates=[];
      next=new WeakMap();
      const refs=Array.isArray(history)?history.map(snapshot=>{
        let id=recentHistory.get(snapshot);
        if(!id){id=++serial;updates.push([id,snapshot]);}
        next.set(snapshot,id);
        return id;
      }):null;
      packet={row:{...stable,state:{...stable.state,gameHistory:refs?undefined:history}},refs,updates};
    }catch{
      encoder?.terminate();encoder=null;encoderDisabled=true;
      return local(row);
    }
    encoderBusy=true;
    return new Promise((resolve,reject)=>{
      const worker=encoder;
      let done=false;
      const timeout=setTimeout(()=>finish(null),30000);
      function finish(body){
        if(done)return;
        done=true;clearTimeout(timeout);
        worker.onmessage=worker.onerror=worker.onmessageerror=null;
        encoderBusy=false;
        if(typeof body==='string'){
          recentHistory=next;resolve(body);return;
        }
        worker.terminate();encoder=null;encoderDisabled=true;
        try{resolve(local(stable));}catch(error){reject(error);}
      }
      worker.onmessage=event=>finish(event.data);
      worker.onerror=event=>{event.preventDefault?.();finish(null);};
      worker.onmessageerror=()=>finish(null);
      try{worker.postMessage(packet);}catch{finish(null);}
    });
  }
  function encodeLocal(row) {
    const {savedAt, saveThumbnail, ...gameState} = row.state;
    // Serialize immediately so the autosave can survive a change of game while it compresses.
    const json = JSON.stringify(gameState);
    if (json.length < 4096 || typeof CompressionStream !== 'function' || typeof DecompressionStream !== 'function') {
      return Promise.resolve(JSON.stringify(row));
    }
    return (async () => {
      try {
        const stream = new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'));
        const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
        if (Math.ceil(bytes.length / 3) * 4 + 40 < json.length) {
          let binary = '';
          for (let offset = 0; offset < bytes.length; offset += 16384) {
            binary += String.fromCharCode(...bytes.subarray(offset, offset + 16384));
          }
          return JSON.stringify({...row, state:{savedAt, saveThumbnail, gzipBase64:btoa(binary)}});
        }
      } catch {
        // A missing or failed compressor still permits ordinary JSON saves.
      }
      return JSON.stringify({...row, state:{...JSON.parse(json), savedAt, saveThumbnail}});
    })();
  }
  async function decodeState(state) {
    if (!Object.hasOwn(state ?? {}, 'gzipBase64')) return state;
    if (typeof DecompressionStream !== 'function') {
      throw Error(message('This browser cannot open compressed saves. Open the game in an updated browser.',
        'הדפדפן אינו תומך בפתיחת שמירות דחוסות. יש לפתוח את המשחק בדפדפן מעודכן.'));
    }
    try {
      const bytes = Uint8Array.from(atob(state.gzipBase64), char => char.charCodeAt(0));
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      const gameState = JSON.parse(await new Response(stream).text());
      return {...gameState, savedAt:state.savedAt, saveThumbnail:state.saveThumbnail};
    } catch {
      throw Error(message('The compressed cloud save could not be read.', 'לא ניתן לקרוא את השמירה הדחוסה בענן.'));
    }
  }
  function validate(state) {
    const width=state?.MAP_WIDTH, height=state?.MAP_HEIGHT;
    if (!Number.isInteger(width) || !Number.isInteger(height) || width<1 || height<1 ||
        !Array.isArray(state.map) || !Array.isArray(state.units) || !Array.isArray(state.cities) ||
        !(state.map.length===width && state.map.every(col=>Array.isArray(col) && col.length===height) ||
          state.map.length===width*height && !Array.isArray(state.map[0]))) {
      throw Error(message('Invalid save file.', 'מבנה השמירה אינו תקין.'));
    }
  }
  async function listSlots() {
    const columns='id,slot,revision,name,turn_number,created_at,saved_at:state->>savedAt,thumbnail:state->>saveThumbnail';
    return database('?select='+columns+'&slot=not.is.null&order=slot.asc');
  }
  async function writeSlot(previous, body) {
    if (!previous) {
      await database('', {method:'POST',body,prefer:'return=minimal',timeout:saveTimeout});
      return;
    }
    const result=await database('?id=eq.'+previous.id+'&revision=eq.'+previous.revision+'&select=id',
      {method:'PATCH',body,prefer:'return=representation',timeout:saveTimeout});
    if (!result?.length) throw changed();
  }
  function retryableSaveError(error) {
    return error.name === 'TimeoutError' || error instanceof TypeError ||
      [408,500,502,503,504].includes(error.status);
  }
  async function saveManual(row, previous, body, setStatus) {
    const verify = async () => {
      const rows = await database('?slot=eq.'+row.slot+'&select=id,revision');
      return rows[0];
    };
    try {
      await writeSlot(previous, body);
    } catch (error) {
      if (!retryableSaveError(error)) throw error;
      setStatus(message('Checking whether the save reached the cloud…', 'בודק אם השמירה הגיעה לענן…'));
      let latest = await verify().catch(() => { throw error; });
      if (latest?.revision === row.revision) return;
      if (latest?.id !== previous?.id || latest?.revision !== previous?.revision) throw changed();
      setStatus(message('Retrying cloud save…', 'מנסה שוב לשמור בענן…'));
      try {
        await writeSlot(previous, body);
      } catch (retryError) {
        // The first attempt can commit after the check and before the retry.
        latest = await verify().catch(() => { throw retryError; });
        if (latest?.revision === row.revision) return;
        if (latest?.id !== previous?.id || latest?.revision !== previous?.revision) throw changed();
        throw retryError;
      }
    }
  }
  async function remove(row) {
    const result=await database('?id=eq.'+row.id+'&revision=eq.'+row.revision+'&select=id',
      {method:'DELETE',prefer:'return=representation'});
    if (!result?.length) throw changed();
  }

  let autoTimer, queued, autoWrite, manualWriting=false, failureReported=false;
  function hasPendingAutosave() {
    return !!(autoWrite || queued);
  }
  function reportAutosaveFailure(error) {
    if (!failureReported) showMsg(message('Autosave failed. ', 'השמירה האוטומטית נכשלה. ')+describe(error));
    failureReported=true;
  }
  function checkpoint() {
    if (!gameStarted || (typeof empireonTutorial !== 'undefined' && empireonTutorial)) return;
    try {
      // Capture the state before gameplay resumes or the main menu replaces it.
      queued=encodeRecord(record(snapshot(),0));
    } catch (error) {
      reportAutosaveFailure(error);
      return;
    }
    return flushAuto();
  }
  function flushAuto() {
    clearTimeout(autoTimer); autoTimer=undefined;
    if (autoWrite || manualWriting || !queued) return autoWrite;
    const payload=queued; queued=undefined;
    autoWrite=payload.then(body=>database('?on_conflict=user_id,slot',{method:'POST',body,
      prefer:'resolution=merge-duplicates,return=minimal',timeout:saveTimeout})).then(()=>{
      failureReported=false;
    }).catch(error=>{
      queued=queued || payload;
      reportAutosaveFailure(error);
    }).finally(()=>{
      autoWrite=undefined;
      if (!manualWriting && queued) autoTimer=setTimeout(flushAuto,failureReported?30000:0);
    });
    return autoWrite;
  }
  // Save an exact new checkpoint for a version handoff and verify its server revision.
  // A resolved ordinary checkpoint alone does not prove success (it can queue a retry).
  async function saveForUpgrade(){
    if(!gameStarted || manualWriting || (typeof empireonTutorial !== 'undefined' && empireonTutorial)) return null;
    try{
      const row=record(snapshot(),0);
      queued=encodeRecord(row);
      if(autoWrite)await autoWrite;
      if(queued)await flushAuto();
      if(manualWriting||hasPendingAutosave()||failureReported)return null;
      const rows=await database('?slot=eq.0&select=id,revision');
      return rows.length===1&&rows[0].revision===row.revision?row.revision:null;
    }catch(error){reportAutosaveFailure(error);return null;}
  }
  async function resumeUpgrade(revision){
    if(typeof revision!=='string'||!/^[-0-9a-f]{36}$/i.test(revision))throw changed();
    const rows=await database('?slot=eq.0&revision=eq.'+revision+'&select=state,schema_version,revision');
    if(rows?.length!==1||rows[0].revision!==revision||rows[0].schema_version!==1)throw changed();
    const state=await decodeState(rows[0].state);validate(state);applySaveData(state);
  }
  // Network recovery retries an existing snapshot, without taking a new one.
  window.addEventListener('online',flushAuto);

  let generation=0;
  function close() {
    generation++;
    document.getElementById('save-load-modal').classList.add('hidden');
  }
  function button(parent, label, action) {
    const b=document.createElement('button');
    b.type='button'; b.className='bg-slate-700 hover:bg-slate-600 text-white px-3 py-2 rounded-lg text-xs font-bold';
    b.textContent=label; b.onclick=action; parent.appendChild(b);
    return b;
  }
  async function menu(mode) {
    if (typeof empireonTutorial !== 'undefined' && empireonTutorial) {
      showMsg(message('Return to the main menu to access your saves.', 'כדי לגשת לשמירות, חזרו לתפריט הראשי.'));
      return;
    }
    const id=++generation;
    const modal=document.getElementById('save-load-modal'), list=document.getElementById('save-slot-list');
    const status=document.getElementById('save-load-subtitle'), saving=mode==='save';
    const current=()=>generation===id;
    modal.classList.remove('hidden'); list.replaceChildren();
    document.getElementById('save-load-title').textContent=saving?message('Save game','שמירת משחק'):message('Load game','טעינת משחק');
    status.textContent=message('Loading cloud saves…','טוען את השמירות מהענן…');
    let busy=false;
    async function act(operation) {
      if (busy || !current()) return;
      busy=true;
      status.textContent=message('Please wait…','רגע אחד…');
      try { await operation(); }
      catch(error) { if(current()) status.textContent=describe(error); }
      finally { busy=false; }
    }
    async function load(row) {
      if (gameStarted && !confirm(message('Replace the open game with this save?', 'להחליף את המשחק הפתוח בשמירה הזאת?'))) {status.textContent=''; return;}
      const rows=await database('?id=eq.'+row.id+'&select=state,schema_version');
      if (!current()) return;
      if (!rows?.length || rows[0].schema_version!==1) throw changed();
      const state = await decodeState(rows[0].state);
      if (!current()) return;
      validate(state);
      applySaveData(state);
      close(); playSound('load'); showMsg(message('Game loaded.', 'המשחק נטען.'));
    }
    function addRow(slot,row,parent=list) {
      const automatic=slot===0;
      const line=document.createElement('div');
      line.className='save-slot-card bg-slate-800 border border-slate-700 rounded-xl p-3 flex items-center gap-3';
      if (automatic) line.className+=' save-slot-automatic';
      if (row?.thumbnail?.startsWith('data:image/')) {
        const img=document.createElement('img'); img.src=row.thumbnail; img.alt=''; img.className='w-20 rounded'; line.appendChild(img);
      }
      const label=document.createElement('div'); label.className='flex-1 min-w-0';
      if (automatic) {
        const heading=document.createElement('h3');
        heading.className='save-slot-automatic-title';
        heading.textContent=message('Autosave','שמירה אוטומטית');
        label.appendChild(heading);
        const name=document.createElement('div');
        name.textContent=row.name;
        label.appendChild(name);
      } else {
        const title=slot===null?message('Previous save','שמירה קודמת'):message('Slot ','תא ')+slot;
        label.textContent=title+(row?' · '+row.name:' · '+message('Empty','פנוי'));
      }
      if (row) {
        const time=document.createElement('small'); time.className='block text-slate-400';
        time.textContent=new Date(row.saved_at||row.created_at).toLocaleString(); label.appendChild(time);
      }
      line.appendChild(label);
      if (saving) {
        button(line,message('Save','שמירה'),()=>act(async()=>{
          if (manualWriting) throw Error(message('Another manual save is still running.', 'שמירה ידנית אחרת עדיין מתבצעת.'));
          const next = record(snapshot(),slot);
          const setStatus = text => { if (current()) status.textContent=text; };
          manualWriting=true;
          try {
            const body = await encodeRecord(next);
            if (autoWrite) {
              setStatus(message('Waiting for the current autosave…', 'ממתין לסיום השמירה האוטומטית…'));
              await autoWrite;
            }
            setStatus(message('Uploading save…', 'מעלה את השמירה לענן…'));
            await saveManual(next,row,body,setStatus);
          } finally {
            manualWriting=false;
            if (hasPendingAutosave()) void flushAuto();
          }
          if(current()) { close(); playSound('save'); showMsg(message('Saved to the cloud.', 'המשחק נשמר בענן.')); }
        }));
        if(row) button(line,'✕',()=>act(async()=>{
          if (!confirm(message('Delete this saved game?', 'למחוק את השמירה הזאת?'))) {status.textContent='';return;}
          await remove(row); if(current()) await menu(mode);
        }));
      } else if(row) {
        const action=automatic?message('Continue','המשך משחק'):message('Load','טעינה');
        button(line,action,()=>act(()=>load(row)));
      }
      parent.appendChild(line);
    }
    async function previousPage(offset) {
      const rows=await database('?slot=is.null&select=id,revision,name,created_at,turn_number&order=created_at.desc,id.desc&limit=26&offset='+offset);
      if(!current()) return;
      for(const row of rows.slice(0,25)) addRow(null,row);
      if(rows.length>25) {
        const more=button(list,message('More saves','עוד שמירות'),()=>act(async()=>{await previousPage(offset+25);more.remove();}));
      }
    }
    try {
      if (!saving && hasPendingAutosave()) {
        status.textContent=message('Finishing autosave…', 'מסיים את השמירה האוטומטית…');
        await flushAuto();
        if (!current()) return;
        // A newer turn may have queued behind the upload that was already in flight.
        if (!failureReported && hasPendingAutosave()) await flushAuto();
        if (!current()) return;
      }
      const rows=await listSlots(); if(!current()) return;
      let manualSlots=list;
      if(!saving) {
        const autosave=rows.find(row=>row.slot===0);
        if(autosave) addRow(0,autosave);
        manualSlots=document.createElement('section');
        manualSlots.className='save-slot-manual-group';
        const heading=document.createElement('h3');
        heading.className='save-slot-manual-title';
        heading.textContent=message('Manual saves','שמירות ידניות');
        manualSlots.appendChild(heading);
        list.appendChild(manualSlots);
      }
      for(let slot=1;slot<SAVE_SLOT_COUNT;slot++) addRow(slot,rows.find(r=>r.slot===slot),manualSlots);
      if(!saving) {
        await previousPage(0); if(!current()) return;
        const old=await legacySlots(); if(!current()) return;
        if(old.length) button(list,message('Import saves from the previous version','ייבוא שמירות מהגרסה הקודמת'),()=>act(async()=>{
          for(const {slot,state} of old) await importLegacy(slot,state);
          if(current()) await menu('load');
        }));
      }
      status.textContent=saving?message('Choose a cloud save slot.', 'בחר תא שמירה בענן.'):
        hasPendingAutosave()?message('The latest autosave is pending. Showing saves confirmed by the server.', 'השמירה האוטומטית האחרונה עדיין ממתינה. מוצגות השמירות שהשרת אישר.'):
        message('Choose a game to load.', 'בחר משחק לטעינה.');
    } catch(error) {
      if(!current()) return;
      status.textContent=describe(error);
      button(list,message('Retry','נסה שוב'),()=>menu(mode));
      if(invalidSession) button(list,message('Start a new anonymous player','יצירת שחקן אנונימי חדש'),()=>{
        if(!confirm(message('Start a separate player? Previous cloud saves stay with the old identity.', 'ליצור שחקן חדש? השמירות הקודמות שייכות לזהות הישנה.'))) return;
        localStorage.removeItem(sessionKey); invalidSession=false; menu(mode);
      });
    }
  }
  async function legacySlots() {
    const result=[];
    let db;
    try {
      if (window.indexedDB && (!indexedDB.databases || (await indexedDB.databases()).some(d=>d.name==='EMPIREON_Mobilization_Save_V8721'))) {
        db=await new Promise((resolve,reject)=>{
          const req=indexedDB.open('EMPIREON_Mobilization_Save_V8721');
          req.onupgradeneeded=()=>req.transaction.abort();
          req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
        });
      }
    } catch {}
    async function read(key) {
      if (!db?.objectStoreNames.contains('saves')) return null;
      return new Promise(resolve=>{
        const req=db.transaction('saves','readonly').objectStore('saves').get(key);
        req.onsuccess=()=>resolve(req.result); req.onerror=()=>resolve(null);
      });
    }
    try {
      for(let slot=0;slot<SAVE_SLOT_COUNT;slot++) {
        let state=await read(slot);
        if(!state) try {state=JSON.parse(localStorage.getItem(SAVE_PREFIX+slot)||(slot===0&&localStorage.getItem(LEGACY_SAVE_KEY))||'null');} catch {}
        if(!state) continue;
        if(slot===0) {
          const archive=await read('auto-history');
          if(archive?.worldSeed===state.worldSeed && archive?.turnNumber===state.turnNumber && archive?.playerCivKey===state.playerCivKey && Array.isArray(archive?.history) && archive.history.length>(state.gameHistory?.length||0)) {
            state.gameHistory=archive.history; state.historyEvents=archive.events||state.historyEvents;
          }
        }
        result.push({slot,state});
      }
    } finally { db?.close(); }
    return result;
  }
  async function importLegacy(slot,state) {
    validate(state);
    const user=(await identity()).user.id;
    const row=record(state,null);
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([user,slot,state])));
    const hex=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
    row.id=[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20,32)].join('-');
    await database('?on_conflict=id',{method:'POST',body:await encodeRecord(row),prefer:'resolution=ignore-duplicates,return=minimal',timeout:saveTimeout});
  }
  window.empireonSaves={menu, close, checkpoint, saveForUpgrade, resumeUpgrade};
  window.empireonReports={submit: submitBugReport};
})();
