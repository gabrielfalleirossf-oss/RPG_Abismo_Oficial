import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {Window}=await import(process.env.HAPPY_DOM_MODULE||'happy-dom');
const root=new URL('../',import.meta.url),source=fs.readFileSync(new URL('habilidades-ajustes-v104.js',root),'utf8');
const pause=()=>new Promise(r=>setTimeout(r,5));
async function until(fn){for(let i=0;i<100;i++){if(fn())return;await pause()}throw Error('Timeout dos ajustes V104')}
const defs=[['Fome Descontrolada','passiva','racial','tecnica','fome-descontrolada'],['Expor Kagune','acao_reacao','racial','tecnica','controle-kagune'],['Salto de Kagune','acao_reacao','racial','tecnica','salto-kagune'],['Vontade Humana','acao','racial','tecnica','vontade-humana'],['Bola de Fogo','acao','comum','magia',''],['Escudo Mágico','reacao','comum','magia',''],['Lança Copiada','acao','copiada','feitico','']];
async function fixture({role='jogador',serverMaster=role==='mestre',used=0,rpg='abismo',failRead=false}={}){
 const w=new Window({url:'https://test.example/rpg/jogadores/ficha/index.html?id=p1',settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true}}),d=w.document;
 let p={id:'p1',rpg,raca:'Ghoul',etapa_raca:1,presenciando_sangue_v103:false,sanidade_atual:80,estado_racial:{kagune_ativa:true}},usos=used,ctx={id:'g1',tipo:'grupo',modo:'facilitado'},failWrite=false,deny=false,reloads=0;
 const calls=[],errors=[];const client={rpc:async(name,args)=>{calls.push({name,args});await pause();
  if(name==='obter_estado_ghoul_v104'){if(failRead)return{error:{message:'Could not find function obter_estado_ghoul_v104'}};return{data:{versao:104,aplica:true,personagem_id:'p1',mestre:serverMaster,confronto:ctx,usados:usos,restantes:2-usos,limite:2,esgotado:usos>=2}}}
  if(name==='definir_presenca_sangue_v103'){if(!serverMaster)return{error:{message:'Somente o Mestre'}};if(failWrite)return{error:{message:'Falha de teste'}};p={...p,presenciando_sangue_v103:args.presenciando};return{data:{...p}}}
  if(name==='usar_salto_kagune_v104'){if(deny)return{data:{permitida:false,motivo:'O instinto impediu'}};if(usos>=2)return{error:{message:'Salto esgotado'}};usos++;return{data:{permitida:true,tipo:'salto',mensagem:'Salto realizado.',confronto:ctx,usados:usos,restantes:2-usos,limite:2}}}
  throw Error('RPC inesperada: '+name);
 }};
 w.RPG_AUTH={perfil:role,usuario:{id:'u1'},cliente:client};
 w.RPG_FICHA_ESTADO={get personagem(){return p},atualizar(row){p={...p,...row};w.dispatchEvent(new w.CustomEvent('rpg:ficha-atualizada',{detail:{...p}}))},async sincronizar(){this.atualizar(p);return p}};
 w.RPG_GRUPO_V101={async atualizar(){}};w.location.reload=()=>{reloads++};
 w.addEventListener('error',e=>{errors.push(e.error?.message||e.message);e.preventDefault()});
 d.write('<html><head></head><body data-rpg="'+rpg+'"><p id="mensagem"></p><output id="resultado-dados">Rolagem preservada</output><textarea id="nota">Rascunho preservado</textarea><section id="painel-habilidades"><div id="lista-habilidades"></div></section></body></html>');
 const style=d.createElement('style');style.textContent=fs.readFileSync(new URL('habilidades-ajustes-v104.css',root),'utf8')+'.cartao-habilidade{display:grid}';d.head.append(style);
 const make=([name,uso,origem,categoria,key])=>{const a=d.createElement('article');a.className='cartao-habilidade'+(uso==='passiva'?' passiva-v86':'');Object.assign(a.dataset,{uso,origem,categoria,chaveRacial:key});a.innerHTML='<h2></h2><div class="acoes-recurso-jogador"><button class="usar-habilidade" type="button">Usar</button></div>';a.querySelector('h2').textContent=name;return a};
 for(const h of (rpg==='abismo'?defs:defs.filter(h=>h[2]==='comum')))d.querySelector('#lista-habilidades').append(make(h));
 if(rpg==='abismo')w.eval(fs.readFileSync(new URL('ghoul-passivas-v93.js',root),'utf8'));
 w.eval(source);d.dispatchEvent(new w.Event('DOMContentLoaded'));
 await until(()=>d.querySelector('.filtros-habilidades-v104')&&(rpg!=='abismo'||w.RPG_AJUSTES_HABILIDADES_V104.estado||d.querySelector('[data-salto-contador-v104]')?.textContent.includes('SQL')));
 const select=(name,value)=>{const el=d.querySelector('[data-filtro="'+name+'"]');el.value=value;el.dispatchEvent(new w.Event(name==='busca'?'input':'change'))};
 const visible=()=>[...d.querySelectorAll('.cartao-habilidade')].filter(el=>!el.hidden).map(el=>el.querySelector('h2').textContent);
 const b=d.querySelector('[data-chave-racial="salto-kagune"] .usar-habilidade');if(b)b.onclick=()=>w.RPG_AJUSTES_HABILIDADES_V104.usarSalto({id:'salto'});
 return{w,d,calls,errors,select,visible,make,button:b,api:w.RPG_AJUSTES_HABILIDADES_V104,get p(){return p},get usos(){return usos},get reloads(){return reloads},failWrite:()=>{failWrite=true},deny:()=>{deny=true},newFight:()=>{ctx={...ctx,id:'g2'};usos=0},close:()=>w.happyDOM.close()};
}
test('V104: filtros de uso, origem e categoria combinam sem recarregar',async()=>{
 const f=await fixture();try{
  assert.equal(f.visible().length,7);f.select('uso','passivas');assert.deepEqual(f.visible(),['Fome Descontrolada']);
  f.select('uso','reacoes');assert.deepEqual(f.visible(),['Expor Kagune','Salto de Kagune','Escudo Mágico']);
  f.select('origem','racial');assert.deepEqual(f.visible(),['Expor Kagune','Salto de Kagune']);
  f.select('uso','acoes');assert.deepEqual(f.visible(),['Expor Kagune','Salto de Kagune','Vontade Humana']);
  f.select('origem','copiada');assert.deepEqual(f.visible(),['Lança Copiada']);
  f.select('categoria','magia');assert.equal(f.visible().length,0);assert.equal(f.d.querySelector('#habilidades-vazio-filtro-v104').hidden,false);
  f.d.querySelector('[data-limpar]').click();assert.equal(f.visible().length,7);assert.equal(f.d.querySelector('#nota').value,'Rascunho preservado');assert.equal(f.d.querySelector('#resultado-dados').textContent,'Rolagem preservada');assert.equal(f.reloads,0);assert.deepEqual(f.errors,[]);
 }finally{await f.close()}
});
test('V104: busca ignora acentos e mantém seleção depois de atualizar cartões',async()=>{
 const f=await fixture();try{
  f.select('busca','magico');assert.deepEqual(f.visible(),['Escudo Mágico']);f.select('busca','');f.select('uso','passivas');const select=f.d.querySelector('[data-filtro="uso"]');
  f.d.querySelector('#lista-habilidades').replaceChildren(...defs.map(f.make));await pause();
  assert.equal(f.d.querySelector('[data-filtro="uso"]')===select,true);assert.equal(select.value,'passivas');assert.deepEqual(f.visible(),['Fome Descontrolada']);
  assert.equal(f.d.querySelectorAll('.filtros-habilidades-v104').length,1);
 }finally{await f.close()}
});
test('V104: filtros funcionam também no Marvel sem chamar RPC de Ghoul',async()=>{
 const f=await fixture({rpg:'marvel'});try{assert.equal(f.d.querySelector('[data-filtro="origem"]'),null);assert.deepEqual(f.visible(),['Bola de Fogo','Escudo Mágico']);f.select('uso','reacoes');assert.deepEqual(f.visible(),['Escudo Mágico']);assert.equal(f.calls.length,0)}finally{await f.close()}
});
test('V104: Mestre marca sangue pelo botão principal; jogador não recebe o comando',async()=>{
 for(const role of ['mestre','jogador']){const f=await fixture({role});try{
  const b=f.d.querySelector('[data-chave-racial="fome-descontrolada"] .usar-habilidade');
  assert.equal(b.disabled,role!=='mestre');
  if(role==='mestre'){assert.equal(b.hasAttribute('data-sangue-ghoul-v103'),true);b.click();await until(()=>f.p.presenciando_sangue_v103&&!b.disabled);assert.match(b.textContent,/Encerrar/);assert.equal(f.p.sanidade_atual,80);b.click();await until(()=>!f.p.presenciando_sangue_v103&&!b.disabled)}
  else assert.equal(b.hasAttribute('data-sangue-ghoul-v103'),false);
  assert.equal(f.reloads,0);
 }finally{await f.close()}}
});
test('V104: papel de Mestre confirmado pelo servidor vale mesmo na interface de jogador',async()=>{
 const f=await fixture({role:'jogador',serverMaster:true});try{const b=f.d.querySelector('[data-chave-racial="fome-descontrolada"] .usar-habilidade');assert.equal(b.disabled,false);b.click();await until(()=>f.p.presenciando_sangue_v103);assert.equal(f.p.sanidade_atual,80)}finally{await f.close()}
});
test('V104: falha ao marcar sangue mantém estado e libera o comando',async()=>{
 const f=await fixture({role:'mestre'});try{f.failWrite();const b=f.d.querySelector('[data-sangue-ghoul-v103]');b.click();await until(()=>!b.disabled&&f.d.querySelector('#mensagem').textContent.includes('Falha de teste'));assert.equal(f.p.presenciando_sangue_v103,false)}finally{await f.close()}
});
test('V104: segundo Salto bloqueia botão; terceiro clique não envia RPC',async()=>{
 const f=await fixture();try{
  f.button.click();f.button.click();await until(()=>f.usos===1&&!f.api.ocupado);assert.equal(f.calls.filter(c=>c.name==='usar_salto_kagune_v104').length,1);
  f.button.click();await until(()=>f.usos===2&&!f.api.ocupado);assert.equal(f.button.disabled,true);assert.match(f.button.textContent,/esgotado/);assert.match(f.d.querySelector('[data-salto-contador-v104]').textContent,/0 de 2/);
  f.button.click();await pause();assert.equal(f.calls.filter(c=>c.name==='usar_salto_kagune_v104').length,2);
  assert.equal(f.d.querySelector('#nota').value,'Rascunho preservado');assert.equal(f.reloads,0);assert.deepEqual(f.errors,[]);
 }finally{await f.close()}
});
test('V104: atualizar a página mantém bloqueio; novo confronto libera dois',async()=>{
 const f=await fixture({used:2});try{assert.equal(f.button.disabled,true);f.newFight();await f.api.atualizarEstado();assert.equal(f.button.disabled,false);assert.match(f.d.querySelector('[data-salto-contador-v104]').textContent,/2 de 2/)}finally{await f.close()}
});
test('V104: banco antigo não permite uso sem conferir limite',async()=>{
 const f=await fixture({failRead:true});try{assert.equal(f.button.disabled,true);assert.match(f.d.querySelector('[data-salto-contador-v104]').textContent,/SQL/);assert.equal(f.calls.some(c=>c.name==='usar_salto_kagune_v104'),false)}finally{await f.close()}
});
test('V104: instinto negado não consome usos e exibe o motivo',async()=>{
 const f=await fixture();try{f.deny();f.button.click();await until(()=>!f.api.ocupado&&f.d.querySelector('#mensagem').textContent.includes('instinto'));assert.equal(f.usos,0);assert.equal(f.button.disabled,false)}finally{await f.close()}
});
test('V104: entrypoints e ligação com os cartões usam os arquivos novos',()=>{
 for(const file of ['rpg/jogadores/ficha/index.html','rpg/mestre/ficha/index.html','marvel/jogadores/ficha/index.html','marvel/mestre/ficha/index.html']){const h=fs.readFileSync(new URL(file,root),'utf8');assert.ok(h.includes('habilidades-ajustes-v104.js?v=120'));assert.ok(h.includes('habilidades-ajustes-v104.css?v=105'))}
 const s=fs.readFileSync(new URL('ficha-recursos.js',root),'utf8');assert.ok(s.includes('el.dataset.uso=uso'));assert.ok(s.includes('RPG_AJUSTES_HABILIDADES_V104.usarSalto(h)'));
});
test('V105: Salto recolhido bloqueia antes do clique e explica no cartão',async()=>{
 const f=await fixture();try{
  f.select('origem','racial');f.w.RPG_FICHA_ESTADO.atualizar({...f.p,estado_racial:{kagune_ativa:false}});
  assert.equal(f.button.disabled,true);assert.match(f.button.textContent,/Exponha a Kagune/);
  const motivo=f.d.querySelector('[data-chave-racial="salto-kagune"] .habilidade-bloqueio-v105');assert.equal(motivo.hidden,false);assert.equal(f.button.getAttribute('aria-describedby'),motivo.id);
  f.button.click();await f.api.usarSalto({id:'salto'});assert.equal(f.calls.some(c=>c.name==='usar_salto_kagune_v104'),false);assert.equal(f.d.querySelector('#mensagem').textContent,'');assert.equal(f.usos,0);
  f.w.RPG_FICHA_ESTADO.atualizar({...f.p,estado_racial:{kagune_ativa:true}});await until(()=>!f.button.disabled);
  assert.equal(motivo.hidden,true);assert.equal(f.d.querySelector('[data-filtro="origem"]').value,'racial');assert.equal(f.d.querySelector('#nota').value,'Rascunho preservado');assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('V105: três Kagunes e Sanidade zero explicam Vontade Humana, que libera na rodada',async()=>{
 const f=await fixture();try{
  f.w.RPG_FICHA_ESTADO.atualizar({...f.p,etapa_raca:2});assert.equal(f.button.disabled,true);assert.match(f.button.textContent,/Vontade Humana/);
  f.w.RPG_VONTADE_HUMANA={ativa:true};f.w.dispatchEvent(new f.w.Event('rpg:vontade-humana-atualizada'));assert.equal(f.button.disabled,false);
  f.w.RPG_VONTADE_HUMANA.ativa=false;f.w.RPG_FICHA_ESTADO.atualizar({...f.p,etapa_raca:3,sanidade_atual:0});assert.equal(f.button.disabled,true);assert.match(f.button.textContent,/Sanidade zerada/);
  f.w.RPG_VONTADE_HUMANA.ativa=true;f.w.dispatchEvent(new f.w.Event('rpg:vontade-humana-atualizada'));assert.equal(f.button.disabled,false);
 }finally{await f.close()}
});
