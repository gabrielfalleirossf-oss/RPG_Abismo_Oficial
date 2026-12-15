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
test('V106: Vampiro PostgreSQL',async t=>{try{
 await t.test('instala e lista catálogo por etapa',async()=>{for(const [stage,count] of [[0,10],[1,12],[2,14],[3,16]]){await vampire(stage);assert.equal(await val("select count(*)::int from habilidades_personagem where personagem_id=$1 and raca_origem='Vampiro'",[pid]),count);const s=await vamp();assert.equal(s.estado.sangue_atual,100);assert.equal(s.estado.sangue_max,100);assert.equal(s.versao,106);}});
 await t.test('arsenal cobra Sangue, não PM nem Sanidade',async()=>{await vampire();await use('arsenal-hematico');assert.equal((await vamp()).estado.sangue_atual,85);await assert.rejects(use('arsenal-hematico'),/criação/);await use('arsenal-hematico',0,true);assert.equal((await vamp()).estado.sangue_atual,85);});
 await t.test('armazenamento e soberania aprimorada aguardam regras, sem gastar',async()=>{await vampire(2);for(const k of ['armazenamento-sanguineo','soberania-carmesim-aprimorada'])await assert.rejects(use(k),/Aguardando/);assert.equal((await vamp()).estado.sangue_atual,100)});
 await t.test('Névoa: 3 usos persistentes; encerrar não devolve Sangue',async()=>{await vampire(1);for(let i=0;i<3;i++){await use('corpo-nevoa');assert.equal((await vamp()).estado.nevoa,true);await use('corpo-nevoa',0,true)}await assert.rejects(use('corpo-nevoa'),/Limite/);assert.equal((await vamp()).estado.sangue_atual,55);await call('sincronizar_habilidades_raciais',pid);assert.equal((await vamp()).usos['corpo-nevoa'],3)});
 await t.test('Soberania básica: uma vez no confronto',async()=>{await vampire(1);await use('soberania-carmesim');assert.equal((await vamp()).estado.sangue_atual,70);await assert.rejects(use('soberania-carmesim'),/Limite/)});
 await t.test('Regeneração: quantidade escolhida, limite e Vida máxima',async()=>{await vampire();await use('regeneracao-sanguinea',7);assert.equal((await row()).vida_atual,15);assert.equal((await vamp()).estado.sangue_atual,93);await assert.rejects(use('regeneracao-sanguinea',5),/Limite/);await vampire();await assert.rejects(use('regeneracao-sanguinea',0),/positiva/);await assert.rejects(use('regeneracao-sanguinea',101),/insuficiente/);assert.equal((await vamp()).estado.sangue_atual,100)});
 await t.test('Eclipse: 50 para ativar, +15 a cada dois turnos, regeneração dobrada',async()=>{await vampire(3);await use('eclipse-eterno');assert.equal((await vamp()).estado.sangue_atual,50);await use('regeneracao-sanguinea',5);assert.equal((await row()).vida_atual,18);assert.equal((await vamp()).estado.sangue_atual,45);await call('turno_vampiro_v106',pid,'grupo',cid,'t1');assert.equal((await vamp()).estado.sangue_atual,45);await call('turno_vampiro_v106',pid,'grupo',cid,'t2');assert.equal((await vamp()).estado.sangue_atual,30);await call('turno_vampiro_v106',pid,'grupo',cid,'t2');assert.equal((await vamp()).estado.sangue_atual,30)});
 await t.test('falta de Sangue encerra Eclipse e bloqueia novas habilidades',async()=>{await vampire(3);await use('eclipse-eterno');await q("update vampiro_estado_v106 set sangue_atual=10 where personagem_id=$1",[pid]);await call('turno_vampiro_v106',pid,'grupo',cid,'t1');await call('turno_vampiro_v106',pid,'grupo',cid,'t2');assert.equal((await vamp()).estado.eclipse,false);await assert.rejects(use('enxame-noturno'),/insuficiente/)});
 await t.test('Sol: 10 por turno; Névoa não protege, Enxame protege',async()=>{await vampire(2);await q("select set_config('test.mestre','true',false)");await cfg('sol',1);await q('update personagens set vida_atual=100 where id=$1',[pid]);await call('turno_vampiro_v106',pid,'grupo',cid,'sol1');assert.equal((await row()).vida_atual,90);await q('update personagens set vida_atual=100 where id=$1',[pid]);await use('corpo-nevoa');await call('turno_vampiro_v106',pid,'grupo',cid,'sol2');assert.equal((await row()).vida_atual,90);await use('enxame-noturno');await call('turno_vampiro_v106',pid,'grupo',cid,'sol3');assert.equal((await row()).vida_atual,90);await use('enxame-noturno',0,true);await call('turno_vampiro_v106',pid,'grupo',cid,'sol4');assert.equal((await row()).vida_atual,80)});
 await t.test('Mestre aplica tipos de sangue e Anemia em 30% da Vida máxima',async()=>{await vampire(2);await assert.rejects(cfg('sol',1),/Mestre/);await q("select set_config('test.mestre','true',false)");await cfg('sangue-puro');assert.equal((await vamp()).estado.puro,2);assert.equal(Number(await call('fator_dano_vampiro_v106',pid)),1.4);await cfg('sangue-contaminado');assert.equal((await vamp()).estado.puro,0);assert.equal(Number(await call('fator_dano_vampiro_v106',pid)),0.7);await q('update personagens set vida_atual=150 where id=$1',[pid]);await cfg('anemia');assert.equal((await row()).vida_atual,90);await cfg('sangue-max',250);await cfg('sangue-atual',240);assert.equal((await vamp()).estado.sangue_atual,240)});
 await t.test('duas criações e transformações mutuamente exclusivas',async()=>{await vampire(2);await use('arsenal-hematico-aprimorado');await use('arsenal-hematico-aprimorado');await assert.rejects(use('arsenal-hematico-aprimorado'),/criação/);assert.equal((await vamp()).estado.sangue_atual,60);await use('arsenal-hematico-aprimorado',0,true);await use('corpo-nevoa');await assert.rejects(use('enxame-noturno'),/transformação/)});
 await t.test('idempotência, concorrência e reaplicação preservam estado',async()=>{await vampire(1);const key='40000000-0000-0000-0000-000000000001';await use('corpo-nevoa',0,false,key);await use('corpo-nevoa',0,false,key);assert.equal((await vamp()).estado.sangue_atual,85);assert.equal((await vamp()).usos['corpo-nevoa'],1);await use('corpo-nevoa',0,true);await Promise.all([use('corpo-nevoa'),use('corpo-nevoa')]).then(()=>assert.fail('uma transformação deveria falhar'),()=>{});assert.equal((await vamp()).estado.sangue_atual,70);await db.exec(v106);assert.equal((await vamp()).estado.sangue_atual,70);assert.equal((await vamp()).usos['corpo-nevoa'],2)});
 await t.test('novo confronto reinicia contador, não recarrega Sangue',async()=>{await vampire(1);await use('soberania-carmesim');await q('update confrontos_grupo_v71 set ativo=false where id=$1',[cid]);const next='20000000-0000-0000-0000-000000000099';await q("insert into confrontos_grupo_v71(id,rpg,campanha,modo,fase) values($1,'abismo','Principal','facilitado','acao')",[next]);await q("insert into confronto_participantes_v71(confronto_id,tipo,referencia_id,equipe) values($1,'personagem',$2,'aliados')",[next,pid]);assert.equal((await vamp()).usos['soberania-carmesim'],undefined);await use('soberania-carmesim');assert.equal((await vamp()).estado.sangue_atual,40)});
 await t.test('não derrota por Sanidade e não usa a RPC genérica gratuitamente',async()=>{await vampire(1);await assert.rejects(call('definir_habilidade_ativa',(await vh('corpo-nevoa')).id,true),/V106/);await q('update personagens set sanidade_atual=0 where id=$1',[pid]);assert.equal((await group()).ativo,true);await use('corpo-nevoa');assert.equal((await vamp()).estado.nevoa,true)});
 await t.test('RLS e autorização: terceiros não consultam, não configuram, não ativam',async()=>{await vampire(1);const h=await vh('corpo-nevoa');for(const user of [outro,'']){await q("select set_config('test.uid',$1,false)",[user]);await assert.rejects(vamp(),/autorização/);await assert.rejects(call('usar_vampiro_v106',h.id,0,false,null),/autorização/)}await q("select set_config('test.uid',$1,false)",[uid]);for(const name of ['vampiro_estado_v106','vampiro_usos_v106','vampiro_turnos_v106','vampiro_tentativas_v106','vampiro_catalogo_v106']){assert.equal(await val('select relrowsecurity from pg_class where relname=$1',[name]),true);assert.equal(await val("select has_table_privilege('authenticated',$1,'insert,update,delete')",['public.'+name]),false)}assert.equal(await val("select has_function_privilege('authenticated','public.turno_vampiro_v106(uuid,text,uuid,text)','execute')"),false)});
 await t.test('bônus raciais, força e dano respeitam origem e Eclipse',async()=>{await vampire(3);await q("update personagens set forca=10,origem='Delinquente' where id=$1",[pid]);let b=await val('select bonus_vampiro_v106(p) from personagens p where id=$1',[pid]);assert.equal(b.forca,6);assert.equal(b.presenca,15);await use('eclipse-eterno');b=await val('select bonus_vampiro_v106(p) from personagens p where id=$1',[pid]);assert.equal(b.forca,12);assert.equal(b.presenca,30);await q("select set_config('test.mestre','true',false)");await cfg('sangue-puro');b=await val('select bonus_vampiro_v106(p) from personagens p where id=$1',[pid]);assert.equal(10+2+b.forca,33);await cfg('sangue-contaminado');b=await val('select bonus_vampiro_v106(p) from personagens p where id=$1',[pid]);assert.equal(10+2+b.forca,16)});
 await t.test('turno automático de grupo: sem cobrança dupla por atualização',async()=>{await vampire(3);await use('eclipse-eterno');await q("select set_config('test.mestre','true',false)");await cfg('sol',1);await q('update personagens set vida_atual=100 where id=$1',[pid]);for(let i=0;i<2;i++){await q("update confrontos_grupo_v71 set turno_participante_id=$2,fase='acao' where id=$1",[cid,pb]);await q("update confrontos_grupo_v71 set turno_participante_id=$2,fase='acao' where id=$1",[cid,pa]);await q("update confrontos_grupo_v71 set versao=versao+1 where id=$1",[cid]);}assert.equal((await vamp()).estado.sangue_atual,35);assert.equal((await row()).vida_atual,100)});
 await t.test('Ghoul e Uchiha preservam suas rotinas após a instalação',async()=>{await reset({stage:1,exposed:true});await start();assert.equal((await estadoSalto()).restantes,2);await salto();assert.equal((await estadoSalto()).restantes,1);await q("update personagens set raca='Uchiha',etapa_raca=4 where id=$1",[pid]);const sharingan=await vh('sharingan'),olho=await vh('olho-ilusao');await assert.rejects(call('definir_uchiha_habilidade_v98',olho.id,true),/Sharingan/);await call('definir_uchiha_habilidade_v98',sharingan.id,true);await call('definir_uchiha_habilidade_v98',olho.id,true);assert.equal((await vh('olho-ilusao')).ativa,true)});
 await t.test('morte pelo Sol encerra grupo; Sanidade não participa da derrota Vampiro',async()=>{await vampire();await q("select set_config('test.mestre','true',false)");await cfg('sol',1);await call('turno_vampiro_v106',pid,'grupo',cid,'fatal');assert.equal((await row()).vida_atual,0);assert.equal((await group()).ativo,false);assert.equal(await val('select eliminado from confronto_participantes_v71 where id=$1',[pa]),true)});
 await t.test('espelho da ficha não permite forjar Sangue nem Eclipse',async()=>{await vampire(3);await q("update personagens set estado_racial=jsonb_build_object('vampiro',jsonb_build_object('sangue_atual',9999,'eclipse',true)) where id=$1",[pid]);const p=await row();assert.equal(p.estado_racial.vampiro.sangue_atual,100);assert.equal(p.estado_racial.vampiro.eclipse,false);assert.equal((await vamp()).estado.sangue_atual,100)});
 await t.test('dano real do motor: aumento de Força e depois do dano',async()=>{await vampire(2);await q("update personagens set forca=10,origem='Delinquente' where id=$1",[pid]);await q("select set_config('test.mestre','true',false)");await cfg('sangue-puro');await defend();const r=await call('rolar_confronto_grupo_v71',cid,pb,'Sem defesa',null);assert.equal(r.acertou,true);assert.equal(r.dano,Math.floor((r.dano_dado+19)*1.4))});
 await t.test('motor de duelo mantém Sol e a manutenção de Eclipse',async()=>{await vampire(3);await q('update confrontos_grupo_v71 set ativo=false where id=$1',[cid]);await q("insert into confrontos(id,personagem_a_id,personagem_b_id,modo_combate,fase_turno,turno_lado,fase_v60) values($1,$2,$3,'facilitado','ataque','a','combate')",[cid,pid,bid]);await use('eclipse-eterno');for(let i=0;i<2;i++){await q("update confrontos set turno_lado='b',fase_turno='ataque' where id=$1",[cid]);await q("update confrontos set turno_lado='a',fase_turno='ataque' where id=$1",[cid]);}assert.equal((await vamp()).estado.sangue_atual,35);await q('delete from confrontos where id=$1',[cid])});
}finally{await db.close()}});
