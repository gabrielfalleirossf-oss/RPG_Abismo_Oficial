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

const v109=fs.readFileSync(new URL('database/VAMPIRO-CORACOES-ENXAME-V109-EXECUTAR.sql',root),'utf8');
await db.exec(v109);await db.exec(v109);
test('V109: Enxame Noturno instantâneo somente como reação',async t=>{try{
 await t.test('reação física garante esquiva e não deixa a forma ativa',async()=>{await vampire(2);await incoming();const vida=(await row()).vida_atual;const r=await use('enxame-noturno');assert.equal(r.reacao_instantanea,true);assert.equal(r.combate_evento.esquiva_automatica,true);assert.equal(r.combate_evento.acertou,false);assert.equal(r.combate_evento.dano,0);assert.equal(r.estado.sangue_atual,80);assert.equal(r.estado.enxame,false);assert.equal(r.personagem.estado_racial.vampiro.enxame,false);assert.equal((await row()).estado_racial.vampiro.enxame,false);assert.equal((await row()).vida_atual,vida);assert.equal((await group()).fase,'acao');assert.match(r.mensagem,/encerrou imediatamente/)});
 await t.test('pode reagir a outro golpe sem precisar encerrar uma forma residual',async()=>{await vampire(2);for(const restante of [80,60]){await incoming();const r=await use('enxame-noturno');assert.equal(r.estado.sangue_atual,restante);assert.equal(r.estado.enxame,false)}});
 await t.test('repetir tentativa não cobra novamente nem resolve outro golpe',async()=>{await vampire(2);await incoming();const token='40000000-0000-0000-0000-000000000109';const a=await use('enxame-noturno',0,false,token);const g=await group();const b=await use('enxame-noturno',0,false,token);assert.equal(b.estado.sangue_atual,80);assert.equal(b.estado.enxame,false);assert.equal(b.combate_evento.evento_id,a.combate_evento.evento_id);assert.equal((await group()).versao,g.versao)});
 await t.test('uso como ação permanece transformado até encerrar manualmente',async()=>{await vampire(2);const r=await use('enxame-noturno');assert.equal(r.estado.enxame,true);assert.equal(r.estado.sangue_atual,80);assert.equal(r.reacao_instantanea,undefined);const fim=await use('enxame-noturno',0,true);assert.equal(fim.estado.enxame,false);assert.equal(fim.estado.sangue_atual,80)});
 await t.test('reação não deixa imunidade ao Sol para o turno seguinte',async()=>{await vampire(2);await master();await q('update personagens set vida_atual=100 where id=$1',[pid]);await cfg('sol',1);await incoming();const r=await use('enxame-noturno');assert.equal(r.estado.enxame,false);assert.equal(r.estado.sol,true);assert.equal(r.personagem.vida_atual,90)});
 await t.test('golpe mágico é rejeitado sem custo e sem esquiva',async()=>{await vampire(2);await incoming(true);const g=await group();await assert.rejects(use('enxame-noturno'),/mágicos/);assert.equal((await vamp()).estado.sangue_atual,100);assert.equal((await vamp()).estado.enxame,false);assert.equal((await group()).versao,g.versao);assert.equal((await group()).fase,'defesa')});
 await t.test('Sangue insuficiente não gasta nem altera o confronto',async()=>{await vampire(2);await master();await cfg('sangue-atual',19);await incoming();const g=await group();await assert.rejects(use('enxame-noturno'),/Sangue insuficiente/);assert.equal((await vamp()).estado.sangue_atual,19);assert.equal((await vamp()).estado.enxame,false);assert.equal((await group()).versao,g.versao)});
 await t.test('outro jogador não pode usar a reação desta ficha',async()=>{await vampire(2);await incoming();await q("select set_config('test.uid',$1,false)",[outro]);await assert.rejects(use('enxame-noturno'),/autorização/);await q("select set_config('test.uid',$1,false)",[uid]);assert.equal((await vamp()).estado.sangue_atual,100)});
 await t.test('duelo legado também encerra o Enxame após a esquiva',async()=>{await vampire(2);await q('update confrontos_grupo_v71 set ativo=false');await q("insert into confrontos(id,personagem_a_id,personagem_b_id,modo_combate,fase_turno,turno_lado,fase_v60,ataque_resultado,ataque_pericia,ataque_magico_v107) values($1,$2,$3,'facilitado','defesa','b','combate',999,'HtH',false)",[cid,pid,bid]);const r=await use('enxame-noturno');assert.equal(r.combate_evento.esquiva_automatica,true);assert.equal(r.estado.enxame,false);assert.equal(r.estado.sangue_atual,80);assert.equal(await val('select fase_turno from confrontos where id=$1',[cid]),'ataque');await q('delete from confrontos')});
 await t.test('instalação repetida preserva transformação por ação e inventário',async()=>{await vampire(2);const heart=await storeBlood(30);await use('enxame-noturno');await db.exec(v109);assert.equal((await vamp()).estado.enxame,true);assert.equal((await vamp()).estado.sangue_atual,50);assert.equal(await val('select sangue from vampiro_coracoes_v107 where item_id=$1',[heart.item_id]),30);assert.equal((await vamp()).enxame_reacao_instantanea_v109,true);const h=await vh('enxame-noturno');assert.match(h.descricao,/se desativa imediatamente/);assert.match(h.duracao,/Reação: instantânea/)});
 await t.test('encerrar nulo não permite manter a forma ao reagir',async()=>{await vampire(2);await incoming();const r=await use('enxame-noturno',0,null);assert.equal(r.estado.enxame,false);assert.equal(r.reacao_instantanea,true);assert.equal(r.estado.sangue_atual,80)});
 await t.test('falha na resolução desfaz custo e ativação na mesma transação',async()=>{await vampire(2);await incoming();await db.exec(`create function falhar_reacao_v109() returns trigger language plpgsql as $$begin raise exception 'Falha simulada ao resolver';end$$;create trigger falhar_reacao_v109 before update on confrontos_grupo_v71 for each row execute function falhar_reacao_v109();`);try{await assert.rejects(use('enxame-noturno'),/Falha simulada/);assert.equal((await vamp()).estado.sangue_atual,100);assert.equal((await vamp()).estado.enxame,false);assert.equal((await group()).fase,'defesa');assert.equal(await val('select count(*)::int from vampiro_tentativas_v106 where personagem_id=$1',[pid]),0)}finally{await db.exec('drop trigger falhar_reacao_v109 on confrontos_grupo_v71;drop function falhar_reacao_v109()')}});
}finally{await db.close()}});

