import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {Window}=await import(process.env.HAPPY_DOM_MODULE||'happy-dom');
const root=new URL('../',import.meta.url);
const source=fs.readFileSync(new URL('personagem.js',root),'utf8');
const css=fs.readFileSync(new URL('personagem.css',root),'utf8');
const names=['Nerd','Lutador','Bodybuilder','Atleta','Socorrista','Delinquente','Professor','Funcionário da escola','Ex-militar','Angatubense'];
const pause=()=>new Promise(resolve=>setTimeout(resolve,5));
async function until(fn){for(let i=0;i<100;i++){if(fn())return;await pause()}throw Error('Timeout da criação de personagem')}
async function fixture(rpg='rpg'){
  const path=`${rpg}/jogadores/personagem/index.html`,inserts=[],uploads=[],errors=[];
  const w=new Window({url:`https://example.invalid/${path}?campanha=Testes`,settings:{disableJavaScriptFileLoading:true,disableCSSFileLoading:true}}),d=w.document;
  w.RPG_AUTH={
    usuario:{id:'jogador'},
    cliente:{
      from(table){assert.equal(table,'personagens');return{async insert(row){inserts.push(row);return{error:null}}}},
      storage:{from(){return{async upload(...args){uploads.push(args);return{error:null}}}}}
    }
  };
  w.addEventListener('error',e=>{errors.push(e.error?.message||e.message);e.preventDefault()});
  d.write(fs.readFileSync(new URL(path,root),'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*>/gi,''));
  const style=d.createElement('style');style.textContent=css;d.head.append(style);
  const form=d.querySelector('#form-personagem');
  // Happy DOM does not expose named form controls as properties like browsers do.
  for(const name of ['nome','historia','personalidade','objetivos','anotacoes'])Object.defineProperty(form,name,{value:form.elements.namedItem(name),configurable:true});
  w.URL.createObjectURL=()=> 'blob:https://example.invalid/foto';
  w.eval(source);d.dispatchEvent(new w.Event('DOMContentLoaded'));
  await until(()=>d.querySelector('.abrir-origens-criacao'));
  const open=()=>{d.querySelector('.selecao-origem button').click();return d.querySelector('.modal-origens-criacao')};
  const choose=(dialog,name)=>[...dialog.querySelectorAll('.opcao-origem-criacao')].find(b=>b.querySelector('strong').textContent===name).click();
  const submit=()=>form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));
  return {w,d,form,inserts,uploads,errors,open,choose,submit,close:()=>w.happyDOM.close()};
}

for(const rpg of ['rpg','marvel'])test(`V102 ${rpg}: criação usa botão compacto e galeria das dez origens`,async()=>{
  const f=await fixture(rpg);try{
    assert.equal(f.d.querySelectorAll('.selecao-origem img,.cartao-origem').length,0);
    assert.equal(f.d.querySelector('.pagina').hidden,false);
    const dialog=f.open();assert.equal(dialog.open,true);assert.equal(dialog.getAttribute('aria-label'),'Escolha uma origem');
    assert.deepEqual([...dialog.querySelectorAll('.opcao-origem-criacao strong')].map(el=>el.textContent),names);
    assert.equal(f.w.getComputedStyle(dialog.querySelector('.detalhe-origem-criacao')).display,'none');
    assert.equal(f.w.getComputedStyle(dialog.querySelector('.galeria-origens-criacao')).display,'grid');
    assert.equal(f.inserts.length+f.uploads.length,0);assert.deepEqual(f.errors,[]);
  }finally{await f.close()}
});

for(const name of names)test(`V102: ${name} tem imagem, história, bônus e confirmação`,async()=>{
  const f=await fixture();try{
    const dialog=f.open();f.choose(dialog,name);
    const detail=dialog.querySelector('.detalhe-origem-criacao'),origin=f.w.RPG_ORIGENS[name];
    assert.equal(detail.hidden,false);assert.equal(f.w.getComputedStyle(detail).display,'grid');
    assert.equal(f.w.getComputedStyle(dialog.querySelector('.galeria-origens-criacao')).display,'none');
    assert.equal(f.w.getComputedStyle(dialog.querySelector('header')).display,'none');
    assert.equal(detail.querySelector('h3').textContent,name);assert.equal(detail.querySelector('p').textContent,origin.descricao);
    assert.ok(detail.querySelector('img').src.endsWith(origin.imagem.replace('../../../','')));
    for(const [selector,values]of [['[data-atributos]',origin.atributos],['[data-pericias]',origin.pericias]]){
      const rows=[...detail.querySelectorAll(selector+' li')];assert.equal(rows.length,Object.keys(values).length);
      assert.deepEqual(rows.map(row=>Number(row.querySelector('b').textContent)),Object.values(values));
      for(const row of rows)assert.equal(row.classList.contains('negativo'),Number(row.querySelector('b').textContent)<0);
    }
    detail.querySelector('.confirmar-origem-criacao').click();await until(()=>!f.d.querySelector('dialog'));
    assert.equal(f.d.querySelector('.origem-escolhida-criacao strong').textContent,name);
    assert.equal(f.d.querySelectorAll('.selecao-origem img').length,1);
    assert.equal(f.d.activeElement,f.d.querySelector('.alterar-origem-criacao'));
    assert.deepEqual(f.errors,[]);
  }finally{await f.close()}
});

