// Exportação mecânica do patch revisado; nunca inclui node_modules ou credenciais locais.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),out=fileURLToPath(new URL('../../entregas-v120/',import.meta.url));
fs.mkdirSync(out,{recursive:true});
const run=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim().split('\n').filter(Boolean);
const base=run('rev-parse','HEAD')[0];if(base!=='1854265d6861298598369eb6a680bc52de58f24e')throw Error('Base diferente da revisão testada.');
const candidates=[...run('diff','--name-only'),...run('ls-files','--others','--exclude-standard')];
const files=[...new Set(candidates)].filter(f=>!f.includes('node_modules')&&!f.startsWith('archive/')&&f!=='MANIFESTO-V120.json'&&/\.(html|js|css|sql|svg|md|mjs|cjs|json)$/.test(f)).sort();
if(!files.includes('database/SESSOES-E-MARVEL-V120.sql')||!files.includes('sessoes-mestre-v120.js'))throw Error('Faltam arquivos essenciais.');
const manifest={versao:120,base,arquivos:files.map(f=>({arquivo:f,bytes:fs.statSync(path.join(root,f)).size,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex')}))};
fs.writeFileSync(path.join(root,'MANIFESTO-V120.json'),JSON.stringify(manifest,null,2)+'\n');
const zip=path.join(out,'Abismo-Sessoes-e-Marvel-V120.zip');if(fs.existsSync(zip))throw Error('Destino já existe; não sobrescrever uma entrega salva.');
execFileSync('zip',['-q',zip,...files,'MANIFESTO-V120.json'],{cwd:root});
execFileSync('zip',['-T',zip],{cwd:root});
const sql=path.join(out,'Abismo-Instalar-Sessoes-e-Marvel-V120.sql');if(fs.existsSync(sql))throw Error('SQL de entrega já existe.');fs.copyFileSync(path.join(root,'database/SESSOES-E-MARVEL-V120.sql'),sql);
console.log(JSON.stringify({base,arquivos:files.length+1,zip,sql,tamanhoZIP:fs.statSync(zip).size,tamanhoSQL:fs.statSync(sql).size},null,2));
