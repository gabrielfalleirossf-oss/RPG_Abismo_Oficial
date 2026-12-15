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
await db.exec(v96);await db.exec(v96);
await q(`select set_config('test.uid',$1,false)`,[uid]);
await q(`insert into personagens(id,usuario_id,raca,etapa_raca) values($1,$2,'Uchiha',2)`,[pid,uid]);
const olhoAntigo=(await q(`select * from habilidades_personagem where personagem_id=$1 and chave_racial='olho-ilusao'`,[pid]))[0];
const v97=fs.readFileSync(new URL('database/UCHIHA-HABILIDADES-V97-EXECUTAR.sql',root),'utf8');
await db.exec(v97);await db.exec(v97);
const call=async(name,...args)=>val(`select public.${name}(${args.map((_,i)=>'$'+(i+1)).join(',')})`,args);
const h=async key=>(await q('select * from habilidades_personagem where personagem_id=$1 and chave_racial=$2',[pid,key]))[0];
async function reset(stage=2){await db.exec(`truncate personagens cascade;truncate rolagens_campanha;select set_config('test.mestre','false',false);`);await q(`select set_config('test.uid',$1,false)`,[uid]);await q(`insert into personagens(id,usuario_id,raca,etapa_raca) values($1,$2,'Uchiha',$3),($4,$2,'Humano',0)`,[pid,uid,stage,bid]);}
await reset(4);
const kamuiAntigo=(await h('kamui')).id;
await call('definir_uchiha_habilidade_v97',kamuiAntigo,true);
const v98=fs.readFileSync(new URL('database/UCHIHA-CORRECAO-INTERFACE-V98-EXECUTAR.sql',root),'utf8');
await db.exec(v98);await db.exec(v98);

