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

async function fixture(role='jogador',race='Uchiha',stage=2,stored=null,combat=false,banco=true,copied=false) {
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
    if(name==='obter_uchiha_v97'){if(bancoAtualizado===false)return {data:null,error:{message:'function obter_uchiha_v97 missing'}};data={versao:97,ok:true,etapa:row.etapa_raca}}
    if(name==='definir_uchiha_habilidade_v97'){if(bancoAtualizado===false)return {data:null,error:{message:'function definir_uchiha_habilidade_v97 missing'}};estadosUchiha.set(args.habilidade_alvo,args.nova_ativa);data=args.nova_ativa}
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
  for(const file of ['uchiha-habilidades-v97.js','ghoul-passivas-v93.js','racas-visuais-v89.js','ficha-interacoes-v90.js','progressao-racial-v62.js','sistema-racial-v87.js','vontade-humana-v92.js',role==='mestre'?'mestre-ficha-completa.js':'personagem.js'])evaluate(file);
  d.dispatchEvent(new w.Event('DOMContentLoaded'));
  await until(()=>d.querySelector('#form-dados.dados-novos')&&d.querySelector('.progressao-racial-v62')&&d.querySelector('#fantasma-ficha-v90')&&d.querySelector('.habilidade-v85'));
  await pause();
  const emit=async(table,data)=>{for(const c of channels)for(const l of c.listeners)if(l.filter.table===table)await l.cb({eventType:'UPDATE',new:clone(data)})};
  return {w,d,api:w.RPG_FICHA_ESTADO,estadosUchiha,habilidades,get row(){return row},rpcCalls,errors,get reloads(){return reloads},fail:name=>{failRpc=name},failRead:()=>{failRead=true},failAfterWrite:()=>{failAfterWrite=true},emit,setConfronto:value=>{confronto=value},setBanco:value=>{bancoAtualizado=value},setDado:dado=>{dadoVontade=dado},setPerda:perda=>{perdaRodada=perda},advanceServer:()=>{rodada++},nextRound:async()=>{rodada++;await w.RPG_VONTADE_HUMANA.atualizarStatus()},async close(){await w.happyDOM.close()}};
}

