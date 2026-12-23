import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const db = new PGlite();
const root = new URL('../', import.meta.url);
const uid='00000000-0000-0000-0000-000000000001',outro='00000000-0000-0000-0000-000000000002';
const pid='10000000-0000-0000-0000-000000000001',bid='10000000-0000-0000-0000-000000000002',cid='20000000-0000-0000-0000-000000000001';
const q=async(sql,params=[]) => (await db.query(sql,params)).rows;
const val=async(sql,params=[]) => Object.values((await q(sql,params))[0])[0];
const rpc=async(name,id=pid) => val(`select public.${name}($1::uuid)`,[id]);
await db.exec(`
create role anon; create role authenticated;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
create function public.usuario_e_mestre(text) returns boolean language sql stable as $$select coalesce(current_setting('test.mestre',true),'false')='true'$$;
create table public.personagens(id uuid primary key,usuario_id uuid,rpg text default 'abismo',campanha text default 'Principal',nome text default 'Ghoul',origem text default 'Bodybuilder',raca text default 'Ghoul',etapa_raca integer default 2,vida_atual integer default 8,vida_max integer default 20,sanidade_atual integer default 80,sanidade_max integer default 100,defesa integer default 10);
create table public.npcs_monstros(id uuid,rpg text,campanha text,nome text,tipo text,bonus_pericias jsonb);
create table public.membros_rpg(usuario_id uuid,rpg text,perfil text,nome_exibicao text);
grant select on public.personagens to authenticated;
grant usage on schema auth to authenticated;
create table public.confrontos(id uuid primary key,rpg text default 'abismo',campanha text default 'Principal',personagem_a_id uuid references public.personagens(id),personagem_b_id uuid references public.personagens(id),modo_combate text default 'turnos',ativo boolean default true,turno_lado text default 'a',fase_turno text default 'ataque',bonus_restantes integer default 0,versao bigint default 1,criado_em timestamptz default now());
alter table public.confrontos add column oponente_tipo text default 'personagem',add column encerrado_em timestamptz,add column resultado text,add column vencedor_personagem_id uuid,add column ultimo_evento jsonb;
create table public.habilidades_personagem(id uuid primary key default gen_random_uuid(),personagem_id uuid references public.personagens(id),nome text,descricao text,foto_path text,categoria_magica text,tipo_uso text,custo_magico integer,duracao text,recarga text,dano text,efeito text,tipo_efeito text,criado_por uuid);
create table public.habilidades_npc(tipo_uso text);
create table public.rolagens_campanha(id uuid primary key default gen_random_uuid(),personagem_id uuid,npc_id uuid,usuario_id uuid,rpg text,campanha text,jogador_nome text,personagem_nome text,faces integer,resultados integer[],total integer,origem text,critico boolean,modificador integer,criado_em timestamptz default now());
`);
const validacaoV42=fs.readFileSync(new URL('database/RPG-ATUALIZACAO-V42-EXECUTAR.sql',root),'utf8');
await db.exec(validacaoV42.slice(validacaoV42.indexOf('create or replace function public.validar_rolagem_campanha()'),validacaoV42.indexOf('drop policy if exists "jogador registra rolagem propria"')));
await db.exec(fs.readFileSync(new URL('database/RACAS-HABILIDADES-V87-EXECUTAR.sql',root),'utf8'));
const derrotaV53=fs.readFileSync(new URL('database/VITORIA-E-DROPS-V53-EXECUTAR.sql',root),'utf8');
await db.exec(derrotaV53.slice(derrotaV53.indexOf('create or replace function public.finalizar_confronto_personagem_derrotado()'),derrotaV53.indexOf('create or replace function public.decidir_recompensa_confronto(')));
const migration=fs.readFileSync(new URL('database/GHOUL-VONTADE-HUMANA-V92-EXECUTAR.sql',root),'utf8');
await db.exec(migration);
await db.exec(migration); // instalação repetível, inclusive rename da função base
const migrationV93=fs.readFileSync(new URL('database/GHOUL-PASSIVAS-SALTO-V93-EXECUTAR.sql',root),'utf8');
await db.exec(migrationV93);
await db.exec(migrationV93);
await db.exec(fs.readFileSync(new URL('database/GHOUL-CORRECAO-COMPLETA-V94-EXECUTAR.sql',root),'utf8'));
await db.exec(`alter table personagens add column agilidade integer default 0,add column forca integer default 2,add column presenca integer default 0,add column resistencia integer default 0,add column bonus_pericias jsonb default '{}';
alter table npcs_monstros add column vida_atual integer default 20,add column vida_max integer default 20,add column defesa integer default 10,add column agilidade integer default 0,add column forca integer default 2;
alter table confrontos add column pausado boolean default false,add column fase_v60 text default 'combate',add column ataque_pericia text,add column ataque_resultado integer,add column npc_b_id uuid,add column mestre_id uuid;`);
await db.exec(fs.readFileSync(new URL('database/CONFRONTO-LIVRE-V62-EXECUTAR.sql',root),'utf8'));
const v96=fs.readFileSync(new URL('database/GHOUL-COMBATE-FACILITADO-V96-EXECUTAR.sql',root),'utf8');
await db.exec(v96);
await db.exec(`create type public.rpg_nome as enum('abismo','marvel');
create function public.usuario_e_mestre(public.rpg_nome) returns boolean language sql stable as $$select public.usuario_e_mestre($1::text)$$;
alter table personagens add column apt_magica integer default 0,add column foto_path text;
alter table npcs_monstros add column apt_magica integer default 0,add column presenca integer default 0,add column foto_path text,add column sanidade_atual integer default 100,add column sanidade_max integer default 100;`);
await db.exec(fs.readFileSync(new URL('database/CONFRONTO-EM-GRUPO-V71-REFERENCIA.sql',root),'utf8'));
const v101=fs.readFileSync(new URL('database/GHOUL-GRUPO-RESULTADOS-SALTO-V101-EXECUTAR.sql',root),'utf8');
try{await db.exec(v101);await db.exec(v101)}catch(e){throw Error(e.message+' / position '+e.position)}
const pa='30000000-0000-0000-0000-000000000001',pb='30000000-0000-0000-0000-000000000002';
const call=async(name,...args)=>val(`select public.${name}(${args.map((_,i)=>'$'+(i+1)).join(',')})`,args);
const row=async(id=pid)=>(await q('select * from personagens where id=$1',[id]))[0];
const group=async()=>(await q('select * from confrontos_grupo_v71 where id=$1',[cid]))[0];
const skill=async(id=bid)=>(await q("select id from habilidades_personagem where personagem_id=$1 and chave_racial='salto-kagune'",[id]))[0].id;
async function reset({stage=1,sanity=80,exposed=true,mode='facilitado'}={}){
 await db.exec("truncate confrontos_grupo_v71 cascade;truncate personagens cascade;truncate npcs_monstros;truncate rolagens_campanha;select set_config('test.mestre','false',false)");
 await q("select set_config('test.uid',$1,false),set_config('test.mestre','true',false)",[uid]);
 await q("insert into personagens(id,usuario_id,nome,raca,etapa_raca,origem,sanidade_atual) values($1,$2,'Xj','Ghoul',$3,'Delinquente',$4),($5,$6,'Fuba','Ghoul',$3,'Delinquente',$4)",[pid,uid,stage,sanity,bid,outro]);
 await q("update personagens set estado_racial=jsonb_build_object('kagune_ativa',$1::boolean)",[exposed]);
 await q("select set_config('test.mestre','false',false)");
 await q("insert into confrontos_grupo_v71(id,rpg,campanha,modo,fase) values($1,'abismo','Principal',$2,'iniciativa')",[cid,mode]);
 await q("insert into confronto_participantes_v71(id,confronto_id,tipo,referencia_id,equipe,ordem,iniciativa) values($1,$2,'personagem',$3,'aliados',1,20),($4,$2,'personagem',$5,'inimigos',2,10)",[pa,cid,pid,pb,bid]);
}
async function start(){await q("update confrontos_grupo_v71 set fase='acao',turno_participante_id=$2 where id=$1",[cid,pa])}
async function move(actor=pa){return call('rolar_confronto_grupo_v71',cid,actor,'Percepção',null)}
async function defend(){await q("update confrontos_grupo_v71 set fase='defesa',turno_participante_id=$2,atacante_id=$2,alvo_id=$3,ataque_pericia='HtH',ataque_total=999,ultimo_evento=jsonb_build_object('dados',array[20]) where id=$1",[cid,pa,pb]);await q("select set_config('test.uid',$1,false)",[outro])}