test('V102: voltar e cancelar não trocam a origem confirmada nem apagam textos/foto',async()=>{
  const f=await fixture();try{
    f.form.nome.value='Cobaia';f.form.historia.value='Uma história preservada';f.form.personalidade.value='Curioso';
    const dt=new f.w.DataTransfer();dt.items.add(new f.w.File(['foto'],'foto.webp',{type:'image/webp'}));
    const file=f.d.querySelector('#foto');file.files=dt.files;file.dispatchEvent(new f.w.Event('change'));
    let dialog=f.open();f.choose(dialog,'Nerd');dialog.querySelector('.confirmar-origem-criacao').click();await until(()=>!f.d.querySelector('dialog'));
    dialog=f.open();f.choose(dialog,'Delinquente');dialog.querySelector('.voltar-origens-criacao').click();
    assert.equal(dialog.querySelector('.galeria-origens-criacao').hidden,false);assert.equal(dialog.querySelector('.detalhe-origem-criacao').hidden,true);
    assert.equal(f.w.getComputedStyle(dialog.querySelector('.detalhe-origem-criacao')).display,'none');
    dialog.querySelector('.fechar-origens-criacao').click();await until(()=>!f.d.querySelector('dialog'));
    assert.equal(f.d.querySelector('.origem-escolhida-criacao strong').textContent,'Nerd');
    assert.equal(f.form.nome.value,'Cobaia');assert.equal(f.form.historia.value,'Uma história preservada');assert.equal(f.form.personalidade.value,'Curioso');
    assert.equal(file.files[0].name,'foto.webp');assert.equal(f.d.querySelector('.upload').classList.contains('tem-foto'),true);
    assert.match(f.d.querySelector('#preview').src,/blob:/);
    f.submit();await until(()=>f.inserts.length===1);
    assert.equal(f.inserts[0].origem,'Nerd');assert.equal(f.inserts[0].historia,'Uma história preservada');assert.equal(f.uploads.length,1);
    assert.deepEqual(f.errors,[]);
  }finally{await f.close()}
});

test('V102: criar sem confirmar uma origem não envia dados ao banco',async()=>{
  const f=await fixture();try{
    f.form.nome.value='Cobaia';const dialog=f.open();f.choose(dialog,'Nerd');dialog.close();await until(()=>!f.d.querySelector('dialog'));
    f.submit();await until(()=>f.d.querySelector('#mensagem').textContent.includes('Escolha uma origem'));
    assert.equal(f.inserts.length+f.uploads.length,0);assert.equal(f.d.querySelector('#criar-personagem').disabled,false);
  }finally{await f.close()}
});

test('V102: alteração confirmada salva a nova origem sem recarregar a página',async()=>{
  const f=await fixture();try{
    f.form.nome.value='Cobaia';let dialog=f.open();f.choose(dialog,'Nerd');dialog.querySelector('.confirmar-origem-criacao').click();await until(()=>!f.d.querySelector('dialog'));
    dialog=f.open();f.choose(dialog,'Delinquente');dialog.querySelector('.confirmar-origem-criacao').click();await until(()=>!f.d.querySelector('dialog'));
    f.submit();await until(()=>f.d.querySelector('#ir-ficha').disabled===false);
    assert.equal(f.inserts.length,1);assert.equal(f.inserts[0].origem,'Delinquente');assert.equal(f.inserts[0].nome,'Cobaia');assert.equal(f.inserts[0].usuario_id,'jogador');
    assert.equal(f.d.querySelectorAll('.selecao-origem').length,1);assert.deepEqual(f.errors,[]);
  }finally{await f.close()}
});

test('V102: todas as artes existem e os caminhos funcionam na raiz e em subpasta',async()=>{
  const f=await fixture();try{
    for(const base of ['', '/RPG_Abismo_Oficial'])for(const rpg of ['rpg','marvel'])for(const o of Object.values(f.w.RPG_ORIGENS)){
      const url=new URL(o.imagem,`https://example.invalid${base}/${rpg}/jogadores/personagem/index.html`);
      assert.ok(url.pathname.startsWith(base+'/assets/origens/'));
      assert.ok(fs.statSync(new URL(url.pathname.slice(base.length+1),root)).size>0);
    }
    assert.deepEqual(JSON.parse(JSON.stringify(f.w.RPG_ORIGENS.Delinquente.atributos)),{forca:2,agilidade:2,presenca:-2,apt_magica:-2});
    f.w.RPG_bonusRacial=()=>({atributos:{agilidade:3}});
    assert.equal(f.w.eval('valorComOrigem({agilidade:4,origem:"Delinquente"},"agilidade")'),9);
  }finally{await f.close()}
});

test('V102: cache renovado nas seis entradas e recursos do combate V101 preservados',()=>{
  for(const rpg of ['rpg','marvel'])for(const page of ['personagem','personagens','ficha']){
    const html=fs.readFileSync(new URL(`${rpg}/jogadores/${page}/index.html`,root),'utf8');
    assert.ok(html.includes('personagem.js?v=107'));assert.ok(html.includes('personagem.css?v=102'));
  }
  assert.ok(source.includes('ficha-recursos.js?v=107'));
  assert.match(css,/body\[data-pagina="criar"\] \.grade-form>\.upload\{align-self:start;height:570px\}/);
  assert.match(css,/@media\(max-width:620px\)\{body\[data-pagina="criar"\] \.grade-form>\.upload\{height:380px\}\}/);
});
