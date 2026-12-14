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
test('V101: grupo Ghoul — integração PostgreSQL',async t=>{try{
 await t.test('primeiro turno cobra 5 e regenera 2 uma única vez, inclusive com consultas repetidas',async()=>{await reset();await start();assert.equal((await row()).sanidade_atual,75);assert.equal((await row()).vida_atual,10);for(let i=0;i<3;i++)await call('estado_confronto_grupo_v71',cid,'personagem',pid);await q('update confrontos_grupo_v71 set versao=versao+1 where id=$1',[cid]);assert.equal((await row()).sanidade_atual,75);assert.equal((await row()).vida_atual,10)});
 await t.test('cada Ghoul paga no próprio turno e a próxima volta inicia nova rodada',async()=>{await reset();await start();await move();assert.equal((await row(bid)).sanidade_atual,75);await q("select set_config('test.uid',$1,false)",[outro]);await move(pb);assert.equal((await group()).rodada_racial_v101,2);assert.equal((await row()).sanidade_atual,70);assert.equal((await row()).vida_atual,12)});
 await t.test('Kagune recolhida não cobra; quarta recolhida não zera',async()=>{await reset({stage:3,exposed:false});await start();assert.equal((await row()).sanidade_atual,80);assert.equal((await row()).vida_atual,10)});
 await t.test('Salto de reação evita inclusive ataque 999, não rola defesa e não tira Vida/Defesa',async()=>{await reset();await start();await defend();const before=await row(bid),r=await call('usar_salto_kagune_v101',await skill());assert.equal(r.esquiva_automatica,true);assert.equal(r.dano,0);assert.equal(r.defesa_total,null);assert.deepEqual(r.dados,[]);assert.equal((await row(bid)).defesa,before.defesa);assert.ok((await row(bid)).vida_atual>=before.vida_atual);assert.equal((await group()).turno_participante_id,pb);await assert.rejects(call('usar_salto_kagune_v101',await skill(pid)),/fase|turno|disponível/);});
 await t.test('resultados contêm dados oficiais, nomes e diferença da disputa',async()=>{await reset();await start();await defend();const r=await call('rolar_confronto_grupo_v71',cid,pb,'Esquiva',null);assert.equal(r.tipo,'resolucao');assert.equal(r.atacante_nome,'Xj');assert.equal(r.defensor_nome,'Fuba');assert.equal(r.diferenca,Math.abs(999-r.defesa_total));assert.ok(r.dados.length>0);assert.deepEqual(r.ataque_dados,[20]);assert.ok(r.evento_id);const state=await call('estado_confronto_grupo_v71',cid,'personagem',bid);assert.equal(state.versao_regras,101)});
 await t.test('Ghoul com Sanidade zero não é eliminado só por estar sem defesa',async()=>{await reset({sanity:0});await start();await defend();const r=await call('rolar_confronto_grupo_v71',cid,pb,'Esquiva',null);assert.equal(r.defesa,'Sem defesa');assert.equal(r.acertou,true);assert.equal((await group()).ativo,true);assert.equal(await val('select eliminado from confronto_participantes_v71 where id=$1',[pb]),false)});
 await t.test('Salto exige exposição, estágio e autorização do dono',async()=>{await reset({exposed:false});await start();await defend();await assert.rejects(call('usar_salto_kagune_v101',await skill()),/expostas/);await q("select set_config('test.uid','',false)");await assert.rejects(call('usar_salto_kagune_v101',await skill()),/disponível/);});
 await t.test('não aceita avançar recarga ou aprovar teste de Kagune pelo navegador',async()=>{await reset();await start();await assert.rejects(call('avancar_rodada_racial_v92',pid),/automaticamente/);await assert.rejects(call('alternar_kagune',pid,true),/V101/)});
 await t.test('Vontade Humana 17+ reembolsa a rodada, bloqueia repetição e protege até nova volta',async()=>{await reset({stage:2});await start();let seed;for(let i=0;i<100;i++){const s=i/100;await q('select setseed($1)',[s]);if(await val('select floor(random()*20)::int+1')>=17){seed=s;break}}assert.notEqual(seed,undefined);await q('select setseed($1)',[seed]);const r=await call('ativar_vontade_humana_v92',pid);assert.equal(r.sucesso,true);assert.equal(r.restaurado,5);assert.equal((await row()).sanidade_atual,80);await assert.rejects(call('ativar_vontade_humana_v92',pid),/recarga/);await move();await q("select set_config('test.uid',$1,false)",[outro]);await move(pb);assert.equal((await row()).sanidade_atual,75);assert.equal(await val('select vontade_humana_ativa_v92($1)',[pid]),false)});
 await t.test('reaplicar migração não cura nem cobra turnos antigos',async()=>{await reset();await start();await db.exec(v101);assert.equal((await row()).sanidade_atual,75);assert.equal((await row()).vida_atual,10);assert.equal(await val('select count(*)::int from ghoul_grupo_turno_v101'),1)});
 await t.test('tabela auxiliar protegida e helpers não expostos ao cliente',async()=>{assert.equal(await val("select relrowsecurity from pg_class where oid='public.ghoul_grupo_turno_v101'::regclass"),true);assert.equal(await val("select has_function_privilege('authenticated','public.efeito_turno_grupo_v101()','execute')"),false)});
 await t.test('três Kagunes sem Vontade e Sanidade zero impedem Salto, sem evitar o golpe',async()=>{for(const opts of [{stage:2},{sanity:0}]){await reset(opts);await start();await defend();const r=await call('usar_salto_kagune_v101',await skill());assert.equal(r.permitida,false);assert.equal((await group()).fase,'defesa');assert.equal((await group()).alvo_id,pb)}});
 await t.test('baixo controle exige CD15 oficial antes de usar Salto',async()=>{await reset({sanity:29});await start();await defend();const r=await call('usar_salto_kagune_v101',await skill());const h=await q("select origem from rolagens_campanha where personagem_id=$1",[bid]);assert.ok(h.some(x=>x.origem.includes('CD 15')));if(r.permitida)assert.equal(r.esquiva_automatica,true);else assert.equal((await group()).fase,'defesa')});
 await t.test('sincronizar a raça conserva descrição nova do Salto',async()=>{await reset();await call('sincronizar_habilidades_raciais',pid);const h=await val("select descricao from habilidades_personagem where personagem_id=$1 and chave_racial='salto-kagune'",[pid]);assert.match(h,/evita o golpe recebido sem rolagem/) });
 await t.test('reação Salto também evita o golpe em duelo V96, sem consumir Vida ou Defesa',async()=>{await reset();await q('update confrontos_grupo_v71 set ativo=false where id=$1',[cid]);await q("insert into confrontos(id,personagem_a_id,personagem_b_id,modo_combate,fase_turno,turno_lado,ataque_pericia,ataque_resultado) values($1,$2,$3,'facilitado','defesa','a','HtH',999)",[cid,pid,bid]);await q("select set_config('test.uid',$1,false)",[outro]);const before=await row(bid),r=await call('usar_salto_kagune_v101',await skill());assert.equal(r.esquiva_automatica,true);assert.equal(r.dano,0);assert.equal((await row(bid)).defesa,before.defesa);assert.ok((await row(bid)).vida_atual>=before.vida_atual)});
}finally{await db.close()}});