const v103=fs.readFileSync(new URL('database/GHOUL-FOME-SANGUE-V103-EXECUTAR.sql',root),'utf8');
const instaladorV104=fs.readFileSync(new URL('database/INSTALAR-AJUSTES-HABILIDADES-V104.sql',root),'utf8');
await db.exec(instaladorV104); // instalação completa também funciona a partir da V101
await db.exec(v103);await db.exec(v103);
async function blood(value=true,id=pid){await q("select set_config('test.mestre','true',false)");const result=await call('definir_presenca_sangue_v103',id,value);await q("select set_config('test.mestre','false',false)");return result;}

const v104=fs.readFileSync(new URL('database/GHOUL-SALTO-LIMITE-V104-EXECUTAR.sql',root),'utf8');
await db.exec(v104);await db.exec(v104);
const salto=(id=pid,key=null)=>skill(id).then(h=>call('usar_salto_kagune_v104',h,key));
const estadoSalto=(id=pid)=>call('obter_estado_ghoul_v104',id);

await db.exec(fs.readFileSync(new URL('database/UCHIHA-HABILIDADES-V97-EXECUTAR.sql',root),'utf8'));
await db.exec(fs.readFileSync(new URL('database/UCHIHA-CORRECAO-INTERFACE-V98-EXECUTAR.sql',root),'utf8'));
await db.exec(fs.readFileSync(new URL('database/DEPENDENCIAS-HABILIDADES-V105-EXECUTAR.sql',root),'utf8'));
const v106=fs.readFileSync(new URL('database/VAMPIRO-HABILIDADES-V106-EXECUTAR.sql',root),'utf8');
try{await db.exec(v106);await db.exec(v106)}catch(e){throw Error(e.message+' / position '+e.position+' / '+e.where)};
const vamp=()=>call('obter_vampiro_v106',pid);
const vh=async key=>(await q('select * from habilidades_personagem where personagem_id=$1 and chave_racial=$2',[pid,key]))[0];
const use=async(key,n=0,end=false,token=null)=>call('usar_vampiro_v106',(await vh(key)).id,n,end,token);
async function vampire(stage=0){await reset({stage:1,exposed:false});await q("update personagens set raca='Vampiro',etapa_raca=$2,vida_atual=8,vida_max=200 where id=$1",[pid,stage]);await start();}
const cfg=(cmd,n=null)=>call('configurar_vampiro_v106',pid,cmd,n);

