import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {db,root,uid,pid,bid,cid,q,val,call,row,reset,master} from './fixture-combate-v117.mjs';
test.after(()=>db.close());
await db.exec(fs.readFileSync(new URL('database/INSTALAR-KITSUNE-E-TURNOS-V117.sql',root),'utf8'));
await db.exec(fs.readFileSync(new URL('database/INSTALAR-FADAS-FACILITADO-V119.sql',root),'utf8'));
const legacy='10000000-0000-0000-0000-000000000098';
await master();await q("select set_config('test.uid',$1,false)",[uid]);
await q("insert into personagens(id,usuario_id,rpg,campanha,nome,origem,raca,etapa_raca,forca,apt_magica) values($1,$2,'marvel','Principal','Herói antigo','Nerd','Fada',3,10,4)",[legacy,uid]);
await q("update personagens set energia_atual=3,vida_atual=5,experiencia=20 where id=$1",[legacy]);
await q("insert into itens_personagem(personagem_id,nome) values($1,'Item preservado')",[legacy]);
await q("insert into habilidades_personagem(personagem_id,nome,origem_habilidade) values($1,'Comum preservada','comum'),($1,'Regra Abismo antiga','racial')",[legacy]);
const sql=fs.readFileSync(new URL('database/SESSOES-E-MARVEL-V120.sql',root),'utf8');
await db.exec(sql);await db.exec(sql);
const create=(campaign='Principal',title='Capítulo 1')=>call('salvar_sessao_v120',campaign,null,null,title,null,'Plano','Relato');
const manage=(s,action)=>call('gerir_sessao_v120',s.id,action,s.versao);
const events=s=>q('select * from eventos_sessao_v120 where sessao_id=$1 order by id',[s.id]);
async function setup(){await db.exec('truncate sessoes_abismo_v120 cascade');await reset({stage:0,exposed:false});await master();}

test('V120: migração limpa somente regras legadas da Marvel, arquiva e não cura ou apaga dados básicos',async()=>{
 const p=await row(legacy);assert.equal(p.origem,null);assert.equal(p.raca,null);assert.equal(p.forca,10);assert.equal(p.apt_magica,4);assert.equal(p.vida_atual,5);assert.equal(p.energia_atual,3);assert.equal(p.experiencia,20);
 assert.equal(await val('select count(*) from itens_personagem where personagem_id=$1',[legacy]),1);
 assert.deepEqual((await q('select nome from habilidades_personagem where personagem_id=$1',[legacy])).map(h=>h.nome),['Comum preservada']);
 assert.equal((await val('select antes from marvel_regras_backup_v120 where personagem_id=$1',[legacy])).origem,'Nerd');
 assert.equal(await val("select count(*) from marvel_habilidades_backup_v120 where antes->>'nome'='Regra Abismo antiga'"),1);
});

