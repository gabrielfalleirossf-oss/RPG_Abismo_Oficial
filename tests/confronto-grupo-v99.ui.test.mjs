import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {Window}=await import(process.env.HAPPY_DOM_MODULE||'happy-dom');
const root=new URL('../',import.meta.url),source=fs.readFileSync(new URL('confronto-grupo-v71.js',root),'utf8');
const pause=()=>new Promise(r=>setTimeout(r,5));
async function until(fn){for(let i=0;i<100;i++){if(fn())return;await pause()}throw Error('DOM timeout')}
function backend(){
 const b={c:{id:'grupo1',ativo:true,fase:'votacao',modo:null,pausado:false},ps:[{id:'xj',participante_id:'px',nome:'Xj',tipo:'personagem',equipe:'aliados',vida_atual:15,vida_max:15,defesa:10,voto:null,iniciativa:null},{id:'fuba',participante_id:'pf',nome:'fuba',tipo:'personagem',equipe:'inimigos',vida_atual:15,vida_max:15,defesa:10,voto:null,iniciativa:null,foto_path:'usuario/fuba.webp'}],calls:[],failVote:false,absent:false,failPhoto:false};
 b.rpc=async(role,actor,name,args)=>{
  b.calls.push({role,actor,name,args});await pause();
  if(name==='estado_confronto_grupo_v71')return {data:b.absent?null:structuredClone({confronto:b.c,participantes:b.ps.map(p=>({...p,controlavel:role==='mestre'?p.tipo==='npc':p.id===actor})),mestre:role==='mestre',historico:[{titulo:'Confronto em grupo iniciado'}]}),error:null};
  if(name==='votar_confronto_grupo_v71'){
   if(b.failVote)return {error:{message:'Falha ao registrar voto'}};
   const p=b.ps.find(p=>p.participante_id===args.participante_alvo);assert.equal(p.id,actor);assert.equal(role,'jogador');p.voto=args.escolha;
   if(b.ps.every(x=>x.voto)&&new Set(b.ps.map(x=>x.voto)).size===1){b.c.fase='iniciativa';b.c.modo=p.voto}
  }
  if(name==='desempatar_confronto_grupo_v71'){assert.equal(role,'mestre');b.c.fase='iniciativa';b.c.modo=args.escolha}
  if(name==='rolar_confronto_grupo_v71'){const p=b.ps.find(p=>p.participante_id===args.participante_alvo);assert.equal(p.id,actor);p.iniciativa=15;if(b.ps.every(x=>x.iniciativa!=null)){b.c.fase='acao';b.c.turno_participante_id='px'}}
  return {data:true,error:null};
 };
 return b;
}
async function fixture(b,{role='jogador',actor='xj',photo=true}={}){
 const mestre=role==='mestre',file=mestre?'rpg/mestre/confronto/index.html':'rpg/jogadores/ficha/index.html';
 const html=fs.readFileSync(new URL(file,root),'utf8');
 assert.match(html,/confronto-grupo-v71\.js\?v=99[^>]*data-grupo-v71/,'actual entrypoint must load group controller');
 const w=new Window({url:'https://example.invalid/'+file+(mestre?'?grupo=grupo1':'?id='+actor),settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true,enableJavaScriptEvaluation:true,suppressInsecureJavaScriptEnvironmentWarning:true}}),d=w.document;
 d.write(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*>/gi,''));
 const timers=[],errors=[];w.setInterval=fn=>{timers.push(fn);return timers.length};w.clearInterval=()=>{};w.alert=t=>errors.push(t);w.console.error=(...x)=>errors.push(x.join(' '));
 w.RPG_AUTH={perfil:role,usuario:{id:'user-'+actor},cliente:{
  rpc:(name,args)=>b.rpc(role,actor,name,args),
  storage:{from:()=>({createSignedUrl:async path=>{
   if(b.failPhoto)return {error:{message:'Imagem indisponível'}};
   return {data:{signedUrl:'https://example.invalid/private/'+path+'?signed=1'}};
  }})}
 }};
 w.eval(source);await until(()=>b.absent||d.querySelector('#confronto-grupo-v71'));await pause();
 return {w,d,errors,async poll(){for(const f of timers)f();await pause();await pause()},async close(){await w.happyDOM.close()}};
}
test('V99: both Abismo sheets and master confrontation load group assets directly once',()=>{
 for(const file of ['rpg/jogadores/ficha/index.html','rpg/mestre/ficha/index.html','rpg/mestre/confronto/index.html']){const html=fs.readFileSync(new URL(file,root),'utf8');assert.equal((html.match(/confronto-grupo-v71\.js\?v=99/g)||[]).length,1);assert.ok(html.includes('confronto-grupo-v71.css?v=99'))}
 const fallback=fs.readFileSync(new URL('confronto-reformulado-v61.js',root),'utf8');assert.ok(fallback.includes('confronto-grupo-v71.js?v=99'));assert.ok(fallback.includes("script[data-grupo-v71]"));
});
test('V99: two player sheets vote, advance to initiative and play without reload',async()=>{
 const b=backend(),a=await fixture(b),z=await fixture(b,{actor:'fuba'});try{
  for(const [f,p]of [[a,'px'],[z,'pf']]){assert.equal(f.d.querySelectorAll('[data-voto]').length,2);assert.equal(f.d.querySelector('[data-voto]').dataset.p,p);assert.ok(f.d.querySelector('.ficha-combate>#confronto-grupo-v71'))}
  a.d.querySelector('[data-voto="facilitado"]').click();await until(()=>b.ps[0].voto==='facilitado');
  z.d.querySelector('[data-voto="facilitado"]').click();await until(()=>b.c.fase==='iniciativa');await a.poll();await z.poll();
  for(const f of [a,z])assert.match(f.d.querySelector('#cg-comandos').textContent,/role Iniciativa/);
  // Same button/span structure created by personagem.js, not a synthetic table.
  for(const f of [a,z]){const row=f.d.createElement('button');row.type='button';row.className='pericia';row.innerHTML='<span>Iniciativa</span><span>AGI</span><span>0</span><span>0</span>';f.d.querySelector('#lista-pericias').append(row);row.querySelector('span').click();await pause();await pause()}
  assert.equal(b.c.fase,'acao');await a.poll();assert.match(a.d.querySelector('#cg-comandos').textContent,/escolha qualquer perícia/);assert.deepEqual(a.errors,[]);assert.deepEqual(z.errors,[]);
 }finally{await a.close();await z.close()}
});
test('V99: master sees pending player names, not a fictitious recorded vote',async()=>{const b=backend(),f=await fixture(b,{role:'mestre'});try{assert.match(f.d.querySelector('#cg-comandos').textContent,/Aguardando os votos de: Xj, fuba/);assert.doesNotMatch(f.d.querySelector('#cg-comandos').textContent,/Seu voto foi registrado/);assert.equal(f.d.querySelector('[data-voto]'),null);assert.equal(b.calls.filter(x=>x.name==='votar_confronto_grupo_v71').length,0)}finally{await f.close()}});
test('V99: tied votes keep master tie-break choice',async()=>{const b=backend();b.ps[0].voto='facilitado';b.ps[1].voto='original';const f=await fixture(b,{role:'mestre'});try{f.d.querySelector('[data-desempate="facilitado"]').click();await until(()=>b.c.fase==='iniciativa');assert.equal(b.c.modo,'facilitado')}finally{await f.close()}});
test('V99: voting error stays visible and no unhandled rejection',async()=>{const b=backend();b.failVote=true;const f=await fixture(b);try{f.d.querySelector('[data-voto]').click();await until(()=>f.d.querySelector('.cg-erro-v99'));assert.match(f.d.querySelector('.cg-erro-v99').textContent,/Falha ao registrar/);assert.equal(b.ps[0].voto,null);assert.equal(b.c.fase,'votacao')}finally{await f.close()}});
test('V99: private portraits use signed URLs and missing photos have a fallback',async()=>{const b=backend(),f=await fixture(b);try{await until(()=>f.d.querySelector('.cg-foto img'));assert.match(f.d.querySelector('.cg-foto img').src,/signed=1/);f.d.querySelector('.cg-foto img').dispatchEvent(new f.w.Event('error'));assert.equal(f.d.querySelector('[data-foto]').textContent,'?')}finally{await f.close()}});
test('V99: next group is discovered by actor without reloading the sheet',async()=>{const b=backend(),f=await fixture(b);try{b.c.ativo=false;await f.poll();assert.equal(f.d.querySelector('#confronto-grupo-v71'),null);b.c={...b.c,id:'grupo2',ativo:true};await f.poll();assert.ok(f.d.querySelector('#confronto-grupo-v71'));const reads=b.calls.filter(x=>x.name==='estado_confronto_grupo_v71');assert.ok(reads.every(x=>x.args.confronto_alvo===null));assert.ok(reads.every(x=>x.args.ator_id==='xj'))}finally{await f.close()}});
test('V99: no active group leaves ordinary dice/skills untouched',async()=>{const b=backend();b.absent=true;const f=await fixture(b);try{assert.equal(f.d.querySelector('#confronto-grupo-v71'),null);assert.equal(f.d.querySelector('.cg-bloqueada'),null);assert.equal(f.d.body.classList.contains('cg-pausado'),false)}finally{await f.close()}});
test('V99: duplicate injection does not duplicate controllers or polling',async()=>{const b=backend(),f=await fixture(b);try{const before=b.calls.length;f.w.eval(source);await pause();assert.equal(b.calls.length,before);await f.poll();assert.equal(b.calls.length,before+1);assert.equal(f.d.querySelectorAll('#confronto-grupo-v71').length,1)}finally{await f.close()}});
