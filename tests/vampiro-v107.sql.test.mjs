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
test('V107: combate, rodada e inventário Vampiro',async t=>{try{
 await t.test('catálogo por etapa e substituição de Névoa por Enxame',async()=>{for(const [stage,count] of [[0,11],[1,13],[2,14],[3,16]]){await vampire(stage);assert.equal(await val("select count(*)::int from habilidades_personagem where personagem_id=$1 and raca_origem='Vampiro'",[pid]),count);assert.equal(!!await vh('corpo-nevoa'),stage===1);assert.ok(await vh('mordida'));assert.equal((await vh('garras-presas')).passiva,true);}assert.equal((await vamp()).regras,107);});
 await t.test('qualidade do sangue termina após duas rodadas, sem botão de limpar',async()=>{await vampire(1);await master();await cfg('sangue-puro');await assert.rejects(cfg('limpar-qualidade'),/automaticamente/);await q('update confrontos_grupo_v71 set versao=versao+1 where id=$1',[cid]);assert.equal((await vamp()).estado.puro,2);for(const remaining of [1,0]){await q("update confrontos_grupo_v71 set turno_participante_id=$2,fase='acao' where id=$1",[cid,pb]);await q("update confrontos_grupo_v71 set turno_participante_id=$2,fase='acao' where id=$1",[cid,pa]);assert.equal((await vamp()).estado.puro,remaining);} });
 await t.test('armazenamento cria um coração e retira exatamente o escolhido',async()=>{await vampire();const r=await storeBlood(37);assert.equal((await vamp()).estado.sangue_atual,63);assert.equal(await val('select vampiro_sangue_v107 from itens_personagem where id=$1',[r.item_id]),37);assert.equal(await val('select sangue from vampiro_coracoes_v107 where item_id=$1',[r.item_id]),37);await assert.rejects(storeBlood(51),/1 a 50/);await assert.rejects(storeBlood(0),/1 a 50/);assert.equal((await vamp()).estado.sangue_atual,63)});
 await t.test('coração de 50, deduplicação e insuficiência de Sangue',async()=>{await vampire();const token='40000000-0000-0000-0000-000000000001';const a=await storeBlood(50,token),b=await storeBlood(50,token);assert.equal(a.item_id,b.item_id);assert.equal((await vamp()).estado.sangue_atual,50);await storeBlood(50);await assert.rejects(storeBlood(1),/insuficiente/);assert.equal(await val('select count(*)::int from vampiro_coracoes_v107'),2)});
 await t.test('uso parcial preserva o restante do coração e respeita o máximo',async()=>{await vampire();const h=await storeBlood(50);await master();await cfg('sangue-atual',95);let r=await call('usar_coracao_v107',h.item_id,null);assert.equal(r.sangue_recuperado,5);assert.equal(r.estado.sangue_atual,100);assert.equal(await val('select sangue from vampiro_coracoes_v107 where item_id=$1',[h.item_id]),45);await assert.rejects(call('usar_coracao_v107',h.item_id,null),/cheia/);await cfg('sangue-atual',0);r=await call('usar_coracao_v107',h.item_id,null);assert.equal(r.estado.sangue_atual,45);assert.equal(await val('select count(*)::int from itens_personagem where id=$1',[h.item_id]),0)});
 await t.test('Mordida rola exatamente um d20 puro e aguarda defesa',async()=>{await vampire(1);const token='40000000-0000-0000-0000-000000000002';const r=await call('morder_vampiro_v107',(await vh('mordida')).id,pb,token);assert.equal(r.combate_evento.tipo,'ataque');assert.equal(r.combate_evento.dados.length,1);assert.equal(r.combate_evento.bonus,0);assert.equal((await group()).ataque_pericia,'Mordida');assert.equal((await group()).fase,'defesa');const dup=await call('morder_vampiro_v107',(await vh('mordida')).id,pb,token);assert.equal(dup.combate_evento.evento_id,r.combate_evento.evento_id);await q("update confrontos_grupo_v71 set ataque_total=1 where id=$1",[cid]);await q("select set_config('test.uid',$1,false)",[outro]);const defesa=await call('rolar_confronto_grupo_v71',cid,pb,'Esquiva',null);assert.equal(defesa.acertou,false);assert.equal(defesa.ataque_pericia,'Mordida');assert.equal((await group()).fase,'acao')});
 await t.test('Mordida acertada causa 1d7 mais Força e não libera Soberania',async()=>{await vampire(1);await call('morder_vampiro_v107',(await vh('mordida')).id,pb,null);await q("update confrontos_grupo_v71 set ataque_total=999 where id=$1",[cid]);await q("select set_config('test.uid',$1,false)",[outro]);const r=await call('rolar_confronto_grupo_v71',cid,pb,'Sem defesa',null);assert.equal(r.acertou,true);assert.ok(r.dano_dado>=1&&r.dano_dado<=7);await q("select set_config('test.uid',$1,false)",[uid]);assert.equal((await vamp()).golpe_confirmado,false)});
 await t.test('Névoa reage a golpe físico sem rolar defesa, com custo e limite',async()=>{await vampire(1);await incoming();const before=(await row()).vida_atual,r=await use('corpo-nevoa');assert.equal(r.combate_evento.esquiva_automatica,true);assert.equal(r.combate_evento.dano,0);assert.equal((await row()).vida_atual,before);assert.equal(r.estado.sangue_atual,85);assert.equal(r.usos['corpo-nevoa'],1)});
 await t.test('golpe mágico bloqueia Névoa sem gastar nem registrar uso',async()=>{await vampire(1);await incoming(true);await assert.rejects(use('corpo-nevoa'),/mágicos/);assert.equal((await vamp()).estado.sangue_atual,100);assert.equal((await vamp()).usos['corpo-nevoa'],undefined)});
 await t.test('Enxame substitui Névoa e aplica sua reação por 20 Sangue',async()=>{await vampire(1);await use('corpo-nevoa');await q('update personagens set etapa_raca=2 where id=$1',[pid]);assert.equal(await vh('corpo-nevoa'),undefined);assert.equal((await vamp()).estado.nevoa,false);await incoming();const r=await use('enxame-noturno');assert.equal(r.combate_evento.esquiva_automatica,true);assert.equal(r.estado.sangue_atual,65)});
 await t.test('Soberania exige acerto confirmado, não apenas uma rolagem de ataque',async()=>{await vampire(1);await assert.rejects(use('soberania-carmesim'),/Acerte um golpe/);await call('rolar_confronto_grupo_v71',cid,pa,'HtH',pb);assert.equal((await vamp()).golpe_confirmado,false);await q("update confrontos_grupo_v71 set ataque_total=999 where id=$1",[cid]);await q("update personagens set vida_atual=200,vida_max=200 where id=$1",[bid]);await q("select set_config('test.uid',$1,false)",[outro]);const r=await call('rolar_confronto_grupo_v71',cid,pb,'Sem defesa',null);assert.equal(r.acertou,true);assert.equal(r.garras_v107,true);assert.ok(r.dano_dado>=1&&r.dano_dado<=5);await q("select set_config('test.uid',$1,false)",[uid]);assert.equal((await vamp()).golpe_confirmado,true);await use('soberania-carmesim');assert.equal((await vamp()).estado.sangue_atual,70)});
 await t.test('terceiros não criam nem usam corações e RLS permanece fechado',async()=>{await vampire();const heart=await storeBlood(20);await q("select set_config('test.uid',$1,false)",[outro]);await assert.rejects(storeBlood(10),/autorização/);await assert.rejects(call('usar_coracao_v107',heart.item_id,null),/autorização/);for(const table of ['vampiro_coracoes_v107','vampiro_golpes_v107','vampiro_qualidade_v107']){assert.equal(await val('select relrowsecurity from pg_class where relname=$1',[table]),true);assert.equal(await val("select has_table_privilege('authenticated',$1,'insert,update,delete')",[table]),false)}});
 await t.test('duelo legado: Mordida é 1d20 e a defesa calcula d7',async()=>{await vampire(1);await q('update confrontos_grupo_v71 set ativo=false where id=$1',[cid]);await q("insert into confrontos(id,personagem_a_id,personagem_b_id,modo_combate,fase_turno,turno_lado,fase_v60) values($1,$2,$3,'facilitado','ataque','a','combate')",[cid,pid,bid]);const r=await call('morder_vampiro_v107',(await vh('mordida')).id,null,null);assert.equal(r.combate_evento.tipo,'ataque');assert.equal(r.combate_evento.bonus,0);assert.equal(r.combate_evento.dados.length,1);await q("update confrontos set ataque_resultado=999 where id=$1",[cid]);await q("select set_config('test.uid',$1,false)",[outro]);const defesa=await call('acao_confronto',cid,'personagem',bid,'Sem defesa');assert.equal(defesa.dano_faces,7);assert.equal(defesa.acertou,true);await q('delete from confrontos where id=$1',[cid])});
 await t.test('duelo legado: Névoa física e bloqueio mágico sem custo',async()=>{await vampire(1);await q('update confrontos_grupo_v71 set ativo=false where id=$1',[cid]);await q("insert into confrontos(id,personagem_a_id,personagem_b_id,modo_combate,fase_turno,turno_lado,fase_v60,ataque_resultado,ataque_pericia,ataque_magico_v107) values($1,$2,$3,'facilitado','defesa','b','combate',999,'HtH',true)",[cid,pid,bid]);await assert.rejects(use('corpo-nevoa'),/mágicos/);assert.equal((await vamp()).estado.sangue_atual,100);await q('update confrontos set ataque_magico_v107=false where id=$1',[cid]);const r=await use('corpo-nevoa');assert.equal(r.combate_evento.esquiva_automatica,true);assert.equal(r.combate_evento.dano,0);assert.equal(r.estado.sangue_atual,85);await q('delete from confrontos where id=$1',[cid])});
 await t.test('coração consumido permite repetição idempotente da mesma tentativa',async()=>{await vampire();const heart=await storeBlood(20),token='40000000-0000-0000-0000-000000000009';const a=await call('usar_coracao_v107',heart.item_id,token),b=await call('usar_coracao_v107',heart.item_id,token);assert.equal(a.sangue_recuperado,20);assert.equal(b.sangue_recuperado,20);assert.equal((await vamp()).estado.sangue_atual,100)});
 await t.test('editar/duplicar o item não falsifica seu conteúdo',async()=>{await vampire();const heart=await storeBlood(37);await q('update itens_personagem set vampiro_sangue_v107=999 where id=$1',[heart.item_id]);assert.equal(await val('select vampiro_sangue_v107 from itens_personagem where id=$1',[heart.item_id]),37);const fake=await val("insert into itens_personagem(personagem_id,nome,vampiro_sangue_v107) values($1,'Cópia',50) returning id",[pid]);assert.equal(await val('select vampiro_sangue_v107 from itens_personagem where id=$1',[fake]),null);await assert.rejects(call('usar_coracao_v107',fake,null),/indisponível/)});
 await t.test('errar um golpe não libera Soberania e novo confronto não herda o acerto',async()=>{await vampire(1);await call('rolar_confronto_grupo_v71',cid,pa,'Pontaria',pb);await q('update confrontos_grupo_v71 set ataque_total=0 where id=$1',[cid]);await q("select set_config('test.uid',$1,false)",[outro]);const r=await call('rolar_confronto_grupo_v71',cid,pb,'Bloqueio',null);assert.equal(r.acertou,false);await q("select set_config('test.uid',$1,false)",[uid]);assert.equal((await vamp()).golpe_confirmado,false);await assert.rejects(use('soberania-carmesim'),/Acerte um golpe/)});
}finally{await db.close()}});
