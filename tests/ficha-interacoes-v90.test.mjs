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
test('V116 perícia Kagune nas duas fichas: exposição libera a linha, edição não grava bônus nela',async()=>{for(const role of ['jogador','mestre']){const f=await fixture(role,'Ghoul',1);try{const row=f.d.querySelector('#lista-pericias [data-ataque-kagune-v116]');assert.ok(row);assert.equal(row.disabled,true);f.row.estado_racial.kagune_ativa=true;f.api.atualizar(f.row);await f.w.RPG_ATAQUE_KAGUNE_V114.atualizar();await until(()=>!row.disabled);assert.equal(row.children[2].textContent,'1d6 + FOR');if(role==='mestre'){f.d.querySelector('#editar-personagem').click();assert.equal(row.querySelector('input'),null);assert.equal(f.rpcCalls.some(x=>x.name==='atacar_kagune_v114'),false)}else{row.click();await until(()=>f.rpcCalls.some(x=>x.name==='atacar_kagune_v114'));assert.equal(f.rpcCalls.some(x=>x.name==='definir_habilidade_ativa'),false)}assert.equal(f.reloads,0)}finally{await f.close()}}});
test('V114 Ataque de Kagune integrado: jogador e Mestre têm card ilustrado e não ativam efeito genérico',async()=>{for(const role of ['jogador','mestre']){const f=await fixture(role,'Ghoul',1);try{f.d.querySelector('[data-aba="habilidades"]').click();const card=f.d.querySelector('[data-chave-racial="ataque-kagune"]');assert.ok(card);assert.match(card.querySelector('img').src,/expor-kagune-2.webp/);const b=card.querySelector('.usar-habilidade');await until(()=>b.disabled&&b.title.includes('Exponha'));const note=f.d.querySelector('textarea[name="anotacoes"],textarea[data-field="anotacoes"]');note.value='Nota de combate não salva';f.row.estado_racial.kagune_ativa=true;f.api.atualizar(f.row);await f.w.RPG_ATAQUE_KAGUNE_V114.atualizar();await until(()=>!b.disabled);b.click();await until(()=>f.rpcCalls.some(x=>x.name==='atacar_kagune_v114'));assert.equal(f.rpcCalls.some(x=>x.name==='definir_habilidade_ativa'),false);assert.equal(note.value,'Nota de combate não salva');assert.equal(f.d.querySelector('#painel-habilidades').hidden,false);assert.equal(f.reloads,0);assert.deepEqual(f.errors,[])}finally{await f.close()}}});

