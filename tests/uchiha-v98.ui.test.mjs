import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { Window } = await import(process.env.HAPPY_DOM_MODULE || 'happy-dom');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pause = () => new Promise(r => setTimeout(r, 5));
async function until(fn) { for(let i=0;i<300;i++){if(fn())return;await pause()}throw Error('Timeout waiting for DOM state'); }
const clone = x => JSON.parse(JSON.stringify(x));
async function rolarHumana(f,dado=17){
 f.setDado(dado);const button=f.d.querySelector('[data-chave-racial="vontade-humana"] .usar-habilidade');
 await until(()=>button&&!button.disabled);button.click();
 await until(()=>f.d.querySelector('[data-rolar-vontade]'));
 const roll=f.d.querySelector('[data-rolar-vontade]');roll.click();roll.click();
 await until(()=>!roll.disabled&&(roll.textContent==='Concluir'||roll.textContent==='Fechar'));
 return {button,roll};
}
const passivaVisivel=(f,key)=>!!f.d.querySelector('.lista-efeitos-v87 [data-efeito-racial="'+key+'"]');
async function ativarSharingan(f){
 if(f.estadosUchiha.get('sharingan'))return;
 const b=f.d.querySelector('[data-chave-racial="sharingan"] .usar-habilidade');b.click();
 await until(()=>f.estadosUchiha.get('sharingan')&&!b.disabled);
}