test('V120: sessão começa planejada, só coleta durante atividade e mantém relato após encerrar',async()=>{
 await setup();let s=await create();assert.equal(s.status,'planejada');assert.equal(s.numero,1);
 await q('update personagens set experiencia=10 where id=$1',[pid]);assert.equal((await events(s)).length,0);
 const before=await row();s=await manage(s,'iniciar');assert.equal(s.status,'ativa');assert.equal((await row()).sessao_racial,before.sessao_racial);
 await q('update personagens set experiencia=20 where id=$1',[pid]);
 await q('insert into itens_personagem(personagem_id,nome) values($1,$2)',[pid,'Espada antiga']);
 let e=await events(s);assert.deepEqual(e.map(e=>e.tipo),['inicio','xp','item']);assert.equal(e[2].personagem_nome,'Xj');assert.match(e[2].descricao,/recebeu Espada/);
 s=await manage(s,'encerrar');await q('update personagens set experiencia=30 where id=$1',[pid]);assert.equal((await events(s)).at(-1).tipo,'fim');
 const edited=await call('salvar_sessao_v120','Principal',s.id,s.versao,'Outro título',null,'Outro plano','O grupo decidiu fugir.');assert.equal(edited.status,'encerrada');assert.equal(edited.relato,'O grupo decidiu fugir.');
 await call('anotar_sessao_v120',s.id,'Registro posterior de uma descoberta.');assert.equal((await events(s)).at(-1).tipo,'anotacao');
});
test('V120: numeração e sessão ativa são por campanha; início duplicado e versão velha são rejeitados',async()=>{
 await setup();let a=await create(),b=await create('Principal','Capítulo 2'),c=await create('Testes');assert.equal(b.numero,2);assert.equal(c.numero,1);
 a=await manage(a,'iniciar');await assert.rejects(manage(a,'iniciar'),/planejada/);await assert.rejects(manage(b,'iniciar'),/sessão ativa/);
 c=await manage(c,'iniciar');assert.equal(c.status,'ativa');
 await assert.rejects(call('salvar_sessao_v120','Testes',a.id,a.versao,'Inválida',null,'',''),/não encontrada/);
 await assert.rejects(call('salvar_sessao_v120','Principal',a.id,1,'Desatualizada',null,'',''),/outra aba/);
});
test('V120: repetição da mesma criação após queda de conexão não duplica sessão',async()=>{
 await setup();const id='40000000-0000-0000-0000-000000000001',args=['Principal',id,null,'Uma criação',null,'Plano','Relato'];
 const a=await call('salvar_sessao_v120',...args),b=await call('salvar_sessao_v120',...args);assert.equal(a.id,b.id);assert.equal(b.versao,1);assert.equal(await val('select count(*) from sessoes_abismo_v120'),1);
 await assert.rejects(call('salvar_sessao_v120','Principal',id,null,'Outro pedido',null,'Plano','Relato'),/já foi usada/);
});
test('V120: segunda sessão incrementa sessão racial uma vez sem cura nem alterações de XP',async()=>{
 await setup();await q('update personagens set vida_atual=4,energia_atual=0,sanidade_atual=45 where id=$1',[pid]);
 const first=await manage(await create(),'iniciar');await manage(first,'encerrar');const old=await row();
 const second=await manage(await create('Principal','Segundo capítulo'),'iniciar');const now=await row();
 assert.equal(now.sessao_racial,old.sessao_racial+1);for(const key of ['vida_atual','energia_atual','sanidade_atual','nivel','experiencia'])assert.equal(now[key],old[key],key);
 await assert.rejects(manage(second,'iniciar'));assert.equal((await row()).sessao_racial,old.sessao_racial+1);
});
test('V120: avanço central alcança contadores privados da Kitsune e da Fada, sem recuperar recursos',async()=>{
 await setup();await q("update personagens set raca='Kitsune',etapa_raca=3,apt_magica=20 where id=$1",[pid]);await q("update personagens set raca='Fada',etapa_raca=3 where id=$1",[bid]);
 await call('obter_fada_v118',bid);const fs0=await val('select sessao from fada_estado_v118 where personagem_id=$1',[bid]);const ks0=await val('select sessao from kitsune_estado_v110 where personagem_id=$1',[pid]);
 await q('update personagens set vida_atual=4,energia_atual=0,sanidade_atual=45');
 const a=await manage(await create(),'iniciar');await manage(a,'encerrar');await manage(await create('Principal','Seguinte'),'iniciar');
 assert.equal(await val('select sessao from kitsune_estado_v110 where personagem_id=$1',[pid]),ks0+1);assert.equal(await val('select sessao from fada_estado_v118 where personagem_id=$1',[bid]),fs0+1);
 for(const id of [pid,bid]){const p=await row(id);assert.equal(p.vida_atual,4);assert.equal(p.energia_atual,0);assert.equal(p.sanidade_atual,45);}
});
test('V120: nível e XP residual, inventário e habilidades comuns geram snapshots; passivas raciais não poluem',async()=>{
 await setup();const s=await manage(await create(),'iniciar');
 await q('update personagens set experiencia=110 where id=$1',[pid]);const p=await row();assert.equal(p.nivel,1);
 const iid=await val('insert into itens_personagem(personagem_id,nome,descricao) values($1,$2,$3) returning id',[pid,'Chave de prata','Abre o portão norte']);
 await q('delete from itens_personagem where id=$1',[iid]);
 await q("insert into habilidades_personagem(personagem_id,nome,origem_habilidade) values($1,'Golpe comum','comum')",[pid]);
 await q("update personagens set nome='Nome posterior',raca='Vampiro' where id=$1",[pid]);
 const es=await events(s),level=es.find(e=>e.tipo==='nivel');assert.equal(level.detalhes.antes,0);assert.equal(level.detalhes.depois,1);assert.equal(level.detalhes.xp_depois,10);
 assert.equal(es.filter(e=>e.tipo==='habilidade').length,1);assert.equal(es.filter(e=>e.tipo==='item').length,2);
 assert.equal(es.find(e=>e.tipo==='item').personagem_nome,'Xj');assert.equal(es.find(e=>e.tipo==='item').detalhes.nome,'Chave de prata');
});
test('V120: confronto de grupo e duelo registram início e encerramento uma única vez',async()=>{
 await setup();const s=await manage(await create(),'iniciar');
 await q('insert into confrontos(personagem_a_id,personagem_b_id,id) values($1,$2,gen_random_uuid())',[pid,bid]);
 await q("update confrontos set ativo=false,resultado='Vitória de Xj'");
 await q("update confrontos set resultado='Vitória de Xj'");
 await q('update confrontos_grupo_v71 set ativo=false where id=$1',[cid]);
 const e=(await events(s)).filter(e=>e.tipo==='confronto');assert.equal(e.length,3);assert.equal(e[1].detalhes.resultado,'Vitória de Xj');
});
test('V120: eventos ficam restritos à campanha do personagem e não coletam Marvel',async()=>{
 await setup();const s=await manage(await create(),'iniciar'),t=await manage(await create('Testes'),'iniciar');
 await q('update personagens set experiencia=10 where id=$1',[pid]);
 await q("insert into personagens(id,usuario_id,rpg,campanha,nome,origem,raca,forca) values(gen_random_uuid(),$1,'marvel','Principal','Herói','Nerd','Fada',2)",[uid]);
 assert.deepEqual((await events(t)).map(e=>e.tipo),['inicio']);assert.deepEqual((await events(s)).map(e=>e.tipo),['inicio','xp']);
});
test('V120: jogadores/anônimos não podem criar/editar/iniciar/anotar ou falsificar eventos',async()=>{
 await setup();const s=await create();await q("select set_config('test.mestre','false',false)");
 for(const fn of [()=>create(),()=>manage(s,'iniciar'),()=>call('anotar_sessao_v120',s.id,'Spoof')])await assert.rejects(fn(),/Somente o Mestre/);
 await db.exec('set role authenticated');assert.equal((await q('select * from sessoes_abismo_v120')).length,0);assert.equal((await q('select * from eventos_sessao_v120')).length,0);
 await assert.rejects(q("insert into eventos_sessao_v120(sessao_id,tipo,descricao) values($1,'nivel','Falso')",[s.id]),/permission denied/);
 await assert.rejects(q("select registrar_evento_sessao_v120('Principal','item',null,null,'Falso','{}')"),/permission denied/);
 await db.exec('reset role');await master();await db.exec('set role authenticated');assert.equal((await q('select * from sessoes_abismo_v120')).length,1);await db.exec('reset role');
 await q("select set_config('test.uid','',false)");await assert.rejects(create(),/Somente o Mestre/);await q("select set_config('test.uid',$1,false)",[uid]);
});
test('V120: Marvel não recebe raça/origem e fica sem bônus do Abismo; dados básicos preservados',async()=>{
 await setup();const mid='10000000-0000-0000-0000-000000000099';
 await q("insert into personagens(id,usuario_id,rpg,campanha,nome,origem,raca,etapa_raca,forca,apt_magica) values($1,$2,'marvel','Principal','Herói','Nerd','Fada',3,2,3)",[mid,uid]);
 const p=await row(mid);assert.equal(p.origem,null);assert.equal(p.raca,null);assert.equal(p.estado_racial.constructor,Object);assert.equal(p.energia_max,15);assert.equal(p.nome,'Herói');
 assert.deepEqual(await val('select origem_vampiro_v106(p) from personagens p where id=$1',[mid]),{});
 assert.equal((await call('atributos_totais_v117','personagem',mid)).apt_magica,3);
 await q('update personagens set origem=$2,raca=$3 where id=$1',[mid,'Bodybuilder','Ghoul']);assert.equal((await row(mid)).origem,null);assert.equal((await row(mid)).raca,null);
 const abismo=await row(pid);assert.equal(abismo.origem,'Delinquente');assert.equal(abismo.raca,'Ghoul');
 await q('update personagens set forca=10 where id=$1',[mid]);await q("select set_config('test.mestre','false',false)");
 await q("update personagens set nome='Nome básico' where id=$1",[mid]);
 await assert.rejects(q('update personagens set forca=11 where id=$1',[mid]),/ultrapassa/);assert.equal((await row(mid)).forca,10);
});
test('V120: instalar novamente não altera backups, não cria eventos e mantém histórico',async()=>{
 await setup();const s=await manage(await create(),'iniciar');await q('update personagens set experiencia=10 where id=$1',[pid]);const es=await events(s);
 await db.exec(sql);assert.equal((await events(s)).length,es.length);assert.equal((await val('select status from sessoes_abismo_v120 where id=$1',[s.id])),'ativa');
});
