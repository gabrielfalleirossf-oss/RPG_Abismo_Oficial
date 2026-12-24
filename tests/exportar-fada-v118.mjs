// Exportação mecânica: mantém catálogo do navegador e SQL rigorosamente iguais.
import fs from 'node:fs';import vm from 'node:vm';
const root=new URL('../',import.meta.url),c={window:{}};
vm.runInNewContext(fs.readFileSync(new URL('fada-catalogo-v118.js',root),'utf8'),c);
const values=Object.values(c.window.RPG_FADA_CATALOGO_V118).map(d=>`('${d.chave}', '${JSON.stringify(d).replaceAll("'","''")}'::jsonb)`);
const src=fs.readFileSync(new URL('database/FADA-COMBATE-V118.sql',root),'utf8');
if(src.split('--CATALOGO_FADA_V118').length!==2)throw Error('Marcador de catálogo inválido.');
fs.writeFileSync(new URL('database/INSTALAR-FADAS-V118.sql',root),src.replace('--CATALOGO_FADA_V118',`insert into public.fada_catalogo_v118(chave,definicao) values\n${values.join(',\n')}\non conflict(chave) do update set definicao=excluded.definicao;`));
