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

await db.exec(`alter table personagens add column nivel integer default 0,add column experiencia integer default 0,add column pontos_atributo integer default 5,add column energia_atual integer default 0,add column energia_max integer default 0,add column historia text,add column personalidade text,add column objetivos text,add column anotacoes text,add column atualizado_em timestamptz;
create table historico_eventos(id uuid primary key default gen_random_uuid(),personagem_id uuid references personagens(id) on delete cascade,tipo text default 'evolucao',titulo text default 'Evento',detalhes jsonb default '{}',criado_em timestamptz default clock_timestamp());
create function xp_necessario(integer) returns integer language sql immutable as $$ select 100+100*$1 $$;`);
await db.exec(fs.readFileSync(new URL('database/ORIGENS-V67-EXECUTAR.sql',root),'utf8'));
const v108=fs.readFileSync(new URL('database/RESET-FICHA-MESTRE-V108-EXECUTAR.sql',root),'utf8');
await db.exec(v108);await db.exec(v108);
const limpar=(token=null,texto='RESETAR',id=pid)=>call('resetar_ficha_mestre_v108',id,texto,token);
async function preparar(raca='Ghoul'){
 await reset({stage:1,exposed:false});await master();await q('update confrontos_grupo_v71 set ativo=false');
 await q("update personagens set raca=$2,nivel=4,experiencia=52,agilidade=2,forca=3,apt_magica=4,presenca=2,resistencia=1,historia='Preservar história',personalidade='Preservar personalidade',objetivos='Objetivo',anotacoes='Anotação',foto_path='foto.png',bonus_pericias='{\"HtH\":3}' where id=$1",[pid,raca]);
 await q("insert into historico_eventos(personagem_id) values($1),($1),($2)",[pid,bid]);
 await q("insert into rolagens_campanha(personagem_id,usuario_id,rpg,campanha,faces,resultados,total,origem) values($1,$2,'abismo','Principal',20,array[10],10,'Dados')",[pid,uid]);
 await q("insert into habilidades_personagem(personagem_id,nome,origem_habilidade,ativa) values($1,'Comum preservada','comum',true),($1,'Cópia antiga','copiada',false)",[pid]);
 await q("insert into itens_personagem(personagem_id,nome) values($1,'Espada')",[pid]);
}
test('V108: reset seguro da ficha pelo Mestre',async t=>{try{
 await t.test('jogador dono não pode resetar nem ler backup',async()=>{await preparar();await q("select set_config('test.mestre','false',false)");await assert.rejects(limpar(),/Somente o Mestre/);assert.equal((await row()).nivel,4);assert.equal(await val('select count(*)::int from resets_ficha_v108'),0)});
 await t.test('exige confirmação exata e confronto encerrado',async()=>{await preparar();await assert.rejects(limpar(null,'resetar'),/Digite RESETAR/);await q('update confrontos_grupo_v71 set ativo=true');await assert.rejects(limpar(),/Encerre o confronto/);assert.equal((await row()).nivel,4);await q('update confrontos_grupo_v71 set ativo=false');await q('insert into confrontos(id,personagem_a_id,personagem_b_id) values($1,$2,$3)',[cid,pid,bid]);await assert.rejects(limpar(),/Encerre o confronto/);await q('delete from confrontos')});
 await t.test('zera evolução e histórico, preserva identidade, itens e habilidades comuns',async()=>{await preparar();const antes=await row(),outroAntes=await row(bid);const r=await limpar();const p=await row();assert.equal(r.versao,108);for(const campo of ['nivel','experiencia','agilidade','forca','apt_magica','presenca','resistencia','etapa_raca','sessao_racial','energia_atual','energia_max'])assert.equal(p[campo],0,campo);assert.equal(p.pontos_atributo,5);assert.equal(p.origem,null);assert.equal(p.raca,null);assert.deepEqual(p.estado_racial,{});assert.deepEqual(p.bonus_pericias,{});assert.equal(p.vida_atual,15);assert.equal(p.vida_max,15);assert.equal(p.defesa,10);assert.equal(p.sanidade_atual,100);assert.equal(p.sanidade_max,100);for(const campo of ['nome','usuario_id','rpg','campanha','foto_path','historia','personalidade','objetivos','anotacoes'])assert.equal(p[campo],antes[campo],campo);assert.equal(await val('select count(*)::int from historico_eventos where personagem_id=$1',[pid]),0);assert.equal(await val('select count(*)::int from rolagens_campanha where personagem_id=$1',[pid]),0);assert.equal(await val('select count(*)::int from historico_eventos where personagem_id=$1',[bid]),1);assert.deepEqual(await row(bid),outroAntes);const habilidades=await q('select nome,ativa from habilidades_personagem where personagem_id=$1',[pid]);assert.deepEqual(habilidades,[{nome:'Comum preservada',ativa:false}]);assert.equal(await val('select count(*)::int from itens_personagem where personagem_id=$1',[pid]),1);const backup=await call('obter_backup_reset_v108',r.backup_id);assert.equal(backup.ficha_antes.nivel,4);assert.equal(backup.dados_antes.historico_eventos.length,2);assert.ok(backup.dados_antes.habilidades_personagem.length>1);await q("select set_config('test.mestre','false',false)");await assert.rejects(call('obter_backup_reset_v108',r.backup_id),/Sem autorização/)});
 await t.test('reset Uchiha recupera sanidade e elimina estado racial',async()=>{await preparar('Uchiha');await q("update personagens set sanidade_atual=20,estado_racial='{\"sharingan_ativo\":true}' where id=$1",[pid]);await limpar();assert.equal((await row()).sanidade_atual,100);assert.deepEqual((await row()).estado_racial,{})});
 await t.test('limpa contadores Vampiro sem apagar corações no inventário',async()=>{await preparar('Vampiro');const h=await storeBlood(37);await limpar();assert.equal(await val('select count(*)::int from vampiro_estado_v106 where personagem_id=$1',[pid]),0);assert.equal(await val('select sangue from vampiro_coracoes_v107 where item_id=$1',[h.item_id]),37);assert.equal(await val('select vampiro_sangue_v107 from itens_personagem where id=$1',[h.item_id]),37)});
 await t.test('repetição da mesma tentativa não apaga eventos novos e retorna ficha atual',async()=>{await preparar();const token='40000000-0000-0000-0000-000000000108',a=await limpar(token);await q("insert into historico_eventos(personagem_id,titulo) values($1,'Depois do reset')",[pid]);await q('update personagens set nivel=1 where id=$1',[pid]);const b=await limpar(token);assert.equal(a.backup_id,b.backup_id);assert.equal(b.personagem.nivel,1);assert.equal(await val('select count(*)::int from historico_eventos where personagem_id=$1',[pid]),1);await assert.rejects(limpar(token,'RESETAR',bid),/outra ficha/)});
 await t.test('instalação repetida não altera fichas e backup permanece privado',async()=>{await preparar();const p=await row();await db.exec(v108);assert.deepEqual(await row(),p);assert.equal(await val("select relrowsecurity from pg_class where relname='resets_ficha_v108'"),true);assert.equal(await val("select has_table_privilege('authenticated','resets_ficha_v108','select,insert,update,delete')"),false);assert.equal(await val("select has_function_privilege('anon','resetar_ficha_mestre_v108(uuid,text,uuid)','execute')"),false)});
 await t.test('jogador não pode forjar o marco de reset',async()=>{await preparar();await q("select set_config('test.mestre','false',false)");await assert.rejects(q('update personagens set historico_reset_em_v108=clock_timestamp() where id=$1',[pid]),/Somente o Mestre/)});
 await t.test('erro durante limpeza desfaz ficha, habilidades e backup na mesma transação',async()=>{await preparar();const antes=await row(),n=await val('select count(*)::int from habilidades_personagem where personagem_id=$1',[pid]);await db.exec(`create function impedir_limpeza_teste() returns trigger language plpgsql as $$begin raise exception 'Falha simulada de limpeza';end$$;create trigger impedir_limpeza_teste before delete on historico_eventos for each row execute function impedir_limpeza_teste();`);try{await assert.rejects(limpar(),/Falha simulada/);assert.deepEqual(await row(),antes);assert.equal(await val('select count(*)::int from habilidades_personagem where personagem_id=$1',[pid]),n);assert.equal(await val('select count(*)::int from resets_ficha_v108'),0)}finally{await db.exec('drop trigger impedir_limpeza_teste on historico_eventos;drop function impedir_limpeza_teste()')}});
}finally{await db.close()}});

