import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const {Window} = await import(process.env.HAPPY_DOM_MODULE || 'happy-dom');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clone = x => JSON.parse(JSON.stringify(x));
const pause = () => new Promise(r => setTimeout(r,5));
async function until(fn) { for(let i=0;i<300;i++){if(fn())return;await pause()}throw Error('Timeout waiting for master UI'); }
function msg(id,extra={}) { return {id:String(id),rpg:'abismo',campanha:'Testes',remetente_usuario_id:'player-a',remetente_nome:'Jogador A',destinatario_tipo:'jogador',destinatario_usuario_id:'player-b',destinatario_nome:'Jogador B',texto:'Recado '+id,lida:false,criado_em:new Date(Date.UTC(2026,11,8,12,0,Number(id)||0)).toISOString(),...extra}; }
async function fixture({rows=[],saved=null,campanha='Testes',uid='master',rpg='abismo',panelFirst=false,slowInitial=false,storageFails=false}={}) {
 const w = new Window({url:`https://test.example/rpg/mestre/personagens/index.html?campanha=${encodeURIComponent(campanha)}`,settings:{enableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,disableCSSFileLoading:true,enableImageFileLoading:false,suppressInsecureJavaScriptEnvironmentWarning:true}});
 const d=w.document,channels=[],updates=[],inserts=[],errors=[];
 let db=clone(rows),failure=null,releaseInitial,reads=0,failedInsert=false,hidden=false,reloads=0;
 Object.defineProperty(d,'hidden',{configurable:true,get:()=>hidden});
 const storageKey='abismo:mensagens-v95:'+encodeURIComponent(uid)+':'+encodeURIComponent(campanha);
 if(saved!==null)w.localStorage.setItem(storageKey,JSON.stringify({versao:95,ids:saved}));
 if(storageFails){w.localStorage.getItem=()=>{throw Error('Storage indisponível')};w.localStorage.setItem=()=>{throw Error('Storage indisponível')};}
 const players=Array.from({length:8},(_,i)=>({id:'p'+i,rpg,campanha,nome:'Personagem '+i,nivel:i,vida_atual:15,vida_max:15,energia_atual:20,energia_max:20,sanidade_atual:100,sanidade_max:100}));
 function query(table) {
  const q={},filters=[]; let change=null,insert=null;
  q.select=()=>q;q.order=q.limit=q.range=()=>q;
  q.eq=(key,value)=>{filters.push([key,value]);return q};q.in=(key,value)=>{filters.push([key,value]);return q};
  q.update=value=>{change=value;return q};q.insert=value=>{insert=value;return q};
  const match=row=>filters.every(([k,v])=>Array.isArray(v)?v.includes(row[k]):row[k]===v);
  q.then=async(resolve,reject)=>{
   try {
    if(table!=='mensagens_campanha')return resolve({data:table==='personagens'?clone(players):[],error:null});
    if(change){updates.push({filters:clone(filters),change:clone(change)});if(failure==='update'){failure=null;return resolve({data:null,error:{message:'Falha ao confirmar leitura'}})}db.forEach(row=>{if(match(row))Object.assign(row,change)});return resolve({data:null,error:null});}
    if(insert){inserts.push(clone(insert));if(failedInsert){failedInsert=false;return resolve({data:null,error:{message:'Falha ao enviar'}})}db.push(msg('sent'+inserts.length,{...clone(insert),criado_em:new Date().toISOString()}));return resolve({data:null,error:null});}
    reads++;const data=clone(db.filter(match));
    if(slowInitial&&reads===1)await new Promise(r=>{releaseInitial=r});
    if(failure==='read'){failure=null;return resolve({data:null,error:{message:'Falha ao buscar'}})}
    return resolve({data,error:null});
   }catch(e){if(reject)reject(e);else throw e;}
  };return q;
 }
 const cliente={from:query,storage:{from:()=>({createSignedUrl:async()=>({data:{signedUrl:'https://test.example/photo.webp'}})})},rpc:async name=>({data:name==='listar_destinatarios_mensagem'?[{usuario_id:uid,nome:'Mestre'},{usuario_id:'player-a',nome:'Jogador A'},{usuario_id:'player-b',nome:'Jogador B'}]:name==='nome_jogador_da_ficha'?'Jogador de teste':null,error:null}),channel:name=>{const c={name,listeners:[],on(event,filter,cb){c.listeners.push({filter,cb});return c},subscribe(cb){c.status=cb;return c}};channels.push(c);return c},removeChannel:async c=>{c.removed=true}};
 w.RPG_AUTH={perfil:'mestre',usuario:{id:uid,email:'master@example.invalid',user_metadata:{nome_exibicao:'Mestre'}},cliente};
 w.location.reload=()=>{reloads++};w.alert=()=>{};w.confirm=()=>true;
 w.addEventListener('error',e=>{errors.push(e.error?.stack||e.message);e.preventDefault()});
 let html=fs.readFileSync(path.join(ROOT,'rpg/mestre/personagens/index.html'),'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*>/gi,'');
 if(rpg!=='abismo')html=html.replace('data-rpg="abismo"',`data-rpg="${rpg}"`);
 d.write(html);d.querySelector('.pagina-mestre').hidden=false;
 const evaluate=file=>{Object.defineProperty(d,'currentScript',{configurable:true,value:{src:`https://test.example/${file}`}});w.eval(fs.readFileSync(path.join(ROOT,file),'utf8'));};
 const append=d.head.appendChild.bind(d.head);
 d.head.appendChild=node=>{
  if(node.tagName==='SCRIPT')queueMicrotask(()=>{try{const file=new URL(node.src).pathname.slice(1);if(file==='acoes-mestre-v8.js')w.iniciarAcoesMestreV8=async()=>{};else evaluate(file);node.dispatchEvent(new w.Event('load'))}catch(e){errors.push(e.stack);node.dispatchEvent(new w.Event('error'))}});
  else append(node);return node;
 };
 const panel=async()=>{evaluate('mestre-painel-v7.js');await w.iniciarPainelMestreV7();};
 if(panelFirst)await panel();
 evaluate('interface-global-v61.js');
 d.dispatchEvent(new w.Event('DOMContentLoaded'));
 await until(()=>rpg==='abismo'?w.RPG_MENSAGENS_MESTRE_V95:channels.some(c=>c.name.startsWith('mensagens-v61')));
 if(!panelFirst)await panel();
 if(!slowInitial)await until(()=>rpg==='abismo'?d.querySelector('.central-mensagens-v95')&&reads>0:d.querySelector('.central-mensagens-v61'));
 await pause();
 async function emit(row,type='INSERT',{persist=true}={}){
  if(persist){const i=db.findIndex(m=>m.id===row.id);if(i===-1)db.push(clone(row));else db[i]={...db[i],...clone(row)};}
  for(const c of channels)for(const l of c.listeners)if(l.filter.table==='mensagens_campanha')await l.cb({eventType:type,new:clone(row)});
  await pause();
 }
 const open=async tab=>{await w.RPG_PAINEL_MESTRE.abrir(tab);await pause();};
 return {w,d,channels,errors,updates,inserts,storageKey,emit,open,get db(){return db},get reads(){return reads},get reloads(){return reloads},get badge(){return d.querySelector('.badge-mensagens-v95')},fail:value=>{failure=value},failInsert:()=>{failedInsert=true},setHidden:value=>{hidden=value;d.dispatchEvent(new w.Event('visibilitychange'))},release:()=>releaseInitial?.(),async close(){await w.happyDOM.close()}};
}

for(const panelFirst of [false,true])test(`V95: tab mounts independently of startup order (${panelFirst})`,async()=>{
 const f=await fixture({panelFirst});try{
  assert.deepEqual([...f.d.querySelectorAll('.painel-mestre-abas button')].map(b=>b.dataset.painel),['jogadores','escudo','npcs','mensagens','sessoes']);
  assert.equal(f.d.querySelectorAll('.central-mensagens-v61').length,1);
  assert.equal(f.d.querySelector('.escudo-campanha .central-mensagens-v61'),null);
  assert.equal(f.d.querySelector('.escudo-campanha').classList.contains('com-mensagens-v61'),false);
  assert.ok(f.d.querySelector('#mensagens-compor-v95 .compor-v61'));
  assert.equal(f.d.querySelector('#painel-mensagens-v95').hidden,true);
  await f.w.iniciarPainelMestreV7();assert.equal(f.d.querySelectorAll('.painel-mestre-abas').length,1);
  await f.open('escudo');assert.equal(f.d.querySelectorAll('#resumos-campanha .resumo-jogador').length,8);
  await f.open('mensagens');assert.equal(f.d.querySelector('.escudo-campanha').hidden,true);assert.equal(f.d.querySelector('#grade-mestre').hidden,true);assert.equal(f.d.querySelector('.painel-npcs').hidden,true);
  assert.equal(f.d.querySelector('#painel-mensagens-v95').hidden,false);assert.equal(f.d.querySelector('.mestre-cabecalho h1').textContent,'Mensagens da campanha');
  await f.open('sessoes');assert.equal(f.d.querySelector('#painel-sessoes-v120').hidden,false);assert.equal(f.d.querySelector('#painel-mensagens-v95').hidden,true);assert.equal(f.d.querySelector('.mestre-cabecalho h1').textContent,'Sessões');assert.ok(f.d.querySelector('#painel-sessoes-v120 [data-nova]'));
  await f.open('mensagens');assert.equal(f.d.querySelector('#painel-sessoes-v120').hidden,true);
  assert.deepEqual(f.errors,[]);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('V95: initial historical baseline preserves unread direct messages',async()=>{
 const f=await fixture({rows:[msg('1'),msg('2',{destinatario_tipo:'mestre',destinatario_usuario_id:null}),msg('3',{destinatario_tipo:'mestre',lida:true}),msg('4',{remetente_usuario_id:'master'})]});try{
  assert.equal(f.badge.textContent,'1');assert.equal(f.updates.length,0);
  await f.open('mensagens');await until(()=>f.updates.length===1);
  assert.equal(f.badge.hidden,true);assert.equal(f.badge.textContent,'');
  assert.equal(f.db.find(m=>m.id==='1').lida,false);assert.equal(f.db.find(m=>m.id==='2').lida,true);
  assert.deepEqual(f.updates[0].filters.find(([k])=>k==='id'),['id',['2']]);
  assert.ok(f.updates[0].filters.some(([k,v])=>k==='destinatario_tipo'&&v==='mestre'));
 }finally{await f.close()}
});
test('V95: realtime badge counts others, deduplicates events and isolates campaigns/RPGs',async()=>{
 const f=await fixture();try{
  await f.emit(msg('1'));await f.emit(msg('1'));await f.emit(msg('2',{destinatario_tipo:'mestre'}));
  await f.emit(msg('3',{remetente_usuario_id:'master'}));await f.emit(msg('4',{campanha:'Outra'}));await f.emit(msg('5',{rpg:'marvel'}));
  assert.equal(f.badge.textContent,'2');assert.equal(f.d.querySelector('.badge-v61').textContent,'2');
  assert.match(f.d.querySelector('[data-painel="mensagens"]').getAttribute('aria-label'),/2 não lidas/);
  await f.open('mensagens');assert.equal(f.badge.hidden,true);assert.equal(f.d.querySelectorAll('.mensagem-v61').length,3);
  assert.equal(f.db.find(m=>m.id==='1').lida,false);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('V95: only the visible filter acknowledges messages; realtime updates do not mark other recipients read',async()=>{
 const f=await fixture();try{
  await f.open('mensagens');f.d.querySelector('[data-f="mestre"]').click();
  await f.emit(msg('1'));assert.equal(f.badge.textContent,'1');assert.equal(f.d.querySelectorAll('.mensagem-v61').length,0);
  await f.emit(msg('2',{destinatario_tipo:'mestre'}));assert.equal(f.badge.textContent,'1');
  f.d.querySelector('[data-f="jogadores"]').click();await pause();assert.equal(f.badge.hidden,true);
  assert.equal(f.db.find(m=>m.id==='1').lida,false);assert.equal(f.updates.length,1);
  await f.emit(msg('3'));assert.equal(f.badge.hidden,true);
 }finally{await f.close()}
});
test('V95: hidden documents and library overlays do not silently clear the badge',async()=>{
 const f=await fixture();try{
  await f.open('mensagens');f.setHidden(true);await f.emit(msg('1'));assert.equal(f.badge.textContent,'1');
  f.setHidden(false);await until(()=>f.badge.hidden);
  f.d.querySelector('.livro-atalho-v61').click();await f.emit(msg('2'));assert.equal(f.badge.textContent,'1');
  assert.ok(f.d.querySelector('#gaveta-biblioteca-v61.aberta'));
  f.d.querySelector('.mensagem-atalho-v61').click();await until(()=>f.badge.hidden);
  assert.equal(f.d.querySelector('.gaveta-v61.aberta'),null);assert.equal(f.d.querySelector('#painel-mensagens-v95').hidden,false);
 }finally{await f.close()}
});
test('V95: tab changes preserve draft, recipient and DOM form identity',async()=>{
 const f=await fixture();try{
  await f.open('mensagens');const form=f.d.querySelector('.compor-v61');
  form.elements.texto.value='Rascunho importante';form.elements.destinatario.value='jogador:player-b';
  await f.open('escudo');await f.open('npcs');f.d.querySelector('.mensagem-atalho-v61').click();await pause();
  assert.equal(f.d.querySelector('.compor-v61'),form);assert.equal(form.elements.texto.value,'Rascunho importante');assert.equal(form.elements.destinatario.value,'jogador:player-b');assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('V95: form sends existing schema, avoids double submit, preserves draft on failure',async()=>{
 const f=await fixture();try{
  await f.open('mensagens');const form=f.d.querySelector('.compor-v61');form.elements.texto.value='Olá jogadores';
  form.dispatchEvent(new f.w.Event('submit',{cancelable:true}));form.dispatchEvent(new f.w.Event('submit',{cancelable:true}));
  await until(()=>form.querySelector('output').textContent.includes('sucesso'));
  assert.equal(f.inserts.length,1);assert.equal(f.inserts[0].destinatario_tipo,'jogador');assert.equal(f.inserts[0].rpg,'abismo');assert.equal(f.inserts[0].campanha,'Testes');assert.equal(f.badge.hidden,true);
  form.elements.texto.value='Não perder';f.failInsert();form.dispatchEvent(new f.w.Event('submit',{cancelable:true}));
  await until(()=>form.querySelector('output').textContent.includes('Não foi possível enviar'));
  assert.equal(form.elements.texto.value,'Não perder');assert.equal(form.querySelector('button').disabled,false);
 }finally{await f.close()}
});
test('V95: personal receipts persist per campaign and authenticated master',async()=>{
 const f=await fixture({saved:['1'],rows:[msg('1'),msg('2')]});try{
  assert.equal(f.badge.textContent,'1');await f.open('mensagens');
  const saved=JSON.parse(f.w.localStorage.getItem(f.storageKey));assert.ok(saved.ids.includes('2'));
  assert.notEqual(f.storageKey,'abismo:mensagens-v95:another:Testes');
 }finally{await f.close()}
 const g=await fixture({campanha:'Outra',uid:'outro',saved:[],rows:[msg('1',{campanha:'Outra'})]});try{assert.equal(g.badge.textContent,'1');assert.equal(g.storageKey,'abismo:mensagens-v95:outro:Outra')}finally{await g.close()}
});
test('V95: cross-tab receipts sync and storage denial does not block chat',async()=>{
 const f=await fixture();try{
  await f.emit(msg('1'));assert.equal(f.badge.textContent,'1');
  f.w.localStorage.setItem(f.storageKey,JSON.stringify({versao:95,ids:['1']}));
  f.w.dispatchEvent(new f.w.StorageEvent('storage',{key:f.storageKey}));assert.equal(f.badge.hidden,true);
 }finally{await f.close()}
 const g=await fixture({storageFails:true});try{await g.emit(msg('1'));assert.equal(g.badge.textContent,'1');await g.open('mensagens');assert.equal(g.badge.hidden,true);assert.deepEqual(g.errors,[])}finally{await g.close()}
});
test('V95: >99 unread display caps visually without losing accessible count',async()=>{
 const f=await fixture({saved:[],rows:Array.from({length:110},(_,i)=>msg(String(i)))});try{
  assert.equal(f.badge.textContent,'99+');assert.match(f.d.querySelector('[data-painel="mensagens"]').getAttribute('aria-label'),/110/);
 }finally{await f.close()}
});
test('V95: read RPC failure is shown honestly and retries without touching player-to-player rows',async()=>{
 const f=await fixture({rows:[msg('1',{destinatario_tipo:'mestre'}),msg('2')]});try{
  f.fail('update');await f.open('mensagens');await until(()=>f.d.querySelector('#mensagens-status-v95').textContent.includes('sincronizar'));
  assert.equal(f.db.find(m=>m.id==='1').lida,false);assert.equal(f.db.find(m=>m.id==='2').lida,false);
  await f.w.RPG_MENSAGENS_MESTRE_V95.atualizar();assert.equal(f.db.find(m=>m.id==='1').lida,true);assert.equal(f.db.find(m=>m.id==='2').lida,false);
 }finally{await f.close()}
});
test('V95: failed load retains known feed and exposes retry',async()=>{
 const f=await fixture({rows:[msg('1')]});try{
  f.fail('read');await f.w.RPG_MENSAGENS_MESTRE_V95.atualizar();assert.match(f.d.querySelector('#mensagens-status-v95').textContent,/Não foi possível atualizar/);
  assert.equal(f.d.querySelectorAll('.mensagem-v61').length,1);await f.w.RPG_MENSAGENS_MESTRE_V95.atualizar();assert.equal(f.d.querySelector('#mensagens-status-v95').textContent,'');
 }finally{await f.close()}
});
test('V95: realtime INSERT during initial fetch survives stale snapshot and is not baselined',async()=>{
 const f=await fixture({slowInitial:true,rows:[msg('1')]});try{
  await until(()=>f.reads===1);await f.emit(msg('2'));f.release();
  await until(()=>f.d.querySelectorAll('.mensagem-v61').length===2);assert.equal(f.badge.textContent,'1');
  await f.w.RPG_MENSAGENS_MESTRE_V95.atualizar();assert.equal(f.d.querySelectorAll('.mensagem-v61').length,2);assert.equal(f.badge.textContent,'1');
 }finally{await f.close()}
});
test('V95: UPDATE acknowledgements clear direct badge; HTML from users stays text',async()=>{
 const row=msg('1',{destinatario_tipo:'mestre',texto:'<img src=x onerror=alert(1)>',remetente_nome:'<b>Não executar</b>'});
 const f=await fixture({rows:[row]});try{
  assert.equal(f.badge.textContent,'1');assert.equal(f.d.querySelector('.mensagem-v61 img'),null);assert.match(f.d.querySelector('.mensagem-v61 p').textContent,/<img/);
  await f.emit({...row,lida:true},'UPDATE');assert.equal(f.badge.hidden,true);
  await f.emit(msg('inexistente'),'UPDATE');assert.equal(f.d.querySelectorAll('.mensagem-v61').length,1);
 }finally{await f.close()}
});
test('V95: cleanup and BFCache restore keep one active messages subscription',async()=>{
 const f=await fixture();try{
  // Happy DOM does not implement PageTransitionEvent.persisted yet.
  const hide=new f.w.Event('pagehide'),show=new f.w.Event('pageshow');Object.defineProperty(hide,'persisted',{value:true});Object.defineProperty(show,'persisted',{value:true});
  f.w.dispatchEvent(hide);await pause();assert.ok(f.channels.filter(c=>c.name.startsWith('mensagens-mestre-v95')).every(c=>c.removed));
  f.w.dispatchEvent(show);await pause();assert.equal(f.channels.filter(c=>c.name.startsWith('mensagens-mestre-v95')&&!c.removed).length,1);
 }finally{await f.close()}
});
test('V95: Marvel preserves original sidebar and three tabs',async()=>{
 const f=await fixture({rpg:'marvel'});try{
  assert.equal(f.d.querySelector('[data-painel="mensagens"]'),null);assert.ok(f.d.querySelector('.escudo-campanha .central-mensagens-v61'));assert.equal(f.w.RPG_MENSAGENS_MESTRE_V95,undefined);assert.deepEqual(f.errors,[]);
 }finally{await f.close()}
});
test('V95: desktop four-column and responsive rules scoped to mini player sheets',()=>{
 const css=fs.readFileSync(path.join(ROOT,'mestre-painel-v7.css'),'utf8');
 assert.match(css,/body\[data-rpg="abismo"\]\[data-master-page="lista"\] #resumos-campanha\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
 for(const width of [1199,900,560])assert.ok(css.includes(`@media(max-width:${width}px)`));
 assert.match(css,/#resumos-campanha\{grid-template-columns:repeat\(3/);assert.match(css,/#resumos-campanha\{grid-template-columns:repeat\(2/);assert.match(css,/#resumos-campanha\{grid-template-columns:minmax\(0,1fr\)/);
 assert.ok(!css.includes('#grade-npcs{grid-template-columns:repeat(4'));
 const html=fs.readFileSync(path.join(ROOT,'rpg/mestre/personagens/index.html'),'utf8');assert.ok(html.includes('mestre.js?v=120'));assert.ok(html.includes('interface-global-v61.js?v=120'));
 assert.match(fs.readFileSync(path.join(ROOT,'mestre.js'),'utf8'),/mestre-painel-v7.js\?v=120/);
});