for(const role of ['jogador','mestre']){
 test(`${role}: Uchiha base has no powers; 1 Tomoe has an illustrated toggle`,async()=>{
  const base=await fixture(role,'Uchiha',0);try{assert.equal(base.d.querySelector('[data-chave-racial="sharingan"]'),null);}finally{await base.close()}
  const f=await fixture(role,'Uchiha',1);try{
   const card=f.d.querySelector('[data-chave-racial="sharingan"]'),b=card.querySelector('.usar-habilidade');assert.ok(card.querySelector('img').src.endsWith('/assets/uchiha/habilidades/sharingan-v97.webp'));
   assert.equal(b.textContent,'Ativar habilidade');assert.match(card.querySelector('.mana dd').textContent,/definir pelo Mestre/);
   f.d.querySelector('[data-aba="habilidades"]').click();const notas=f.d.querySelector('textarea[name="anotacoes"],textarea[data-field="anotacoes"]');notas.value='Rascunho Uchiha';f.d.querySelector('#resultado-dados').textContent='Total: 19';
   b.click();await until(()=>b.textContent==='Desativar habilidade');assert.ok(f.d.querySelector('[data-efeito-racial="sharingan"] img'));assert.equal(f.d.querySelector('[data-chave-racial="sharingan"]'),card);assert.equal(f.d.querySelector('#painel-habilidades').hidden,false);assert.equal(notas.value,'Rascunho Uchiha');assert.equal(f.d.querySelector('#resultado-dados').textContent,'Total: 19');
   b.click();await until(()=>b.textContent==='Ativar habilidade');assert.equal(f.d.querySelector('[data-efeito-racial="sharingan"]'),null);assert.equal(f.reloads,0);assert.deepEqual(f.errors,[]);
  }finally{await f.close()}
 });
 test(`${role}: Dois Tomoe has active Olho/Cópia; Três adds Previsão and upgraded copy`,async()=>{
  for(const stage of [2,3]){const f=await fixture(role,'Uchiha',stage);try{
   for(const key of ['olho-ilusao',stage===2?'copia-carmesim':'copia-carmesim-aprimorada',...(stage===3?['previsao-futuro']:[])]){const card=f.d.querySelector('[data-chave-racial="'+key+'"]');assert.ok(card);assert.equal(card.classList.contains('passiva-v86'),false);assert.ok(card.querySelector('img').src.endsWith(key+'-v97.webp'));const b=card.querySelector('.usar-habilidade');assert.equal(b.disabled,false);b.click();await until(()=>b.textContent==='Desativar habilidade');}
   assert.equal(!!f.d.querySelector('[data-chave-racial="previsao-futuro"]'),stage===3);assert.equal(f.reloads,0);
  }finally{await f.close()}}
 });
 test(`${role}: Mangekyou opens three illustrated choices without auto-activation or reload`,async()=>{
  const f=await fixture(role,'Uchiha',4);try{
   const card=f.d.querySelector('[data-chave-racial="olhos-choram-sangue"]');assert.ok(card);assert.equal(f.d.querySelector('[data-chave-racial="susanoo"]'),null);
   const parent=card.querySelector('.usar-habilidade');parent.click();await until(()=>f.d.querySelector('.uchiha-menu-v97[open]'));const modal=f.d.querySelector('.uchiha-menu-v97');
   assert.equal(modal.querySelectorAll('[data-poder]').length,3);assert.deepEqual([...modal.querySelectorAll('h3')].map(x=>x.textContent),['Susanoo','Kamui','Amaterasu']);assert.equal(f.rpcCalls.filter(c=>c.name==='definir_uchiha_habilidade_v97').length,0);
   for(const key of ['susanoo','kamui','amaterasu']){const el=modal.querySelector('[data-poder="'+key+'"]');assert.ok(el.querySelector('img').src.endsWith(key+'-v97.webp'));}
   const kamui=modal.querySelector('[data-poder="kamui"] button');kamui.click();await until(()=>kamui.textContent==='Desativar Kamui');assert.ok(f.d.querySelector('[data-efeito-racial="kamui"] img'));assert.equal(f.estadosUchiha.get('susanoo'),undefined);assert.equal(f.estadosUchiha.get('amaterasu'),undefined);
   modal.querySelector('[data-fechar]').click();assert.equal(f.d.querySelector('.uchiha-menu-v97'),null);assert.equal(f.d.querySelector('[data-chave-racial="olhos-choram-sangue"]'),card);
   parent.click();await until(()=>f.d.querySelector('.uchiha-menu-v97[open]'));const button=f.d.querySelector('[data-poder="kamui"] button');assert.equal(button.textContent,'Desativar Kamui');button.click();await until(()=>button.textContent==='Ativar Kamui');assert.equal(f.d.querySelector('[data-efeito-racial="kamui"]'),null);assert.equal(f.reloads,0);assert.deepEqual(f.errors,[]);
  }finally{await f.close()}
 });
 test(`${role}: copied card keeps its photo and decorative kunai/shuriken border`,async()=>{
  const f=await fixture(role,'Uchiha',2,null,false,true,true);try{
   const card=f.d.querySelector('[data-origem="copiada"]');assert.ok(card);assert.equal(card.querySelectorAll('.ornamentos-copia-v97 .kunai').length,4);assert.equal(card.querySelectorAll('.ornamentos-copia-v97 .shuriken').length,2);assert.equal(card.querySelector('.ornamentos-copia-v97').getAttribute('aria-hidden'),'true');assert.match(card.querySelector('img').src,/photo.webp/);assert.equal(card.querySelector('.mana dd').textContent,'5 PM');
  }finally{await f.close()}
 });
}
test('V97: toggle errors unlock buttons and do not invent an active effect',async()=>{const f=await fixture();try{
 const b=f.d.querySelector('[data-chave-racial="olho-ilusao"] .usar-habilidade');f.fail('definir_uchiha_habilidade_v97');b.click();await until(()=>!b.disabled&&f.d.querySelector('#mensagem').textContent.includes('Falha simulada'));assert.equal(b.textContent,'Ativar habilidade');assert.equal(f.d.querySelector('[data-efeito-racial="olho-ilusao"]'),null);
}finally{await f.close()}});
test('V97: missing SQL warns and fails closed',async()=>{const f=await fixture('jogador','Uchiha',2,null,false,false);try{
 await until(()=>f.d.querySelector('.uchiha-banco-v97'));const b=f.d.querySelector('[data-chave-racial="sharingan"] .usar-habilidade');b.click();await until(()=>f.d.querySelector('#mensagem').textContent.includes('UCHIHA-HABILIDADES-V97'));assert.equal(b.textContent,'Ativar habilidade');assert.equal(f.reloads,0);
}finally{await f.close()}});
test('V97: realtime activation patches controls and icons without replacing the card',async()=>{const f=await fixture();try{
 const card=f.d.querySelector('[data-chave-racial="olho-ilusao"]'),h=f.habilidades().find(h=>h.chave_racial==='olho-ilusao');f.estadosUchiha.set('olho-ilusao',true);await f.emit('habilidades_personagem',{...h,ativa:true});assert.equal(card.querySelector('.usar-habilidade').textContent,'Desativar habilidade');assert.equal(f.d.querySelector('[data-chave-racial="olho-ilusao"]'),card);assert.ok(f.d.querySelector('[data-efeito-racial="olho-ilusao"]'));
}finally{await f.close()}});
test('V97: regression closes Mangekyou menu and removes locked powers',async()=>{const f=await fixture('mestre','Uchiha',4);try{
 f.d.querySelector('[data-chave-racial="olhos-choram-sangue"] .usar-habilidade').click();await until(()=>f.d.querySelector('.uchiha-menu-v97[open]'));f.row.etapa_raca=1;f.api.atualizar(f.row);await until(()=>!f.d.querySelector('.uchiha-menu-v97'));await until(()=>!f.d.querySelector('[data-chave-racial="olhos-choram-sangue"]'));assert.ok(f.d.querySelector('[data-chave-racial="sharingan"]'));
}finally{await f.close()}});
test('V97: generated art and vector ornaments resolve under root and repository prefix',()=>{
 const keys=['sharingan','olho-ilusao','copia-carmesim','copia-carmesim-aprimorada','previsao-futuro','olhos-choram-sangue','susanoo','kamui','amaterasu'];
 for(const key of keys){const file=path.join(ROOT,'assets/uchiha/habilidades/'+key+'-v97.webp'),bytes=fs.readFileSync(file);assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.ok(bytes.length>20000);}
 for(const prefix of ['','/RPG_Abismo_Oficial']){const w=new Window({url:'https://test.example'+prefix+'/rpg/jogadores/ficha/index.html'});w.document.body.dataset.rpg='abismo';Object.defineProperty(w.document,'currentScript',{value:{src:'https://test.example'+prefix+'/uchiha-habilidades-v97.js?v=97'}});w.eval(fs.readFileSync(path.join(ROOT,'uchiha-habilidades-v97.js'),'utf8'));const a=w.RPG_UCHIHA.arte({origem_habilidade:'racial',raca_origem:'Uchiha',chave_racial:'susanoo'},{raca:'Uchiha',etapa_raca:4});assert.equal(new URL(a.url).pathname,prefix+'/assets/uchiha/habilidades/susanoo-v97.webp');void w.happyDOM.close();}
 for(const name of ['kunai','shuriken'])assert.match(fs.readFileSync(path.join(ROOT,'assets/uchiha/ornamentos/'+name+'-v97.svg'),'utf8'),/<svg/);
});
