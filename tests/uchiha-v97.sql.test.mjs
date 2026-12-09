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
test('V97: progressão Uchiha e preservação das regras anteriores — PostgreSQL',async t=>{try{
 await t.test('converte Olho passivo em ativo sem duplicar nem curar Sanidade',async()=>{const novo=await h('olho-ilusao');assert.equal(novo.id,olhoAntigo.id);assert.equal(novo.passiva,false);assert.equal(novo.ativa,false);assert.equal(novo.tipo_uso,'acao');assert.equal(await val('select sanidade_atual from personagens where id=$1',[pid]),80);});
 await t.test('cada etapa libera exatamente as habilidades pedidas',async()=>{
  for(const [stage,keys]of [[0,[]],[1,['sharingan']],[2,['sharingan','olho-ilusao','copia-carmesim']],[3,['sharingan','olho-ilusao','copia-carmesim-aprimorada','previsao-futuro']],[4,['sharingan','olho-ilusao','copia-carmesim-aprimorada','previsao-futuro','olhos-choram-sangue','susanoo','kamui','amaterasu']]]){
   await reset(stage);const hs=await q(`select * from habilidades_personagem where personagem_id=$1 and origem_habilidade='racial'`,[pid]);assert.deepEqual(hs.map(x=>x.chave_racial).sort(),keys.sort());assert.ok(hs.every(x=>!x.passiva&&!x.ativa&&x.protegida));assert.equal((await call('obter_uchiha_v97',pid)).ok,true);
  }
 });
 await t.test('Sharingan, Olho, Cópia e Previsão ativam/desativam com persistência',async()=>{await reset(3);for(const key of ['sharingan','olho-ilusao','copia-carmesim-aprimorada','previsao-futuro']){const item=await h(key);assert.equal(await call('definir_uchiha_habilidade_v97',item.id,true),true);assert.equal((await h(key)).ativa,true);assert.equal(await call('definir_habilidade_ativa',item.id,false),false);assert.equal((await h(key)).ativa,false);}});
 await t.test('reinstalar/sincronizar preserva IDs, ativações, custo definido e cópia',async()=>{
  await reset();let item=await h('copia-carmesim');await call('definir_uchiha_habilidade_v97',item.id,true);await q(`update habilidades_personagem set custo_magico=7 where id=$1`,[item.id]);await db.exec(v97);await call('sincronizar_habilidades_raciais',pid);const depois=await h('copia-carmesim');assert.equal(depois.id,item.id);assert.equal(depois.ativa,true);assert.equal(depois.custo_magico,7);
 });
 await t.test('menu não é habilidade alternável; poderes têm estados independentes',async()=>{
  await reset(4);await assert.rejects(call('definir_habilidade_ativa',(await h('olhos-choram-sangue')).id,true),/menu/);
  for(const key of ['susanoo','kamui','amaterasu'])assert.equal((await h(key)).ativa,false);
  await call('definir_uchiha_habilidade_v97',(await h('kamui')).id,true);assert.equal((await h('kamui')).ativa,true);assert.equal((await h('susanoo')).ativa,false);assert.equal((await h('amaterasu')).ativa,false);
 });
 await t.test('não inventa custo, dano ou recarga numérica',async()=>{await reset(4);const hs=await q(`select * from habilidades_personagem where personagem_id=$1 and origem_habilidade='racial'`,[pid]);assert.ok(hs.every(x=>x.custo_magico===null&&x.dano===null&&x.recarga==='A definir pelo Mestre'));});
 await t.test('outro jogador, dono nulo e anônimo não ativam nem consultam',async()=>{
  await reset();const item=await h('olho-ilusao');for(const user of [outro,'']){await q(`select set_config('test.uid',$1,false)`,[user]);await assert.rejects(call('definir_uchiha_habilidade_v97',item.id,true),/autorização/);await assert.rejects(call('obter_uchiha_v97',pid),/autorização/);}
  await q(`select set_config('test.uid',$1,false)`,[uid]);await q('update personagens set usuario_id=null where id=$1',[pid]);await assert.rejects(call('definir_uchiha_habilidade_v97',item.id,true),/autorização/);
 });
 await t.test('Mestre controla outra ficha sem alterar a Sanidade',async()=>{await reset();await q(`select set_config('test.uid',$1,false),set_config('test.mestre','true',false)`,[outro]);assert.equal(await call('definir_uchiha_habilidade_v97',(await h('sharingan')).id,true),true);assert.equal(await val('select sanidade_atual from personagens where id=$1',[pid]),80);});
 await t.test('não ativa poder de etapa superior nem Uchiha em outra raça',async()=>{
  await reset(1);const fake=await val(`insert into habilidades_personagem(personagem_id,nome,origem_habilidade,raca_origem,chave_racial,passiva,tipo_uso) values($1,'Susanoo','racial','Uchiha','susanoo',false,'acao') returning id`,[pid]);await assert.rejects(call('definir_uchiha_habilidade_v97',fake,true),/etapa/);
  await q(`update personagens set raca='Ghoul' where id=$1`,[pid]);await assert.rejects(call('definir_uchiha_habilidade_v97',(await h('controle-kagune')).id,true),/progressão Uchiha/);
 });
 await t.test('copiar exige confirmação do Mestre e preserva foto/tipo/dados da fonte',async()=>{
  await reset();const fonte=await val(`insert into habilidades_personagem(personagem_id,nome,descricao,foto_path,categoria_magica,tipo_uso,custo_magico,duracao,recarga,origem_habilidade) values($1,'Lança de gelo','Texto da técnica','u/foto.webp','magia','acao',5,'1 rodada','2 rodadas','comum') returning id`,[bid]);
  await assert.rejects(call('copiar_habilidade_carmesim',pid,fonte),/Mestre/);await q(`select set_config('test.mestre','true',false)`);const copia=await call('copiar_habilidade_carmesim',pid,fonte);const copiada=(await q('select * from habilidades_personagem where id=$1',[copia]))[0];assert.equal(copiada.origem_habilidade,'copiada');assert.equal(copiada.foto_path,'u/foto.webp');assert.equal(copiada.habilidade_fonte_id,fonte);assert.equal(copiada.custo_magico,5);
  await db.exec(v97);assert.equal((await q('select id from habilidades_personagem where id=$1',[copia])).length,1);
 });
 await t.test('não copia habilidade racial e evolução mantém a cópia atual',async()=>{
  await reset(2);await q(`select set_config('test.mestre','true',false)`);await assert.rejects(call('copiar_habilidade_carmesim',pid,(await h('olho-ilusao')).id),/comuns/);
  const fonte=await val(`insert into habilidades_personagem(personagem_id,nome,origem_habilidade) values($1,'Técnica comum','comum') returning id`,[bid]);const copia=await call('copiar_habilidade_carmesim',pid,fonte);await q('update personagens set etapa_raca=3 where id=$1',[pid]);assert.equal((await q('select id from habilidades_personagem where id=$1',[copia])).length,1);assert.equal(await h('copia-carmesim'),undefined);assert.ok(await h('copia-carmesim-aprimorada'));
 });
 await t.test('regredir remove só poderes bloqueados e trocar raça mantém habilidade comum',async()=>{
  await reset(4);const comum=await val(`insert into habilidades_personagem(personagem_id,nome,origem_habilidade) values($1,'Magia pessoal','comum') returning id`,[pid]);await q('update personagens set etapa_raca=1 where id=$1',[pid]);assert.equal(await h('susanoo'),undefined);assert.ok(await h('sharingan'));await q(`update personagens set raca='Ghoul',etapa_raca=1 where id=$1`,[pid]);assert.equal(await h('sharingan'),undefined);assert.ok(await h('salto-kagune'));assert.equal((await q('select id from habilidades_personagem where id=$1',[comum])).length,1);
 });
 await t.test('proteção de Sanidade e nova sessão Uchiha continuam funcionando',async()=>{
  await reset();await q('update personagens set sanidade_atual=95 where id=$1',[pid]);assert.equal(await val('select sanidade_atual from personagens where id=$1',[pid]),80);await q(`select set_config('test.mestre','true',false)`);await call('iniciar_nova_sessao_racial',pid);assert.equal(await val('select sanidade_atual from personagens where id=$1',[pid]),100);
 });
 await t.test('Ghoul V96 permanece com passivas, controle oficial e Vontade Humana',async()=>{
  await reset();await q(`update personagens set raca='Ghoul',etapa_raca=2,estado_racial='{"kagune_ativa":true}' where id=$1`,[pid]);assert.equal((await call('obter_configuracao_ghoul_v94',pid)).ok,true);await q(`insert into confrontos(id,personagem_a_id,personagem_b_id,modo_combate,fase_turno) values($1,$2,$3,'facilitado','ataque')`,[cid,pid,bid]);assert.equal(await val('select sanidade_atual from personagens where id=$1',[pid]),75);assert.equal(await val('select vida_atual from personagens where id=$1',[pid]),10);await assert.rejects(call('alternar_kagune',pid,true),/teste oficial/);assert.equal((await call('obter_vontade_humana_v92',pid)).possui,true);
 });
 await t.test('funções-base privadas não ficam expostas como atalho',async()=>{
  for(const fn of ['sincronizar_habilidades_raciais_base_v96(uuid)','definir_habilidade_ativa_base_v96(uuid,boolean)'])assert.equal(await val(`select has_function_privilege('authenticated',$1,'EXECUTE')`,[fn]),false);
 });
}finally{await db.close()}});
