const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const ROOT=path.resolve(__dirname,'..');
test('V103: compêndio separa Fome dos bônus da forma base',()=>{
 const pdf=path.join(ROOT,'documentos/racas_abismo.pdf');
 const fome=execFileSync('pdftotext',['-f','10','-l','10','-layout',pdf,'-'],{encoding:'utf8'});
 const base=execFileSync('pdftotext',['-f','11','-l','11','-layout',pdf,'-'],{encoding:'utf8'});
 assert.match(fome,/Quando o Ghoul presencia sangue, perde 5 de Sanidade por turno/);assert.doesNotMatch(fome,/recebe \+2|\+30 de Sanidade/);
 assert.match(base,/BÔNUS DA FORMA BASE/);assert.match(base,/\+2 em Força.*\+2 em Resistência.*\+30 de Sanidade máxima/);
});
test('V103: livro e fichas carregam arquivos corrigidos sem cache antigo',()=>{
 const s=fs.readFileSync(path.join(ROOT,'interface-global-v61.js'),'utf8');assert.ok(s.includes('documentos/racas_abismo.pdf?v=103'));
 for(const file of ['rpg/jogadores/ficha/index.html','rpg/mestre/ficha/index.html']){const h=fs.readFileSync(path.join(ROOT,file),'utf8');assert.ok(h.includes('interface-global-v61.js?v=120'));assert.ok(h.includes('ghoul-passivas-v93.js?v=104'));assert.ok(h.includes('ghoul-passivas-v93.css?v=103'));}
});
