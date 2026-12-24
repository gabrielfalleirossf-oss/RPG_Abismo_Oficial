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
const v114=fs.readFileSync(new URL('database/INSTALAR-ATAQUE-KAGUNE-CORRIGIDO-V115.sql',root),'utf8');
try{await db.exec(v114)}catch(e){throw Error(e.message+' / '+e.position+' / '+e.where)};
const ka=async()=>val("select id from habilidades_personagem where personagem_id=$1 and chave_racial='ataque-kagune'",[pid]);
const attack=(target=pb,token=crypto.randomUUID())=>call('atacar_kagune_v114',skillId,target,token);let skillId;
const atkStatus=()=>call('obter_ataque_kagune_v114',pid);
async function ghoul(stage=1){await reset({stage,exposed:true});await master();await q('update personagens set vida_atual=vida_max,sanidade_atual=100');await start();await q("select set_config('test.mestre','false',false)");skillId=await ka();}
test('V114 Ataque de Kagune',async t=>{try{
 await t.test('cada etapa recebe um único ataque racial; sincronizar preserva ID e recursos',async()=>{for(let stage=0;stage<4;stage++){await ghoul(stage);assert.ok(skillId);const before=await row();await call('sincronizar_habilidades_raciais',pid);assert.equal(await ka(),skillId);assert.equal(await val("select count(*)::int from habilidades_personagem where personagem_id=$1 and chave_racial='ataque-kagune'",[pid]),1);assert.equal((await row()).vida_atual,before.vida_atual);assert.equal((await row()).sanidade_atual,before.sanidade_atual)}});
 await t.test('1d20 puro abre ataque e aguarda defesa sem causar dano prematuro',async()=>{await ghoul();await master();await q('update personagens set presenca=40,bonus_pericias=$2 where id=$1',[pid,{'Ataque de Kagune':999}]);await q("select set_config('test.mestre','false',false)");const before=await row(bid),r=await attack();assert.equal(r.combate_evento.tipo,'ataque');assert.equal(r.combate_evento.pericia,'Ataque de Kagune');assert.equal(r.combate_evento.dados.length,1);assert.equal(r.combate_evento.bonus,0);assert.ok(r.combate_evento.total>=1&&r.combate_evento.total<=20);assert.equal((await group()).fase,'defesa');assert.equal((await group()).turno_participante_id,pa);assert.equal((await row(bid)).vida_atual,before.vida_atual);assert.equal((await group()).ataque_magico_v107,false)});
 await t.test('dano no acerto é 1d6 + Força base, origem e bônus racial uma única vez',async()=>{for(const [stage,str]of [[0,4],[1,5],[2,7],[3,7]]){await ghoul(stage);await attack();await q("select set_config('test.uid',$1,false)",[outro]);const r=await call('rolar_confronto_grupo_v71',cid,pb,'Sem defesa',null);assert.equal(r.acertou,true);assert.equal(r.forca,str);assert.equal(r.dano_faces,6);assert.ok(r.dano_dado>=1&&r.dano_dado<=6);assert.equal(r.dano,r.dano_dado+str);assert.equal((await group()).fase,'acao');assert.equal((await group()).turno_participante_id,pb)}});
 await t.test('defesa bem-sucedida evita dano e mantém resultado e diferença',async()=>{await ghoul();await attack();await q('update confrontos_grupo_v71 set ataque_total=0 where id=$1',[cid]);await q("select set_config('test.uid',$1,false)",[outro]);const r=await call('rolar_confronto_grupo_v71',cid,pb,'Esquiva',null);assert.equal(r.acertou,false);assert.equal(r.dano,0);assert.equal(typeof r.diferenca,'number');assert.equal(r.ataque_pericia,'Ataque de Kagune')});
 await t.test('Kagune recolhida bloqueia o botão e o servidor em todas as etapas',async()=>{for(let stage=0;stage<4;stage++){await ghoul(stage);await q("update personagens set estado_racial='{\"kagune_ativa\":false}' where id=$1",[pid]);assert.match((await atkStatus()).motivo,/Exponha/);await assert.rejects(attack(),/Exponha/);await assert.rejects(call('rolar_confronto_grupo_v71',cid,pa,'Ataque de Kagune',pb),/expostas/)}});
 await t.test('ataque básico permanece disponível em Três/Quatro Kagunes sob o instinto',async()=>{for(const stage of [2,3]){await ghoul(stage);await q('update personagens set sanidade_atual=0 where id=$1',[pid]);assert.equal((await atkStatus()).disponivel,true);const r=await attack();assert.equal(r.combate_evento.tipo,'ataque')}});
 await t.test('não permite atacar fora da vez, durante pausa ou votação',async()=>{await ghoul();await q('update confrontos_grupo_v71 set turno_participante_id=$2 where id=$1',[cid,pb]);await assert.rejects(attack(),/Aguarde/);await q('update confrontos_grupo_v71 set turno_participante_id=$2,pausado=true where id=$1',[cid,pa]);await assert.rejects(attack(),/Aguarde/);await q("update confrontos_grupo_v71 set pausado=false,fase='votacao' where id=$1",[cid]);await assert.rejects(attack(),/Aguarde/)});
 await t.test('repetir o mesmo ataque não rerrola nem passa dois turnos',async()=>{await ghoul();const token=crypto.randomUUID(),r=await attack(pb,token);const version=(await group()).versao;const repeated=await attack(pb,token);assert.deepEqual(repeated.combate_evento,r.combate_evento);assert.equal((await group()).versao,version);assert.equal(await val('select count(*)::int from ghoul_ataques_v114'),1)});
 await t.test('não pode ser marcado como mágico nem usado por outra raça',async()=>{await ghoul();await assert.rejects(call('ataque_grupo_v107',cid,pa,'Ataque de Kagune',pb,true),/é físico/);await master();await q("update personagens set raca='Vampiro' where id=$1",[pid]);await assert.rejects(call('rolar_confronto_grupo_v71',cid,pa,'Ataque de Kagune',pb),/Ghoul vivo/)});
 await t.test('autorizações e tabela de tentativas continuam privadas',async()=>{await ghoul();await q("select set_config('test.uid',$1,false)",[outro]);await assert.rejects(attack(),/não disponível/);await assert.rejects(atkStatus(),/autorização/);assert.equal(await val("select has_table_privilege('authenticated','ghoul_ataques_v114','select,insert,update,delete')"),false)});
 await t.test('reinstalar preserva ID, Vida, Sanidade e registro de ataque',async()=>{await ghoul();await attack();const before=await row();await master();await db.exec(v114);assert.equal(await ka(),skillId);assert.equal((await row()).vida_atual,before.vida_atual);assert.equal((await row()).sanidade_atual,before.sanidade_atual);assert.equal(await val('select count(*)::int from ghoul_ataques_v114'),1)});
 await t.test('duelo mantém 1d20 puro, dano d6 e Força total, respeitando crítico existente',async()=>{await ghoul();await q('update confrontos_grupo_v71 set ativo=false');await q("insert into confrontos(id,personagem_a_id,personagem_b_id,oponente_tipo,modo_combate,fase_v60,fase_turno,turno_lado) values($1,$2,$3,'personagem','facilitado','combate','ataque','a')",[cid,pid,bid]);const r=await attack(null);assert.equal(r.combate_evento.dados.length,1);assert.equal(r.combate_evento.bonus,0);const crit=r.combate_evento.critico;await q('update confrontos set ataque_resultado=999 where id=$1',[cid]);await q("select set_config('test.uid',$1,false)",[outro]);const res=await call('acao_confronto',cid,'personagem',bid,'Vontade');assert.equal(res.dano_faces,6);assert.equal(res.forca,5);assert.equal(res.dano,res.dano_dado+5*(crit?2:1));assert.equal(await val('select turno_lado from confrontos where id=$1',[cid]),'b')});
 await t.test('Mordida mantém d20 puro e d7 após instalar o ataque Ghoul',async()=>{await vampire(2);const h=await vh('mordida');const r=await call('morder_vampiro_v107',h.id,pb,null);assert.equal(r.combate_evento.pericia,'Mordida');assert.equal(r.combate_evento.dados.length,1);assert.equal(r.combate_evento.bonus,0);await q("select set_config('test.uid',$1,false)",[outro]);const res=await call('rolar_confronto_grupo_v71',cid,pb,'Sem defesa',null);assert.equal(res.ataque_pericia,'Mordida');assert.ok(res.dano_dado>=1&&res.dano_dado<=7);assert.equal(res.dano,res.dano_dado+res.forca)});
 await t.test('trocar a raça remove somente o ataque Ghoul e preserva habilidade comum',async()=>{await ghoul();await master();await q("insert into habilidades_personagem(personagem_id,nome,origem_habilidade) values($1,'Habilidade preservada','comum')",[pid]);await q("update personagens set raca='Kitsune',etapa_raca=3 where id=$1",[pid]);assert.equal(await val("select count(*)::int from habilidades_personagem where personagem_id=$1 and chave_racial='ataque-kagune'",[pid]),0);assert.equal(await val("select count(*)::int from habilidades_personagem where personagem_id=$1 and nome='Habilidade preservada'",[pid]),1);assert.equal(await val("select count(*)::int from habilidades_personagem where personagem_id=$1 and raca_origem='Kitsune'",[pid]),11)});
}finally{await db.close()}});
