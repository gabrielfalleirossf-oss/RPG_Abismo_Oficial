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
async function reset({stage=0,sanity=80,exposed=false,mode='facilitado',npc=false}={}){
 await db.exec(`truncate personagens cascade;truncate npcs_monstros;truncate rolagens_campanha;select set_config('test.mestre','false',false);`);
 await q(`select set_config('test.uid',$1,false)`,[uid]);
 await q(`insert into personagens(id,usuario_id,etapa_raca,sanidade_atual,origem) values($1,$2,$3,$4,'Delinquente'),($5,$2,0,100,'Delinquente')`,[pid,uid,stage,sanity,bid]);
 await q(`update personagens set raca='Humano' where id=$1`,[bid]);
 await q(`update personagens set estado_racial=jsonb_build_object('kagune_ativa',$2::boolean) where id=$1`,[pid,exposed]);
 await q(`insert into npcs_monstros(id,rpg,campanha,nome,tipo,bonus_pericias) values($1,'abismo','Principal','Monstro','Monstro','{}')`,[bid]);
 await q(`insert into confrontos(id,personagem_a_id,personagem_b_id,npc_b_id,oponente_tipo,modo_combate,fase_turno) values($1,$2,$3,$4,$5,$6,'iniciativa')`,[cid,pid,npc?null:bid,npc?bid:null,npc?'npc':'personagem',mode]);
}
const row=async()=> (await q('select * from personagens where id=$1',[pid]))[0];
const fight=async()=> (await q('select * from confrontos where id=$1',[cid]))[0];
const call=async(name,...args)=>val(`select public.${name}(${args.map((_,i)=>'$'+(i+1)).join(',')})`,args);
const action=(skill='HtH',actor=pid,type='personagem')=>call('acao_confronto',cid,type,actor,skill);
async function start(lado='a'){await q(`update confrontos set fase_turno='ataque',turno_lado=$2 where id=$1`,[cid,lado]);}
async function defend({attack=50,actor=pid}={}){const lado=actor===pid?'b':'a';await q(`update confrontos set fase_turno='defesa',turno_lado=$2,ataque_pericia='HtH',ataque_resultado=$3,ultimo_evento='{"critico":false}' where id=$1`,[cid,lado,attack]);}
const seedFor=async target=>{for(let n=1;n<500;n++){const seed=n/500;await q('select setseed($1)',[seed]);if(await val('select floor(random()*20)::int+1')===target){await q('select setseed($1)',[seed]);return}}throw Error('seed');};
test('V96: Ghoul no motor facilitado — PostgreSQL real',async t=>{try{
 await t.test('instalação repetível preserva dados e funções-base privadas',async()=>{
  await reset();await db.exec(v96);assert.equal((await row()).vida_atual,8);assert.equal((await row()).sanidade_atual,80);
  for(const fn of ['acao_confronto_base_v95(uuid,text,uuid,text)','processar_ghoul_facilitado_v96(uuid)','ativar_vontade_humana_base_v95(uuid)','testar_instinto_ghoul_v96(personagens,integer,text)'])assert.equal(await val(`select has_function_privilege('authenticated',$1,'EXECUTE')`,[fn]),false);
 });
 await t.test('regenera sem ficha aberta, mas nunca na votação/iniciativa/pausa',async()=>{
  await reset({exposed:true});assert.equal((await row()).vida_atual,8);await q(`update confrontos set pausado=true where id=$1`,[cid]);await start();assert.equal((await row()).vida_atual,8);
  await q(`update confrontos set pausado=false,fase_v60='votacao' where id=$1`,[cid]);assert.equal((await row()).sanidade_atual,80);
  await q(`update confrontos set fase_v60='combate' where id=$1`,[cid]);assert.equal((await row()).vida_atual,10);assert.equal((await row()).sanidade_atual,75);
 });
 await t.test('mesma rodada, ações extras, refresh e alterações de versão não duplicam efeitos',async()=>{
  await reset({exposed:true});await start();await q(`update confrontos set versao=versao+5 where id=$1`,[cid]);
  assert.equal(await call('processar_turno_racial',cid),null);assert.equal((await row()).vida_atual,10);assert.equal((await row()).sanidade_atual,75);
  await q(`update confrontos set turno_lado='b',bonus_restantes=2 where id=$1`,[cid]);await q(`update confrontos set turno_lado='a',bonus_restantes=0 where id=$1`,[cid]);assert.equal((await row()).vida_atual,10);
 });
 await t.test('nova rodada cobra uma vez e regeneração respeita máximo; recolhida não cobra',async()=>{
  await reset({exposed:true});await start();await q(`update confrontos set turno_lado='b' where id=$1`,[cid]);await q(`update confrontos set turno_lado='a' where id=$1`,[cid]);
  assert.equal((await row()).vida_atual,12);assert.equal((await row()).sanidade_atual,70);
  await reset();await q(`update personagens set vida_atual=19 where id=$1`,[pid]);await start();assert.equal((await row()).vida_atual,20);assert.equal((await row()).sanidade_atual,80);
 });
 await t.test('efeitos executam mesmo se o outro jogador fizer a transição de turno',async()=>{
  await reset({exposed:true});await q(`select set_config('test.uid',$1,false)`,[outro]);await start();assert.equal((await row()).vida_atual,10);assert.equal((await row()).sanidade_atual,75);
 });
 await t.test('Bloqueio ganha +5 só exposta; bônus editado não duplica; sem alterar base',async()=>{
  for(const exposed of [false,true]){await reset({exposed});await q(`update personagens set bonus_pericias='{"Bloqueio":4}' where id=$1`,[pid]);await defend({attack:1});const r=await action('Bloqueio');assert.equal(r.defesa_bonus,exposed?9:4);assert.equal((await row()).forca,2);}
 });
 await t.test('Força acumulada aumenta dano em +1 na segunda e +3 na terceira/quarta',async()=>{
  for(const [stage,exposed,bonus] of [[0,true,0],[1,true,1],[2,true,3],[3,false,3],[2,false,0]]){
   await reset({stage,exposed});await defend({actor:bid});const r=await action('Bloqueio',bid);assert.equal(r.forca,2+bonus);assert.equal((await row()).forca,2);
  }
 });
 await t.test('SAN zero resolve golpe sem defesa nem dado/critico falso; não trava',async()=>{
  await reset({sanity:0});await defend();const r=await action('Esquiva');assert.equal(r.sem_defesa,true);assert.equal(r.acertou,true);assert.equal(r.defesa_critica,false);assert.equal(r.defesa_dado,0);assert.equal(r.defesa_pericia,'Sem defesa');assert.equal((await fight()).fase_turno,'ataque');assert.equal(await val('select count(*)::int from rolagens_campanha'),0);
 });
 await t.test('SAN 29 exige Vontade 15 no servidor; falha aceita golpe sem nova tentativa',async()=>{
  await reset({sanity:29});await defend();await seedFor(1);const r=await action('Esquiva');assert.equal(r.teste_instinto.sucesso,false);assert.equal(r.teste_instinto.total,1);assert.equal(r.sem_defesa,true);assert.equal(r.acertou,true);assert.equal((await fight()).fase_turno,'ataque');
  assert.equal(await val(`select count(*)::int from rolagens_campanha where origem like 'Instinto Ghoul%'`),1);
 });
 await t.test('Vontade 15 bem-sucedida libera defesa normal, SAN 30 não exige teste',async()=>{
  await reset({sanity:29});await defend({attack:1});await seedFor(15);let r=await action('Esquiva');assert.equal(r.teste_instinto.sucesso,true);assert.equal(r.sem_defesa,false);
  await reset({sanity:30});await defend({attack:1});r=await action('Bloqueio');assert.equal(r.teste_instinto,null);assert.equal(r.sem_defesa,false);
 });
 await t.test('Vontade Humana 17+ reembolsa 5 cobrados, sem bônus, e não repete cura',async()=>{
  await reset({stage:2,exposed:true});await start();await seedFor(17);const r=await call('ativar_vontade_humana_v92',pid);assert.equal(r.dado,17);assert.equal(r.restaurado,5);assert.equal((await row()).sanidade_atual,80);assert.equal((await row()).vida_atual,10);
  const record=(await q(`select * from rolagens_campanha where origem like 'Vontade Humana%'`))[0];assert.deepEqual(record.resultados,[17]);assert.equal(record.modificador,0);
 });
 await t.test('Vontade Humana é ação, não funciona em defesa ou pausa e não gasta tentativa inválida',async()=>{
  await reset({stage:2});await defend();await assert.rejects(call('ativar_vontade_humana_v92',pid),/uma ação/);assert.equal(await val('select count(*)::int from ghoul_vontade_v92'),0);
  await start();await q(`update confrontos set pausado=true where id=$1`,[cid]);await assert.rejects(call('ativar_vontade_humana_v92',pid),/uma ação/);
 });
 await t.test('SAN zero com Vontade Humana permite defesa até fim da rodada',async()=>{
  await reset({stage:3,sanity:80,exposed:true});await start();await seedFor(17);await call('ativar_vontade_humana_v92',pid);await defend({attack:1});const r=await action('Bloqueio');assert.equal(r.sem_defesa,false);assert.equal(r.teste_instinto,null);assert.equal((await row()).sanidade_atual,0);
 });
 await t.test('regras de itens/Salto/Três Kagunes são conferidas no servidor',async()=>{
  await reset({stage:2,exposed:true});await start();let r=await call('autorizar_acao_ghoul_v96',pid,'item',null);assert.equal(r.permitida,false);
  const hid=await val(`select id from habilidades_personagem where personagem_id=$1 and chave_racial='salto-kagune'`,[pid]);r=await call('autorizar_acao_ghoul_v96',pid,'habilidade',hid);assert.equal(r.permitida,false);
  await seedFor(17);await call('ativar_vontade_humana_v92',pid);r=await call('autorizar_acao_ghoul_v96',pid,'habilidade',hid);assert.equal(r.permitida,true);
  await q(`update personagens set estado_racial='{"kagune_ativa":false}' where id=$1`,[pid]);r=await call('autorizar_acao_ghoul_v96',pid,'habilidade',hid);assert.equal(r.permitida,false);
 });
 await t.test('Salto funciona como reação, itens não; recolher três faz CD17 oficial',async()=>{
  await reset({stage:1,exposed:true});await defend();const hid=await val(`select id from habilidades_personagem where personagem_id=$1 and chave_racial='salto-kagune'`,[pid]);assert.equal((await call('autorizar_acao_ghoul_v96',pid,'habilidade',hid)).permitida,true);assert.equal((await call('autorizar_acao_ghoul_v96',pid,'item',null)).permitida,false);
  await reset({stage:2,exposed:true});await start();await q(`update personagens set presenca=-3 where id=$1`,[pid]);await seedFor(1);const r=await call('controlar_kagune_facilitado_v96',pid);assert.equal(r.permitida,false);assert.equal(r.teste.dificuldade,17);assert.equal((await row()).estado_racial.kagune_ativa,true);
 });
 await t.test('expor quatro zera só na exposição; recolher não cura e bônus permanentes',async()=>{
  await reset({stage:3});await start();assert.equal((await row()).sanidade_atual,80);const r=await call('controlar_kagune_facilitado_v96',pid);assert.equal(r.ativa,true);assert.equal((await row()).sanidade_atual,0);assert.equal((await fight()).ativo,true);
  await seedFor(17);await call('ativar_vontade_humana_v92',pid);assert.equal((await call('controlar_kagune_facilitado_v96',pid)).ativa,false);assert.equal((await row()).sanidade_atual,0);
 });
 await t.test('RPCs rejeitam outro usuário, anônimo e ação fora de turno',async()=>{
  await reset();await start();for(const user of [outro,'']){await q(`select set_config('test.uid',$1,false)`,[user]);await assert.rejects(action(),/autorização/);await assert.rejects(call('obter_ghoul_combate_v96',pid),/autorização/);await assert.rejects(call('controlar_kagune_facilitado_v96',pid),/autorização/);}
  await q(`select set_config('test.uid',$1,false)`,[uid]);await assert.rejects(action('HtH',bid),/vez/);
 });
 await t.test('Mestre pode conduzir Ghoul e NPC sem falha de histórico',async()=>{
  await reset({npc:true});await q(`select set_config('test.uid',$1,false),set_config('test.mestre','true',false)`,[outro]);await start();assert.equal((await action()).tipo,'ataque');const r=await action('Bloqueio',bid,'npc');assert.equal(r.tipo,'resolucao');
 });
 await t.test('pausa e votação bloqueiam ações sem sortear nem alterar recursos',async()=>{
  await reset();await start();await q(`update confrontos set pausado=true where id=$1`,[cid]);await assert.rejects(action(),/votação/);assert.equal(await val('select count(*)::int from rolagens_campanha'),0);
 });
 await t.test('modo original não recebe efeitos automáticos V96 nem novas restrições de turno',async()=>{
  await reset({stage:2,mode:'original',exposed:true});await start();assert.equal((await row()).vida_atual,8);await seedFor(17);assert.equal((await call('ativar_vontade_humana_v92',pid)).dado,17);
 });
 await t.test('ações reais completam três rodadas de recarga sem adiantar por clique extra',async()=>{
  await reset({stage:2,exposed:true});await start();await seedFor(1);await call('ativar_vontade_humana_v92',pid);
  for(const restante of [2,1,0]){await action('Medicina');await action('Medicina',bid);const s=await call('obter_vontade_humana_v92',pid);assert.equal(s.recarga_restante,restante);assert.equal(s.ativa,false);}
 });
 await t.test('dano letal mantém vitória e encerramento, não reabre confronto no turno seguinte',async()=>{
  await reset();await q(`update personagens set vida_atual=1,defesa=0 where id=$1`,[bid]);await q(`update personagens set forca=100 where id=$1`,[pid]);await defend({actor:bid});const r=await action('Bloqueio',bid);assert.equal(r.fase,'encerrado');const c=await fight();assert.equal(c.ativo,false);assert.equal(c.vencedor_personagem_id,pid);assert.equal(c.ultimo_evento.tipo,'vitoria');
 });
 await t.test('não permite falsificar sucesso de recolhimento pela RPC antiga',async()=>{
  await reset({stage:2,exposed:true});await start();await assert.rejects(call('alternar_kagune',pid,true),/teste oficial/);assert.equal((await row()).estado_racial.kagune_ativa,true);
  assert.equal(await val(`select has_function_privilege('authenticated','alternar_kagune_base_v94(uuid,boolean)','EXECUTE')`),false);
 });
 await t.test('duelo sem Ghoul e RPG Marvel mantêm o motor-base, sem regeneração nova',async()=>{
  await reset();await q(`update personagens set raca='Uchiha' where id=$1`,[pid]);await start();assert.equal((await action()).tipo,'ataque');assert.equal((await row()).vida_atual,8);
  await reset();await q(`update personagens set rpg='marvel'`);await q(`update confrontos set rpg='marvel' where id=$1`,[cid]);await start();assert.equal((await action()).tipo,'ataque');assert.equal((await row()).vida_atual,8);
 });
}finally{await db.close()}});
