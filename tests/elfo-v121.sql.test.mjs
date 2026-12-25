import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {db,q,val,call,root,pid,bid,cid,uid,outro,pa,pb,reset,start,row,group,master} from './fixture-combate-v117.mjs';
await db.exec(fs.readFileSync(new URL('database/INSTALAR-KITSUNE-E-TURNOS-V117.sql',root),'utf8'));
await db.exec(fs.readFileSync(new URL('database/INSTALAR-FADAS-FACILITADO-V119.sql',root),'utf8'));
const sql=fs.readFileSync(new URL('database/INSTALAR-ELFOS-V121.sql',root),'utf8');
try{await db.exec(sql);await db.exec(sql)}catch(e){console.error(e.message,e.where,e.position);throw Error(e.message+' / '+e.where)}
test.after(()=>db.close());
const token=()=>crypto.randomUUID();
async function elfo(stage=0){await reset({exposed:false});await master();await q("update personagens set raca='Elfo',etapa_raca=$2,origem=null,apt_magica=60,resistencia=100 where id=$1",[pid,stage]);await q('update personagens set energia_atual=energia_max,vida_atual=vida_max');await start();await q("select set_config('test.mestre','false',false)")}
const get=()=>call('obter_elfo_v121',pid);
async function use(key,op={},nonce=token()){const s=await get();return call('usar_elfo_v121',pid,key,op,s.confronto?.marca||null,nonce)}
async function target(id=bid){return{alvo_tipo:'personagem',alvo_id:id}}
test('catálogo substitui famílias evoluídas sem duplicar; não altera outras fichas',async()=>{
 for(const [stage,n]of [[0,14],[1,17],[2,17],[3,20]]){await elfo(stage);assert.equal(Number(await val('select count(*) from habilidades_personagem where personagem_id=$1',[pid])),n);const hs=await q('select chave_racial from habilidades_personagem where personagem_id=$1',[pid]);assert.equal(hs.filter(x=>x.chave_racial.startsWith('arco-')).length,1)}
 assert.equal((await row(bid)).raca,'Ghoul');
});
test('instrumento só aceita item do inventário do próprio Elfo e só pelo Mestre',async()=>{
 await elfo();const own=await val("insert into itens_personagem(personagem_id,nome) values($1,'Violino') returning id",[pid]);const other=await val("insert into itens_personagem(personagem_id,nome) values($1,'Flauta') returning id",[bid]);
 await assert.rejects(()=>call('configurar_elfo_v121',pid,'instrumento',{item:own}),/Somente o Mestre/);await master();
 await assert.rejects(()=>call('configurar_elfo_v121',pid,'instrumento',{item:other}),/inventário deste/);
 const s=await call('configurar_elfo_v121',pid,'instrumento',{item:own});assert.equal(s.instrumento.id,own);await q('delete from itens_personagem where id=$1',[own]);assert.equal((await get()).instrumento,null);
});
test('arco: custo uma vez, nonce, só Esquiva, dano e término da ação',async()=>{
 await elfo();const before=(await row()).energia_atual,nonce=token(),s=await get(),args=[pid,'arco-etereo',await target(),s.confronto.marca,nonce];await call('usar_elfo_v121',...args);assert.equal((await row()).energia_atual,before-15);await call('usar_elfo_v121',...args);assert.equal((await row()).energia_atual,before-15);
 await q("select set_config('test.uid',$1,false)",[outro]);const t=await call('obter_turno_v117','personagem',bid);assert.equal(t.elfo_flecha.alvo,true);assert.equal(t.pode_pular,false);
 const r=await call('responder_elfo_v121','personagem',bid,'receber',t.marca,token());assert.ok(r.evento.dano_aplicado>=1);assert.equal((await group()).turno_participante_id,pb);assert.equal(Number(await val('select count(*) from elfo_ataques_v121')),0);
});
test('arco legado resolve 1 garantida e 2 respostas separadas',async()=>{
 await elfo(2);await master();await q('update personagens set resistencia=100 where id=$1',[bid]);await q('update personagens set vida_atual=vida_max where id=$1',[bid]);await use('arco-legado',await target());assert.ok((await row(bid)).vida_atual<(await row(bid)).vida_max);
 const rolls=await val('select rolagens from elfo_ataques_v121');assert.equal(rolls[0].garantido,true);assert.deepEqual(rolls[0].dados,[]);assert.equal(rolls[1].dados.length,5);assert.equal(rolls[2].dados.length,5);
 await q("select set_config('test.uid',$1,false)",[outro]);let t=await call('obter_turno_v117','personagem',bid);assert.equal(t.elfo_flecha.numero,2);
 await call('responder_elfo_v121','personagem',bid,'receber',t.marca,token());t=await call('obter_turno_v117','personagem',bid);assert.equal(t.elfo_flecha.numero,3);
 await call('responder_elfo_v121','personagem',bid,'receber',t.marca,token());assert.equal(Number(await val('select count(*) from elfo_ataques_v121')),0);
});
test('Correntes: bloqueiam ação/reação; romper acumula Força e consome ação',async()=>{
 await elfo(1);await use('correntes-convergencia',await target());await q("select set_config('test.uid',$1,false)",[outro]);let t=await call('obter_turno_v117','personagem',bid);assert.equal(t.paralisia_acao,true);assert.equal(t.pode_pular,true);
 await assert.rejects(()=>call('rolar_confronto_grupo_v71',cid,pb,'HtH',pa),/Correntes/);
 await q("update elfo_efeitos_v121 set dados=dados||'{\"resistencia\":1}'::jsonb where tipo='correntes'");const r=await call('responder_elfo_v121','personagem',bid,'romper',t.marca,token());assert.equal(r.evento.rompeu,true);assert.equal((await group()).turno_participante_id,pa);
});
test('drenagem instrumentada dispensa contato/teste e preserva turnos normais; refresh não repete',async()=>{
 await elfo(1);await master();const own=await val("insert into itens_personagem(personagem_id,nome) values($1,'Harpa') returning id",[pid]);await call('configurar_elfo_v121',pid,'instrumento',{item:own});await q('update personagens set energia_atual=10 where id=$1',[pid]);await q('update personagens set apt_magica=30 where id=$1',[bid]);await q('update personagens set energia_atual=100 where id=$1',[bid]);
 const r=await use('transferencia-mana',await target());assert.equal(r.evento.teste,undefined);assert.equal((await group()).turno_participante_id,pb);const n=(await row(bid)).energia_atual;assert.ok(n<100&&n>=96);await get();await get();assert.equal((await row(bid)).energia_atual,n);
 await q("select set_config('test.uid',$1,false)",[outro]);const t=await call('obter_turno_v117','personagem',bid);await call('pular_turno_v117','personagem',bid,t.marca,token());assert.equal((await group()).turno_participante_id,pa);assert.equal((await get()).turno.pode_agir,true);assert.ok((await row(bid)).energia_atual<n);
});
test('aura não afeta o próprio Elfo; privados não são RPC públicos',async()=>{
 await elfo(3);assert.equal(await val("select reducao_harmonia_v121('personagem',$1)",[pid]),0);
 assert.equal(await val("select has_function_privilege('authenticated','public.mover_mana_elfo_v121(text,uuid,text,uuid,integer,boolean)','execute')"),false);
 assert.equal(await val("select has_table_privilege('authenticated','public.elfo_estado_v121','update')"),false);
});
test('cântico: zero custo inicial, dois turnos, consequências e recarga por sessão',async()=>{
 await elfo(3);await q('update personagens set energia_atual=10 where id=$1',[pid]);await master();await q('update personagens set apt_magica=30 where id=$1',[bid]);await q('update personagens set energia_atual=3,sanidade_atual=80 where id=$1',[bid]);
 const s=await use('dissonancia-soberana');assert.equal(s.evento.custo_energia,0);assert.equal((await row(bid)).energia_atual,0);assert.equal((await row(bid)).sanidade_atual,73);assert.equal((await row()).energia_atual,20);assert.equal((await group()).turno_participante_id,pa);
 await assert.rejects(()=>use('harmonia-sacrificial'),/recarga|Cântico/);
});
test('terceiros e anônimos não podem ler, configurar ou usar o Elfo',async()=>{
 await elfo(3);await q("select set_config('test.uid',$1,false)",[outro]);await assert.rejects(get,/autorização/);await assert.rejects(()=>call('resistencia_mental_elfo_v121',pid,token()),/autorização/);await q("select set_config('test.uid','',false)");await assert.rejects(get,/autorização/);
});
test('marca antiga e nonce reutilizado com outra habilidade não cobram novamente',async()=>{
 await elfo(1);const m=(await get()).confronto.marca,n=token(),alvo=await target();await assert.rejects(()=>call('usar_elfo_v121',pid,'arco-etereo',{},'antiga',n),/turno mudou/);const before=(await row()).energia_atual;await call('usar_elfo_v121',pid,'arco-etereo',alvo,m,n);await assert.rejects(()=>call('usar_elfo_v121',pid,'correntes-convergencia',alvo,m,n),/outros parâmetros/);assert.equal((await row()).energia_atual,before-15);
});
test('Mente Centenária: dois d8 só no teste mental; Melodia exige instrumento',async()=>{
 await elfo(1);const n=token(),r=await call('resistencia_mental_elfo_v121',pid,n);assert.equal(r.evento.teste.dados_mentais.length,2);assert.ok(r.evento.teste.bonus_mental>=2&&r.evento.teste.bonus_mental<=16);assert.deepEqual((await call('resistencia_mental_elfo_v121',pid,n)).evento,r.evento);await assert.rejects(()=>use('melodia-identidade'),/inventário|Instrumento/);
 const plain=await val("select teste_elfo_v121('personagem',$1,'apt_magica','Vontade',false)",[pid]);assert.deepEqual(plain.dados_mentais,[]);
});
test('aura de aliados reduz custo real, não soma duas auras e não cura',async()=>{
 await elfo(2);await master();await q("update confronto_participantes_v71 set equipe='aliados' where id=$1",[pb]);assert.equal(await val("select reducao_harmonia_v121('personagem',$1)",[bid]),2);assert.equal(await val("select custo_energia_elfo_v121('personagem',$1,15,true)",[bid]),13);const hp=(await row()).vida_atual;await call('sincronizar_habilidades_raciais',pid);assert.equal((await row()).vida_atual,hp);await call('configurar_elfo_v121',pid,'controle',{ativo:false});assert.equal(await val("select reducao_harmonia_v121('personagem',$1)",[bid]),0);
});
test('Dissonância Ancestral aumenta custo mágico por três rodadas e respeita alvos',async()=>{
 await elfo(2);await use('dissonancia-ancestral',{alvos:['personagem:'+bid]});assert.equal(await val("select custo_energia_elfo_v121('personagem',$1,10,true)",[bid]),15);assert.equal(await val("select custo_energia_elfo_v121('personagem',$1,10,false)",[bid]),10);assert.equal(await val("select custo_energia_elfo_v121('personagem',$1,10,true)",[pid]),10);
});
test('Cântico permite duas magias extras sem rodada nova nem outro pulso de mana',async()=>{
 await elfo(3);await master();await q('update personagens set apt_magica=30,energia_atual=100 where id=$1',[bid]);await use('dissonancia-soberana');const before=(await row(bid)).energia_atual,mark=(await get()).confronto.marca,round=(await group()).rodada_racial_v101;
 const h=await val("insert into habilidades_personagem(personagem_id,nome,categoria_magica,tipo_uso,custo_magico,duracao) values($1,'Faísca','magia','acao',1,'Instantânea') returning id",[pid]);
 for(let i=0;i<2;i++){await call('usar_comum_elfo_v121',h,mark,token());assert.equal((await group()).turno_participante_id,pa);assert.equal((await get()).confronto.marca,mark);assert.equal((await row(bid)).energia_atual,before);assert.equal((await group()).rodada_racial_v101,round)}
 await call('usar_comum_elfo_v121',h,mark,token());assert.equal((await group()).turno_participante_id,pb);
});
test('recarga compartilhada só volta na quarta sessão, sem limpar por novo confronto',async()=>{
 await elfo(3);await use('dissonancia-soberana');await q('delete from elfo_efeitos_v121');await master();await q('update personagens set sessao_racial=2 where id=$1',[pid]);assert.match((await get()).motivos['harmonia-sacrificial'],/sessão 4/);await q('update personagens set sessao_racial=3 where id=$1',[pid]);assert.equal((await get()).motivos['harmonia-sacrificial'],'');
});
test('duelo: flecha aceita só Esquiva/recebimento e encerra a ação corretamente',async()=>{
 await elfo();await master();await q('update personagens set resistencia=100 where id=$1',[bid]);await q('update personagens set vida_atual=vida_max where id=$1',[bid]);await q('update confrontos_grupo_v71 set ativo=false');await q("insert into confrontos(id,personagem_a_id,personagem_b_id,modo_combate,fase_v60,fase_turno,turno_lado) values($1,$2,$3,'facilitado','combate','ataque','a')",[cid,pid,bid]);await use('arco-etereo',await target());await q("select set_config('test.uid',$1,false),set_config('test.mestre','false',false)",[outro]);const t=await call('obter_turno_v117','personagem',bid);await assert.rejects(()=>call('acao_confronto',cid,'personagem',bid,'Bloqueio'),/flechas/);await call('responder_elfo_v121','personagem',bid,'receber',t.marca,token());assert.equal(await val('select turno_lado from confrontos where id=$1',[cid]),'b');
});
test('NPC pode responder à flecha pelo Mestre; jogador não controla NPC',async()=>{
 await elfo();await master();const nid=token(),pn=token();await q("insert into npcs_monstros(id,rpg,campanha,nome,vida_max,vida_atual) values($1,'abismo','Principal','Golem',500,500)",[nid]);await q("insert into confronto_participantes_v71(id,confronto_id,tipo,referencia_id,equipe,ordem,iniciativa) values($1,$2,'npc',$3,'inimigos',3,5)",[pn,cid,nid]);await use('arco-etereo',{alvo_tipo:'npc',alvo_id:nid});const t=await call('obter_turno_v117','npc',nid);await q("select set_config('test.mestre','false',false)");await assert.rejects(()=>call('responder_elfo_v121','npc',nid,'receber',t.marca,token()),/autorização/);await master();const r=await call('responder_elfo_v121','npc',nid,'esquiva',t.marca,token());assert.equal(r.evento.defesa.dados.length,1);
});
test('ataque racial nativo sob Harmonia Sacrificial conserva turno/rodada sem pulsar duas vezes',async()=>{
 await elfo(3);await master();await q("update personagens set raca='Kitsune',etapa_raca=0,apt_magica=5 where id=$1",[bid]);await q('update personagens set energia_atual=energia_max where id=$1',[bid]);await use('harmonia-sacrificial');let t=await call('obter_turno_v117','personagem',pid);await call('pular_turno_v117','personagem',pid,t.marca,token());await q("select set_config('test.uid',$1,false),set_config('test.mestre','false',false)",[outro]);
 const h=await val("select id from habilidades_personagem where personagem_id=$1 and chave_racial='raposas-flamejantes'",[bid]);t=await call('obter_turno_v117','personagem',bid);const mark=t.marca,round=(await group()).rodada_racial_v101;
 await call('atacar_kitsune_v117',h,'personagem',pid,token(),mark);await q("select set_config('test.uid',$1,false)",[uid]);await call('rolar_confronto_grupo_v71',cid,pa,'Sem defesa',null);
 assert.equal((await group()).turno_participante_id,pb);assert.equal((await group()).turno_seq_v113,Number(mark.split(':').at(-1)));assert.equal((await group()).rodada_racial_v101,round);
});
test('Harmonia reduz custo da Kagune, não a perda por sangue e nunca impede o zeramento da quarta forma',async()=>{
 await elfo(2);await master();await q("update confronto_participantes_v71 set equipe='aliados' where id=$1",[pb]);await q("update personagens set raca='Ghoul',etapa_raca=1,sanidade_atual=80,estado_racial='{"+'"kagune_ativa":true'+"}'::jsonb,presenciando_sangue_v103=true where id=$1",[bid]);
 let r=await val('select perdas_ghoul_v103(p) from personagens p where id=$1',[bid]);assert.equal(r.perda_kagune,3);assert.equal(r.perda_sangue,5);assert.equal(r.sanidade_perdida,8);
 await q('update personagens set etapa_raca=3 where id=$1',[bid]);await q("update personagens set estado_racial='{"+'"kagune_ativa":true'+"}'::jsonb where id=$1",[bid]);r=await val('select perdas_ghoul_v103(p) from personagens p where id=$1',[bid]);assert.equal(r.sanidade_atual,0);
});
test('Sem instrumento: drenagem exige contato, rola Vontade e não oferece resistência ao alvo',async()=>{
 await elfo(1);await assert.rejects(()=>use('transferencia-mana',{alvo_tipo:'personagem',alvo_id:bid}),/contato inicial/);
 await master();await q('update personagens set apt_magica=30,energia_atual=100 where id=$1',[bid]);const r=await use('transferencia-mana',{alvo_tipo:'personagem',alvo_id:bid,contato:true});assert.equal(r.evento.teste.pericia,'Vontade');assert.deepEqual(r.evento.teste.dados_mentais,[]);assert.equal((await group()).turno_participante_id,pb);const count=Number(await val("select count(*) from elfo_efeitos_v121 where tipo='elo'"));assert.equal(count,r.evento.teste.total>15?1:0);
});
test('Sinfonia exige instrumento, drena só mana disponível e não cobra Sanidade/Vida',async()=>{
 await elfo(3);await assert.rejects(()=>use('sinfonia-mundo'),/Instrumento/);await master();const item=await val("insert into itens_personagem(personagem_id,nome) values($1,'Violino') returning id",[pid]);await call('configurar_elfo_v121',pid,'instrumento',{item});await q('update personagens set apt_magica=30 where id=$1',[bid]);await q('update personagens set energia_atual=3,sanidade_atual=80 where id=$1',[bid]);const hp=(await row(bid)).vida_atual;await use('sinfonia-mundo');assert.equal((await row(bid)).energia_atual,0);assert.equal((await row(bid)).sanidade_atual,80);assert.equal((await row(bid)).vida_atual,hp);await q('delete from itens_personagem where id=$1',[item]);assert.deepEqual(await val("select dominio_elfo_v121('personagem',$1)",[pid]),{});
});
test('Harmonia Sacrificial entrega mana inclusive ao inimigo e cobra a consequência do próprio Elfo',async()=>{
 await elfo(3);await master();await q('update personagens set apt_magica=30 where id=$1',[bid]);await q('update personagens set energia_atual=0 where id=$1',[bid]);await q('update personagens set energia_atual=3,sanidade_atual=80 where id=$1',[pid]);await use('harmonia-sacrificial');assert.equal((await row()).energia_atual,0);assert.equal((await row()).sanidade_atual,73);assert.equal((await row(bid)).energia_atual,10);assert.equal((await get()).turno.elfo_dominio.silencio,true);
});
test('reaplicar a instalação mantém vínculo, cooldown e recursos; Marvel continua sem catálogo élfico',async()=>{
 await elfo(3);await master();const item=await val("insert into itens_personagem(personagem_id,nome) values($1,'Violino') returning id",[pid]);await call('configurar_elfo_v121',pid,'instrumento',{item});await use('dissonancia-soberana');const before=await row();await db.exec(sql);assert.equal((await get()).instrumento.id,item);assert.equal((await row()).energia_atual,before.energia_atual);assert.match((await get()).motivos['harmonia-sacrificial'],/recarga/);
 await q("update personagens set rpg='marvel' where id=$1",[pid]);assert.equal(Number(await val("select count(*) from habilidades_personagem where personagem_id=$1 and raca_origem='Elfo'",[pid])),0);await assert.rejects(get,/Elfo do Abismo/);
});
test('Correntes não podem ser contornadas pela seleção de configuração da Fada',async()=>{
 await elfo(1);await master();await q("update personagens set raca='Fada',etapa_raca=0,apt_magica=30 where id=$1",[bid]);await q('update personagens set energia_atual=energia_max where id=$1',[bid]);await use('correntes-convergencia',await target());await q("select set_config('test.uid',$1,false),set_config('test.mestre','false',false)",[outro]);const t=await call('obter_turno_v117','personagem',bid);await assert.rejects(()=>call('selecionar_configuracao_fada_v118',bid,'chastiefol',false,t.marca,token()),/Correntes/);
});
