import fs from 'node:fs';import vm from 'node:vm';
const root=new URL('../',import.meta.url),c={window:{}};
vm.runInNewContext(fs.readFileSync(new URL('elfo-catalogo-v121.js',root),'utf8'),c);
const defs=Object.values(c.window.RPG_ELFO_CATALOGO_V121);
let sql=fs.readFileSync(new URL('database/ELFO-V121.sql',root),'utf8');
const parts={CATALOGO_ELFO_V121:`insert into public.elfo_catalogo_v121(chave,definicao) values\n${defs.map(d=>`('${d.chave}','${JSON.stringify(d).replaceAll("'","''")}'::jsonb)`).join(',\n')}\non conflict(chave) do update set definicao=excluded.definicao;`,
 ELFO_COMBATE_V121:fs.readFileSync(new URL('database/ELFO-COMBATE-V121.sql',root),'utf8'),
 ELFO_INTEGRACAO_V121:fs.readFileSync(new URL('database/ELFO-INTEGRACAO-V121.sql',root),'utf8'),
 GRANTS_ELFO_V121:`grant execute on function public.sincronizar_habilidades_raciais(uuid),public.obter_turno_v117(text,uuid),public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid),public.acao_confronto(uuid,text,uuid,text),public.definir_habilidade_ativa(uuid,boolean),public.obter_elfo_v121(uuid),public.configurar_elfo_v121(uuid,text,jsonb),public.usar_elfo_v121(uuid,text,jsonb,text,uuid),public.responder_elfo_v121(text,uuid,text,text,uuid),public.usar_comum_elfo_v121(uuid,text,uuid),public.resistencia_mental_elfo_v121(uuid,uuid) to authenticated;`};
for(const [k,v] of Object.entries(parts)){if(sql.split('--'+k).length!==2)throw Error('Marcador inválido: '+k);sql=sql.replace('--'+k,()=>v)}
fs.writeFileSync(new URL('database/INSTALAR-ELFOS-V121.sql',root),'-- Elfos V121 · execute inteiro; transação única, preserva dados comuns.\n'+sql);
