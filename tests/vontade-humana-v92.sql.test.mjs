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
const migrationV94=fs.readFileSync(new URL('database/GHOUL-CORRECAO-COMPLETA-V94-EXECUTAR.sql',root),'utf8');
await db.exec(migrationV94);await db.exec(migrationV94);
async function reset({combat=true,stage=2,sanity=80,exposed=true,campanha='Principal'}={}) {
  await db.exec(`truncate public.personagens cascade; truncate public.rolagens_campanha; select set_config('test.mestre','false',false);`);
  await q(`select set_config('test.uid',$1,false)`,[uid]);
  await q(`insert into public.personagens(id,usuario_id,etapa_raca,sanidade_atual,campanha) values($1,$2,$3,$4,$5),($6,$2,0,80,$5)`,[pid,uid,stage,sanity,campanha,bid]);
  await q(`update public.personagens set estado_racial=jsonb_build_object('kagune_ativa',$2::boolean) where id=$1`,[pid,exposed]);
  if(combat) await q(`insert into public.confrontos(id,personagem_a_id,personagem_b_id) values($1,$2,$3)`,[cid,pid,bid]);
}
const sanity=()=>val('select sanidade_atual from public.personagens where id=$1',[pid]);
const seedFor=async target=>{
  for(let n=1;n<500;n++){const seed=n/500;await q('select setseed($1)',[seed]);if(await val('select floor(random()*20)::int+1')===target){await q('select setseed($1)',[seed]);return}}
  throw Error('Seed not found');
};
async function nextRound(){
  await q(`update public.confrontos set turno_lado='b',fase_turno='ataque',bonus_restantes=0,versao=versao+1 where id=$1`,[cid]);
  await q(`update public.confrontos set turno_lado='a',fase_turno='ataque',bonus_restantes=0,versao=versao+1 where id=$1`,[cid]);
}
test('V92: integração PostgreSQL da migração e regras raciais',async t=>{
 try {
  await t.test('converte passiva e preserva Expor Kagune e Salto',async()=>{
    await reset();const hs=await q('select * from public.habilidades_personagem where personagem_id=$1 order by chave_racial',[pid]);assert.equal(hs.filter(h=>!h.passiva).length,3);
    const h=hs.find(h=>h.chave_racial==='vontade-humana');assert.equal(h.passiva,false);assert.equal(h.ativa,false);assert.equal(h.tipo_uso,'acao');assert.match(h.recarga,/3 rodadas/);
    await rpc('sincronizar_habilidades_raciais');assert.equal(await val(`select count(*)::int from public.habilidades_personagem where personagem_id=$1 and not passiva`,[pid]),3);
  });
  await t.test('16 falha; uma tentativa consome recarga mesmo na falha',async()=>{
    await reset();await seedFor(16);const r=await rpc('ativar_vontade_humana_v92');assert.equal(r.dado,16);assert.equal(r.sucesso,false);assert.equal(r.ativa,false);assert.equal(r.recarga_restante,3);
    await assert.rejects(rpc('ativar_vontade_humana_v92'),/recarga/);assert.equal(await val('select count(*)::int from public.rolagens_campanha'),1);
  });
  await t.test('17 passa com 1d20 puro e devolve a cobrança atual uma vez',async()=>{
    await reset();const turn=await rpc('processar_turno_racial',cid);assert.equal(turn.sanidade_perdida,5);assert.equal(await sanity(),75);
    await seedFor(17);const r=await rpc('ativar_vontade_humana_v92');assert.equal(r.dado,17);assert.equal(r.sucesso,true);assert.equal(r.ativa,true);assert.equal(r.restaurado,5);assert.equal(await sanity(),80);
    const roll=(await q('select * from public.rolagens_campanha'))[0];assert.deepEqual(roll.resultados,[17]);assert.equal(roll.total,17);assert.equal(roll.modificador,0);
    await assert.rejects(rpc('ativar_vontade_humana_v92'),/recarga/);assert.equal(await sanity(),80);
  });
  await t.test('sucesso antes do turno impede a perda e não inventa reembolso',async()=>{
    await reset();await seedFor(20);const r=await rpc('ativar_vontade_humana_v92');assert.equal(r.restaurado,0);const turn=await rpc('processar_turno_racial',cid);assert.equal(turn.sanidade_perdida,0);assert.equal(turn.vontade_humana,true);assert.equal(await sanity(),80);
  });
  await t.test('reembolso limitado ao que realmente perdeu, inclusive ao chegar a zero',async()=>{
    await reset({sanity:3});await rpc('processar_turno_racial',cid);assert.equal(await sanity(),0);await seedFor(18);const r=await rpc('ativar_vontade_humana_v92');assert.equal(r.restaurado,3);assert.equal(await sanity(),3);
  });
  await t.test('bloqueia perda de sanidade na rodada e expira na seguinte',async()=>{
    await reset();await seedFor(17);await rpc('ativar_vontade_humana_v92');await q('update public.personagens set sanidade_atual=12 where id=$1',[pid]);assert.equal(await sanity(),80);
    await nextRound();assert.equal((await rpc('obter_vontade_humana_v92')).ativa,false);await q('update public.personagens set sanidade_atual=12 where id=$1',[pid]);assert.equal(await sanity(),12);
  });
  await t.test('recarga libera em N+3, não N+1 ou N+2',async()=>{
    await reset();await seedFor(1);await rpc('ativar_vontade_humana_v92');for(const restante of [2,1,0]){await nextRound();assert.equal((await rpc('obter_vontade_humana_v92')).recarga_restante,restante)}assert.equal((await rpc('obter_vontade_humana_v92')).disponivel,true);
  });
  await t.test('ataques extras não aceleram rodadas, regeneração ou recarga',async()=>{
    await reset();await rpc('processar_turno_racial',cid);await seedFor(2);await rpc('ativar_vontade_humana_v92');
    await q(`update public.confrontos set turno_lado='b',bonus_restantes=2,versao=2 where id=$1`,[cid]);
    await q(`update public.confrontos set turno_lado='b',bonus_restantes=1,versao=3 where id=$1`,[cid]);
    await q(`update public.confrontos set turno_lado='a',bonus_restantes=0,versao=4 where id=$1`,[cid]);
    assert.equal((await rpc('obter_vontade_humana_v92')).recarga_restante,3);assert.equal(await rpc('processar_turno_racial',cid),null);assert.equal(await val('select vida_atual from public.personagens where id=$1',[pid]),10);
  });
  await t.test('versão por ação não pode cobrar duas vezes o mesmo turno',async()=>{
    await reset();await rpc('processar_turno_racial',cid);await q('update public.confrontos set versao=99 where id=$1',[cid]);assert.equal(await rpc('processar_turno_racial',cid),null);assert.equal(await sanity(),75);
  });
  await t.test('cliente não consegue adiantar o contador escrevendo na coluna',async()=>{
    await reset();await q(`update public.confrontos set rodada_racial_v92=100,lados_atuaram_racial_v92=array['a','b'] where id=$1`,[cid]);assert.equal(await val('select rodada_racial_v92 from public.confrontos where id=$1',[cid]),1);assert.deepEqual(await val('select lados_atuaram_racial_v92 from public.confrontos where id=$1',[cid]),[]);
  });
  await t.test('encerrar e iniciar outro confronto não reseta recarga nem mantém proteção',async()=>{
    await reset();await seedFor(17);await rpc('ativar_vontade_humana_v92');await q('update public.confrontos set ativo=false where id=$1',[cid]);assert.equal((await rpc('obter_vontade_humana_v92')).ativa,false);
    await q('insert into public.confrontos(id,personagem_a_id,personagem_b_id) values(gen_random_uuid(),$1,$2)',[pid,bid]);const s=await rpc('obter_vontade_humana_v92');assert.equal(s.recarga_restante,3);assert.equal(s.ativa,false);
  });
  await t.test('excluir confronto não transforma efeito antigo em proteção livre',async()=>{
    await reset();await seedFor(17);await rpc('ativar_vontade_humana_v92');await q('delete from public.confrontos where id=$1',[cid]);const s=await rpc('obter_vontade_humana_v92');assert.equal(s.ativa,false);assert.equal(s.recarga_restante,3);
  });
  await t.test('forma final pode testar, mas continua com sanidade zero',async()=>{
    await reset({stage:3,sanity:0});await seedFor(17);const r=await rpc('ativar_vontade_humana_v92');assert.equal(r.ativa,true);assert.equal(r.restaurado,0);assert.equal(await sanity(),0);await q('update public.personagens set sanidade_atual=100 where id=$1',[pid]);assert.equal(await sanity(),0);
  });
  await t.test('não disponível antes de Três Kagunes nem para outras raças',async()=>{
    await reset({stage:1});assert.equal((await rpc('obter_vontade_humana_v92')).possui,false);await assert.rejects(rpc('ativar_vontade_humana_v92'),/Três Kagunes/);
    await q(`update public.personagens set raca='Uchiha',etapa_raca=2 where id=$1`,[pid]);await assert.rejects(rpc('ativar_vontade_humana_v92'),/Três Kagunes/);await q('update public.personagens set sanidade_atual=100 where id=$1',[pid]);assert.equal(await sanity(),80);
  });
  await t.test('outro jogador e anônimo não podem consultar nem ativar',async()=>{
    await reset();for(const user of [outro,'']){await q(`select set_config('test.uid',$1,false)`,[user]);await assert.rejects(rpc('ativar_vontade_humana_v92'),/autorização/);await assert.rejects(rpc('obter_vontade_humana_v92'),/autorização/)}
  });
  await t.test('campos nulos não contornam a autorização ou a exigência de raça',async()=>{
    await reset();await q('update public.personagens set usuario_id=null where id=$1',[pid]);await assert.rejects(rpc('obter_vontade_humana_v92'),/autorização/);await assert.rejects(rpc('ativar_vontade_humana_v92'),/autorização/);
    await q('update public.personagens set usuario_id=$2,raca=null where id=$1',[pid,uid]);await assert.rejects(rpc('ativar_vontade_humana_v92'),/Três Kagunes/);
  });
  await t.test('Mestre pode ativar para outro jogador; avanço manual só fora de confronto',async()=>{
    await reset();await q(`select set_config('test.uid',$1,false),set_config('test.mestre','true',false)`,[outro]);await seedFor(17);assert.equal((await rpc('ativar_vontade_humana_v92')).ativa,true);await assert.rejects(rpc('avancar_rodada_racial_v92'),/automaticamente/);
    await q('update public.confrontos set ativo=false where id=$1',[cid]);assert.equal((await rpc('avancar_rodada_racial_v92')).recarga_restante,2);
  });
  await t.test('ficha de treino avança manualmente; jogador da principal não',async()=>{
    await reset({combat:false});await assert.rejects(rpc('avancar_rodada_racial_v92'),/Somente o Mestre/);await q(`update public.personagens set campanha='Testes' where id=$1`,[pid]);await seedFor(17);await rpc('ativar_vontade_humana_v92');assert.equal((await rpc('avancar_rodada_racial_v92')).ativa,false);
  });
  await t.test('modo original permite ao Mestre avançar a rodada dos dois participantes',async()=>{
    await reset();await q(`update public.confrontos set modo_combate='original' where id=$1`,[cid]);await seedFor(17);await rpc('ativar_vontade_humana_v92');await q(`select set_config('test.mestre','true',false)`);
    assert.equal((await rpc('obter_vontade_humana_v92')).pode_avancar,true);await rpc('avancar_rodada_racial_v92');const s=await rpc('obter_vontade_humana_v92');assert.equal(s.ativa,false);assert.equal(s.recarga_restante,2);assert.equal(s.rodada_combate,2);assert.equal(await val('select rodada from public.ghoul_vontade_v92 where personagem_id=$1',[bid]),2);
    await q(`update public.confrontos set turno_lado='b' where id=$1`,[cid]);assert.equal((await rpc('obter_vontade_humana_v92')).recarga_restante,2);
  });
  await t.test('RPC genérica não consegue ativar Vontade sem dado',async()=>{
    await reset();await q(`select definir_habilidade_ativa(id,true) from public.habilidades_personagem where personagem_id=$1 and chave_racial='vontade-humana'`,[pid]);assert.equal((await rpc('obter_vontade_humana_v92')).ativa,false);assert.equal(await val(`select ativa from public.habilidades_personagem where personagem_id=$1 and chave_racial='vontade-humana'`,[pid]),false);
  });
  await t.test('tabelas de recarga e histórico privado não são graváveis pelo cliente',async()=>{
    for(const table of ['ghoul_vontade_v92','ghoul_turno_v92'])assert.equal(await val(`select has_table_privilege('authenticated',$1,'UPDATE')`,[table]),false);
    assert.equal(await val(`select has_function_privilege('authenticated','vontade_humana_ativa_v92(uuid)','EXECUTE')`),false);
  });
  await t.test('leitura para tempo real respeita dono e Mestre, sem revelar fichas de terceiros',async()=>{
    await reset();await rpc('obter_vontade_humana_v92');await db.exec('set role authenticated');
    try{assert.equal(await val('select count(*)::int from public.ghoul_vontade_v92'),1);await q(`select set_config('test.uid',$1,false)`,[outro]);assert.equal(await val('select count(*)::int from public.ghoul_vontade_v92'),0);await q(`select set_config('test.mestre','true',false)`);assert.equal(await val('select count(*)::int from public.ghoul_vontade_v92'),1)}finally{await db.exec('reset role')}
  });
  await t.test('instalação sobre turno V87 já cobrado não desconta novamente',async()=>{
    await reset();await q('insert into public.turnos_raciais_processados(confronto_id,versao,personagem_id) values($1,1,$2)',[cid,pid]);await db.exec(migration);await db.exec(migrationV94);assert.equal(await rpc('processar_turno_racial',cid),null);assert.equal(await sanity(),80);
  });
  await t.test('V93: Salto é Ação/Reação e Vontade continua ativável',async()=>{
    await reset();const hs=await q('select chave_racial,tipo_uso,passiva from habilidades_personagem where personagem_id=$1',[pid]);assert.equal(hs.find(h=>h.chave_racial==='salto-kagune').tipo_uso,'acao_reacao');assert.equal(hs.find(h=>h.chave_racial==='vontade-humana').passiva,false);
  });
  await t.test('V93: passivas por etapa, protegidas e sem duplicação',async()=>{
    for(const [stage,keys]of [[0,['dieta-humanos','fome-descontrolada','regeneracao-natural','instinto-canibal','descontrolado']],[1,['dieta-humanos','fome-descontrolada','regeneracao-natural','instinto-canibal','descontrolado']],[2,['dieta-humanos','fome-descontrolada','regeneracao-natural','instinto-canibal','descontrolado','fera-enjaulada']],[3,['dieta-humanos','fome-descontrolada','regeneracao-natural','instinto-canibal','descontrolado','predador-completo']]]){
      await reset({stage});const antes=await q('select id,chave_racial,protegida,tipo_uso from habilidades_personagem where personagem_id=$1 and passiva order by chave_racial',[pid]);assert.deepEqual(antes.map(h=>h.chave_racial),keys.sort());assert.ok(antes.every(h=>h.protegida&&h.tipo_uso==='passiva'));
      await rpc('sincronizar_habilidades_raciais');const depois=await q('select id,chave_racial,protegida,tipo_uso from habilidades_personagem where personagem_id=$1 and passiva order by chave_racial',[pid]);assert.deepEqual(depois,antes);
    }
  });
  await t.test('V93: sincronizar ou reaplicar SQL não apaga recarga/proteção nem cura',async()=>{
    await reset();await seedFor(17);await rpc('ativar_vontade_humana_v92');const antes=await rpc('obter_vontade_humana_v92');await rpc('sincronizar_habilidades_raciais');await db.exec(migrationV94);const depois=await rpc('obter_vontade_humana_v92');assert.equal(depois.recarga_restante,antes.recarga_restante);assert.equal(depois.ativa,true);assert.equal(await sanity(),80);assert.equal(await val('select vida_atual from personagens where id=$1',[pid]),8);
  });
  await t.test('V93: trocar de raça retira só registros raciais, preservando habilidade comum',async()=>{
    await reset();await q(`insert into habilidades_personagem(personagem_id,nome,origem_habilidade) values($1,'Magia comum','comum')`,[pid]);await q(`update personagens set raca='Uchiha',etapa_raca=2 where id=$1`,[pid]);const hs=await q('select * from habilidades_personagem where personagem_id=$1',[pid]);assert.ok(hs.some(h=>h.nome==='Magia comum'));assert.ok(hs.some(h=>h.chave_racial==='olho-ilusao'));assert.ok(!hs.some(h=>h.raca_origem==='Ghoul'));
  });
  await t.test('V94: evoluir de três para quatro preserva Sanidade e recolhe a Kagune',async()=>{
    await reset({sanity:72});await q(`update personagens set etapa_raca=3,sanidade_atual=0 where id=$1`,[pid]);assert.equal(await sanity(),72);assert.equal(await val(`select (estado_racial->>'kagune_ativa')::boolean from personagens where id=$1`,[pid]),false);await rpc('processar_turno_racial',cid);assert.equal(await sanity(),72);
  });
  await t.test('V94: quatro recolhidas preservam Sanidade até a exposição real',async()=>{
    await reset({stage:3,sanity:80,exposed:false});assert.equal(await sanity(),80);await rpc('processar_turno_racial',cid);assert.equal(await sanity(),80);const r=await rpc('alternar_kagune');assert.equal(r.ativa,true);assert.equal(r.quantidade,4);assert.equal(await sanity(),0);
  });
  await t.test('V94: quatro expostas não aceitam cura, reset ou reembolso de exposição',async()=>{
    await reset({stage:3,sanity:80,exposed:false});await rpc('alternar_kagune');await q('update personagens set sanidade_atual=75 where id=$1',[pid]);assert.equal(await sanity(),0);await q(`select set_config('test.mestre','true',false)`);assert.equal((await rpc('resetar_recursos_combate')).sanidade_atual,0);await seedFor(17);const r=await rpc('ativar_vontade_humana_v92');assert.equal(r.restaurado,0);assert.equal(await sanity(),0);
  });
  await t.test('V94: recolher não devolve pontos, mas permite recuperação posterior',async()=>{
    await reset({stage:3,sanity:80,exposed:false});await rpc('alternar_kagune');await assert.rejects(rpc('alternar_kagune'),/Sanidade zerada/);await seedFor(17);await rpc('ativar_vontade_humana_v92');assert.equal((await rpc('alternar_kagune')).ativa,false);assert.equal(await sanity(),0);await q('update personagens set sanidade_atual=45 where id=$1',[pid]);assert.equal(await sanity(),45);await q(`select set_config('test.mestre','true',false)`);assert.equal((await rpc('resetar_recursos_combate')).sanidade_atual,100);
  });
  await t.test('V94: expor quatro zera mesmo com proteção de Vontade Humana anterior',async()=>{
    await reset({stage:3,sanity:80,exposed:false});await seedFor(17);await rpc('ativar_vontade_humana_v92');await rpc('alternar_kagune');assert.equal(await sanity(),0);
  });
  await t.test('V94: diagnóstico identifica dados antigos e a migração dispensa V93',async()=>{
    await reset();await db.exec(migration);const antigo=await rpc('obter_configuracao_ghoul_v94');assert.equal(antigo.ok,false);assert.equal(antigo.salto,'acao');await db.exec(migrationV94);const novo=await rpc('obter_configuracao_ghoul_v94');assert.equal(novo.ok,true);assert.equal(novo.passivas,6);assert.equal(novo.salto,'acao_reacao');
  });
  await t.test('V94: diagnóstico respeita autorização e não cura fichas antigas zeradas',async()=>{
    await reset({stage:3,sanity:0,exposed:false});await db.exec(migrationV94);assert.equal(await sanity(),0);await q(`select set_config('test.uid',$1,false)`,[outro]);await assert.rejects(rpc('obter_configuracao_ghoul_v94'),/autorização/);
  });
  await t.test('V94: zerar Sanidade do Ghoul não encerra o confronto nem concede vitória ao outro',async()=>{
    await reset({stage:3,sanity:80,exposed:false});await rpc('alternar_kagune');assert.equal(await sanity(),0);assert.equal(await val('select ativo from confrontos where id=$1',[cid]),true);assert.equal(await val('select resultado from confrontos where id=$1',[cid]),null);
  });
  await t.test('V94: Vida zero do Ghoul e Sanidade zero de outras raças ainda encerram confronto',async()=>{
    await reset();await q('update personagens set vida_atual=0 where id=$1',[pid]);assert.equal(await val('select ativo from confrontos where id=$1',[cid]),false);
    await reset();await q(`update personagens set raca='Uchiha' where id=$1`,[pid]);await q('update personagens set sanidade_atual=0 where id=$1',[pid]);assert.equal(await val('select ativo from confrontos where id=$1',[cid]),false);
  });
 } finally { await db.close(); }
});
