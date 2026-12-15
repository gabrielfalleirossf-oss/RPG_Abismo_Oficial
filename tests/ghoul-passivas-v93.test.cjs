const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=path.resolve(__dirname,'..');
function fixture(prefix='',rpg='abismo'){
 const window={},document={body:{dataset:{rpg}},currentScript:{src:`https://example.invalid${prefix}/racas-visuais-v89.js?v=93`}};
 vm.runInNewContext(fs.readFileSync(path.join(ROOT,'ghoul-passivas-v93.js'),'utf8'),{window,document});
 vm.runInNewContext(fs.readFileSync(path.join(ROOT,'racas-visuais-v89.js'),'utf8'),{window,document,URL});
 return {window,api:window.RPG_GHOUL_PASSIVAS,arte:window.RPG_VISUAIS_RACIAIS};
}
const h=key=>({chave_racial:key,origem_habilidade:'racial',raca_origem:'Ghoul'});
for(const prefix of ['', '/RPG_Abismo_Oficial'])test('V93: sete artes próprias existem sem corte, com caminhos corretos '+prefix,()=>{
 const f=fixture(prefix),urls=[];
 for(const key of f.api.chaves){const art=f.arte.arteHabilidade(h(key),{raca:'Ghoul'});assert.match(art.alt,/passiva racial Ghoul/);assert.equal(art.quantidade,undefined);const file=`assets/ghoul/passivas/${key}-v93.webp`;assert.equal(art.url,`https://example.invalid${prefix}/${file}`);assert.ok(fs.statSync(path.join(ROOT,file)).size>10000);urls.push(art.url)}assert.equal(new Set(urls).size,7);
});
test('V93: somente passivas Ghoul raciais são reconhecidas',()=>{
 const f=fixture();for(const item of [null,{}, {...h('dieta-humanos'),origem_habilidade:'comum'}, {...h('dieta-humanos'),raca_origem:'Uchiha'},h('vontade-humana')])assert.equal(f.api.obter(item),null);
 for(const raca of ['Uchiha','Fada','Vampiro',null])assert.equal(f.api.ativa(h('dieta-humanos'),{raca}),false);
 assert.equal(fixture('','marvel').api,undefined);
});
test('V93: limites de Sanidade 0, 1, 29 e 30 ativam o ícone correto',()=>{
 const f=fixture();for(const [sanidade,instinto,descontrole] of [[0,false,true],[1,true,false],[29,true,false],[30,false,false],[100,false,false]]){
 const p={raca:'Ghoul',etapa_raca:0,sanidade_atual:sanidade};assert.equal(f.api.ativa(h('instinto-canibal'),p),instinto);assert.equal(f.api.ativa(h('descontrolado'),p),descontrole);
 }
});
test('V93: dieta e regeneração não exigem exposição nem gastam recursos',()=>{
 const f=fixture(),p={raca:'Ghoul',vida_atual:5,sanidade_atual:0,estado_racial:{kagune_ativa:false}};
 for(let i=0;i<5;i++){assert.equal(f.api.ativa(h('dieta-humanos'),p),true);assert.equal(f.api.ativa(h('regeneracao-natural'),p),true)}assert.equal(p.vida_atual,5);assert.equal(p.sanidade_atual,0);
});
test('V103: Fome depende de sangue; Fera e Predador preservam suas condições',()=>{
 const f=fixture();for(const flag of [true,'true',false,'false'])for(const stage of [0,1,2,3]){
 const p={raca:'Ghoul',etapa_raca:stage,estado_racial:{kagune_ativa:flag}},ligada=flag===true||flag==='true';
 assert.equal(f.api.ativa(h('fome-descontrolada'),p),false);assert.equal(f.api.ativa(h('fera-enjaulada'),p),stage===2&&ligada);assert.equal(f.api.ativa(h('predador-completo'),p),stage>=3);
 }
});
test('V93: Vontade Humana suspende restrições, sem desligar regeneração ou Predador',()=>{
 const f=fixture();f.window.RPG_VONTADE_HUMANA={ativa:true};
 for(const sanidade of [0,10,40]){const p={raca:'Ghoul',etapa_raca:2,sanidade_atual:sanidade,estado_racial:{kagune_ativa:true}};for(const key of ['fome-descontrolada','fera-enjaulada','descontrolado','instinto-canibal'])assert.equal(f.api.ativa(h(key),p),false);assert.equal(f.api.ativa(h('regeneracao-natural'),p),true)}
 assert.equal(f.api.ativa(h('predador-completo'),{raca:'Ghoul',etapa_raca:3}),true);
});
test('V93: somente as duas fichas Abismo carregam o módulo e CSS próprios',()=>{
 for(const file of ['rpg/jogadores/ficha/index.html','rpg/mestre/ficha/index.html']){const html=fs.readFileSync(path.join(ROOT,file),'utf8');assert.ok(html.includes('ghoul-passivas-v93.js?v=104'));assert.ok(html.includes('ghoul-passivas-v93.css?v=103'))}
 for(const file of ['marvel/jogadores/ficha/index.html','marvel/mestre/ficha/index.html'])assert.ok(!fs.readFileSync(path.join(ROOT,file),'utf8').includes('ghoul-passivas-v93'));
});
test('V103: sangue ativa Fome em qualquer etapa sem depender da Kagune',()=>{
 const f=fixture();for(const stage of [0,1,2,3])for(const exposta of [true,false])for(const sangue of [true,false]){
  const p={raca:'Ghoul',etapa_raca:stage,presenciando_sangue_v103:sangue,estado_racial:{kagune_ativa:exposta}};
  assert.equal(f.api.ativa(h('fome-descontrolada'),p),sangue);
 }
 assert.equal(f.api.ativa(h('fome-descontrolada'),{raca:'Ghoul',presenciando_sangue_v103:'true'}),false);
});
test('V103: descrição de Fome não contém buffs nem usa exposição como gatilho',()=>{
 const f=fixture(),p={raca:'Ghoul'},fome=f.api.normalizar({...h('fome-descontrolada'),descricao:'Enquanto a Kagune estiver exposta'},p);
 assert.match(fome.descricao,/presencia sangue/);assert.doesNotMatch(fome.descricao,/Força|Resistência|máxima/);assert.equal(fome.duracao,'Enquanto presenciar sangue');
 const kagune=f.api.normalizar(h('controle-kagune'),p);assert.match(kagune.descricao,/custa 5 de Sanidade/);
 const comum={...h('fome-descontrolada'),origem_habilidade:'comum',descricao:'Intocada'};assert.equal(f.api.normalizar(comum,p),comum);
});
