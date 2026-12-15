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
test('V104: limite de dois Saltos por confronto — PostgreSQL',async t=>{try{
 await t.test('dois usos como ação; terceiro bloqueado sem alterar o combate',async()=>{
  await reset();await start();assert.equal((await estadoSalto()).restantes,2);
  assert.equal((await salto()).restantes,1);assert.equal((await salto()).restantes,0);
  const before=await group();await assert.rejects(salto(),/2 de 2/);assert.deepEqual(await group(),before);
  assert.equal((await estadoSalto()).esgotado,true);
 });
 await t.test('ação e reação compartilham contador, mantendo esquiva automática',async()=>{
  await reset();await start();await defend();const before=await row(bid),r=await salto(bid);
  assert.equal(r.esquiva_automatica,true);assert.equal(r.restantes,1);assert.equal((await row(bid)).defesa,before.defesa);
  assert.equal((await salto(bid)).restantes,0);await assert.rejects(salto(bid),/esgotado/);
 });
 await t.test('cada personagem tem seu próprio limite',async()=>{
  await reset();await start();await salto();await salto();await defend();assert.equal((await salto(bid)).restantes,1);
  assert.equal((await estadoSalto(bid)).usados,1);await q("select set_config('test.uid',$1,false)",[uid]);assert.equal((await estadoSalto()).usados,2);
 });
 await t.test('consulta, sincronização, reexposição e reaplicação não resetam',async()=>{
  await reset();await start();await salto();await salto();await call('sincronizar_habilidades_raciais',pid);await db.exec(instaladorV104);await call('sincronizar_habilidades_raciais',pid);
  await q("select set_config('test.mestre','true',false)");await q("update personagens set estado_racial=jsonb_build_object('kagune_ativa',false) where id=$1",[pid]);await q("update personagens set estado_racial=jsonb_build_object('kagune_ativa',true) where id=$1",[pid]);
  await q("select set_config('test.mestre','false',false)");assert.equal((await estadoSalto()).restantes,0);await assert.rejects(salto(),/esgotado/);
 });
 await t.test('um novo confronto libera dois usos, sem modificar o antigo',async()=>{
  await reset();await start();await salto();await salto();await q('update confrontos_grupo_v71 set ativo=false where id=$1',[cid]);
  const novo='20000000-0000-0000-0000-000000000099';
  await q("insert into confrontos_grupo_v71(id,rpg,campanha,modo,fase) values($1,'abismo','Principal','facilitado','iniciativa')",[novo]);
  await q("insert into confronto_participantes_v71(id,confronto_id,tipo,referencia_id,equipe,ordem,iniciativa) values('30000000-0000-0000-0000-000000000099',$1,'personagem',$2,'aliados',1,20)",[novo,pid]);
  await q("update confrontos_grupo_v71 set fase='acao',turno_participante_id='30000000-0000-0000-0000-000000000099' where id=$1",[novo]);
  assert.equal((await estadoSalto()).restantes,2);assert.equal((await salto()).restantes,1);
  assert.equal(await val('select usos from ghoul_saltos_v104 where confronto_id=$1 and personagem_id=$2',[cid,pid]),2);
 });
 await t.test('repetir a mesma tentativa não consome outro uso nem repete o efeito',async()=>{
  await reset();await start();const key='40000000-0000-0000-0000-000000000001',a=await salto(pid,key),b=await salto(pid,key);
  assert.deepEqual(b,a);assert.equal((await estadoSalto()).usados,1);
 });
 await t.test('chamadas concorrentes nunca passam de dois usos',async()=>{
  await reset();await start();const results=await Promise.allSettled([salto(),salto(),salto()]);assert.equal(results.filter(x=>x.status==='fulfilled').length,2);assert.equal((await estadoSalto()).usados,2);
 });
 await t.test('a RPC V101 antiga também respeita o limite',async()=>{
  await reset();await start();const h=await skill(pid);await call('usar_salto_kagune_v101',h);await call('usar_salto_kagune_v101',h);await assert.rejects(call('usar_salto_kagune_v101',h),/2 de 2/);
 });
 await t.test('duelos facilitado e original têm limite persistente',async()=>{
  for(const modo of ['facilitado','original']){await reset();await q('update confrontos_grupo_v71 set ativo=false where id=$1',[cid]);
   await q("insert into confrontos(id,personagem_a_id,personagem_b_id,modo_combate,fase_turno,turno_lado,fase_v60) values($1,$2,$3,$4,'ataque','a','combate')",[cid,pid,bid,modo]);
   await salto();await salto();await assert.rejects(salto(),/2 de 2/);assert.equal((await estadoSalto()).confronto.tipo,'duelo');
   await q('delete from confrontos where id=$1',[cid]);
  }
 });
 await t.test('grupo original registra usos narrativos sem executar defesa automática',async()=>{
  await reset({mode:'original'});await start();const r=await salto();assert.equal(r.restantes,1);assert.equal(r.esquiva_automatica,undefined);assert.match(r.mensagem,/Mestre/);
 });
 await t.test('sem exposição ou fase válida, não consome; instinto mantém restrições',async()=>{
  await reset({exposed:false});await start();await assert.rejects(salto(),/expostas/);assert.equal((await estadoSalto()).usados,0);
  await reset();await assert.rejects(salto(),/início/);assert.equal((await estadoSalto()).usados,0);
  await reset({stage:2});await start();const r=await salto();assert.equal(r.permitida,false);assert.equal((await estadoSalto()).usados,0);
 });
 await t.test('terceiro e anônimo não consultam nem usam; contador e base são privados',async()=>{
  await reset();await start();const h=await skill(pid);await q("select set_config('test.uid',$1,false)",[outro]);
  await assert.rejects(estadoSalto(),/autorização/);await assert.rejects(call('usar_salto_kagune_v104',h,null),/disponível/);
  await q("select set_config('test.uid','',false)");await assert.rejects(estadoSalto(),/autorização/);
  assert.equal(await val("select relrowsecurity from pg_class where oid='public.ghoul_saltos_v104'::regclass"),true);
  assert.equal(await val("select has_table_privilege('authenticated','public.ghoul_saltos_v104','UPDATE')"),false);
  assert.equal(await val("select has_function_privilege('authenticated','public.usar_salto_kagune_base_v103(uuid)','execute')"),false);
 });
 await t.test('Mestre consulta seu papel real e continua marcando sangue sem mudar recursos',async()=>{
  await reset();await q("select set_config('test.mestre','true',false)");assert.equal((await estadoSalto()).mestre,true);
  const before=await row();await call('definir_presenca_sangue_v103',pid,true);assert.equal((await row()).sanidade_atual,before.sanidade_atual);assert.equal((await estadoSalto()).presenciando_sangue,true);
 });
 await t.test('fora de confronto não consome usos e textos são sincronizados com limite',async()=>{
  await reset();await q('update confrontos_grupo_v71 set ativo=false where id=$1',[cid]);const r=await salto();assert.equal(r.confronto,null);assert.match(r.mensagem,/Nenhum uso/);
  await call('sincronizar_habilidades_raciais',pid);const h=await val("select recarga from habilidades_personagem where personagem_id=$1 and chave_racial='salto-kagune'",[pid]);assert.equal(h,'2 usos por confronto');
 });
}finally{await db.close()}});