test('V110 Kitsune nas fichas completas: arte, custo e estado sem reload nas duas funções',async()=>{
 for(const role of ['jogador','mestre']){const f=await fixture(role,'Kitsune',1);try{
  await until(()=>f.w.RPG_KITSUNE?.estado?.pronto);f.d.querySelector('[data-aba="habilidades"]').click();
  const note=f.d.querySelector('textarea[name="anotacoes"],textarea[data-field="anotacoes"]');note.value='Texto não salvo preservado';
  const card=f.d.querySelector('[data-chave-racial="raposas-flamejantes"]');assert.ok(card);assert.match(card.querySelector('img').src,/raposas-flamejantes-v110.webp/);assert.equal(f.d.querySelectorAll('[data-origem="racial"]').length,10);
  card.querySelector('.usar-habilidade').click();await until(()=>f.d.querySelector('.kitsune-dialog-v110'));
  f.d.querySelector('.kitsune-dialog-v110 [name="confirmacao"]').checked=true;f.d.querySelector('.kitsune-dialog-v110 form').dispatchEvent(new f.w.Event('submit',{cancelable:true,bubbles:true}));
  await until(()=>!f.d.querySelector('.kitsune-dialog-v110'));assert.equal(f.row.estado_racial.kitsune.caudas,3);assert.equal(f.d.querySelector('#painel-habilidades').hidden,false);assert.equal(note.value,'Texto não salvo preservado');assert.equal(f.reloads,0);assert.deepEqual(f.errors,[]);
 }finally{await f.close()}}
});
test('V112 Kitsune evoluída: fichas de jogador e Mestre filtram até linhas antigas do banco',async()=>{
 for(const role of ['jogador','mestre']){const f=await fixture(role,'Kitsune',3);try{
  await until(()=>f.w.RPG_KITSUNE?.estado?.pronto);f.d.querySelector('[data-aba="habilidades"]').click();
  assert.equal(f.d.querySelectorAll('[data-origem="racial"]').length,11);
  for(const key of ['hiraishin','raposas-flamejantes','raposa-traicoeira','protecao-raposa'])assert.equal(f.d.querySelector('[data-chave-racial="'+key+'"]'),null);
  for(const key of ['hiraishin-iryo','tempestade-flamejante','mundo-mentira','blindagem-nove-caudas'])assert.match(f.d.querySelector('[data-chave-racial="'+key+'"] img').src,new RegExp(key+'-v110.webp'));
  assert.match(f.d.querySelector('#lista-habilidades').textContent,/Barreira/);assert.equal(f.d.querySelector('[data-mestre]').hidden,role!=='mestre');assert.equal(f.reloads,0);assert.deepEqual(f.errors,[]);
 }finally{await f.close()}}
});
test('V110 Mestre: Vida máxima derivada fica somente leitura no editor',async()=>{const f=await fixture('mestre','Ghoul',1);try{assert.match(f.d.querySelector('.resistencia-vida-v110').textContent,/15 \+ \(5 ×/);f.d.querySelector('#editar-personagem').click();assert.equal(f.d.querySelector('[data-field="vida_max"]').readOnly,true)}finally{await f.close()}});

test('V109 inventário integrado: corações antigos e novos usam a arte exclusiva nas duas fichas',async()=>{
 for(const role of ['jogador','mestre']){const f=await fixture(role,'Vampiro',2,null,false,true,[{id:'coracao-antigo',nome:'Coração de Sangue',vampiro_sangue_v107:37,foto_path:'arte-antiga.webp',bonus:'37/50'},{id:'espada',nome:'Espada comum',foto_path:'espada.webp'}]);try{
  f.d.querySelector('[data-aba="inventario"]').click();
  const heart=f.d.querySelector('.slot-item.coracao-sangue-v109');assert.ok(heart);assert.match(heart.querySelector('img').src,/assets\/vampiro\/itens\/coracao-sangue-v109.webp/);assert.equal(heart.querySelector('img').alt,'Coração de Sangue — 37/50');assert.equal(f.d.querySelectorAll('.coracao-sangue-v109').length,1);assert.equal(f.d.querySelectorAll('.slot-item:not(.slot-vazio)').length,2);assert.equal(f.d.querySelector('#painel-inventario').hidden,false);assert.equal(f.reloads,0);
 }finally{await f.close()}}
});

test('V108 Mestre: reset integrado mantém a aba, identidade e habilidade comum sem recarregar',async()=>{
 const f=await fixture('mestre','Ghoul',2);try{
  f.d.querySelector('[data-aba="descricao"]').click();
  await until(()=>f.d.querySelector('[data-reset-ficha-v108]'));
  f.d.querySelector('[data-reset-ficha-v108]').click();
  const input=f.d.querySelector('dialog [name=confirmacao]'),check=f.d.querySelector('dialog [name=ciencia]');
  input.value='RESETAR';input.dispatchEvent(new f.w.Event('input'));check.checked=true;check.dispatchEvent(new f.w.Event('change'));
  f.d.querySelector('.reset-modal-v108 form').dispatchEvent(new f.w.Event('submit',{cancelable:true,bubbles:true}));
  await until(()=>f.rpcCalls.some(c=>c.name==='resetar_ficha_mestre_v108')&&!f.d.querySelector('.reset-modal-v108'));
  assert.equal(f.row.raca,null);assert.equal(f.row.origem,null);assert.equal(f.api.personagem.nivel,0);assert.equal(f.row.pontos_atributo,5);
  assert.equal(f.d.querySelector('[data-field="origem"]').value,'');assert.equal(f.d.querySelector('[data-field="historia"]').value,'Texto salvo');
  assert.equal(f.d.querySelector('#painel-descricao').hidden,false);assert.equal(f.d.querySelector('[data-chave-racial="controle-kagune"]'),null);
  assert.ok(f.d.querySelector('[data-id="comum"], [data-habilidade-id="comum"]')||f.d.querySelector('#lista-habilidades').textContent.includes('Barreira'));
  assert.equal(f.reloads,0);assert.deepEqual(f.errors,[]);
 }finally{await f.close()}
});

test('V103 mestre: marca e encerra sangue sem reload, perda imediata ou apagar notas',async()=>{
 const f=await fixture('mestre','Ghoul',1);try{
  f.d.querySelector('[data-aba="habilidades"]').click();
  const note=f.d.querySelector('textarea[name="anotacoes"],textarea[data-field="anotacoes"]');note.value='Preservar história';
  const card=f.d.querySelector('[data-chave-racial="fome-descontrolada"]'),button=card.querySelector('[data-sangue-ghoul-v103]'),san=f.row.sanidade_atual;
  assert.equal(button.hidden,false);assert.match(card.querySelector('.habilidade-descricao-v85').textContent,/presencia sangue/);
  button.click();await until(()=>f.row.presenciando_sangue_v103===true&&!button.disabled);
  assert.equal(passivaVisivel(f,'fome-descontrolada'),true);assert.equal(f.row.estado_racial.kagune_ativa,false);assert.equal(f.row.sanidade_atual,san);
  assert.equal(button.getAttribute('aria-pressed'),'true');assert.match(button.textContent,/Encerrar/);
  button.click();await until(()=>f.row.presenciando_sangue_v103===false&&!button.disabled);
  assert.equal(passivaVisivel(f,'fome-descontrolada'),false);assert.equal(f.row.sanidade_atual,san);
  assert.equal(note.value,'Preservar história');assert.equal(f.d.querySelector('#painel-habilidades').hidden,false);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('V103 jogador: vê sangue marcado em tempo real, mas não pode alterar a condição',async()=>{
 const f=await fixture('jogador','Ghoul',0);try{
  assert.equal(f.d.querySelector('[data-sangue-ghoul-v103]'),null);
  f.row.estado_racial={kagune_ativa:true,kagunes_expostas:1};f.api.atualizar(f.row);assert.equal(passivaVisivel(f,'fome-descontrolada'),false);
  f.row.presenciando_sangue_v103=true;f.row.estado_racial={kagune_ativa:false};await f.emit('personagens',f.row);
  assert.equal(passivaVisivel(f,'fome-descontrolada'),true);assert.equal(f.d.querySelector('[data-sangue-ghoul-v103]'),null);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('V103 mestre: falha ao marcar sangue não inventa condição nem bloqueia botão',async()=>{
 const f=await fixture('mestre','Ghoul',0);try{
  f.fail('definir_presenca_sangue_v103');const button=f.d.querySelector('[data-sangue-ghoul-v103]');button.click();
  await until(()=>!button.disabled&&f.d.querySelector('#mensagem').textContent.includes('Falha simulada'));
  assert.equal(passivaVisivel(f,'fome-descontrolada'),false);assert.equal(f.row.presenciando_sangue_v103,undefined);assert.equal(f.reloads,0);
 }finally{await f.close()}
});

async function fixture(role='jogador',race='Ghoul',stage=0,stored=null,combat=false,banco=true,itens=[]) {
  const section=role==='mestre'?'mestre':'jogadores';
  const w=new Window({url:`https://test.example/rpg/${section}/ficha/index.html?id=teste&campanha=Testes`,settings:{enableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,disableCSSFileLoading:true,enableImageFileLoading:false,suppressInsecureJavaScriptEnvironmentWarning:true}});
  const d=w.document;
  let row={id:'teste',usuario_id:'usuario',rpg:'abismo',campanha:'Testes',nome:'Teste',origem:'Nerd',raca:race,etapa_raca:stage,agilidade:4,forca:4,resistencia:4,apt_magica:3,presenca:3,nivel:1,experiencia:17,pontos_atributo:0,vida_atual:8,vida_max:15,energia_atual:12,energia_max:15,sanidade_atual:80,sanidade_max:100,defesa:4,estado_racial:{kagune_ativa:false},historia:'Texto salvo',personalidade:'Calmo',objetivos:'Explorar',anotacoes:'Anotação salva'};
  let failRpc=null,failRead=false,failAfterWrite=false,confronto=combat?{id:'combate',personagem_a_id:'teste',ativo:true,versao:1,pendente:false}:null;
  const rpcCalls=[],channels=[],errors=[];
  let bancoAtualizado=banco;
  const comum={id:'comum',personagem_id:'teste',nome:'Barreira',origem_habilidade:'comum',categoria_magica:'magia',tipo_uso:'acao',duracao:'3 turnos',recarga:'2 turnos',ativa:false};
  let ataqueEmDefesa=false,rodada=1,tentativa=null,rodadaAtiva=null,dadoVontade=17,perdaRodada=0;
  const vontadeStatus=()=>({possui:row.raca==='Ghoul'&&row.etapa_raca>=2,ativa:row.raca==='Ghoul'&&row.etapa_raca>=2&&rodadaAtiva===rodada,rodada,rodada_combate:rodada,recarga_restante:Math.max(0,(tentativa??-3)+3-rodada),disponivel:tentativa===null||tentativa+3<=rodada,confronto_id:confronto?.ativo?confronto.id:null,pode_avancar:!confronto?.ativo});
  const passivas=()=>row.raca!=='Ghoul'||bancoAtualizado!==true?[]:[['dieta-humanos','Dieta de Humanos',0],['fome-descontrolada','Fome Descontrolada',0],['regeneracao-natural','Regeneração Natural',0],['instinto-canibal','Instinto Canibal',0],['descontrolado','Descontrolado',0],['fera-enjaulada','Fera Enjaulada',2,2],['predador-completo','Predador Completo',3]].filter(([, ,min,max])=>row.etapa_raca>=min&&(max===undefined||row.etapa_raca<=max)).map(([key,nome])=>({id:key,personagem_id:'teste',nome,origem_habilidade:'racial',raca_origem:'Ghoul',chave_racial:key,categoria_magica:'tecnica',tipo_uso:'passiva',duracao:'Condicional ou permanente',recarga:'Automática',passiva:true,ativa:true,protegida:true}));
  const habilidades=()=>[...(row.raca==='Ghoul'?[{id:'ataque-kagune',personagem_id:'teste',nome:'Ataque de Kagune',origem_habilidade:'racial',raca_origem:'Ghoul',chave_racial:'ataque-kagune',categoria_magica:'tecnica',tipo_uso:'acao',duracao:'Ataque e defesa do alvo',protegida:true},{id:'kagune',personagem_id:'teste',nome:'Expor Kagune',origem_habilidade:'racial',raca_origem:'Ghoul',chave_racial:'controle-kagune',categoria_magica:'tecnica',tipo_uso:'acao_reacao',duracao:'Enquanto estiver exposta',recarga:'Sem recarga',protegida:true},...(row.etapa_raca>=1?[{id:'salto',personagem_id:'teste',nome:'Salto de Kagune',origem_habilidade:'racial',raca_origem:'Ghoul',chave_racial:'salto-kagune',categoria_magica:'tecnica',tipo_uso:'acao',duracao:'Instantânea',protegida:true}]:[]),...(row.etapa_raca>=2?[{id:'vontade',personagem_id:'teste',nome:'Vontade Humana',origem_habilidade:'racial',raca_origem:'Ghoul',chave_racial:'vontade-humana',categoria_magica:'tecnica',tipo_uso:'acao',duracao:'Até o fim da rodada atual',recarga:'3 rodadas',passiva:false,ativa:false,protegida:true}]:[])]:[]),...(row.raca==='Kitsune'?Object.values(w.RPG_KITSUNE_CATALOGO_V110||{}).filter(x=>x.min<=row.etapa_raca).map(x=>({id:x.chave,personagem_id:'teste',chave_racial:x.chave,nome:x.nome,origem_habilidade:'racial',raca_origem:'Kitsune',categoria_magica:'tecnica',tipo_uso:x.uso,passiva:x.uso==='passiva',protegida:true})):[]),comum];
  function query(table){
    const q={};let change=null,applied=false;
    for(const name of ['select','eq','neq','order','limit','in','or'])q[name]=()=>q;
    q.update=value=>{change=value;return q};q.insert=q.delete=()=>q;
    const resolve=(single=false)=>{
      if(table==='personagens'&&failRead){failRead=false;return {data:null,error:{message:'Falha de leitura simulada'}}}
      if(change&&!applied&&table==='personagens'){Object.assign(row,change);applied=true}
      const data=table==='personagens'?[row]:table==='itens_personagem'?itens:table==='habilidades_personagem'?[...habilidades().map(h=>h.chave_racial==='salto-kagune'?{...h,tipo_uso:bancoAtualizado===true?'acao_reacao':'acao'}:h),...passivas()]:table==='confrontos'&&confronto?[confronto]:[];
      return {data:clone(single?(data[0]||null):data),error:null};
    };
    q.maybeSingle=q.single=async()=>resolve(true);q.then=(a,b)=>Promise.resolve(resolve()).then(a,b);return q;
  }
  const cliente={from:query,storage:{from:()=>({createSignedUrl:async()=>({data:{signedUrl:'https://test.example/photo.webp'}}),upload:async()=>({error:null})})},removeChannel:async()=>{},channel:()=>{const c={listeners:[],on(event,filter,cb){c.listeners.push({filter,cb});return c},subscribe:()=>c};channels.push(c);return c},rpc:async(name,args)=>{
    rpcCalls.push({name,args});await pause();
    if(failRpc===name){failRpc=null;return {data:null,error:{message:'Falha simulada'}}}
    let data=null;
    if(name==='sincronizar_habilidades_raciais'&&bancoAtualizado==='lento'){await new Promise(r=>setTimeout(r,80));bancoAtualizado=true}
    if(name==='obter_configuracao_ghoul_v94'){if(bancoAtualizado!==true)return {data:null,error:{message:'Could not find function obter_configuracao_ghoul_v94 in schema cache'}};data={versao:94,ok:true,aplica:row.raca==='Ghoul',passivas:passivas().length}}
    if(name==='obter_vontade_humana_v92')data=vontadeStatus();
    if(name==='ativar_vontade_humana_v92'){
      if(!vontadeStatus().disponivel)return {data:null,error:{message:'Em recarga'}};
      tentativa=rodada;rodadaAtiva=dadoVontade>=17?rodada:null;const restaurado=dadoVontade>=17?perdaRodada:0;row.sanidade_atual+=restaurado;perdaRodada=0;
      data={...vontadeStatus(),dado:dadoVontade,sucesso:dadoVontade>=17,restaurado};
    }
    if(name==='avancar_rodada_racial_v92'){rodada++;data=vontadeStatus()}
    if(name==='definir_presenca_sangue_v103'){if(role!=='mestre')return {data:null,error:{message:'Somente o Mestre'}};row.presenciando_sangue_v103=args.presenciando;data=clone(row)}
    if(name==='nome_jogador_da_ficha')data='Jogador de teste';
    if(name==='obter_ataque_kagune_v114'||name==='atacar_kagune_v114'){if(name==='atacar_kagune_v114')ataqueEmDefesa=true;const exposta=row.estado_racial?.kagune_ativa===true;data={versao:114,aplica:true,personagem_id:'teste',personagem:clone(row),confronto:{tipo:'duelo',id:'combate',modo:'facilitado'},marca:'combate:1',disponivel:exposta&&!ataqueEmDefesa,motivo:!exposta?'Exponha a Kagune para atacar.':'Aguarde seu turno de ataque.',...(name==='atacar_kagune_v114'?{combate_evento:{tipo:'ataque',pericia:'Ataque de Kagune',dados:[14],bonus:0,total:14},mensagem:'Ataque registrado. Aguardando defesa.'}:{})}}
    if(name==='obter_kitsune_v110'||name==='usar_kitsune_v110'){
      row.estado_racial.kitsune=row.estado_racial.kitsune||{caudas:[2,4,6,9][row.etapa_raca],feridas:0,forma:'corporal',reserva:0,rodada:1,sessao:1,recargas:{},usos:{},jardim_sessao:null};
      if(name==='usar_kitsune_v110'){const h=w.RPG_KITSUNE_CATALOGO_V110[args.habilidade_alvo];row.estado_racial.kitsune.caudas-=h.caudas;row.energia_atual-=h.pm}
      data={versao:110,pronto:true,aplica:true,mestre:role==='mestre',personagem:clone(row),estado:clone(row.estado_racial.kitsune),max_caudas:[2,4,6,9][row.etapa_raca],confronto:null};
    }
    if(name==='resetar_ficha_mestre_v108'){
      Object.assign(row,{nivel:0,experiencia:0,pontos_atributo:5,agilidade:0,forca:0,apt_magica:0,presenca:0,resistencia:0,raca:null,origem:null,etapa_raca:0,estado_racial:{},bonus_pericias:{},vida_atual:15,vida_max:15,energia_atual:0,energia_max:0,sanidade_atual:100,sanidade_max:100,defesa:10,historico_reset_em_v108:'2026-12-15T12:00:00Z'});
      data={versao:108,personagem:clone(row),mensagem:'Ficha resetada.'};
    }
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
  for(const file of ['ghoul-passivas-v93.js','racas-visuais-v89.js','ficha-interacoes-v90.js','progressao-racial-v62.js','sistema-racial-v87.js','vontade-humana-v92.js',role==='mestre'?'mestre-ficha-completa.js':'personagem.js'])evaluate(file);
  d.dispatchEvent(new w.Event('DOMContentLoaded'));
  await until(()=>d.querySelector('#form-dados.dados-novos')&&d.querySelector('.progressao-racial-v62')&&d.querySelector('#fantasma-ficha-v90')&&d.querySelector('.habilidade-v85'));
  await pause();
  const emit=async(table,data)=>{for(const c of channels)for(const l of c.listeners)if(l.filter.table===table)await l.cb({new:clone(data)})};
  return {w,d,api:w.RPG_FICHA_ESTADO,get row(){return row},rpcCalls,errors,get reloads(){return reloads},fail:name=>{failRpc=name},failRead:()=>{failRead=true},failAfterWrite:()=>{failAfterWrite=true},emit,setConfronto:value=>{confronto=value},setBanco:value=>{bancoAtualizado=value},setDado:dado=>{dadoVontade=dado},setPerda:perda=>{perdaRodada=perda},advanceServer:()=>{rodada++},nextRound:async()=>{rodada++;await w.RPG_VONTADE_HUMANA.atualizarStatus()},async close(){await w.happyDOM.close()}};
}

for(const role of ['jogador','mestre']) {
 test(`${role}: V92 arts load, Vontade isn't passive, and success refunds sanity without reload`,async()=>{
  const f=await fixture(role,'Ghoul',2);try{
   const card=f.d.querySelector('[data-chave-racial="vontade-humana"]'),salto=f.d.querySelector('[data-chave-racial="salto-kagune"]');
   assert.match(card.querySelector('img').src,/vontade-humana-v92.webp$/);assert.match(salto.querySelector('img').src,/salto-kagune-v92.webp$/);assert.equal(card.classList.contains('passiva-v86'),false);assert.equal(f.d.querySelector('.mini-vontade-v92'),null);
   f.d.querySelector('[data-aba="habilidades"]').click();const notas=f.d.querySelector('textarea[name="anotacoes"],textarea[data-field="anotacoes"]');notas.value='Continuo escrevendo';
   const resultado=f.d.querySelector('#resultado-dados');resultado.textContent='Total: 19';f.setPerda(5);
   f.w.Math.random=()=>{throw Error('Não pode sortear Vontade no cliente')};
   const {button,roll}=await rolarHumana(f,17);assert.match(f.d.querySelector('.vontade-resultado-v92').textContent,/17.*SUCESSO.*5 Sanidade/);
   assert.equal(f.row.sanidade_atual,85);assert.equal(f.rpcCalls.filter(c=>c.name==='ativar_vontade_humana_v92').length,1);
   assert.ok(f.d.querySelector('.mini-vontade-v92 img'));assert.equal(f.d.querySelector('.mini-vontade-v92 small'),null);
   assert.equal(f.d.querySelector('[data-chave-racial="vontade-humana"]'),card);assert.equal(notas.value,'Continuo escrevendo');assert.equal(resultado.textContent,'Total: 19');assert.equal(f.d.querySelector('#painel-habilidades').hidden,false);
   roll.click();assert.equal(button.disabled,true);assert.equal(f.reloads,0);assert.deepEqual(f.errors,[]);
  }finally{await f.close()}
 });
 test(`${role}: V92 effect expires, cooldown survives status refresh and returns at round N+3`,async()=>{
  const f=await fixture(role,'Ghoul',2);try{
   const {button,roll}=await rolarHumana(f);roll.click();await f.w.RPG_VONTADE_HUMANA.atualizarStatus();assert.equal(button.disabled,true);
   await f.nextRound();assert.equal(f.d.querySelector('.mini-vontade-v92'),null);assert.match(button.textContent,/2 rodada/);
   await f.nextRound();assert.match(button.textContent,/1 rodada/);assert.equal(button.disabled,true);
   await f.nextRound();assert.match(button.textContent,/Rolar Vontade/);assert.equal(button.disabled,false);assert.equal(f.reloads,0);
  }finally{await f.close()}
 });
 test(`${role}: V92 passing overrides three-Kagune blocks and zero-sanity defenses, but only this round`,async()=>{
  const f=await fixture(role,'Ghoul',2);try{
   f.row.sanidade_atual=0;f.row.estado_racial={kagune_ativa:true,kagunes_expostas:3};f.api.atualizar(f.row);
   assert.equal(await f.w.RPG_RACIAL.autorizarAcao('habilidade',{chave_racial:'vontade-humana'}),true);
   const {roll}=await rolarHumana(f);roll.click();
   for(const tipo of ['defesa','item','habilidade'])assert.equal(await f.w.RPG_RACIAL.autorizarAcao(tipo),true);
   await f.nextRound();assert.equal(await f.w.RPG_RACIAL.autorizarAcao('defesa'),false);assert.equal(f.reloads,0);
  }finally{await f.close()}
 });
}
test('V92: failed 16 never enables powers, consumes cooldown and offers no generic toggle',async()=>{
 const f=await fixture('jogador','Ghoul',2);try{
  f.row.estado_racial={kagune_ativa:true};f.api.atualizar(f.row);const {roll,button}=await rolarHumana(f,16);
  assert.match(f.d.querySelector('.vontade-resultado-v92').textContent,/16.*FALHA/);assert.equal(f.d.querySelector('.mini-vontade-v92'),null);roll.click();assert.match(button.textContent,/3 rodada/);assert.equal(button.disabled,true);
  assert.equal(await f.w.RPG_RACIAL.autorizarAcao('item'),false);assert.equal(f.rpcCalls.filter(c=>c.name==='definir_habilidade_ativa').length,0);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('V92: cancellation does not roll or consume the attempt',async()=>{
 const f=await fixture('jogador','Ghoul',2);try{
  const b=f.d.querySelector('[data-chave-racial="vontade-humana"] .usar-habilidade');b.click();await until(()=>f.d.querySelector('.vontade-modal-v92'));f.d.querySelector('.vontade-modal-v92 [data-cancelar]').click();assert.equal(b.disabled,false);assert.equal(f.rpcCalls.filter(c=>c.name==='ativar_vontade_humana_v92').length,0);
 }finally{await f.close()}
});
test('V92: a failed request cannot be retried inside the same dialog',async()=>{
 const f=await fixture('jogador','Ghoul',2);try{
  f.fail('ativar_vontade_humana_v92');const {roll}=await rolarHumana(f);assert.match(f.d.querySelector('.vontade-resultado-v92').textContent,/Falha simulada/);roll.click();assert.equal(f.rpcCalls.filter(c=>c.name==='ativar_vontade_humana_v92').length,1);assert.equal(f.d.querySelector('.vontade-modal-v92'),null);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('V94: Salto still needs actual exposure in the fourth form, even with Vontade',async()=>{
 const f=await fixture('jogador','Ghoul',3);try{
  f.row.sanidade_atual=0;f.api.atualizar(f.row);const {roll}=await rolarHumana(f);roll.click();assert.equal(await f.w.RPG_RACIAL.autorizarAcao('habilidade',{chave_racial:'salto-kagune'}),false);f.row.estado_racial={kagune_ativa:true,kagunes_expostas:4};f.api.atualizar(f.row);assert.equal(await f.w.RPG_RACIAL.autorizarAcao('habilidade',{chave_racial:'salto-kagune'}),true);
 }finally{await f.close()}
});
test('V92: missing SQL fails closed with an actionable configuration message',async()=>{
 const f=await fixture('jogador','Ghoul',2);try{
  f.fail('obter_vontade_humana_v92');await f.w.RPG_VONTADE_HUMANA.atualizarStatus();const b=f.d.querySelector('[data-chave-racial="vontade-humana"] .usar-habilidade');assert.equal(b.disabled,true);assert.equal(f.w.RPG_VONTADE_HUMANA.ativa,false);assert.match(b.textContent,/Configuração/);
 }finally{await f.close()}
});
test('V92: manual round control works in training without changing the active tab',async()=>{
 const f=await fixture('mestre','Ghoul',2);try{
  const {roll}=await rolarHumana(f);roll.click();f.d.querySelector('[data-aba="descricao"]').click();const b=f.d.querySelector('.vontade-estado-v92 button');assert.equal(b.hidden,false);b.click();await until(()=>!b.disabled);assert.equal(f.w.RPG_VONTADE_HUMANA.ativa,false);assert.equal(f.w.RPG_VONTADE_HUMANA.status.recarga_restante,2);assert.equal(f.d.querySelector('#painel-descricao').hidden,false);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('V92: a round advanced in another sheet expires the icon through realtime, without refresh',async()=>{
 const f=await fixture('jogador','Ghoul',2);try{
  const {roll,button}=await rolarHumana(f);roll.click();assert.ok(f.d.querySelector('.mini-vontade-v92'));f.advanceServer();await f.emit('ghoul_vontade_v92',{personagem_id:'teste'});assert.equal(f.w.RPG_VONTADE_HUMANA.ativa,false);assert.equal(f.d.querySelector('.mini-vontade-v92'),null);assert.match(button.textContent,/2 rodada/);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
for(const role of ['jogador','mestre']){
 test(`${role}: V93 passives have independent art and cannot be clicked to gain healing`,async()=>{
  const f=await fixture(role,'Ghoul',2);try{
   await until(()=>f.d.querySelector('.cartao-habilidade[data-chave-racial="fera-enjaulada"]'));
   const keys=['dieta-humanos','fome-descontrolada','regeneracao-natural','instinto-canibal','descontrolado','fera-enjaulada'],urls=[];
   const antes=f.rpcCalls.length,vida=f.row.vida_atual,sanidade=f.row.sanidade_atual;
   for(const key of keys){const card=f.d.querySelector('.cartao-habilidade[data-chave-racial="'+key+'"]'),button=card.querySelector('.usar-habilidade');assert.equal(button.disabled,!(role==='mestre'&&key==='fome-descontrolada'));assert.ok(card.classList.contains('passiva-v86'));assert.equal(card.querySelector('.editar-recurso-jogador'),null);urls.push(card.querySelector('img').src);if(!(role==='mestre'&&key==='fome-descontrolada'))button.click()}
   assert.equal(new Set(urls).size,6);assert.equal(f.row.vida_atual,vida);assert.equal(f.row.sanidade_atual,sanidade);assert.equal(f.rpcCalls.length,antes);assert.ok(passivaVisivel(f,'regeneracao-natural'));assert.ok(passivaVisivel(f,'dieta-humanos'));assert.equal(passivaVisivel(f,'fome-descontrolada'),false);assert.equal(f.reloads,0);
  }finally{await f.close()}
 });
 test(`${role}: V93 sanity thresholds update icons in place without changing tab or notes`,async()=>{
  const f=await fixture(role,'Ghoul',2);try{
   f.d.querySelector('[data-aba="habilidades"]').click();const card=f.d.querySelector('.cartao-habilidade[data-chave-racial="instinto-canibal"]'),note=f.d.querySelector('textarea[name="anotacoes"],textarea[data-field="anotacoes"]');note.value='Não perder';
   for(const [sanidade,instinto,descontrole]of [[30,false,false],[29,true,false],[1,true,false],[0,false,true],[80,false,false]]){f.row.sanidade_atual=sanidade;f.api.atualizar(f.row);assert.equal(passivaVisivel(f,'instinto-canibal'),instinto);assert.equal(passivaVisivel(f,'descontrolado'),descontrole);assert.equal(card.querySelector('.usar-habilidade').textContent.includes('inativa'),!instinto)}
   assert.equal(f.d.querySelector('.cartao-habilidade[data-chave-racial="instinto-canibal"]')===card,true);assert.equal(note.value,'Não perder');assert.equal(f.d.querySelector('#painel-habilidades').hidden,false);assert.equal(f.reloads,0);
  }finally{await f.close()}
 });
 test(`${role}: V103 blood and Vontade change conditional passive images immediately`,async()=>{
  const f=await fixture(role,'Ghoul',2);try{
   f.row.sanidade_atual=20;f.row.presenciando_sangue_v103=true;f.row.estado_racial={kagune_ativa:true,kagunes_expostas:3};f.api.atualizar(f.row);
   for(const key of ['fome-descontrolada','fera-enjaulada','instinto-canibal'])assert.equal(passivaVisivel(f,key),true);
   const {roll}=await rolarHumana(f,17);roll.click();
   for(const key of ['fome-descontrolada','fera-enjaulada','instinto-canibal'])assert.equal(passivaVisivel(f,key),false);
   assert.ok(passivaVisivel(f,'regeneracao-natural'));assert.ok(f.d.querySelector('.mini-vontade-v92'));
   await f.nextRound();for(const key of ['fome-descontrolada','fera-enjaulada','instinto-canibal'])assert.equal(passivaVisivel(f,key),true);assert.equal(f.reloads,0);
  }finally{await f.close()}
 });
}
test('V93: final form replaces Fera with Predador and preserves the original Kagune miniature',async()=>{
 const f=await fixture('jogador','Ghoul',3);try{
  assert.equal(f.d.querySelector('.cartao-habilidade[data-chave-racial="fera-enjaulada"]'),null);assert.ok(passivaVisivel(f,'predador-completo'));assert.equal(f.d.querySelector('.mini-kagune-v91'),null);assert.equal(passivaVisivel(f,'fome-descontrolada'),false);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('V93: Salto card and its use message both say Ação/Reação',async()=>{
 const f=await fixture('jogador','Ghoul',1);try{
  f.row.estado_racial={kagune_ativa:true};f.api.atualizar(f.row);const card=f.d.querySelector('.cartao-habilidade[data-chave-racial="salto-kagune"]');assert.equal(card.querySelector('.habilidade-selo-v85.uso').textContent,'Ação/Reação');card.querySelector('.usar-habilidade').click();await until(()=>f.d.querySelector('#mensagem').textContent.includes('preparada'));assert.match(f.d.querySelector('#mensagem').textContent,/Ação\/Reação/);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
for(const role of ['jogador','mestre']){
 test(`${role}: V94 exposure is manual, zeroes sanity and doesn't turn permanent bonuses off`,async()=>{
  const f=await fixture(role,'Ghoul',3);try{
   const card=f.d.querySelector('.cartao-habilidade[data-chave-racial="controle-kagune"]'),b=card.querySelector('.usar-habilidade'),roll=f.d.querySelector('#resultado-dados');roll.textContent='Total: 18';
   assert.equal(f.row.sanidade_atual,80);assert.equal(b.disabled,false);assert.match(b.textContent,/Expor 4/);assert.ok(passivaVisivel(f,'predador-completo'));assert.equal(f.d.querySelector('.mini-kagune-v91'),null);
   b.click();await until(()=>!b.disabled&&b.textContent==='Recolher Kagune');assert.equal(f.row.sanidade_atual,0);assert.equal(f.d.querySelector('#sanidade-ficha').textContent,'0 / 100');assert.ok(f.d.querySelector('.mini-kagune-v91[data-kagunes="4"]'));assert.ok(passivaVisivel(f,'predador-completo'));assert.equal(roll.textContent,'Total: 18');assert.equal(f.reloads,0);
   const {roll:humana}=await rolarHumana(f);humana.click();b.click();await until(()=>!b.disabled&&b.textContent.includes('Expor 4'));
   assert.equal(f.row.sanidade_atual,0);assert.equal(f.d.querySelector('.mini-kagune-v91'),null);assert.ok(passivaVisivel(f,'predador-completo'));assert.equal(f.reloads,0);
  }finally{await f.close()}
 });
 test(`${role}: V94 missing SQL has a visible warning and retry repairs displayed abilities`,async()=>{
  const f=await fixture(role,'Ghoul',3,null,false,false);try{
   await until(()=>f.d.querySelector('.ghoul-banco-v94'));const aviso=f.d.querySelector('.ghoul-banco-v94');assert.match(aviso.textContent,/Supabase/);assert.match(aviso.textContent,/GHOUL-CORRECAO-COMPLETA-V94/);
   assert.equal(f.d.querySelector('.cartao-habilidade[data-chave-racial="regeneracao-natural"]'),null);
   f.d.querySelector('.cartao-habilidade[data-chave-racial="controle-kagune"] .usar-habilidade').click();await until(()=>f.d.querySelector('#mensagem').textContent.includes('banco pendente'));assert.equal(f.rpcCalls.filter(c=>c.name==='alternar_kagune').length,0);assert.equal(f.row.sanidade_atual,80);
   f.setBanco(true);aviso.querySelector('button').click();await until(()=>!f.d.querySelector('.ghoul-banco-v94')&&f.d.querySelector('.cartao-habilidade[data-chave-racial="regeneracao-natural"]'));
   assert.equal(f.d.querySelector('.cartao-habilidade[data-chave-racial="salto-kagune"] .habilidade-selo-v85.uso').textContent,'Ação/Reação');assert.equal(f.reloads,0);
  }finally{await f.close()}
 });
}
test('V94: initial rendering waits for slow racial synchronization instead of missing its event',async()=>{
 const f=await fixture('jogador','Ghoul',2,null,false,'lento');try{
  assert.ok(f.d.querySelector('.cartao-habilidade[data-chave-racial="regeneracao-natural"]'));assert.ok(f.d.querySelector('.cartao-habilidade[data-chave-racial="fera-enjaulada"]'));assert.equal(f.d.querySelector('.ghoul-banco-v94'),null);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('V94: cancelling the four-Kagune warning does not change sanity or state',async()=>{
 const f=await fixture('jogador','Ghoul',3);try{
  f.w.confirm=()=>false;await f.w.RPG_RACIAL.alternarKagune();assert.equal(f.row.sanidade_atual,80);assert.equal(f.row.estado_racial.kagune_ativa,false);assert.equal(f.rpcCalls.filter(c=>c.name==='alternar_kagune').length,0);
 }finally{await f.close()}
});
test('V94: opening a fight with outdated SQL does not call the old automatic sanity wipe',async()=>{
 const f=await fixture('jogador','Ghoul',3,null,true,false);try{
  await until(()=>f.d.querySelector('#mensagem').textContent.includes('banco pendente'));assert.equal(f.rpcCalls.filter(c=>c.name==='processar_turno_racial').length,0);assert.equal(f.row.sanidade_atual,80);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
for(const role of ['jogador','mestre']) {
 test(`${role}: ghost cycles, storage persists, text/images are not made transparent`,async()=>{
  const f=await fixture(role);try{
   const ghost=f.d.querySelector('#fantasma-ficha-v90');assert.equal(f.d.body.dataset.transparenciaFicha,'75');
   for(const expected of [50,25,0,100,75]){ghost.click();assert.equal(f.d.body.dataset.transparenciaFicha,String(expected));assert.equal(f.d.body.style.getPropertyValue('--ficha-opacidade-v90'),String(expected/100));assert.equal(f.w.localStorage.getItem('rpg-transparencia-ficha-abismo'),String(expected))}
   assert.equal(f.reloads,0);assert.deepEqual(f.errors,[]);
  }finally{await f.close()}
 });
 test(`${role}: Kagune toggles twice without reload, replacing the card, losing the tab, roll or unsaved notes`,async()=>{
  const f=await fixture(role);try{
   f.d.querySelector('[data-aba="habilidades"]').click();
   const card=f.d.querySelector('[data-chave-racial="controle-kagune"]'),button=card.querySelector('.usar-habilidade'),roll=f.d.querySelector('#resultado-dados');roll.textContent='Total: 19';
   const notes=f.d.querySelector('textarea[name="anotacoes"],textarea[data-field="anotacoes"]');notes.value='Rascunho não salvo';
   const presenca=()=>f.d.querySelector('[data-atributo="presenca"] strong').textContent;
   assert.equal(presenca(),'6');button.click();button.click();
   await until(()=>button.textContent==='Recolher Kagune'&&!button.disabled);
   assert.equal(presenca(),'9');assert.equal(f.rpcCalls.filter(x=>x.name==='alternar_kagune').length,1);
   assert.ok(f.d.querySelector('.efeito-ativo-v87.kagune'));
   assert.match(f.d.querySelector('.estado-racial-v86 strong').textContent,/exposta/);
   button.click();await until(()=>button.textContent==='Expor Kagune'&&!button.disabled);
   assert.equal(presenca(),'6');assert.equal(f.d.querySelector('[data-chave-racial="controle-kagune"]'),card);
   assert.equal(f.d.querySelector('#resultado-dados'),roll);assert.equal(roll.textContent,'Total: 19');
   assert.equal(notes.value,'Rascunho não salvo');assert.equal(f.d.querySelector('#painel-habilidades').hidden,false);
   assert.equal(f.reloads,0);assert.deepEqual(f.errors,[]);
  }finally{await f.close()}
 });
 test(`${role}: ordinary ability activation retains card and updates icon; failures unlock the button`,async()=>{
  const f=await fixture(role);try{
   const button=[...f.d.querySelectorAll('.cartao-habilidade')].find(x=>x.querySelector('h2').textContent==='Barreira').querySelector('.usar-habilidade');
   button.click();await until(()=>button.textContent==='Desativar habilidade'&&!button.disabled);
   assert.ok([...f.d.querySelectorAll('.efeito-ativo-v87')].some(x=>x.title.includes('Barreira')));
   f.fail('definir_habilidade_ativa');button.click();await until(()=>!button.disabled);
   assert.equal(button.textContent,'Desativar habilidade');assert.match(f.d.querySelector('#mensagem').textContent,/Falha simulada/);
   assert.equal(f.reloads,0);
  }finally{await f.close()}
 });
 test(`${role}: reset updates resources but preserves XP, energy, active tab and roll`,async()=>{
  const f=await fixture(role);try{
   const roll=f.d.querySelector('#resultado-dados');roll.textContent='Total: 17';f.d.querySelector('[data-aba="habilidades"]').click();
   const button=f.d.querySelector(role==='mestre'?'.reset-combate-mestre-v87':'.resetar-ficha-treino');button.click();await until(()=>!button.disabled);
   assert.equal(f.d.querySelector('#vida-ficha').textContent,'15 / 15');assert.equal(f.d.querySelector('.defesa-pentagrama > strong').textContent,'10');
   assert.equal(f.d.querySelector('#sanidade-ficha').textContent,'100 / 100');assert.equal(f.row.experiencia,17);assert.equal(f.row.energia_atual,12);
   assert.equal(f.d.querySelector('#painel-habilidades').hidden,false);assert.equal(roll.textContent,'Total: 17');assert.equal(f.reloads,0);
  }finally{await f.close()}
 });
 test(`${role}: RPC failure and post-write read failure don't reload or leave Kagune button locked`,async()=>{
  const f=await fixture(role);try{
   const b=f.d.querySelector('[data-chave-racial="controle-kagune"] .usar-habilidade');
   f.fail('alternar_kagune');b.click();await until(()=>!b.disabled);assert.equal(f.row.estado_racial.kagune_ativa,false);
   f.failAfterWrite();await f.w.RPG_RACIAL.alternarKagune();assert.equal(f.w.RPG_RACIAL.ocupado,false);
   assert.equal(f.row.estado_racial.kagune_ativa,true);assert.match(f.d.querySelector('#mensagem').textContent,/foi alterada, mas/);
   await f.api.sincronizar();assert.equal(b.textContent,'Recolher Kagune');
   assert.equal(f.reloads,0);
  }finally{await f.close()}
 });
 test(`${role}: realtime updates preserve drafts and refresh exact resource values`,async()=>{
  const f=await fixture(role);try{
   const input=f.d.querySelector('textarea[name="anotacoes"],textarea[data-field="anotacoes"]');input.value='Não apagar';
   await f.emit('personagens',{...f.row,vida_atual:4,defesa:2});
   assert.equal(f.d.querySelector('#vida-ficha').textContent,'4 / 15');assert.equal(f.d.querySelector('.defesa-pentagrama > strong').textContent,'2');assert.equal(input.value,'Não apagar');
   assert.equal(f.reloads,0);
  }finally{await f.close()}
 });
 test(`${role}: evolution updates ability art and four-Kagune button without navigation`,async()=>{
  const f=await fixture(role);try{
   f.d.querySelector('[data-aba="descricao"]').click();
   f.d.querySelector('.etapa-racial-v62[data-etapa="3"]').click();await until(()=>f.d.querySelector('.habilidade-kagune-v89[data-kagunes="4"]'));
   const b=f.d.querySelector('[data-chave-racial="controle-kagune"] .usar-habilidade');assert.match(b.textContent,/Expor 4 Kagunes/);assert.equal(b.disabled,false);assert.equal(f.row.sanidade_atual,80);
   assert.equal(f.d.querySelector('#painel-descricao').hidden,false);assert.equal(f.reloads,0);
  }finally{await f.close()}
 });
}
test('saved transparency preference is restored on a fresh sheet',async()=>{
 const f=await fixture('jogador','Ghoul',0,25);try{assert.equal(f.d.body.dataset.transparenciaFicha,'25');assert.equal(f.d.querySelector('#fantasma-ficha-v90 small').textContent,'25%')}finally{await f.close()}
});
test('master: save and cancel numeric editors restore existing UI without a reload or doubled bonuses',async()=>{
 const f=await fixture('mestre');try{
  const roll=f.d.querySelector('#resultado-dados');roll.textContent='Total: 13';
  f.d.querySelector('#editar-personagem').click();f.d.querySelector('[data-field="vida_atual"]').value='11';
  f.d.querySelector('.salvar-edicao-jogador').click();await until(()=>!f.d.body.classList.contains('edicao-direta-mestre'));
  assert.equal(f.d.querySelector('#vida-ficha').textContent,'11 / 15');assert.equal(roll.textContent,'Total: 13');
  f.d.querySelector('#editar-personagem').click();f.d.querySelector('[data-field="vida_atual"]').value='2';f.d.querySelector('.cancelar-edicao-jogador').click();
  assert.equal(f.d.querySelector('#vida-ficha').textContent,'11 / 15');assert.equal(f.row.vida_atual,11);assert.equal(f.reloads,0);assert.deepEqual(f.errors,[]);
 }finally{await f.close()}
});
test('master: new Uchiha session restores sanity without reload',async()=>{
 const f=await fixture('mestre','Uchiha',2);try{
  f.d.querySelector('.estado-racial-v86 button').click();await until(()=>f.d.querySelector('#sanidade-ficha').textContent==='100 / 100');
  assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('racial turn updates life/sanity in place and preserves roll and ability tab',async()=>{
 const f=await fixture('jogador','Ghoul',0,null,true);try{
  f.row.estado_racial={kagune_ativa:true,kagunes_expostas:1};f.api.atualizar(f.row);
  f.d.querySelector('[data-aba="habilidades"]').click();const roll=f.d.querySelector('#resultado-dados');roll.textContent='Total: 18';
  const turn={id:'combate',personagem_a_id:'teste',ativo:true,versao:2,pendente:true};f.setConfronto(turn);await f.emit('confrontos',turn);
  await until(()=>f.d.querySelector('#vida-ficha').textContent==='10 / 15');
  assert.equal(f.d.querySelector('#vida-ficha').textContent,'10 / 15');assert.equal(f.d.querySelector('#sanidade-ficha').textContent,'75 / 100');
  assert.equal(roll.textContent,'Total: 18');assert.equal(f.d.querySelector('#painel-habilidades').hidden,false);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('three Kagunes still require a Will 17 test to retract, without reload',async()=>{
 const f=await fixture('jogador','Ghoul',2);try{
  f.row.estado_racial={kagune_ativa:true,kagunes_expostas:3};f.api.atualizar(f.row);f.w.Math.random=()=>.95;
  const b=f.d.querySelector('[data-chave-racial="controle-kagune"] .usar-habilidade');b.click();
  await until(()=>f.d.querySelector('#teste-vontade-racial-v86'));
  assert.match(f.d.querySelector('#teste-vontade-racial-v86 p').textContent,/17/);
  f.d.querySelector('[data-rolar]').click();await until(()=>f.d.querySelector('[data-rolar]')?.textContent==='Continuar');f.d.querySelector('[data-rolar]').click();
  await until(()=>!b.disabled&&b.textContent==='Expor Kagune');assert.equal(f.row.estado_racial.kagune_ativa,false);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('master: description save/cancel preserves the same panel, draft semantics and roll',async()=>{
 const f=await fixture('mestre');try{
  f.d.querySelector('[data-aba="descricao"]').click();const panel=f.d.querySelector('#painel-descricao');
  f.d.querySelector('#editar-identidade-mestre').click();f.d.querySelector('[data-field="nome"]').value='Nome novo';f.d.querySelector('.salvar-edicao-jogador').click();
  await until(()=>!f.d.body.classList.contains('edicao-direta-mestre'));assert.equal(f.d.querySelector('#nome-ficha').textContent,'Nome novo');
  f.d.querySelector('#editar-identidade-mestre').click();f.d.querySelector('[data-field="historia"]').value='Rascunho';f.d.querySelector('.cancelar-edicao-jogador').click();
  assert.equal(f.d.querySelector('[data-field="historia"]').value,'Texto salvo');assert.equal(f.d.querySelector('#painel-descricao'),panel);assert.equal(panel.hidden,false);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('player: origin change refreshes numbers without resetting the selected tab',async()=>{
 const f=await fixture();try{
  f.d.querySelector('[data-aba="descricao"]').click();f.d.querySelector('#alterar-origem').click();
  [...f.d.querySelectorAll('.opcao-origem-modal')].find(x=>x.textContent.includes('Lutador')).click();f.d.querySelector('.confirmar-origem').click();
  await until(()=>f.row.origem==='Lutador'&&!f.d.querySelector('.modal-origens'));
  assert.equal(f.d.querySelector('.origem-descricao-controle strong').textContent,'Lutador');assert.equal(f.d.querySelector('#painel-descricao').hidden,false);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
test('master: editing with Kagune active does not store racial bonuses a second time',async()=>{
 const f=await fixture('mestre');try{
  f.row.estado_racial={kagune_ativa:true,kagunes_expostas:1};f.api.atualizar(f.row);
  const perception=()=>[...f.d.querySelectorAll('#lista-pericias .pericia')].find(x=>x.dataset.pericia==='Percepção').children[2].textContent;
  assert.equal(perception(),'+10');f.d.querySelector('#editar-personagem').click();f.d.querySelector('.salvar-edicao-jogador').click();
  await until(()=>!f.d.body.classList.contains('edicao-direta-mestre'));assert.equal(perception(),'+10');assert.equal(f.row.bonus_pericias['Percepção'],3);assert.equal(f.row.presenca,3);assert.equal(f.reloads,0);
 }finally{await f.close()}
});
for(const role of ['jogador','mestre']) {
 test(`${role}: active-Kagune miniature appears below portrait and disappears on retraction without reload`,async()=>{
  const f=await fixture(role);try{
   const photo=f.d.querySelector('#foto-ficha'),roll=f.d.querySelector('#resultado-dados');roll.textContent='Total: 16';
   assert.equal(f.d.querySelector('.mini-kagune-v91'),null);
   f.d.querySelector('[data-aba="habilidades"]').click();const button=f.d.querySelector('[data-chave-racial="controle-kagune"] .usar-habilidade');button.click();
   await until(()=>!button.disabled&&f.d.querySelector('.mini-kagune-v91 img'));
   const miniature=f.d.querySelector('.mini-kagune-v91');assert.equal(miniature.dataset.kagunes,'1');assert.match(miniature.querySelector('img').src,/expor-kagune-1\.webp$/);
   assert.equal(miniature.closest('.efeitos-combate-v87').previousElementSibling.className,'identidade-cabecalho');assert.match(miniature.getAttribute('aria-label'),/1 Kagune exposta/);
   assert.equal(f.d.querySelector('#foto-ficha'),photo);assert.equal(roll.textContent,'Total: 16');assert.equal(f.d.querySelector('#painel-habilidades').hidden,false);
   button.click();await until(()=>!button.disabled&&!f.d.querySelector('.mini-kagune-v91'));assert.equal(f.reloads,0);assert.deepEqual(f.errors,[]);
  }finally{await f.close()}
 });
 test(`${role}: miniature uses each stage and remains visible for the permanent fourth form`,async()=>{
  const f=await fixture(role);try{
   for(let stage=0;stage<4;stage++){
    f.row.etapa_raca=stage;f.row.estado_racial={kagune_ativa:true};f.api.atualizar(f.row);
    const miniature=f.d.querySelector('.mini-kagune-v91');assert.ok(miniature);assert.equal(miniature.dataset.kagunes,String(stage+1));assert.match(miniature.querySelector('img').src,new RegExp(`expor-kagune-${stage+1}\\.webp$`));
   }
   assert.match(f.d.querySelector('.mini-kagune-v91').title,/permanente/);assert.equal(f.reloads,0);
  }finally{await f.close()}
 });
 test(`${role}: removing Kagune effect keeps other active-ability icons`,async()=>{
  const f=await fixture(role);try{
   const common=[...f.d.querySelectorAll('.cartao-habilidade')].find(x=>x.querySelector('h2').textContent==='Barreira').querySelector('.usar-habilidade');common.click();await until(()=>common.textContent==='Desativar habilidade'&&!common.disabled);
   f.row.estado_racial={kagune_ativa:true};f.api.atualizar(f.row);assert.ok(f.d.querySelector('.mini-kagune-v91'));
   f.row.estado_racial={kagune_ativa:false};f.api.atualizar(f.row);assert.equal(f.d.querySelector('.mini-kagune-v91'),null);
   assert.ok([...f.d.querySelectorAll('.efeito-ativo-v87')].some(x=>x.title.includes('Barreira')));assert.equal(f.reloads,0);
  }finally{await f.close()}
 });
}
