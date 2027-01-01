export const categories = {
  pharma: ['Qualitätssicherung','Chargendokumentation','Compliance','Laboranalysen','Rückverfolgbarkeit'],
  recreation: ['Produktentwicklung','Branding','Marktanalyse','Portfolio','Verpackungsdesign']
}
export const statuses = {open:'Offen',review:'In Prüfung',documented:'Dokumentiert'}
export function normalizeRecord(raw) {
  if (!raw || typeof raw !== 'object' || !Object.hasOwn(categories,raw.scope) || !categories[raw.scope].includes(raw.type) || !Object.hasOwn(statuses,raw.status)) throw Error('Ungültiger Eintrag.')
  const string=(value,max)=>typeof value==='string'?value.trim().slice(0,max):''
  const id=string(raw.id,100),name=string(raw.name,120),due=string(raw.due,10)
  if(!id||!name|| (due && (!/^\d{4}-\d{2}-\d{2}$/.test(due)||!Number.isFinite(Date.parse(due))||new Date(due).toISOString().slice(0,10)!==due))) throw Error('Titel, ID oder Termin ungültig.')
  return {id,scope:raw.scope,type:raw.type,name,status:raw.status,due,reference:string(raw.reference,120),notes:string(raw.notes,1500)}
}
export function normalizeWorkspace(raw){
  if(!raw||raw.schemaVersion!==1||!Array.isArray(raw.records)||raw.records.length>1000)throw Error('Ungültige Workspace-Datei.')
  const records=raw.records.map(normalizeRecord)
  if(new Set(records.map(r=>r.id)).size!==records.length)throw Error('Doppelte Eintrags-ID.')
  return records
}
export function mergeWorkspace(existing,incoming){
  const result=new Map(existing.map(r=>[r.id,r]))
  for(const record of incoming){const previous=result.get(record.id);if(previous && JSON.stringify(previous)!==JSON.stringify(record))throw Error('Konflikt bei einer vorhandenen ID. Import abgebrochen.');result.set(record.id,record)}
  return normalizeWorkspace({schemaVersion:1,records:[...result.values()]})
}
if(typeof document!=='undefined'){
  const $=id=>document.getElementById(id)
  let scope='pharma',editing=null,records=[]
  const storageKey='edibles-management:workspace:v1'
  const transfer=$('transfer')
  try{const saved=localStorage.getItem(storageKey);if(saved)records=normalizeWorkspace(JSON.parse(saved))}catch{transfer.textContent='Lokale Daten nicht lesbar; nichts wurde überschrieben.'}
  let storageBlocked=false
  try {const saved=localStorage.getItem(storageKey);if(saved)normalizeWorkspace(JSON.parse(saved))}catch{storageBlocked=true}
  function persist(next){records=next;if(storageBlocked){transfer.textContent='Speicherung gesperrt: vorhandene lokale Daten konnten nicht gelesen werden. Export nutzen.';return}try{localStorage.setItem(storageKey,JSON.stringify({schemaVersion:1,records}))}catch{transfer.textContent='Speicherung nicht möglich. Bitte exportieren.'}}
  function option(value,text=value){const el=document.createElement('option');el.value=value;el.textContent=text;return el}
  function reset(){editing=null;$('form').reset();$('editor-title').textContent='Neuer Eintrag';$('feedback').textContent=''}
  function setScope(next){
    scope=next;reset();$('title').textContent=scope==='pharma'?'Pharmazeutisch':'Produkt & Markt';
    $('subtitle').textContent=scope==='pharma'?'QM-Planung, Dokumentation und Nachweise':'Entwicklung, Marktbeobachtung und Designplanung';
    document.querySelectorAll('[data-scope]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.scope===scope)))
    $('type').replaceChildren(...categories[scope].map(x=>option(x)))
    $('filter').replaceChildren(option('','Alle Kategorien'),...categories[scope].map(x=>option(x)))
    $('search').value='';render()
  }
  function render(){
    const active=records.filter(r=>r.scope===scope)
    for(const s of Object.keys(statuses))$(s==='documented'?'done':s).textContent=active.filter(r=>r.status===s).length
    const filter=$('filter').value,query=$('search').value.trim().toLocaleLowerCase('de')
    const visible=active.filter(r=>(!filter||r.type===filter)&&[r.name,r.reference,r.notes].join(' ').toLocaleLowerCase('de').includes(query))
    const list=$('list');list.replaceChildren()
    if(!visible.length){const p=document.createElement('p');p.className='empty';p.textContent='Keine passenden Einträge. Lege rechts einen Planungsdatensatz an.';list.append(p)}
    visible.forEach(r=>{
      const row=document.createElement('article');row.className='record';const text=document.createElement('div')
      const title=document.createElement('strong');title.textContent=r.name
      const meta=document.createElement('small');meta.textContent=[r.type,statuses[r.status],r.due,r.reference].filter(Boolean).join(' · ')
      const notes=document.createElement('small');notes.textContent=r.notes
      text.append(title,meta,notes);const button=document.createElement('button');button.type='button';button.textContent='Bearbeiten';
      button.onclick=()=>{editing=r.id;$('editor-title').textContent='Eintrag bearbeiten';for(const key of ['type','name','reference','status','due','notes'])$(key).value=r[key];$('name').focus()};row.append(text,button);list.append(row)
    })
  }
  document.querySelectorAll('[data-scope]').forEach(button=>button.onclick=()=>setScope(button.dataset.scope))
  $('filter').onchange=render;$('search').oninput=render;$('cancel').onclick=reset
  $('form').onsubmit=event=>{event.preventDefault();try{const raw={id:editing||crypto.randomUUID(),scope};for(const key of ['type','name','reference','status','due','notes'])raw[key]=$(key).value;const record=normalizeRecord(raw);const next=editing?records.map(r=>r.id===editing?record:r):[record,...records];persist(normalizeWorkspace({schemaVersion:1,records:next}));render();reset();$('feedback').textContent='Eintrag übernommen.'}catch(error){$('feedback').textContent=error.message}}
  $('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify({schemaVersion:1,records},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='edibles-workspace.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
  $('import').onclick=()=>$('file').click()
  $('file').onchange=async()=>{const file=$('file').files[0];if(!file)return;try{if(file.size>2e6)throw Error('Datei zu groß.');const incoming=normalizeWorkspace(JSON.parse(await file.text()));persist(mergeWorkspace(records,incoming));reset();render();if(!storageBlocked)transfer.textContent='Import übernommen, vorhandene Einträge erhalten.'}catch(error){transfer.textContent=error.message}finally{$('file').value=''}}
  setScope(scope)
}
