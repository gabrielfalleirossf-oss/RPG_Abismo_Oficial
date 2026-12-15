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
await db.exec(v103);await db.exec(v103);
async function blood(value=true,id=pid){await q("select set_config('test.mestre','true',false)");const result=await call('definir_presenca_sangue_v103',id,value);await q("select set_config('test.mestre','false',false)");return result;}
test('V103: Fome por sangue e custo da Kagune — PostgreSQL',async t=>{try{
  for(const [exposed,bloodOn,loss]of [[false,false,0],[true,false,5],[false,true,5],[true,true,10]])await t.test(`Kagune ${exposed}, sangue ${bloodOn}: perde ${loss}`,async()=>{
    await reset({exposed});if(bloodOn)await blood();await start();assert.equal((await row()).sanidade_atual,80-loss);assert.equal((await row()).vida_atual,10);
    const e=await val("select detalhes from historico_confronto_grupo_v71 where confronto_id=$1 and tipo='turno-ghoul' order by criado_em desc limit 1",[cid]);
    assert.equal(e.perda_kagune,exposed?5:0);assert.equal(e.perda_sangue,bloodOn?5:0);assert.equal(e.sanidade_perdida,loss);
    for(let i=0;i<3;i++)await call('estado_confronto_grupo_v71',cid,'personagem',pid);
    await q('update confrontos_grupo_v71 set versao=versao+1 where id=$1',[cid]);assert.equal((await row()).sanidade_atual,80-loss);
  });
  await t.test('somente Mestre marca/encerra, inclusive contra update direto',async()=>{
    await reset();await assert.rejects(call('definir_presenca_sangue_v103',pid,true),/Somente o Mestre/);
    await assert.rejects(q('update personagens set presenciando_sangue_v103=true where id=$1',[pid]),/Somente o Mestre/);
    await q("select set_config('test.uid','',false)");await assert.rejects(call('definir_presenca_sangue_v103',pid,true),/Somente o Mestre/);
    await q("select set_config('test.uid',$1,false)",[uid]);const result=await blood();assert.equal(result.presenciando_sangue_v103,true);assert.equal((await row()).sanidade_atual,80);
    await assert.rejects(call('definir_presenca_sangue_v103',pid,false),/Somente o Mestre/);
    await assert.rejects(q('update personagens set presenciando_sangue_v103=false where id=$1',[pid]),/Somente o Mestre/);
    await blood(false);assert.equal((await row()).presenciando_sangue_v103,false);assert.equal((await row()).sanidade_atual,80);
  });
  await t.test('marcar sangue não altera bônus/atributos e não cobra de imediato',async()=>{
    await reset({exposed:false});const before=await row(),bonus=await val('select bonus_ghoul_v96(p) from personagens p where id=$1',[pid]);
    await blood();const after=await row();for(const key of ['forca','resistencia','presenca','sanidade_max','vida_atual','sanidade_atual','estado_racial'])assert.deepEqual(after[key],before[key]);
    assert.deepEqual(await val('select bonus_ghoul_v96(p) from personagens p where id=$1',[pid]),bonus);
  });
  await t.test('votação, iniciativa e pausa não cobram sangue',async()=>{
    await reset({exposed:false});await blood();for(const phase of ['votacao','iniciativa'])await q('update confrontos_grupo_v71 set fase=$2 where id=$1',[cid,phase]);
    await q("update confrontos_grupo_v71 set fase='acao',pausado=true,turno_participante_id=$2 where id=$1",[cid,pa]);assert.equal((await row()).sanidade_atual,80);
    await q('update confrontos_grupo_v71 set pausado=false where id=$1',[cid]);assert.equal((await row()).sanidade_atual,75);
  });
  await t.test('encerrar sangue mantém custo da Kagune na próxima rodada, sem devolver pontos',async()=>{
    await reset();await blood();await start();await blood(false);assert.equal((await row()).sanidade_atual,70);
    await move();await q("select set_config('test.uid',$1,false)",[outro]);await move(pb);assert.equal((await row()).sanidade_atual,65);
  });
  await t.test('marcar no meio do turno só cobra na próxima rodada',async()=>{
    await reset({exposed:false});await start();await blood();await q('update confrontos_grupo_v71 set versao=versao+1 where id=$1',[cid]);assert.equal((await row()).sanidade_atual,80);
    await move();await q("select set_config('test.uid',$1,false)",[outro]);await move(pb);assert.equal((await row()).sanidade_atual,75);
  });
  await t.test('duelo facilitado e original aplicam os dois custos sem repetição',async()=>{
    for(const mode of ['facilitado','original']){await reset();await blood();await q('update confrontos_grupo_v71 set ativo=false where id=$1',[cid]);
      await q("insert into confrontos(id,personagem_a_id,personagem_b_id,modo_combate,fase_turno,turno_lado,fase_v60) values($1,$2,$3,$4,'ataque','a','combate')",[cid,pid,bid,mode]);
      await call('processar_turno_racial',cid);assert.equal((await row()).sanidade_atual,70);
      await call('processar_turno_racial',cid);assert.equal((await row()).sanidade_atual,70);
      assert.equal(await val('select perda_sanidade from ghoul_turno_v92 where confronto_id=$1 and personagem_id=$2',[cid,pid]),10);
      await q('delete from confrontos where id=$1',[cid]);
    }
  });
  await t.test('Vontade Humana reembolsa os 10 reais e mantém recarga',async()=>{
    await reset({stage:2});await blood();await start();assert.equal((await row()).sanidade_atual,70);
    let seed;for(let i=0;i<100;i++){await q('select setseed($1)',[i/100]);if(await val('select floor(random()*20)::int+1')>=17){seed=i/100;break}}
    await q('select setseed($1)',[seed]);const r=await call('ativar_vontade_humana_v92',pid);assert.equal(r.sucesso,true);assert.equal(r.restaurado,10);assert.equal((await row()).sanidade_atual,80);
    await assert.rejects(call('ativar_vontade_humana_v92',pid),/recarga/);
  });
  await t.test('perda real não fica negativa e reembolso não inventa Sanidade',async()=>{
    await reset({stage:2,sanity:3});await blood();await start();assert.equal((await row()).sanidade_atual,0);
    assert.equal(await val('select perda_sanidade from ghoul_grupo_turno_v101 where personagem_id=$1',[pid]),3);
  });
  await t.test('quatro recolhidas sofrem só sangue; quatro expostas permanecem zeradas',async()=>{
    await reset({stage:3,exposed:false});await blood();await start();assert.equal((await row()).sanidade_atual,75);
    await reset({stage:3,exposed:true});await blood();await start();assert.equal((await row()).sanidade_atual,0);
  });
  await t.test('quarta recolhida pode reembolsar sangue com Vontade, sem anular exposição',async()=>{
    await reset({stage:3,exposed:false});await blood();await start();let seed;
    for(let i=0;i<100;i++){await q('select setseed($1)',[i/100]);if(await val('select floor(random()*20)::int+1')>=17){seed=i/100;break}}
    await q('select setseed($1)',[seed]);const r=await call('ativar_vontade_humana_v92',pid);assert.equal(r.restaurado,5);assert.equal((await row()).sanidade_atual,80);
  });
  await t.test('sincronização e reaplicação conservam textos corretos e não cobram/curam',async()=>{
    await reset();await blood();await start();await db.exec(v103);await call('sincronizar_habilidades_raciais',pid);
    const h=await q("select chave_racial,descricao,duracao from habilidades_personagem where personagem_id=$1 and chave_racial in ('fome-descontrolada','controle-kagune')",[pid]);
    const fome=h.find(x=>x.chave_racial==='fome-descontrolada'),kagune=h.find(x=>x.chave_racial==='controle-kagune');
    assert.match(fome.descricao,/presencia sangue/);assert.equal(fome.duracao,'Enquanto presenciar sangue');assert.doesNotMatch(fome.descricao,/Força|Resistência|máxima/);assert.match(kagune.descricao,/custa 5 de Sanidade/);
    assert.equal((await row()).sanidade_atual,70);assert.equal((await row()).presenciando_sangue_v103,true);
    assert.equal(await val("select has_function_privilege('authenticated','public.perdas_ghoul_v103(public.personagens)','execute')"),false);
  });
}finally{await db.close()}});
