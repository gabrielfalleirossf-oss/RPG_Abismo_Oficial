import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {execFileSync} from 'node:child_process';
const root=path.resolve(new URL('../',import.meta.url).pathname),out=path.resolve(root,'../entregas-v118');
const zip=path.join(out,'Abismo-Fadas-Integradas-V118.zip'),sql=path.join(out,'Abismo-Instalar-Fadas-V118.sql');
if(fs.existsSync(zip)||fs.existsSync(sql))throw Error('Destino já existe; não sobrescrever uma entrega salva.');
const files=new Set(execFileSync('git',['diff','--name-only'],{cwd:root,encoding:'utf8'}).trim().split('\n').filter(Boolean));
for(const f of ['README-FADAS-V118.md','FADAS-REGRAS-REVISAO-V118.md','PREPARACAO-FADAS-V118.md','fada-catalogo-v118.js','fada-habilidades-v118.js','fada-habilidades-v118.css','fada-lancas-v118.js','database/FADA-COMBATE-V118.sql','database/INSTALAR-FADAS-V118.sql','tests/exportar-fada-v118.mjs','tests/empacotar-fadas-v118.mjs','tests/fada-v118.catalogo.test.mjs','tests/fada-v118.sql.test.mjs','tests/fada-v118.ui.test.mjs','tests/fixture-combate-v117.mjs','tests/RESULTADO-FADAS-V118.md'])files.add(f);
function walk(dir){for(const e of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){const f=dir+'/'+e.name;if(e.isDirectory())walk(f);else files.add(f)}}walk('assets/fada');
const entries=[...files].sort();for(const f of entries){if(f.includes('node_modules')||f.startsWith('/')||f.includes('..'))throw Error('Caminho fora do pacote: '+f);if(!fs.statSync(path.join(root,f)).isFile())throw Error('Arquivo inválido: '+f)}
const manifest={versao:118,base_combate:'58bd47f',remoto_compativel:'062387e',testes_passaram:651,arquivos:entries.map(f=>({arquivo:f,bytes:fs.statSync(path.join(root,f)).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')}))};
fs.writeFileSync(path.join(root,'MANIFESTO-FADAS-V118.json'),JSON.stringify(manifest,null,2)+'\n');entries.push('MANIFESTO-FADAS-V118.json');
fs.mkdirSync(out,{recursive:true});fs.copyFileSync(path.join(root,'database/INSTALAR-FADAS-V118.sql'),sql);
execFileSync('zip',['-q',zip,...entries],{cwd:root});execFileSync('zip',['-T',zip]);
for(const f of entries){const data=execFileSync('unzip',['-p',zip,f]);if(!data.equals(fs.readFileSync(path.join(root,f))))throw Error('Arquivo diferente no ZIP: '+f)}
console.log(JSON.stringify({zip,sql,arquivos:entries.length,zip_bytes:fs.statSync(zip).size,sql_bytes:fs.statSync(sql).size,validacao:'Todos os arquivos idênticos aos originais; ZIP íntegro.'},null,2));
