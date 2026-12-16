import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {Window}=await import(process.env.HAPPY_DOM_MODULE||'happy-dom');
const root=new URL('../',import.meta.url),source=fs.readFileSync(new URL('confronto-grupo-v71.js',root),'utf8');
const pause=()=>new Promise(r=>setTimeout(r,5));
async function until(fn){for(let i=0;i<150;i++){if(fn())return;await pause()}throw Error('DOM timeout')}
function backend(){
 const b={c:{id:'grupo1',ativo:true,fase:'votacao',modo:null,pausado:false},ps:[{id:'xj',participante_id:'px',nome:'Xj',tipo:'personagem',equipe:'aliados',vida_atual:15,vida_max:15,defesa:10,voto:null,iniciativa:null},{id:'fuba',participante_id:'pf',nome:'fuba',tipo:'personagem',equipe:'inimigos',vida_atual:15,vida_max:15,defesa:10,voto:null,iniciativa:null,foto_path:'usuario/fuba.webp'}],calls:[],failVote:false,absent:false,failPhoto:false,masterControlsCharacter:false};
 b.rpc=async(role,actor,name,args)=>{
  b.calls.push({role,actor,name,args});await pause();
  if(name==='estado_confronto_grupo_v71')return {data:b.absent?null:structuredClone({confronto:b.c,participantes:b.ps.map(p=>({...p,controlavel:role==='mestre'?(p.tipo==='npc'||b.masterControlsCharacter&&p.id===actor):p.id===actor})),mestre:role==='mestre',historico:[{titulo:'Confronto em grupo iniciado'}]}),error:null};
  if(name==='votar_confronto_grupo_v71'){
   if(b.failVote)return {error:{message:'Falha ao registrar voto'}};
   const p=b.ps.find(p=>p.participante_id===args.participante_alvo);assert.equal(p.id,actor);assert.ok(role==='jogador'||b.masterControlsCharacter);p.voto=args.escolha;
   if(b.ps.every(x=>x.voto)&&new Set(b.ps.map(x=>x.voto)).size===1){b.c.fase='iniciativa';b.c.modo=p.voto}
  }
  if(name==='desempatar_confronto_grupo_v71'){assert.equal(role,'mestre');b.c.fase='iniciativa';b.c.modo=args.escolha}
  if(name==='rolar_confronto_grupo_v71'){const p=b.ps.find(p=>p.participante_id===args.participante_alvo);assert.equal(p.id,actor);p.iniciativa=15;if(b.ps.every(x=>x.iniciativa!=null)){b.c.fase='acao';b.c.turno_participante_id='px'}}
  return {data:true,error:null};
 };
 return b;
}
async function fixture(b,{role='jogador',actor='xj',asSheet=false,completeIntro=true,seen=false}={}){
 const mestre=role==='mestre'&&!asSheet,file=mestre?'rpg/mestre/confronto/index.html':'rpg/jogadores/ficha/index.html';
 const html=fs.readFileSync(new URL(file,root),'utf8');
 assert.match(html,/confronto-grupo-v71\.js\?v=107[^>]*data-grupo-v71/);
 const w=new Window({url:'https://example.invalid/'+file+(mestre?'?grupo=grupo1':'?id='+actor),settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true,enableJavaScriptEvaluation:true,suppressInsecureJavaScriptEnvironmentWarning:true}}),d=w.document;
 d.write(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*>/gi,''));
 const timers=[],timeouts=new Map(),errors=[];let timeoutId=100,reloads=0;
 const nativeTimeout=w.setTimeout.bind(w),nativeClear=w.clearTimeout.bind(w);
 w.setTimeout=(fn,delay,...args)=>{if([150,350,1900,2350].includes(delay)){const id=timeoutId++;timeouts.set(id,{fn,delay});return id}return nativeTimeout(fn,delay,...args)};
 w.clearTimeout=id=>timeouts.delete(id)||nativeClear(id);
 w.setInterval=fn=>{timers.push(fn);return timers.length};w.clearInterval=()=>{};
 w.location.reload=()=>{reloads++};w.alert=t=>errors.push(t);w.console.error=(...x)=>errors.push(x.join(' '));
 w.RPG_AUTH={perfil:role,usuario:{id:'user-'+actor},cliente:{
  rpc:(name,args)=>b.rpc(role,actor,name,args),
  storage:{from:()=>({createSignedUrl:async path=>{
   if(b.failPhoto)return {error:{message:'Imagem indisponível'}};
   return {data:{signedUrl:'https://example.invalid/private/'+path+'?signed=1'}};
  }})}
 }};
 if(seen)w.sessionStorage.setItem('abismo-grupo-entrada-v100-'+b.c.id+'-'+actor,'1');
 async function finishIntro(){for(const [id,t]of [...timeouts].sort((a,z)=>a[1].delay-z[1].delay)){if(timeouts.has(id)){timeouts.delete(id);t.fn()}}await pause()}
 w.eval(source);await until(()=>b.absent||d.querySelector('#confronto-grupo-v71,.cg-intro-v100,.cg-votacao-v100'));await pause();if(completeIntro)await finishIntro();
 return {w,d,errors,finishIntro,get reloads(){return reloads},async poll(){for(const f of timers)f();await pause();await pause()},async close(){await w.happyDOM.close()}};
}
test('V107: natureza física/mágica é enviada com o ataque e preservada no painel',async()=>{
 const b=backend();Object.assign(b.c,{rpg:'abismo',fase:'acao',modo:'facilitado',turno_participante_id:'px'});const f=await fixture(b,{seen:true});try{
  const select=f.d.querySelector('.cg-natureza-v107 select');assert.ok(select);select.value='magico';select.dispatchEvent(new f.w.Event('change'));
  const pericia=f.d.createElement('button');pericia.className='pericia';pericia.dataset.pericia='HtH';pericia.innerHTML='<span>HtH</span>';f.d.body.append(pericia);pericia.click();await until(()=>b.calls.some(c=>c.name==='ataque_grupo_v107'));
  assert.equal(b.calls.find(c=>c.name==='ataque_grupo_v107').args.magico,true);await f.poll();assert.equal(f.d.querySelector('.cg-natureza-v107 select').value,'magico');assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('V107: reação rápida da Névoa bloqueada contra magia',async()=>{
 const b=backend();Object.assign(b.c,{rpg:'abismo',fase:'defesa',modo:'facilitado',turno_participante_id:'pf',atacante_id:'pf',alvo_id:'px',ataque_magico_v107:true});Object.assign(b.ps[0],{raca:'Vampiro',etapa_raca:1});const f=await fixture(b,{seen:true});try{
  const card=f.d.createElement('article');card.dataset.chaveRacial='corpo-nevoa';card.innerHTML='<button class="usar-habilidade">Usar</button>';let clicks=0;card.querySelector('button').onclick=()=>clicks++;f.d.body.append(card);await f.poll();assert.equal(f.d.querySelector('[data-reacao-vampiro]').disabled,true);
  b.c.ataque_magico_v107=false;await f.poll();const button=f.d.querySelector('[data-reacao-vampiro]');assert.equal(button.disabled,false);button.click();assert.equal(clicks,1);
 }finally{await f.close()}
});
test('V107: fechar seleção de alvo cancela a Mordida e nomes são escapados',async()=>{
 const b=backend();Object.assign(b.c,{rpg:'abismo',fase:'acao',modo:'facilitado',turno_participante_id:'px'});b.ps.push({...b.ps[1],id:'terceiro',participante_id:'p3',nome:'<img data-invasao src=x>'});const f=await fixture(b,{seen:true});try{
  const escolha=f.w.RPG_GRUPO_V101.escolherAlvo('Mordida');const dialog=f.d.querySelector('.cg-alvos');assert.ok(dialog);assert.equal(dialog.querySelector('[data-invasao]'),null);dialog.close();assert.equal(await escolha,null);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('V100: real entrypoints load controller, voting style and original sword animation',()=>{
 for(const file of ['rpg/jogadores/ficha/index.html','rpg/mestre/ficha/index.html','rpg/mestre/confronto/index.html']){const html=fs.readFileSync(new URL(file,root),'utf8');assert.equal((html.match(/confronto-grupo-v71\.js\?v=107/g)||[]).length,1);assert.ok(html.includes('confronto-grupo-v71.css?v=107'));assert.ok(html.includes('confronto-v9.css?v=100'))}
 assert.ok(fs.existsSync(new URL('assets/confronto/espada-abismo-v36.png',root)));
 assert.ok(fs.readFileSync(new URL('confronto-reformulado-v61.js',root),'utf8').includes('confronto-grupo-v71.js?v=107'));
});
test('V100: sword animation precedes modal; no inline teams on sheet',async()=>{const b=backend(),f=await fixture(b,{completeIntro:false});try{
 const intro=f.d.querySelector('.cg-intro-v100');assert.ok(intro);assert.match(intro.textContent,/COMBATE INICIADO/);assert.equal(intro.querySelectorAll('img').length,2);assert.equal(f.d.querySelector('.cg-votacao-v100'),null);assert.equal(f.d.querySelector('#confronto-grupo-v71'),null);
 await f.poll();assert.equal(f.d.querySelector('.cg-intro-v100'),intro);await f.finishIntro();assert.equal(f.d.querySelector('.cg-intro-v100'),null);assert.ok(f.d.querySelector('.cg-votacao-v100[open]'));assert.equal(f.d.querySelector('.ficha-combate .cg-times'),null);
}finally{await f.close()}});
test('V100: two players vote in modal, then initiative and turns work without reload',async()=>{
 const b=backend(),a=await fixture(b),z=await fixture(b,{actor:'fuba'});try{
  for(const [f,p]of [[a,'px'],[z,'pf']]){assert.equal(f.d.querySelectorAll('.cg-votacao-v100 [data-voto]').length,2);assert.equal(f.d.querySelector('[data-voto]').dataset.p,p);assert.equal(f.d.querySelector('#confronto-grupo-v71'),null)}
  a.d.querySelector('[data-voto="facilitado"]').click();await until(()=>a.d.querySelector('.cg-votacao-v100')?.textContent.includes('Seu voto foi registrado'));assert.equal(a.d.querySelector('[data-voto]').disabled,true);
  z.d.querySelector('[data-voto="facilitado"]').click();await until(()=>b.c.fase==='iniciativa');await a.poll();await z.poll();
  for(const f of [a,z]){assert.equal(f.d.querySelector('.cg-votacao-v100'),null);assert.match(f.d.querySelector('#cg-comandos').textContent,/role Iniciativa/);assert.equal(f.d.querySelector('.ficha-combate .cg-times'),null)}
  for(const f of [a,z]){const row=f.d.createElement('button');row.type='button';row.className='pericia';row.innerHTML='<span>Iniciativa</span><span>AGI</span><span>0</span><span>0</span>';f.d.querySelector('#lista-pericias').append(row);row.querySelector('span').click();await pause();await pause()}
  assert.equal(b.c.fase,'acao');await a.poll();assert.match(a.d.querySelector('#cg-comandos').textContent,/escolha qualquer perícia/);assert.deepEqual(a.errors,[]);assert.deepEqual(z.errors,[]);assert.equal(a.reloads+z.reloads,0);
 }finally{await a.close();await z.close()}
});
test('V100: polling preserves modal and keyboard focus without replaying intro',async()=>{const b=backend(),f=await fixture(b);try{const modal=f.d.querySelector('.cg-votacao-v100'),button=modal.querySelector('button');button.focus();await f.poll();await f.poll();assert.equal(f.d.querySelector('.cg-votacao-v100'),modal);assert.equal(modal.querySelector('button'),button);assert.equal(f.d.activeElement,button);assert.equal(f.d.querySelector('.cg-intro-v100'),null)}finally{await f.close()}});
test('V100: session resume does not replay an already completed intro',async()=>{const b=backend(),f=await fixture(b,{seen:true,completeIntro:false});try{assert.equal(f.d.querySelector('.cg-intro-v100'),null);assert.ok(f.d.querySelector('.cg-votacao-v100[open]'))}finally{await f.close()}});
test('V100: master panel keeps teams and pending names without blocking modal or intro',async()=>{const b=backend(),f=await fixture(b,{role:'mestre'});try{assert.ok(f.d.querySelector('#confronto-grupo-v71 .cg-times'));assert.match(f.d.querySelector('#cg-comandos').textContent,/Aguardando os votos de: Xj, fuba/);assert.equal(f.d.querySelector('.cg-intro-v100,.cg-votacao-v100'),null);assert.equal(f.d.querySelector('[data-voto]'),null)}finally{await f.close()}});
test('V100: server-authorized master character sheet can vote as that character, not everyone',async()=>{const b=backend();b.masterControlsCharacter=true;const f=await fixture(b,{role:'mestre',asSheet:true});try{assert.ok(f.d.querySelector('.cg-votacao-v100'));assert.equal(f.d.querySelectorAll('[data-voto]').length,2);assert.equal(f.d.querySelector('[data-voto]').dataset.p,'px');f.d.querySelector('[data-voto]').click();await until(()=>b.ps[0].voto);assert.equal(b.ps[1].voto,null)}finally{await f.close()}});
test('V100: character with no server control has no voting buttons',async()=>{const b=backend(),f=await fixture(b,{role:'mestre',asSheet:true});try{assert.ok(f.d.querySelector('.cg-votacao-v100'));assert.equal(f.d.querySelector('[data-voto]'),null);assert.match(f.d.querySelector('.cg-votacao-v100').textContent,/Acompanhe a votação/)}finally{await f.close()}});
test('V100: master tie-break remains functional',async()=>{const b=backend();b.ps[0].voto='facilitado';b.ps[1].voto='original';const f=await fixture(b,{role:'mestre'});try{f.d.querySelector('[data-desempate="facilitado"]').click();await until(()=>b.c.fase==='iniciativa');assert.equal(b.c.modo,'facilitado')}finally{await f.close()}});
test('V100: rejected vote reports error inside modal and allows retry',async()=>{const b=backend();b.failVote=true;const f=await fixture(b);try{f.d.querySelector('[data-voto]').click();await until(()=>f.d.querySelector('.cg-erro-v99')?.textContent.includes('Falha ao registrar'));assert.equal(b.ps[0].voto,null);assert.equal(f.d.querySelector('[data-voto]').disabled,false);b.failVote=false;f.d.querySelector('[data-voto]').click();await until(()=>b.ps[0].voto)}finally{await f.close()}});
test('V100: private portraits remain in master panel with signed URLs',async()=>{const b=backend(),f=await fixture(b,{role:'mestre'});try{await until(()=>f.d.querySelector('.cg-foto img'));assert.match(f.d.querySelector('.cg-foto img').src,/signed=1/);f.d.querySelector('.cg-foto img').dispatchEvent(new f.w.Event('error'));assert.equal(f.d.querySelector('[data-foto]').textContent,'?')}finally{await f.close()}});
test('V100: ending during intro cancels animation and never opens stale voting',async()=>{const b=backend(),f=await fixture(b,{completeIntro:false});try{b.c.ativo=false;await f.poll();await f.finishIntro();assert.equal(f.d.querySelector('.cg-intro-v100,.cg-votacao-v100,#confronto-grupo-v71'),null)}finally{await f.close()}});
test('V100: next group gets its own animation and voting without reload',async()=>{const b=backend(),f=await fixture(b);try{b.c.ativo=false;await f.poll();assert.equal(f.d.querySelector('.cg-votacao-v100'),null);b.c={...b.c,id:'grupo2',ativo:true};await f.poll();assert.ok(f.d.querySelector('.cg-intro-v100'));assert.equal(f.d.querySelector('.cg-votacao-v100'),null);await f.finishIntro();assert.ok(f.d.querySelector('.cg-votacao-v100'));assert.ok(b.calls.filter(x=>x.name==='estado_confronto_grupo_v71').every(x=>x.args.confronto_alvo===null));assert.equal(f.reloads,0)}finally{await f.close()}});
test('V100: no active group leaves ordinary skills and dice untouched',async()=>{const b=backend();b.absent=true;const f=await fixture(b);try{assert.equal(f.d.querySelector('.cg-intro-v100,.cg-votacao-v100,#confronto-grupo-v71,.cg-bloqueada'),null)}finally{await f.close()}});
test('V100: duplicate injection does not duplicate polling or modal',async()=>{const b=backend(),f=await fixture(b);try{const before=b.calls.length;f.w.eval(source);await pause();assert.equal(b.calls.length,before);await f.poll();assert.equal(b.calls.length,before+1);assert.equal(f.d.querySelectorAll('.cg-votacao-v100').length,1)}finally{await f.close()}});
