import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {Window} from 'happy-dom';
const root=new URL('../',import.meta.url),read=f=>fs.readFileSync(new URL(f,root),'utf8');
const pause=()=>new Promise(r=>setTimeout(r,3));async function until(fn){for(let i=0;i<150;i++){if(fn())return;await pause()}throw Error('Timeout Marvel')}
const strip=html=>html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*>/gi,'');
test('V120 Marvel: criação não pede origem e mantém nome/foto/textos básicos',async()=>{
 const w=new Window({url:'https://test.invalid/marvel/jogadores/personagem/index.html?campanha=Principal',settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true}}),d=w.document,inserts=[],errors=[];
 try{d.write(strip(read('marvel/jogadores/personagem/index.html')));const form=d.querySelector('#form-personagem');for(const name of ['nome','historia','personalidade','objetivos','anotacoes'])Object.defineProperty(form,name,{value:form.elements.namedItem(name)});
 w.RPG_AUTH={usuario:{id:'u'},cliente:{from:()=>({insert:async p=>{inserts.push(p);return{error:null}}})}};w.addEventListener('error',e=>{errors.push(e.error?.message||e.message);e.preventDefault()});
 w.eval(read('personagem.js'));d.dispatchEvent(new w.Event('DOMContentLoaded'));await until(()=>!d.querySelector('.pagina').hidden);
 assert.equal(d.querySelector('.selecao-origem'),null);assert.equal(Object.keys(w.RPG_ORIGENS).length,0);form.nome.value='Herói';form.historia.value='Uma origem própria, sem regras do Abismo.';form.dispatchEvent(new w.Event('submit',{cancelable:true}));await until(()=>inserts.length===1);assert.equal(inserts[0].origem,null);assert.equal(inserts[0].rpg,'marvel');assert.equal(inserts[0].historia,form.historia.value);assert.deepEqual(errors,[]);
 }finally{await w.happyDOM.close()}
});
for(const perfil of ['jogador','mestre'])test(`V120 Marvel ${perfil}: ficha/descrição sem raça, origem ou Sanidade; habilidades comuns e inventário ficam`,async()=>{
 const path=perfil==='mestre'?'marvel/mestre/ficha/index.html':'marvel/jogadores/ficha/index.html';
 const w=new Window({url:`https://test.invalid/${path}?id=p1&campanha=Principal`,settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true}}),d=w.document,loads=[],errors=[];
 const p={id:'p1',rpg:'marvel',campanha:'Principal',usuario_id:'u',nome:'Herói',raca:'Fada',origem:'Nerd',etapa_raca:3,forca:2,apt_magica:3,agilidade:1,presenca:0,resistencia:0,energia_atual:10,energia_max:15,vida_atual:10,vida_max:15,nivel:0,experiencia:0,estado_racial:{},bonus_pericias:{}};
 const abilities=[{id:'a',personagem_id:'p1',origem_habilidade:'comum',nome:'Rajada',tipo_uso:'acao',descricao:'Poder próprio',duracao:'Instantânea'},{id:'b',personagem_id:'p1',origem_habilidade:'racial',raca_origem:'Fada',nome:'Chastiefol'}];
 try{d.write(strip(read(path)));w.confirm=()=>true;w.addEventListener('error',e=>{errors.push(e.error?.message||e.message);e.preventDefault()});
 const client={from(table){const query={};query.select=query.eq=query.order=query.update=query.limit=()=>query;query.maybeSingle=query.single=async()=>({data:{...p},error:null});query.then=async r=>r({data:table==='habilidades_personagem'?structuredClone(abilities):table==='itens_personagem'?[{id:'i',nome:'Capa',descricao:'Item comum'}]:[],error:null});return query;},rpc:async()=>({data:'Jogador',error:null}),channel:()=>({on(){return this},subscribe(){return this}}),storage:{from:()=>({createSignedUrl:async()=>({data:null})})}};
 w.RPG_AUTH={perfil,usuario:{id:'u'},acesso:{nome_exibicao:'Jogador'},cliente:client};
 const append=d.head.appendChild.bind(d.head);d.head.appendChild=node=>{if(node.tagName==='SCRIPT'){loads.push(node.src);queueMicrotask(()=>{if(node.src.includes('ficha-dados-v5.js'))w.eval(read('ficha-dados-v5.js'));node.dispatchEvent(new w.Event('load'));})}else append(node);return node;};
 Object.defineProperty(d,'currentScript',{value:{src:'https://test.invalid/ficha-recursos.js'},configurable:true});w.eval(read('ficha-recursos.js'));
 // Recursos uses named controls in the regular browser; initialize their values via the native form collection.
 w.eval('window.configurarDescricao=async function(p){const form=document.querySelector("#form-descricao");for(const name of ["nome","historia","personalidade","objetivos","anotacoes"])form.elements[name].value=p[name]||"";}');
 await w.iniciarRecursosFicha();assert.equal(d.querySelector('[data-field="origem"],.origem-descricao-controle'),null);assert.equal(d.querySelector('#sanidade-ficha'),null);assert.equal(d.querySelector('.progressao-racial-v62'),null);
 w.eval(read('historico-ficha-v60.js'));d.dispatchEvent(new w.Event('DOMContentLoaded'));await until(()=>d.querySelector('.historico-v60'));assert.equal(d.querySelector('.raca-v60'),null);
 assert.match(d.querySelector('#lista-habilidades').textContent,/Rajada/);assert.doesNotMatch(d.querySelector('#lista-habilidades').textContent,/Chastiefol/);assert.match(d.querySelector('#grade-inventario').textContent,/Capa/);
 assert.equal(loads.some(s=>/vampiro|fada-|kitsune|ghoul-|uchiha/.test(s)),false);assert.deepEqual(errors,[]);
 }finally{await w.happyDOM.close()}
});
test('V120 Marvel: helpers raciais e seletor do Mestre permanecem inertes, mesmo com dados legados',async()=>{
 const w=new Window({url:'https://test.invalid/marvel/mestre/ficha/index.html',settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true}});try{w.document.body.dataset.rpg='marvel';w.eval(read('progressao-racial-v62.js'));assert.deepEqual(JSON.parse(JSON.stringify(w.RPG_bonusRacial({rpg:'marvel',raca:'Fada',etapa_raca:3}))),{atributos:{},pericias:{},recursos:{}});w.eval(read('racas-mestre-v72.js'));assert.equal(w.document.querySelector('.raca-mestre-v72'),null);}finally{await w.happyDOM.close()}
});
test('V120: cartão Em breve é um recurso local e Marvel não tem Origem no HTML básico',()=>{
 assert.match(read('index.html'),/assets\/marvel-em-breve-v120.svg/);assert.match(read('assets/marvel-em-breve-v120.svg'),/>EM BREVE</);for(const entry of ['marvel/mestre/ficha/index.html','marvel/jogadores/ficha/index.html'])assert.doesNotMatch(read(entry),/<dt>Origem<\/dt>/);
});
