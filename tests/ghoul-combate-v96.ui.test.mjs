import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {Window}=await import(process.env.HAPPY_DOM_MODULE || 'happy-dom');
const root=new URL('../',import.meta.url),clone=x=>JSON.parse(JSON.stringify(x)),pause=()=>new Promise(r=>setTimeout(r,5));
async function until(fn){for(let i=0;i<300;i++){if(fn())return;await pause()}throw Error('Timeout Ghoul UI');}
async function fixture({role='jogador',mode='facilitado',sanity=80,stage=2,exposed=true,banco=true,race='Ghoul',phase='ataque',lado='a',racialReal=false}={}){
 const w=new Window({url:'https://test.example/rpg/'+(role==='mestre'?'mestre':'jogadores')+'/ficha/index.html?id=p&campanha=Testes',settings:{enableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,disableCSSFileLoading:true,enableImageFileLoading:false,suppressInsecureJavaScriptEnvironmentWarning:true}}),d=w.document,calls=[],errors=[],channels=[];
 let p={id:'p',rpg:'abismo',campanha:'Testes',usuario_id:'u',nome:'Ghoul',raca:race,etapa_raca:stage,sanidade_atual:sanity,sanidade_max:100,vida_atual:10,vida_max:20,estado_racial:{kagune_ativa:exposed}},c={id:'c',rpg:'abismo',campanha:'Testes',personagem_a_id:'p',personagem_b_id:'b',ativo:true,modo_combate:mode,fase_v60:'combate',fase_turno:phase,turno_lado:lado,versao:1,rodada_racial_v92:1};
 let fail=null,reloads=0,clientDefenses=0,syncs=0,permissao={aplica:true,permitida:true},status={possui:true,disponivel:true,ativa:false};
 const query=table=>{const q={};for(const m of ['select','eq','or','order','limit'])q[m]=()=>q;const result=single=>({data:clone(single?(table==='personagens'?p:null):table==='confrontos'&&c.ativo?[c]:[]),error:null});q.maybeSingle=async()=>result(true);q.then=(a,b)=>Promise.resolve(result(false)).then(a,b);return q};
 const cliente={from:query,channel:()=>{const ch={on(event,filter,cb){ch.cb=cb;return ch},subscribe(){return ch}};channels.push(ch);return ch},rpc:async(name,args)=>{calls.push({name,args});await pause();if(fail===name){fail=null;return {data:null,error:{message:'Falha simulada'}}}let data=null;
  if(name==='obter_ghoul_combate_v96'){if(!banco)return {data:null,error:{message:'function missing'}};data={versao:96,confronto_id:c.id,modo:c.modo_combate,aplica:true,rodada:1};}
  if(name==='obter_configuracao_ghoul_v94')data={versao:94,ok:true};
  if(name==='acao_confronto'){data={tipo:'resolucao',defesa_dado:sanity<=0?0:8,defesa_bonus:5,defesa_total:13,sem_defesa:sanity<=0,acertou:true,ataque_total:18,dano_defesa:3,dano_vida:2,teste_instinto:sanity<30&&sanity>0?{total:12,dificuldade:15,sucesso:false}:null};c.fase_turno='ataque';c.turno_lado='a';p.vida_atual-=2;}
  if(name==='autorizar_acao_ghoul_v96')data=permissao;
  if(name==='controlar_kagune_facilitado_v96'){p.estado_racial.kagune_ativa=!p.estado_racial.kagune_ativa;if(stage>=3&&p.estado_racial.kagune_ativa)p.sanidade_atual=0;data={aplica:true,permitida:true,ativa:p.estado_racial.kagune_ativa,quantidade:stage+1};}
  if(name==='obter_confronto_detalhes')data=null;
  return {data,error:null};
 }};
 w.RPG_AUTH={perfil:role,usuario:{id:'u'},cliente};w.location.reload=()=>{reloads++};w.confirm=()=>true;
 w.RPG_FICHA_ESTADO={get personagem(){return p},sincronizar:async()=>{syncs++;w.dispatchEvent(new w.CustomEvent('rpg:ficha-atualizada',{detail:clone(p)}));return p}};
 w.RPG_VONTADE_HUMANA={get ativa(){return status.ativa},get status(){return status},ativar:()=>{calls.push({name:'humana-botao'})}};
 w.RPG_RACIAL={personagem:p,alternarKagune:()=>w.RPG_GHOUL_COMBATE.alternarKagune(),autorizarAcao:async()=>{clientDefenses++;return false}};
 w.addEventListener('error',e=>{errors.push(e.error?.message||e.message);e.preventDefault()});
 d.body.innerHTML='<main><p id="mensagem"></p><div class="rolar-dados"><div id="resultado-dados">Resultado anterior</div></div><div id="lista-pericias"></div><div class="defesa-pentagrama"><strong>10</strong></div><div class="recurso vida"><span>Vida</span><strong>10 / 20</strong><div class="recurso-trilho"><i></i></div></div><textarea id="notas">Rascunho não salvo</textarea><div data-chave-racial="salto-kagune"><button class="usar-habilidade">Salto</button></div></main>';
 d.body.dataset.rpg='abismo';d.body.dataset.perfil=role;
 for(const skill of ['Iniciativa','HtH','Bloqueio','Esquiva','Medicina']){const b=d.createElement('button');b.className='pericia';b.dataset.pericia=skill;b.innerHTML='<span>'+skill+'</span>';d.querySelector('#lista-pericias').appendChild(b);}
 const evaluate=file=>w.eval(fs.readFileSync(new URL(file,root),'utf8'));
 evaluate('ghoul-combate-v96.js');if(racialReal)evaluate('sistema-racial-v87.js');evaluate('combate-turnos-v57.js');d.dispatchEvent(new w.Event('DOMContentLoaded'));
 await until(()=>d.querySelector('#estado-turno-v50'));if(mode==='facilitado'&&race==='Ghoul')await until(()=>d.querySelector('#ghoul-combate-v96'));
 await pause();
 return {w,d,calls,errors,get p(){return p},get c(){return c},get reloads(){return reloads},get clientDefenses(){return clientDefenses},get syncs(){return syncs},fail:n=>{fail=n},allow:x=>{permissao=x},humana:ativa=>{status.ativa=ativa;w.dispatchEvent(new w.Event('rpg:vontade-humana-atualizada'))},async state(changes){Object.assign(c,changes);for(const ch of channels)if(ch.cb)await ch.cb({new:clone(c)});await pause()},async close(){await w.happyDOM.close()}};
}
test('V104: atalho rápido respeita 2/2 sem recriar seu texto a cada atualização',async()=>{
 const f=await fixture({stage:1});try{
  f.w.RPG_AJUSTES_HABILIDADES_V104={estado:{confronto:{id:'luta'},restantes:0,esgotado:true}};
  f.w.RPG_GHOUL_COMBATE.renderizar();const b=f.d.querySelector('[data-salto]');assert.equal(b.disabled,true);assert.match(b.textContent,/esgotado/);
  let mudancas=0;const obs=new f.w.MutationObserver(records=>{mudancas+=records.length});obs.observe(b,{childList:true,subtree:true});
  f.w.RPG_GHOUL_COMBATE.renderizar();f.w.RPG_GHOUL_COMBATE.renderizar();await pause();assert.equal(mudancas,0);obs.disconnect();
  f.w.RPG_AJUSTES_HABILIDADES_V104.estado={confronto:{id:'nova-luta'},restantes:2,esgotado:false};f.w.RPG_GHOUL_COMBATE.renderizar();assert.equal(b.disabled,false);assert.match(b.textContent,/2\/2 restantes/);
 }finally{await f.close()}
});
for(const role of ['jogador','mestre']){
 test(`${role}: V96 shortcuts preserve draft and update Kagune in place`,async()=>{const f=await fixture({role});try{
  await until(()=>!f.d.querySelector('[data-kagune]').disabled);const box=f.d.querySelector('#ghoul-combate-v96');
  f.d.querySelector('[data-kagune]').click();await until(()=>!f.p.estado_racial.kagune_ativa);await until(()=>!f.d.querySelector('[data-kagune]').disabled);
  assert.equal(f.d.querySelector('#ghoul-combate-v96'),box);assert.equal(f.d.querySelector('#notas').value,'Rascunho não salvo');assert.equal(f.d.querySelector('#resultado-dados').textContent,'Resultado anterior');assert.equal(f.reloads,0);assert.deepEqual(f.errors,[]);
 }finally{await f.close()}});
 test(`${role}: SAN0 official defense resolves server-side, never opens client Will dialog`,async()=>{const f=await fixture({role,sanity:0,phase:'defesa',lado:'b'});try{
  await until(()=>!f.d.querySelector('[data-sem-defesa]').disabled);assert.equal(f.d.querySelector('[data-sem-defesa]').hidden,false);f.d.querySelector('[data-sem-defesa]').click();
  await until(()=>f.calls.some(x=>x.name==='acao_confronto'));await until(()=>f.d.querySelector('#resultado-dados').textContent.includes('Sem defesa'));
  assert.equal(f.clientDefenses,0);assert.ok(f.syncs>0);assert.equal(f.reloads,0);assert.equal(f.d.querySelector('#notas').value,'Rascunho não salvo');
 }finally{await f.close()}});
}
test('V96: SAN29 defense uses exactly one official RPC and shows Will result',async()=>{const f=await fixture({sanity:29,phase:'defesa',lado:'b'});try{
 f.d.querySelector('[data-pericia="Bloqueio"]').click();await until(()=>f.d.querySelector('#resultado-dados').textContent.includes('Vontade: 12 / CD 15'));
 assert.equal(f.clientDefenses,0);assert.equal(f.calls.filter(x=>x.name==='acao_confronto').length,1);
}finally{await f.close()}});
test('V96: outdated SQL fails closed with actionable warning, not old combat rolls',async()=>{const f=await fixture({banco:false});try{
 f.d.querySelector('[data-pericia="HtH"]').click();await until(()=>f.d.querySelector('#estado-turno-v50 em').textContent.includes('V96-EXECUTAR.sql'));
 assert.equal(f.calls.filter(x=>x.name==='acao_confronto').length,0);assert.match(f.d.querySelector('.ghoul-banco-v96').textContent,/Atualização necessária/);
}finally{await f.close()}});
test('V96: three-Kagune lock and action/reaction shortcut availability follow combat phase',async()=>{const f=await fixture();try{
 await until(()=>!f.d.querySelector('[data-humana]').disabled);assert.equal(f.d.querySelector('[data-salto]').disabled,true);
 f.humana(true);assert.equal(f.d.querySelector('[data-salto]').disabled,false);await f.state({fase_turno:'defesa',turno_lado:'b'});
 assert.equal(f.d.querySelector('[data-humana]').disabled,true);assert.equal(f.d.querySelector('[data-kagune]').disabled,false);assert.equal(f.d.querySelector('[data-salto]').disabled,false);
 await f.state({pausado:true});assert.equal(f.d.querySelector('[data-kagune]').disabled,true);
}finally{await f.close()}});
test('V96: server authorization presents failed Will result without page reset',async()=>{const f=await fixture({stage:1});try{
 f.allow({aplica:true,permitida:false,motivo:'O instinto venceu.',teste:{dados:[4],melhor:4,bonus:0,total:4,dificuldade:15,sucesso:false}});
 assert.equal(await f.w.RPG_GHOUL_COMBATE.autorizar('habilidade',{id:'salto'}),false);assert.match(f.d.querySelector('#resultado-dados').textContent,/FALHA/);assert.equal(f.calls.at(-1).args.habilidade_alvo,'salto');assert.equal(f.reloads,0);
}finally{await f.close()}});
test('V96: fourth exposure cancellation does not send mutation and original/non-Ghoul stays unchanged',async()=>{
 const f=await fixture({stage:3,exposed:false});try{await until(()=>!f.d.querySelector('[data-kagune]').disabled);f.w.confirm=()=>false;f.d.querySelector('[data-kagune]').click();await pause();await pause();assert.equal(f.calls.filter(x=>x.name==='controlar_kagune_facilitado_v96').length,0);assert.equal(f.p.sanidade_atual,80);}finally{await f.close()}
 for(const opts of [{mode:'original'},{race:'Uchiha'}]){const g=await fixture(opts);try{assert.equal(g.d.querySelector('#ghoul-combate-v96'),null);assert.equal(g.calls.filter(x=>x.name==='obter_ghoul_combate_v96').length,0)}finally{await g.close()}}
});
test('V96: ending fight removes shortcuts; master edit clicks do not roll',async()=>{const f=await fixture({role:'mestre'});try{
 f.d.body.classList.add('edicao-direta-mestre');f.d.querySelector('[data-pericia="HtH"]').click();await pause();assert.equal(f.calls.filter(x=>x.name==='acao_confronto').length,0);
 await f.state({ativo:false});assert.equal(f.d.querySelector('#ghoul-combate-v96'),null);
}finally{await f.close()}});
test('V96: active pages load the new files once, including master combat controller and NPC cache',()=>{
 for(const role of ['jogadores','mestre']){const url=new URL(`rpg/${role}/ficha/index.html`,root),html=fs.readFileSync(url,'utf8');assert.equal((html.match(/ghoul-combate-v96.js/g)||[]).length,1);assert.equal((html.match(/combate-turnos-v57.js/g)||[]).length,1);for(const f of ['ghoul-combate-v96.js','ghoul-combate-v96.css','sistema-racial-v87.js','combate-turnos-v57.js','vontade-humana-v92.js'])assert.ok(html.includes(f+'?v='+(f==='combate-turnos-v57.js'?107:f==='ghoul-combate-v96.js'?105:f==='vontade-humana-v92.js'?103:f==='sistema-racial-v87.js'?101:96)));}
 assert.match(fs.readFileSync(new URL('rpg/mestre/npc/ficha/index.html',root),'utf8'),/combate-turnos-v57.js\?v=107/);
});
test('V96: real racial module routes Kagune and item/ability checks through the official combat API',async()=>{const f=await fixture({racialReal:true});try{
 await f.w.RPG_RACIAL.pronto;f.allow({aplica:true,permitida:false,motivo:'Três Kagunes expostas.'});
 assert.equal(await f.w.RPG_RACIAL.autorizarAcao('habilidade',{id:'salto'}),false);
 assert.equal(f.calls.filter(x=>x.name==='autorizar_acao_ghoul_v96').length,1);
 await f.w.RPG_RACIAL.alternarKagune();assert.equal(f.calls.filter(x=>x.name==='controlar_kagune_facilitado_v96').length,1);assert.equal(f.reloads,0);
}finally{await f.close()}});