await db.exec("create table itens_personagem(id uuid primary key default gen_random_uuid(),personagem_id uuid not null references personagens(id) on delete cascade,nome text not null,descricao text default '',bonus text default '',foto_path text,criado_por uuid,criado_em timestamptz default now())");
const v107=fs.readFileSync(new URL('database/VAMPIRO-COMBATE-INVENTARIO-V107-EXECUTAR.sql',root),'utf8');
try{await db.exec(v107);await db.exec(v107)}catch(e){throw Error(e.message+' / '+e.position+' / '+e.where)}
const storeBlood=(n,key=null)=>call('cristalizar_sangue_v107',pid,n,key);
async function master(){await q("select set_config('test.mestre','true',false)")}
async function incoming(magic=false){await q("select set_config('test.uid',$1,false)",[uid]);await q("update confrontos_grupo_v71 set fase='defesa',turno_participante_id=$2,atacante_id=$2,alvo_id=$3,ataque_pericia='HtH',ataque_total=999,ataque_magico_v107=$4 where id=$1",[cid,pb,pa,magic]);}

await db.exec(`alter table personagens add column nivel integer default 0,add column experiencia integer default 0,add column pontos_atributo integer default 5,add column energia_atual integer default 0,add column energia_max integer default 0,add column atualizado_em timestamptz;
create function xp_necessario(integer) returns integer language sql immutable as $$select 100+10*($1/5)$$;`);
await db.exec(fs.readFileSync(new URL('database/ORIGENS-V67-EXECUTAR.sql',root),'utf8'));
await db.exec(fs.readFileSync(new URL('database/VAMPIRO-CORACOES-ENXAME-V109-EXECUTAR.sql',root),'utf8'));
const kitSql=fs.readFileSync(new URL('database/KITSUNE-HABILIDADES-V110-EXECUTAR.sql',root),'utf8'),vidaSql=fs.readFileSync(new URL('database/VIDA-RESISTENCIA-V110-EXECUTAR.sql',root),'utf8');
try{await db.exec(kitSql);await db.exec(vidaSql)}catch(e){throw Error(e.message+' / '+e.position+' / '+e.where)};
const kit=()=>call('obter_kitsune_v110',pid),ks=async key=>(await q('select id from habilidades_personagem where personagem_id=$1 and chave_racial=$2',[pid,key]))[0]?.id;
const uk=async(key,target=null,n=0,end=false,token=null)=>call('usar_kitsune_v110',await ks(key),target,n,end,token);
const ck=(cmd,n=0)=>call('configurar_kitsune_v110',pid,cmd,n);
async function fox(stage=0){await reset({exposed:false,stage:0});await master();await q('update confrontos_grupo_v71 set ativo=false');await q("update personagens set raca='Kitsune',etapa_raca=$2,origem='Lutador',apt_magica=20,energia_atual=100 where id=$1",[pid,stage]);await q('update personagens set energia_atual=energia_max,vida_atual=vida_max where id=$1',[pid]);}
await db.exec(fs.readFileSync(new URL('database/KITSUNE-EVOLUCOES-CAUDAS-V112-EXECUTAR.sql',root),'utf8'));
await db.exec("alter table npcs_monstros add column if not exists energia_atual integer default 0,add column if not exists energia_max integer default 0");
const v113=fs.readFileSync(new URL('database/KITSUNE-CONFRONTO-MANIFESTACAO-V113-EXECUTAR.sql',root),'utf8');
try{await db.exec(v113)}catch(e){throw Error(e.message+' / '+e.position+' / '+e.where)};
const nextToken=()=>crypto.randomUUID();
const fluxo=(id=pid,tipo='personagem')=>call('obter_fluxo_kitsune_v113',id,tipo);
const req=(id=bid,tipo='personagem',token=nextToken())=>call('iniciar_manifestacao_v113',pid,tipo,id,token);
const answer=(id,n=0,ok=true)=>call('responder_manifestacao_v113',id,n,ok);
const donor='10000000-0000-0000-0000-000000000003',pd='30000000-0000-0000-0000-000000000003';
async function fight({spirit=false}={}){
 await fox(1);await q("update personagens set origem='Professor',apt_magica=30 where id=$1",[bid]);await q('update personagens set energia_atual=energia_max,vida_atual=vida_max where id=$1',[bid]);
 await q("insert into personagens(id,usuario_id,nome,raca,origem,apt_magica) values($1,$2,'Aliado','Elfo','Professor',30)",[donor,outro]);await q('update personagens set energia_atual=energia_max where id=$1',[donor]);
 await q("insert into confronto_participantes_v71(id,confronto_id,tipo,referencia_id,equipe,ordem,iniciativa) values($1,$2,'personagem',$3,'aliados',3,5)",[pd,cid,donor]);
 if(spirit)await ck('espirito');await q('update confrontos_grupo_v71 set ativo=true');await start();await q("select set_config('test.mestre','false',false)");
}
test('V113 Kitsune: turnos e Manifestação',async t=>{try{
 await t.test('Raposa ativa e passa o turno; replay não passa de novo',async()=>{await fight();const token=nextToken();await uk('raposa-espiritual',null,0,false,token);assert.equal((await group()).turno_participante_id,pb);assert.equal((await kit()).estado.forma,'raposa');const seq=(await group()).turno_seq_v113;await uk('raposa-espiritual',null,0,false,token);assert.equal((await group()).turno_seq_v113,seq);assert.equal((await fluxo()).decisao_raposa,false)});
 await t.test('na próxima vez, continua/passa ou desativa mantendo a ação',async()=>{await fight();await uk('raposa-espiritual');await q("update confrontos_grupo_v71 set turno_participante_id=$2 where id=$1",[cid,pa]);let f=await fluxo();assert.equal(f.decisao_raposa,true);const token=nextToken();await call('decidir_raposa_v113',pid,true,f.confronto.marca,token);assert.equal((await group()).turno_participante_id,pb);await call('decidir_raposa_v113',pid,true,f.confronto.marca,token);assert.equal((await group()).turno_participante_id,pb);await q("update confrontos_grupo_v71 set turno_participante_id=$2 where id=$1",[cid,pa]);f=await fluxo();await call('decidir_raposa_v113',pid,false,f.confronto.marca,nextToken());assert.equal((await kit()).estado.forma,'corporal');assert.equal((await group()).turno_participante_id,pa)});
 await t.test('não permite trocar forma fora do próprio turno',async()=>{await fight();await uk('raposa-espiritual');await assert.rejects(uk('raposa-espiritual',null,0,true),/Aguarde seu turno/)});
 await t.test('Manifestação exige espírito, confronto e próprio turno',async()=>{await fox();await ck('espirito');await q("select set_config('test.mestre','false',false)");await assert.rejects(req(),/confronto em andamento/);await fight();await assert.rejects(req(),/Espírito Menor/);await fight({spirit:true});await q('update confrontos_grupo_v71 set turno_participante_id=$2 where id=$1',[cid,pb]);await assert.rejects(req(),/confronto em andamento/)});
 await t.test('aliado controla a barra; solicitante não consegue doar pelo aliado',async()=>{await fight({spirit:true});const r=await req(donor);assert.ok(r.solicitacao);assert.equal((await fluxo()).pedido.id,r.solicitacao);await assert.rejects(answer(r.solicitacao,20),/Somente o alvo/);await q("select set_config('test.uid',$1,false)",[outro]);const f=await fluxo(donor);assert.equal(f.pendencias[0].maximo,100);const before=(await row(donor)).energia_atual;await answer(r.solicitacao,35);assert.equal((await row(donor)).energia_atual,before-35);await q("select set_config('test.uid',$1,false)",[uid]);assert.equal((await kit()).estado.reserva,35);assert.equal((await group()).turno_participante_id,pb)});
 await t.test('doação completa para no limite e replay não cobra mana outra vez',async()=>{await fight({spirit:true});await master();await ck('reserva',80);await q("select set_config('test.mestre','false',false)");const r=await req(donor);await q("select set_config('test.uid',$1,false)",[outro]);assert.equal((await fluxo(donor)).pendencias[0].maximo,20);const before=(await row(donor)).energia_atual;await assert.rejects(answer(r.solicitacao,21),/Limite atual/);await answer(r.solicitacao,20);await answer(r.solicitacao,20);assert.equal((await row(donor)).energia_atual,before-20);await q("select set_config('test.uid',$1,false)",[uid]);const s=await kit();assert.equal(s.estado.forma,'corporal');assert.equal(s.estado.caudas,1);assert.equal(s.personagem.energia_atual,0);assert.equal(s.personagem.vida_atual,Math.ceil(s.personagem.vida_max*.2))});
 await t.test('recusa não debita e ainda encerra a ação da Kitsune',async()=>{await fight({spirit:true});const r=await req(donor);await q("select set_config('test.uid',$1,false)",[outro]);const before=(await row(donor)).energia_atual;await answer(r.solicitacao,0,false);assert.equal((await row(donor)).energia_atual,before);assert.equal((await group()).turno_participante_id,pb)});
 await t.test('pedido idempotente não rerrola Aptidão nem permite ações durante resposta',async()=>{await fight({spirit:true});const token=nextToken(),r=await req(bid,'personagem',token);await req(bid,'personagem',token);assert.equal(await val('select count(*)::int from kitsune_pedidos_v113'),1);await assert.rejects(req(donor),/solicitação atual/);await assert.rejects(call('rolar_confronto_grupo_v71',cid,pa,'HtH',pb),/Aguarde a doação/);await q("select set_config('test.uid',$1,false)",[outro]);const before=(await row(bid)).energia_atual;const res=await answer(r.solicitacao);assert.ok(res.defesa.dados.length>=1);assert.equal(res.ataque.pericia,'Aptidão Mágica');assert.equal(res.defesa.pericia,'Vontade');assert.ok(res.absorvido>=0&&res.absorvido<=10);assert.equal((await row(bid)).energia_atual,before-res.absorvido);assert.equal((await group()).turno_participante_id,pb);
 });
 await t.test('Mestre escolhe quantidade diretamente, inclusive fora de confronto, sem passar turno',async()=>{await fight({spirit:true});await q('update confrontos_grupo_v71 set ativo=false');const token=nextToken();await assert.rejects(call('drenar_manifestacao_mestre_v113',pid,'personagem',donor,25,token),/Somente o Mestre/);await master();const before=(await row(donor)).energia_atual;await call('drenar_manifestacao_mestre_v113',pid,'personagem',donor,25,token);await call('drenar_manifestacao_mestre_v113',pid,'personagem',donor,25,token);assert.equal((await row(donor)).energia_atual,before-25);assert.equal((await kit()).estado.reserva,25);assert.equal((await group()).turno_participante_id,pa)});
 await t.test('Mestre resolve pedido inimigo com quantidade escolhida; jogador não pode forjar esse controle',async()=>{await fight({spirit:true});const r=await req();await q("select set_config('test.uid',$1,false)",[outro]);await assert.rejects(call('responder_manifestacao_v113',r.solicitacao,25,true,true),/Somente o Mestre/);await master();const before=(await row(bid)).energia_atual;const res=await call('responder_manifestacao_v113',r.solicitacao,25,true,true);assert.equal(res.absorvido,25);assert.equal(res.defesa,null);assert.equal((await row(bid)).energia_atual,before-25);assert.equal((await group()).turno_participante_id,pb)});
 await t.test('pausa bloqueia resposta e fim do confronto invalida pedido sem perder mana',async()=>{await fight({spirit:true});const r=await req(donor);const before=(await row(donor)).energia_atual;await master();await q('update confrontos_grupo_v71 set pausado=true where id=$1',[cid]);await assert.rejects(answer(r.solicitacao,10),/expirou/);await q('update confrontos_grupo_v71 set pausado=false,ativo=false where id=$1',[cid]);assert.equal((await fluxo(donor)).pendencias.length,0);await assert.rejects(answer(r.solicitacao,10),/expirou/);assert.equal((await row(donor)).energia_atual,before)});
 await t.test('tentativa com token reaproveitado para outro alvo é rejeitada',async()=>{await fight({spirit:true});const token=nextToken();await req(donor,'personagem',token);await assert.rejects(req(bid,'personagem',token),/outra ação/)});
 await t.test('RLS, funções-base privadas e leitura de terceiros permanecem protegidas',async()=>{await fight({spirit:true});assert.equal(await val("select has_table_privilege('authenticated','kitsune_pedidos_v113','select,insert,update,delete')"),false);assert.equal(await val("select has_function_privilege('authenticated','transferir_manifestacao_v113(uuid,text,uuid,integer)','execute')"),false);await q("select set_config('test.uid','00000000-0000-0000-0000-000000000099',false)");await assert.rejects(fluxo(),/autorização/);await assert.rejects(call('drenar_manifestacao_mestre_v113',pid,'personagem',donor,10,nextToken()),/Somente o Mestre/)});
 await t.test('reinstalar preserva pedido pendente, recursos e repertório evoluído',async()=>{await fight({spirit:true});const r=await req(donor);const before=(await kit()).estado;await db.exec(v113);assert.deepEqual((await kit()).estado,before);assert.equal((await fluxo()).pedido.id,r.solicitacao);assert.equal(await val("select count(*)::int from habilidades_personagem where personagem_id=$1 and raca_origem='Kitsune'",[pid]),10)});
 await t.test('Raposa em duelo passa a vez e desativa sem consumir a próxima ação',async()=>{await fight();await q('update confrontos_grupo_v71 set ativo=false');await q("insert into confrontos(id,personagem_a_id,personagem_b_id,oponente_tipo,modo_combate,fase_v60,fase_turno,turno_lado) values($1,$2,$3,'personagem','facilitado','combate','ataque','a')",[cid,pid,bid]);await uk('raposa-espiritual');assert.equal(await val('select turno_lado from confrontos where id=$1',[cid]),'b');await q("update confrontos set turno_lado='a' where id=$1",[cid]);const f=await fluxo();assert.equal(f.decisao_raposa,true);await call('decidir_raposa_v113',pid,false,f.confronto.marca,nextToken());assert.equal(await val('select turno_lado from confrontos where id=$1',[cid]),'a');assert.equal((await kit()).estado.forma,'corporal')});
 await t.test('NPC pode ser alvo: Mestre recebe e resolve drenagem usando a mana real do NPC',async()=>{await fight({spirit:true});const nid='50000000-0000-0000-0000-000000000001',np='50000000-0000-0000-0000-000000000002';await master();await q("insert into npcs_monstros(id,rpg,campanha,nome,tipo,vida_atual,vida_max,energia_atual,energia_max,presenca) values($1,'abismo','Principal','Mago','NPC',20,20,30,30,3)",[nid]);await q("insert into confronto_participantes_v71(id,confronto_id,tipo,referencia_id,equipe,ordem,iniciativa) values($1,$2,'npc',$3,'inimigos',4,3)",[np,cid,nid]);await q("select set_config('test.mestre','false',false)");const r=await req(nid,'npc');await master();const f=await fluxo(nid,'npc');assert.equal(f.pendencias[0].maximo,30);await call('responder_manifestacao_v113',r.solicitacao,17,true,true);assert.equal(await val('select energia_atual from npcs_monstros where id=$1',[nid]),13);assert.equal((await kit()).estado.reserva,17)});
 await t.test('empate favorece Vontade; vitória absorve 1d10 sem exceder a reserva nem a mana',async()=>{await fight({spirit:true});const original=await val("select pg_get_functiondef('teste_manifestacao_v113(text,uuid,text)'::regprocedure)");try{await db.exec("create or replace function public.teste_manifestacao_v113(tipo_ator text,ator_id uuid,pericia text) returns jsonb language sql as $$select jsonb_build_object('pericia',pericia,'dados',array[12],'bonus',0,'total',12)$$");let r=await req();await q("select set_config('test.uid',$1,false)",[outro]);let res=await answer(r.solicitacao);assert.equal(res.absorvido,0);assert.equal(res.diferenca,0);await fight({spirit:true});await master();await ck('reserva',99);await q('update personagens set energia_atual=1 where id=$1',[bid]);await q("select set_config('test.mestre','false',false)");await db.exec("create or replace function public.teste_manifestacao_v113(tipo_ator text,ator_id uuid,pericia text) returns jsonb language sql as $$select jsonb_build_object('pericia',pericia,'dados',array[12],'bonus',0,'total',case when pericia='Aptidão Mágica' then 20 else 1 end)$$");r=await req();await q("select set_config('test.uid',$1,false)",[outro]);res=await answer(r.solicitacao);assert.equal(res.absorvido,1);assert.ok(res.dados_absorcao>=1&&res.dados_absorcao<=10);assert.equal((await row(bid)).energia_atual,0);await q("select set_config('test.uid',$1,false)",[uid]);assert.equal((await kit()).estado.forma,'corporal')}finally{await db.exec(original)}});
 await t.test('zerar Vida em golpe real mantém Espírito Menor na ordem do grupo para remanifestar',async()=>{await fight();await q('update personagens set vida_atual=1,defesa=0 where id=$1',[pid]);await incoming();const res=await call('rolar_confronto_grupo_v71',cid,pa,'Sem defesa',null);assert.ok(res.dano>0);assert.equal((await row()).vida_atual,0);assert.equal((await kit()).estado.forma,'espirito');assert.equal(await val('select eliminado from confronto_participantes_v71 where id=$1',[pa]),false);assert.equal((await group()).ativo,true);await q('update confrontos_grupo_v71 set fase=$2,turno_participante_id=$3 where id=$1',[cid,'acao',pa]);const r=await req(donor);await q("select set_config('test.uid',$1,false)",[outro]);await answer(r.solicitacao,100);await q("select set_config('test.uid',$1,false)",[uid]);assert.equal((await kit()).estado.forma,'corporal');assert.ok((await row()).vida_atual>0)});
 await t.test('Vida zero da Kitsune não encerra duelo; Vida zero de outras raças continua encerrando',async()=>{await fight();await q('update confrontos_grupo_v71 set ativo=false');await q("insert into confrontos(id,personagem_a_id,personagem_b_id,oponente_tipo,modo_combate,fase_v60,fase_turno,turno_lado) values($1,$2,$3,'personagem','facilitado','combate','ataque','a')",[cid,pid,bid]);await q('update personagens set vida_atual=0 where id=$1',[pid]);assert.equal(await val('select ativo from confrontos where id=$1',[cid]),true);assert.equal((await fluxo()).pode_manifestar,true);await q('update personagens set vida_atual=0 where id=$1',[bid]);assert.equal(await val('select ativo from confrontos where id=$1',[cid]),false)});
}finally{await db.close()}});