async function fixture(role='jogador',race='Uchiha',stage=2,stored=null,combat=false,banco=true,copied=false,autoLoad=false) {
  const section=role==='mestre'?'mestre':'jogadores';
  const w=new Window({url:`https://test.example/rpg/${section}/ficha/index.html?id=teste&campanha=Testes`,settings:{enableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,disableCSSFileLoading:true,enableImageFileLoading:false,suppressInsecureJavaScriptEnvironmentWarning:true}});
  const d=w.document;
  let row={id:'teste',usuario_id:'usuario',rpg:'abismo',campanha:'Testes',nome:'Teste',origem:'Nerd',raca:race,etapa_raca:stage,agilidade:4,forca:4,resistencia:4,apt_magica:3,presenca:3,nivel:1,experiencia:17,pontos_atributo:0,vida_atual:8,vida_max:15,energia_atual:12,energia_max:15,sanidade_atual:80,sanidade_max:100,defesa:4,estado_racial:{kagune_ativa:false},historia:'Texto salvo',personalidade:'Calmo',objetivos:'Explorar',anotacoes:'Anotação salva'};
  let failRpc=null,failRead=false,failAfterWrite=false,confronto=combat?{id:'combate',personagem_a_id:'teste',ativo:true,versao:1,pendente:false}:null;
  const rpcCalls=[],channels=[],errors=[],estadosUchiha=new Map();
  let bancoAtualizado=banco;
  const comum={id:'comum',personagem_id:'teste',nome:'Barreira',origem_habilidade:'comum',categoria_magica:'magia',tipo_uso:'acao',duracao:'3 turnos',recarga:'2 turnos',ativa:false};
  let rodada=1,tentativa=null,rodadaAtiva=null,dadoVontade=17,perdaRodada=0;
  const vontadeStatus=()=>({possui:row.raca==='Ghoul'&&row.etapa_raca>=2,ativa:row.raca==='Ghoul'&&row.etapa_raca>=2&&rodadaAtiva===rodada,rodada,rodada_combate:rodada,recarga_restante:Math.max(0,(tentativa??-3)+3-rodada),disponivel:tentativa===null||tentativa+3<=rodada,confronto_id:confronto?.ativo?confronto.id:null,pode_avancar:!confronto?.ativo});
  const passivas=()=>row.raca!=='Ghoul'||bancoAtualizado!==true?[]:[['dieta-humanos','Dieta de Humanos',0],['fome-descontrolada','Fome Descontrolada',0],['regeneracao-natural','Regeneração Natural',0],['instinto-canibal','Instinto Canibal',0],['descontrolado','Descontrolado',0],['fera-enjaulada','Fera Enjaulada',2,2],['predador-completo','Predador Completo',3]].filter(([, ,min,max])=>row.etapa_raca>=min&&(max===undefined||row.etapa_raca<=max)).map(([key,nome])=>({id:key,personagem_id:'teste',nome,origem_habilidade:'racial',raca_origem:'Ghoul',chave_racial:key,categoria_magica:'tecnica',tipo_uso:'passiva',duracao:'Condicional ou permanente',recarga:'Automática',passiva:true,ativa:true,protegida:true}));
  const uchihaDefs=[["sharingan","Sharingan",1],["olho-ilusao","Olho da Ilusão",2],["copia-carmesim","Cópia Carmesim",2,2],["copia-carmesim-aprimorada","Cópia Carmesim Aprimorada",3],["previsao-futuro","Previsão do Futuro",3],["olhos-choram-sangue","Olhos que choram sangue",4],["susanoo","Susanoo",4],["kamui","Kamui",4],["amaterasu","Amaterasu",4]];
  const habilidades=()=>row.raca==='Uchiha'?[...uchihaDefs.filter(([key,n,min,max])=>row.etapa_raca>=min&&(max===undefined||row.etapa_raca<=max)).map(([key,nome])=>({id:key,personagem_id:'teste',nome,descricao:'Descrição de '+nome,origem_habilidade:'racial',raca_origem:'Uchiha',chave_racial:key,categoria_magica:'tecnica',tipo_uso:'acao_reacao',custo_magico:null,duracao:'Até desativar',recarga:'A definir pelo Mestre',passiva:false,ativa:estadosUchiha.get(key)===true,protegida:true})),...(copied&&row.etapa_raca>=2?[{id:'copiada',personagem_id:'teste',nome:'Técnica copiada',origem_habilidade:'copiada',raca_origem:'Uchiha',chave_racial:'copia-atual',categoria_magica:'magia',tipo_uso:'acao',custo_magico:5,duracao:'2 rodadas',recarga:'3 rodadas',foto_path:'usuario/copia.webp',passiva:false,ativa:false}]:[]),comum]:[...(row.raca==='Ghoul'?[{id:'kagune',personagem_id:'teste',nome:'Expor Kagune',origem_habilidade:'racial',raca_origem:'Ghoul',chave_racial:'controle-kagune',categoria_magica:'tecnica',tipo_uso:'acao_reacao',duracao:'Enquanto estiver exposta',recarga:'Sem recarga',protegida:true},...(row.etapa_raca>=1?[{id:'salto',personagem_id:'teste',nome:'Salto de Kagune',origem_habilidade:'racial',raca_origem:'Ghoul',chave_racial:'salto-kagune',categoria_magica:'tecnica',tipo_uso:'acao',duracao:'Instantânea',protegida:true}]:[]),...(row.etapa_raca>=2?[{id:'vontade',personagem_id:'teste',nome:'Vontade Humana',origem_habilidade:'racial',raca_origem:'Ghoul',chave_racial:'vontade-humana',categoria_magica:'tecnica',tipo_uso:'acao',duracao:'Até o fim da rodada atual',recarga:'3 rodadas',passiva:false,ativa:false,protegida:true}]:[])]:[]),comum];
  function query(table){
    const q={};let change=null,applied=false;
    for(const name of ['select','eq','neq','order','limit','in','or'])q[name]=()=>q;
    q.update=value=>{change=value;return q};q.insert=q.delete=()=>q;
    const resolve=(single=false)=>{
      if(table==='personagens'&&failRead){failRead=false;return {data:null,error:{message:'Falha de leitura simulada'}}}
      if(change&&!applied&&table==='personagens'){Object.assign(row,change);applied=true}
      const data=table==='personagens'?[row]:table==='habilidades_personagem'?[...habilidades().map(h=>h.chave_racial==='salto-kagune'?{...h,tipo_uso:bancoAtualizado===true?'acao_reacao':'acao'}:h),...passivas()]:table==='confrontos'&&confronto?[confronto]:[];
      return {data:clone(single?(data[0]||null):data),error:null};
    };
    q.maybeSingle=q.single=async()=>resolve(true);q.then=(a,b)=>Promise.resolve(resolve()).then(a,b);return q;
  }
  const cliente={from:query,storage:{from:()=>({createSignedUrl:async()=>({data:{signedUrl:'https://test.example/photo.webp'}}),upload:async()=>({error:null})})},removeChannel:async()=>{},channel:()=>{const c={listeners:[],on(event,filter,cb){c.listeners.push({filter,cb});return c},subscribe:()=>c};channels.push(c);return c},rpc:async(name,args)=>{
    rpcCalls.push({name,args});await pause();
    if(failRpc===name){failRpc=null;return {data:null,error:{message:'Falha simulada'}}}
    let data=null;
    if(name==='obter_uchiha_v98'){if(bancoAtualizado===false)return {data:null,error:{message:'function obter_uchiha_v98 missing'}};data={versao:98,ok:true,etapa:row.etapa_raca}}
    if(name==='definir_uchiha_habilidade_v98'){if(bancoAtualizado===false)return {data:null,error:{message:'function definir_uchiha_habilidade_v98 missing'}};if(args.nova_ativa&&args.habilidade_alvo!=='sharingan'&&!estadosUchiha.get('sharingan'))return {data:null,error:{message:'Ative o Sharingan primeiro'}};if(['susanoo','kamui','amaterasu'].includes(args.habilidade_alvo)&&args.nova_ativa&&!estadosUchiha.get('olhos-choram-sangue'))return {data:null,error:{message:'Ative Olhos que choram sangue'}};estadosUchiha.set(args.habilidade_alvo,args.nova_ativa);if(args.habilidade_alvo==='sharingan'&&!args.nova_ativa)for(const [k]of uchihaDefs)if(k!=='sharingan')estadosUchiha.set(k,false);if(args.habilidade_alvo==='olhos-choram-sangue'&&!args.nova_ativa)for(const k of ['susanoo','kamui','amaterasu'])estadosUchiha.set(k,false);data=args.nova_ativa}
    if(name==='sincronizar_habilidades_raciais'&&bancoAtualizado==='lento'){await new Promise(r=>setTimeout(r,80));bancoAtualizado=true}
    if(name==='obter_configuracao_ghoul_v94'){if(bancoAtualizado!==true)return {data:null,error:{message:'Could not find function obter_configuracao_ghoul_v94 in schema cache'}};data={versao:94,ok:true,aplica:row.raca==='Ghoul',passivas:passivas().length}}
    if(name==='obter_vontade_humana_v92')data=vontadeStatus();
    if(name==='ativar_vontade_humana_v92'){
      if(!vontadeStatus().disponivel)return {data:null,error:{message:'Em recarga'}};
      tentativa=rodada;rodadaAtiva=dadoVontade>=17?rodada:null;const restaurado=dadoVontade>=17?perdaRodada:0;row.sanidade_atual+=restaurado;perdaRodada=0;
      data={...vontadeStatus(),dado:dadoVontade,sucesso:dadoVontade>=17,restaurado};
    }
    if(name==='avancar_rodada_racial_v92'){rodada++;data=vontadeStatus()}
    if(name==='nome_jogador_da_ficha')data='Jogador de teste';
    if(name==='alternar_kagune'){row.estado_racial={kagune_ativa:!row.estado_racial.kagune_ativa,kagunes_expostas:row.etapa_raca+1};if(row.etapa_raca>=3&&row.estado_racial.kagune_ativa)row.sanidade_atual=0;data={ativa:row.estado_racial.kagune_ativa,quantidade:row.etapa_raca+1};if(failAfterWrite){failRead=true;failAfterWrite=false}}
    if(name==='definir_habilidade_ativa'){comum.ativa=args.nova_ativa;data=true}
    if(name==='iniciar_nova_sessao_racial')row.sanidade_atual=row.sanidade_max;
    if(name==='resetar_recursos_combate'){Object.assign(row,{vida_atual:row.vida_max,defesa:10,sanidade_atual:row.raca==='Ghoul'&&row.etapa_raca>=3&&row.estado_racial.kagune_ativa?0:row.sanidade_max});data={id:row.id,vida_atual:row.vida_atual,vida_max:row.vida_max,defesa:10,sanidade_atual:row.sanidade_atual,sanidade_max:row.sanidade_max}}
    if(name==='definir_progressao_racial'){row.raca=args.nova_raca;row.etapa_raca=args.nova_etapa;row.estado_racial={kagune_ativa:false}}
    if(name==='processar_turno_racial'&&confronto?.pendente){confronto.pendente=false;row.vida_atual=Math.min(row.vida_max,row.vida_atual+2);if(row.estado_racial.kagune_ativa)row.sanidade_atual-=5;data={personagem_id:row.id,vida_atual:row.vida_atual,sanidade_atual:row.sanidade_atual,kagune_ativa:row.estado_racial.kagune_ativa}}
    return {data,error:null};
  }};
  w.RPG_AUTH={perfil:role,usuario:{id:'usuario',email:'teste@example.invalid',user_metadata:{nome_exibicao:'Teste'}},acesso:{nome_exibicao:'Teste'},cliente};
  let reloads=0;w.location.reload=()=>{reloads++};w.confirm=()=>true;w.alert=msg=>errors.push(msg);
  w.addEventListener('error',event=>{errors.push(event.error?.message||event.message);event.preventDefault()});
  if(stored!==null)w.localStorage.setItem('rpg-transparencia-ficha-abismo',String(stored));
  d.write(fs.readFileSync(path.join(ROOT,`rpg/${section}/ficha/index.html`),'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*>/gi,''));
  d.querySelector('.pagina').hidden=false;
  const evaluate=file=>{
    Object.defineProperty(d,'currentScript',{configurable:true,value:{src:`https://test.example/${file}`}});
    w.eval(fs.readFileSync(path.join(ROOT,file),'utf8'));
  };
  const append=d.head.appendChild.bind(d.head);
  d.head.appendChild=node=>{
    if(node.tagName==='SCRIPT')queueMicrotask(()=>{try{evaluate(new URL(node.src).pathname.slice(1));node.dispatchEvent(new w.Event('load'))}catch(e){errors.push(e.message);console.error('Script fixture failed:',node.src,e.stack);node.dispatchEvent(new w.Event('error'))}});
    else append(node);
    return node;
  };
  for(const file of ['uchiha-habilidades-v98.js','ghoul-passivas-v93.js','racas-visuais-v89.js','ficha-interacoes-v90.js','progressao-racial-v62.js','sistema-racial-v87.js','vontade-humana-v92.js',role==='mestre'?'mestre-ficha-completa.js':'personagem.js']){if(autoLoad&&file==='uchiha-habilidades-v98.js')continue;evaluate(file)}
  d.dispatchEvent(new w.Event('DOMContentLoaded'));
  await until(()=>d.querySelector('#form-dados.dados-novos')&&d.querySelector('.progressao-racial-v62')&&d.querySelector('#fantasma-ficha-v90')&&d.querySelector('.habilidade-v85'));
  await pause();
  const emit=async(table,data)=>{for(const c of channels)for(const l of c.listeners)if(l.filter.table===table)await l.cb({eventType:'UPDATE',new:clone(data)})};
  return {w,d,api:w.RPG_FICHA_ESTADO,estadosUchiha,habilidades,get row(){return row},rpcCalls,errors,get reloads(){return reloads},fail:name=>{failRpc=name},failRead:()=>{failRead=true},failAfterWrite:()=>{failAfterWrite=true},emit,setConfronto:value=>{confronto=value},setBanco:value=>{bancoAtualizado=value},setDado:dado=>{dadoVontade=dado},setPerda:perda=>{perdaRodada=perda},advanceServer:()=>{rodada++},nextRound:async()=>{rodada++;await w.RPG_VONTADE_HUMANA.atualizarStatus()},async close(){await w.happyDOM.close()}};
}

for(const role of ['jogador','mestre']){
 test(`${role}: V98 shows actual art and keeps three powers out of main cards`,async()=>{const f=await fixture(role,'Uchiha',4);try{
  for(const key of ['sharingan','olho-ilusao','copia-carmesim-aprimorada','previsao-futuro','olhos-choram-sangue']){const card=f.d.querySelector('#lista-habilidades>[data-chave-racial="'+key+'"]');assert.ok(card?.querySelector('img'));assert.match(card.querySelector('img').src,/assets\/uchiha\/habilidades\/.*-v97.webp$/);}
  for(const key of ['susanoo','kamui','amaterasu'])assert.equal(f.d.querySelector('#lista-habilidades>[data-chave-racial="'+key+'"]'),null);
  assert.equal(f.d.querySelector('.uchiha-menu-v97'),null);assert.equal(f.w.RPG_UCHIHA.versao,98);
 }finally{await f.close()}});
 test(`${role}: activating parent opens the three illustrated choices and saves only parent`,async()=>{const f=await fixture(role,'Uchiha',4);try{
  await ativarSharingan(f);
  f.d.querySelector('[data-chave-racial="olhos-choram-sangue"] .usar-habilidade').click();await until(()=>f.d.querySelector('.uchiha-menu-v97[open]'));
  assert.equal(f.estadosUchiha.get('olhos-choram-sangue'),true);assert.equal(f.d.querySelectorAll('.uchiha-menu-v97 [data-poder]').length,3);
  for(const key of ['susanoo','kamui','amaterasu']){assert.notEqual(f.estadosUchiha.get(key),true);assert.ok(f.d.querySelector('[data-poder="'+key+'"] img'));}
  f.d.querySelector('[data-poder="kamui"] button').click();await until(()=>f.d.querySelector('[data-poder="kamui"] button').textContent==='Desativar Kamui');
  assert.equal(f.estadosUchiha.get('kamui'),true);assert.notEqual(f.estadosUchiha.get('susanoo'),true);assert.notEqual(f.estadosUchiha.get('amaterasu'),true);assert.ok(f.d.querySelector('[data-efeito-racial="kamui"]'));
  f.d.querySelector('[data-desativar-olhos]').click();await until(()=>!f.d.querySelector('.uchiha-menu-v97'));assert.equal(f.estadosUchiha.get('olhos-choram-sangue'),false);assert.equal(f.estadosUchiha.get('kamui'),false);assert.equal(f.d.querySelector('[data-efeito-racial="kamui"]'),null);assert.equal(f.reloads,0);assert.deepEqual(f.errors,[]);
 }finally{await f.close()}});
 test(`${role}: closing interface preserves choice; turning off on card clears it`,async()=>{const f=await fixture(role,'Uchiha',4);try{
  await ativarSharingan(f);
  const card=f.d.querySelector('[data-chave-racial="olhos-choram-sangue"]');card.querySelector('.usar-habilidade').click();await until(()=>f.d.querySelector('.uchiha-menu-v97[open]'));f.d.querySelector('[data-poder="susanoo"] button').click();await until(()=>f.estadosUchiha.get('susanoo'));
  f.d.querySelector('.uchiha-menu-v97 [data-fechar]').click();assert.equal(f.estadosUchiha.get('olhos-choram-sangue'),true);assert.equal(card.querySelector('.desativar-olhos-v98').hidden,false);
  card.querySelector('.usar-habilidade').click();await until(()=>f.d.querySelector('.uchiha-menu-v97[open]'));assert.equal(f.d.querySelector('[data-poder="susanoo"] button').textContent,'Desativar Susanoo');f.d.querySelector('.uchiha-menu-v97 [data-fechar]').click();
  card.querySelector('.desativar-olhos-v98').click();await until(()=>!f.estadosUchiha.get('susanoo'));assert.equal(card.querySelector('.usar-habilidade').textContent,'Ativar Olhos que choram sangue');
 }finally{await f.close()}});
 test(`${role}: late loader repairs a missing head module before cards render`,async()=>{const f=await fixture(role,'Uchiha',4,null,false,true,false,true);try{
  assert.equal(f.w.RPG_UCHIHA.versao,98);assert.ok(f.d.querySelector('[data-chave-racial="sharingan"] img'));assert.equal(f.d.querySelector('#lista-habilidades>[data-chave-racial="susanoo"]'),null);assert.equal(f.d.querySelectorAll('link[href*="uchiha-habilidades-v98.css"]').length,1);assert.deepEqual(f.errors,[]);
 }finally{await f.close()}});
}
test('V98: failed parent activation does not open menu or enable any power',async()=>{const f=await fixture('jogador','Uchiha',4);try{
 await ativarSharingan(f);
 f.fail('definir_uchiha_habilidade_v98');const b=f.d.querySelector('[data-chave-racial="olhos-choram-sangue"] .usar-habilidade');b.click();await until(()=>!b.disabled&&f.d.querySelector('#mensagem').textContent.includes('Falha simulada'));assert.equal(f.d.querySelector('.uchiha-menu-v97'),null);assert.notEqual(f.estadosUchiha.get('olhos-choram-sangue'),true);
}finally{await f.close()}});
for(const role of ['jogador','mestre'])test(`${role}: V105 mostra requisito, libera com Sharingan e bloqueia ao desligar`,async()=>{
 const f=await fixture(role,'Uchiha',4);try{
  const card=f.d.querySelector('[data-chave-racial="olho-ilusao"]'),b=card.querySelector('.usar-habilidade'),info=card.querySelector('.habilidade-bloqueio-v105');
  const note=f.d.querySelector('textarea[name="anotacoes"],textarea[data-field="anotacoes"]');note.value='Não apagar';
  for(const key of ['olho-ilusao','copia-carmesim-aprimorada','previsao-futuro','olhos-choram-sangue']){const el=f.d.querySelector('[data-chave-racial="'+key+'"]');assert.equal(el.querySelector('.usar-habilidade').disabled,true);assert.match(el.querySelector('.habilidade-bloqueio-v105').textContent,/Sharingan/)}
  assert.equal(info.hidden,false);assert.equal(b.getAttribute('aria-describedby'),info.id);
  b.click();assert.equal(f.rpcCalls.some(r=>r.name==='definir_uchiha_habilidade_v98'),false);
  if(role==='mestre')assert.equal(f.d.querySelector('.registrar-copia-v86').disabled,true);
  await ativarSharingan(f);assert.equal(b.disabled,false);assert.equal(info.hidden,true);if(role==='mestre')assert.equal(f.d.querySelector('.registrar-copia-v86').disabled,false);
  b.click();await until(()=>f.estadosUchiha.get('olho-ilusao')&&!b.disabled);
  f.d.querySelector('[data-chave-racial="sharingan"] .usar-habilidade').click();await until(()=>!f.estadosUchiha.get('sharingan')&&b.disabled);
  assert.equal(f.estadosUchiha.get('olho-ilusao'),false);assert.equal(f.d.querySelector('[data-efeito-racial="olho-ilusao"]'),null);assert.equal(note.value,'Não apagar');assert.equal(f.reloads,0);assert.deepEqual(f.errors,[]);
 }finally{await f.close()}
});
test('V105: mudar Sharingan em outra ficha atualiza o requisito por tempo real',async()=>{
 const f=await fixture('jogador','Uchiha',3);try{
  const b=f.d.querySelector('[data-chave-racial="previsao-futuro"] .usar-habilidade');assert.equal(b.disabled,true);
  const root=f.habilidades().find(h=>h.chave_racial==='sharingan');await f.emit('habilidades_personagem',{...root,ativa:true});assert.equal(b.disabled,false);
  await f.emit('habilidades_personagem',{...root,ativa:false});assert.equal(b.disabled,true);assert.match(b.textContent,/Sharingan/);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('V105: desligar Sharingan fecha menu e não afeta habilidades comuns ou copiadas',async()=>{
 const f=await fixture('jogador','Uchiha',4,null,false,true,true);try{
  const comum=f.d.querySelector('[data-origem="comum"] .usar-habilidade'),copia=f.d.querySelector('[data-origem="copiada"] .usar-habilidade');assert.equal(comum.disabled,false);assert.equal(copia.disabled,false);
  await ativarSharingan(f);f.d.querySelector('[data-chave-racial="olhos-choram-sangue"] .usar-habilidade').click();await until(()=>f.d.querySelector('.uchiha-menu-v97[open]'));
  const root=f.habilidades().find(h=>h.chave_racial==='sharingan');await f.emit('habilidades_personagem',{...root,ativa:false});assert.equal(f.d.querySelector('.uchiha-menu-v97'),null);
  assert.equal(comum.disabled,false);assert.equal(copia.disabled,false);assert.ok(f.d.querySelector('.ornamentos-copia-v97'));
 }finally{await f.close()}
});
test('V98: published entrypoints, core references and assets belong to one version',()=>{
 for(const [role,entry]of [['jogadores','personagem.js'],['mestre','mestre-ficha-completa.js']]){const html=fs.readFileSync(path.join(ROOT,'rpg',role,'ficha/index.html'),'utf8');for(const file of ['uchiha-habilidades-v98.js','uchiha-habilidades-v98.css',entry,'racas-visuais-v89.js','sistema-racial-v87.js'])assert.ok(html.includes(file+'?v='+(file===entry?120:file==='racas-visuais-v89.js'?118:file==='uchiha-habilidades-v98.js'?105:file==='sistema-racial-v87.js'?101:98)),file);assert.ok(fs.readFileSync(path.join(ROOT,entry),'utf8').includes('ficha-recursos.js?v=120'));}
 for(const key of ['sharingan','olho-ilusao','copia-carmesim','copia-carmesim-aprimorada','previsao-futuro','olhos-choram-sangue','susanoo','kamui','amaterasu'])assert.ok(fs.existsSync(path.join(ROOT,'assets/uchiha/habilidades/'+key+'-v97.webp')));
 const css=fs.readFileSync(path.join(ROOT,'uchiha-habilidades-v98.css'),'utf8');for(const key of ['susanoo','kamui','amaterasu'])assert.ok(css.includes('[data-chave-racial="'+key+'"]'));
});