const v105=fs.readFileSync(new URL('database/DEPENDENCIAS-HABILIDADES-V105-EXECUTAR.sql',root),'utf8');
await db.exec(v105);await db.exec(v105);
const toggle=async(key,active=true,fn='definir_uchiha_habilidade_v98')=>call(fn,(await h(key)).id,active);
test('V105: dependências dos poderes Uchiha — PostgreSQL',async t=>{try{
 await t.test('corrige flags antigas sem ligar Sharingan ou apagar registros',async()=>{
  assert.equal((await h('kamui')).id,kamuiAntigo);assert.equal((await h('kamui')).ativa,false);assert.equal((await h('sharingan')).ativa,false);
  assert.equal(await val('select sanidade_atual from personagens where id=$1',[pid]),80);
 });
 await t.test('todos os poderes raciais dependentes exigem Sharingan ativo',async()=>{
  for(const stage of [2,3,4]){await reset(stage);for(const skill of await q("select chave_racial from habilidades_personagem where personagem_id=$1 and origem_habilidade='racial' and chave_racial<>'sharingan'",[pid]))await assert.rejects(toggle(skill.chave_racial),/Sharingan/);}
 });
 await t.test('RPC genérica e alias antigo não contornam o requisito',async()=>{
  await reset(2);for(const fn of ['definir_habilidade_ativa','definir_uchiha_habilidade_v97'])await assert.rejects(toggle('olho-ilusao',true,fn),/Sharingan/);
 });
 await t.test('ativar Sharingan libera o uso sem ativar outros poderes sozinho',async()=>{
  await reset(3);await toggle('sharingan');assert.equal((await h('olho-ilusao')).ativa,false);await toggle('olho-ilusao');await toggle('previsao-futuro');assert.equal((await h('previsao-futuro')).ativa,true);
 });
 await t.test('Mangekyou exige Sharingan e Olhos que choram sangue',async()=>{
  await reset(4);await toggle('sharingan');await assert.rejects(toggle('kamui'),/Olhos que choram sangue/);
  await toggle('olhos-choram-sangue');await toggle('kamui');assert.equal((await h('kamui')).ativa,true);assert.equal((await h('susanoo')).ativa,false);
 });
 await t.test('desligar Sharingan encerra todos os poderes raciais e preserva recursos',async()=>{
  await reset(4);await toggle('sharingan');await toggle('olhos-choram-sangue');await toggle('susanoo');await toggle('olho-ilusao');
  await q("insert into habilidades_personagem(personagem_id,nome,origem_habilidade,ativa) values($1,'Comum','comum',true),($1,'Copiada','copiada',true)",[pid]);
  await toggle('sharingan',false);assert.equal(await val("select count(*)::int from habilidades_personagem where personagem_id=$1 and origem_habilidade='racial' and ativa",[pid]),0);
  assert.equal(await val("select count(*)::int from habilidades_personagem where personagem_id=$1 and origem_habilidade in('comum','copiada') and ativa",[pid]),2);
  assert.equal(await val('select sanidade_atual from personagens where id=$1',[pid]),80);
 });
 await t.test('desligar Olhos encerra filhos, mas preserva Sharingan e outros poderes',async()=>{
  await reset(4);await toggle('sharingan');await toggle('olho-ilusao');await toggle('olhos-choram-sangue');await toggle('amaterasu');await toggle('olhos-choram-sangue',false);
  assert.equal((await h('amaterasu')).ativa,false);assert.equal((await h('sharingan')).ativa,true);assert.equal((await h('olho-ilusao')).ativa,true);
 });
 await t.test('update direto também é validado e encerra dependentes',async()=>{
  await reset(4);await assert.rejects(q("update habilidades_personagem set ativa=true where personagem_id=$1 and chave_racial='olho-ilusao'",[pid]),/Sharingan/);
  await toggle('sharingan');await toggle('olho-ilusao');await q("update habilidades_personagem set ativa=false where personagem_id=$1 and chave_racial='sharingan'",[pid]);assert.equal((await h('olho-ilusao')).ativa,false);
 });
 await t.test('desativação permanece possível mesmo sem pré-requisito',async()=>{
  await reset(2);assert.equal(await toggle('olho-ilusao',false),false);assert.equal(await toggle('copia-carmesim',false),false);
 });
 await t.test('registrar cópia exige Sharingan e continua exclusivo do Mestre',async()=>{
  await reset(2);const fonte=await val("insert into habilidades_personagem(personagem_id,nome,origem_habilidade,passiva) values($1,'Técnica fonte','comum',false) returning id",[bid]);
  await assert.rejects(call('copiar_habilidade_carmesim',pid,fonte),/Mestre/);await q("select set_config('test.mestre','true',false)");
  await assert.rejects(call('copiar_habilidade_carmesim',pid,fonte),/Sharingan/);await toggle('sharingan');const copied=await call('copiar_habilidade_carmesim',pid,fonte);assert.ok(copied);
  await toggle('sharingan',false);assert.equal(await val('select count(*)::int from habilidades_personagem where id=$1',[copied]),1);
 });
 await t.test('terceiros, anônimos e etapas não liberadas continuam impedidos',async()=>{
  await reset(2);for(const user of [outro,'']){await q("select set_config('test.uid',$1,false)",[user]);await assert.rejects(toggle('sharingan'),/autorização/)}
  await q("select set_config('test.uid',$1,false)",[uid]);await toggle('sharingan');await q('update personagens set etapa_raca=1 where id=$1',[pid]);assert.equal(await h('olho-ilusao'),undefined);
 });
 await t.test('reaplicar preserva estados válidos, imagens e recursos',async()=>{
  await reset(4);await toggle('sharingan');await toggle('olho-ilusao');await db.exec(v105);assert.equal((await h('olho-ilusao')).ativa,true);assert.equal((await h('sharingan')).ativa,true);
  assert.equal(await val('select sanidade_atual from personagens where id=$1',[pid]),80);
  assert.equal(await val("select has_function_privilege('authenticated','public.copiar_habilidade_carmesim_base_v104(uuid,uuid)','execute')"),false);
 });
}finally{await db.close()}});
