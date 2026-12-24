// Instalador único: aceita a base V117, assim como a V118 já instalada.
import './exportar-fada-v118.mjs';import fs from 'node:fs';
const root=new URL('../',import.meta.url);
const base=fs.readFileSync(new URL('database/INSTALAR-FADAS-V118.sql',root),'utf8').trim();
const patch=fs.readFileSync(new URL('database/FADA-FLUXO-FACILITADO-V119.sql',root),'utf8').trim();
if(!base.endsWith('commit;')||!patch.startsWith('-- Complemento V119.'))throw Error('Formato inesperado do instalador.');
// Uma única transação: falhar no complemento desfaz também a base.
const combined=base.slice(0,-7)+patch.replace('begin;','');
fs.writeFileSync(new URL('database/INSTALAR-FADAS-FACILITADO-V119.sql',root),'-- Instalador consolidado Fadas V119. Execute inteiro, até o COMMIT final.\n'+combined+'\n');
