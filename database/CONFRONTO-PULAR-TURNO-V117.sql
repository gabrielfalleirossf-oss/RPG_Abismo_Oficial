-- V117. Pular uma ação, sem rolagem: jogadores e NPCs, Abismo e Marvel,
-- grupo e duelo, modos original e facilitado. Requer V113 ou posterior.
begin;
do $$begin
 if to_regprocedure('public.obter_fluxo_kitsune_v113(uuid,text)') is null then raise exception 'Instale a V113 antes de Pular Turno V117.';end if;
end $$;
create table if not exists public.turno_operacoes_v117(
 ator_tipo text not null check(ator_tipo in('personagem','npc')),ator_id uuid not null,tentativa uuid not null,
 parametros jsonb not null,resultado jsonb not null,criado_em timestamptz not null default now(),
 primary key(ator_tipo,ator_id,tentativa));
create table if not exists public.paralisia_kitsune_v117(
 contexto_tipo text not null check(contexto_tipo in('grupo','duelo')),contexto_id uuid not null,
 ator_tipo text not null check(ator_tipo in('personagem','npc')),ator_id uuid not null,
 bloquear_reacao boolean not null default false,origem uuid not null,
 primary key(contexto_tipo,contexto_id,ator_tipo,ator_id));
alter table public.turno_operacoes_v117 enable row level security;
alter table public.paralisia_kitsune_v117 enable row level security;
revoke all on public.turno_operacoes_v117,public.paralisia_kitsune_v117 from public,anon,authenticated;
create or replace function public.limpar_paralisia_v117()
returns trigger language plpgsql security definer set search_path=public as $$
declare tipo text:=case when tg_table_name='confrontos_grupo_v71' then 'grupo' else 'duelo' end;
begin
 if tg_op='TRUNCATE' then delete from public.paralisia_kitsune_v117 where contexto_tipo=tipo;return null;end if;
 delete from public.paralisia_kitsune_v117 where contexto_tipo=tipo and contexto_id=old.id;return old;
end $$;
revoke all on function public.limpar_paralisia_v117() from public,anon,authenticated;
drop trigger if exists limpar_paralisia_v117 on public.confrontos_grupo_v71;
create trigger limpar_paralisia_v117 after delete on public.confrontos_grupo_v71 for each row execute function public.limpar_paralisia_v117();
drop trigger if exists limpar_paralisia_truncate_v117 on public.confrontos_grupo_v71;
create trigger limpar_paralisia_truncate_v117 after truncate on public.confrontos_grupo_v71 for each statement execute function public.limpar_paralisia_v117();
drop trigger if exists limpar_paralisia_v117 on public.confrontos;
create trigger limpar_paralisia_v117 after delete on public.confrontos for each row execute function public.limpar_paralisia_v117();
drop trigger if exists limpar_paralisia_truncate_v117 on public.confrontos;
create trigger limpar_paralisia_truncate_v117 after truncate on public.confrontos for each statement execute function public.limpar_paralisia_v117();

create or replace function public.contexto_turno_v117(tipo_ator text,ator uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare g public.confrontos_grupo_v71;c public.confrontos;a public.confronto_participantes_v71;lado text;
begin
 if tipo_ator not in('personagem','npc') or ator is null then return null;end if;
 select p.* into a from public.confronto_participantes_v71 p join public.confrontos_grupo_v71 x on x.id=p.confronto_id
 where x.ativo and p.tipo=tipo_ator and p.referencia_id=ator and not p.eliminado order by x.criado_em desc,x.id limit 1;
 if a.id is not null then
  select * into g from public.confrontos_grupo_v71 where id=a.confronto_id;
  return jsonb_build_object('tipo','grupo','id',g.id,'rpg',g.rpg,'campanha',g.campanha,'modo',g.modo,'fase',g.fase,
   'pausado',g.pausado,'participante',a.id,'equipe',a.equipe,'vez',g.fase='acao' and g.turno_participante_id=a.id,
   'marca',g.id||':'||g.turno_seq_v113,'defendendo',g.fase='defesa' and g.alvo_id=a.id,'evento',g.ultimo_evento);
 end if;
 select * into c from public.confrontos where ativo and
 ((tipo_ator='personagem' and ator in(personagem_a_id,personagem_b_id)) or (tipo_ator='npc' and npc_b_id=ator)) order by criado_em desc,id limit 1;
 if c.id is null then return null;end if;
 lado:=case when tipo_ator='personagem' and c.personagem_a_id=ator then 'a' else 'b' end;
 return jsonb_build_object('tipo','duelo','id',c.id,'rpg',c.rpg,'campanha',c.campanha,'modo',c.modo_combate,
  'fase',case when c.fase_v60='votacao' then 'votacao' else c.fase_turno end,'pausado',coalesce(c.pausado,false),
  'equipe',lado,'vez',c.fase_turno='ataque' and c.turno_lado=lado,'marca',c.id||':'||c.turno_seq_v113,
  'defendendo',c.fase_turno='defesa' and c.turno_lado<>lado,'evento',c.ultimo_evento);
end $$;
create or replace function public.autorizar_ator_turno_v117(tipo_ator text,ator uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare a jsonb;
begin
 if auth.uid() is null then raise exception 'Sem autorização.';end if;
 if tipo_ator='personagem' then select to_jsonb(p) into a from public.personagens p where p.id=ator;
 elsif tipo_ator='npc' then select to_jsonb(n) into a from public.npcs_monstros n where n.id=ator;end if;
 if a is null or (public.usuario_e_mestre((a->>'rpg')::public.rpg_nome) is not true and (tipo_ator<>'personagem' or a->>'usuario_id' is distinct from auth.uid()::text)) then raise exception 'Sem autorização.';end if;
 return a;
end $$;
create or replace function public.obter_turno_v117(tipo_ator text,ator_id uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare a jsonb;c jsonb;motivo text:='';par public.paralisia_kitsune_v117;forma text;pedido boolean:=false;
begin
 a:=public.autorizar_ator_turno_v117(tipo_ator,ator_id);c:=public.contexto_turno_v117(tipo_ator,ator_id);
 select * into par from public.paralisia_kitsune_v117 s where s.contexto_tipo=c->>'tipo' and s.contexto_id=(c->>'id')::uuid and s.ator_tipo=tipo_ator and s.ator_id=obter_turno_v117.ator_id;
 if tipo_ator='personagem' and a->>'raca'='Kitsune' then select s.forma into forma from public.kitsune_estado_v110 s where s.personagem_id=ator_id;end if;
 if c is not null then select exists(select 1 from public.kitsune_pedidos_v113 x where x.contexto->>'id'=c->>'id' and public.pedido_valido_kitsune_v113(x)) into pedido;end if;
 if c is null then motivo:='Nenhum confronto ativo.';
 elsif coalesce((c->>'pausado')::boolean,false) then motivo:='Confronto pausado pelo Mestre.';
 elsif c->>'fase' in('votacao','iniciativa') or c->>'modo' is null then motivo:='Conclua a votação e a iniciativa antes de passar o turno.';
 elsif pedido then motivo:='Aguarde a resposta da Manifestação.';
 elsif c->>'fase'='defesa' then motivo:='Resolva a defesa pendente antes de passar o turno.';
 elsif not coalesce((c->>'vez')::boolean,false) then motivo:='Aguarde seu turno.';
 end if;
 return jsonb_build_object('versao',117,'ator_tipo',tipo_ator,'ator_id',ator_id,'nome',a->>'nome','confronto',c,
  'marca',c->>'marca','pode_pular',motivo='','motivo',motivo,'pode_agir',motivo='' and par.ator_id is null and coalesce(forma,'corporal')='corporal',
  'paralisia_acao',par.ator_id is not null,'paralisia_reacao',coalesce(par.bloquear_reacao,false),'forma',forma,
  'pode_aceitar',coalesce((c->>'defendendo')::boolean,false) and (coalesce(par.bloquear_reacao,false) or forma in('raposa','espirito','jardim')) and not coalesce((c->>'pausado')::boolean,false) and not pedido);
end $$;
create or replace function public.aceitar_golpe_paralisado_v117(tipo_ator text,ator_id uuid,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c jsonb;r jsonb;ev jsonb;args jsonb;op public.turno_operacoes_v117;
begin
 perform public.autorizar_ator_turno_v117(tipo_ator,ator_id);c:=public.contexto_turno_v117(tipo_ator,ator_id);perform public.travar_contexto_kitsune_v113(c);
 if tentativa is null or marca is null then raise exception 'Identifique o turno e a tentativa.';end if;
 args:=jsonb_build_object('comando','aceitar','marca',marca);
 select * into op from public.turno_operacoes_v117 x where x.ator_tipo=tipo_ator and x.ator_id=aceitar_golpe_paralisado_v117.ator_id and x.tentativa=aceitar_golpe_paralisado_v117.tentativa;
 if found then if op.parametros is distinct from args then raise exception 'Tentativa já usada.';end if;return op.resultado||public.obter_turno_v117(tipo_ator,ator_id);end if;
 r:=public.obter_turno_v117(tipo_ator,ator_id);c:=r->'confronto';
 if not coalesce((r->>'pode_aceitar')::boolean,false) or marca is distinct from c->>'marca' then raise exception 'Não há golpe pendente sem reação disponível.';end if;
 if c->>'tipo'='grupo' then ev:=public.rolar_confronto_grupo_v71((c->>'id')::uuid,(c->>'participante')::uuid,'Sem defesa',null);
 else ev:=public.acao_confronto((c->>'id')::uuid,tipo_ator,ator_id,'Sem defesa');end if;
 r:=public.obter_turno_v117(tipo_ator,ator_id)||jsonb_build_object('evento',ev,'mensagem','Golpe resolvido sem rolagem de defesa.');
 insert into public.turno_operacoes_v117(ator_tipo,ator_id,tentativa,parametros,resultado) values(tipo_ator,ator_id,tentativa,args,r);return r;
end $$;
-- Interna: só chamada depois da autorização e com a linha do confronto travada.
create or replace function public.avancar_turno_v117(c jsonb,ev jsonb)
returns void language plpgsql security definer set search_path=public as $$
declare g public.confrontos_grupo_v71;d public.confrontos;prox uuid;lado text;bonus integer;retorno text;
begin
 if c->>'tipo'='grupo' then
  select * into g from public.confrontos_grupo_v71 where id=(c->>'id')::uuid for update;
  prox:=public.proximo_turno_v71(g.id,g.turno_participante_id);
  insert into public.historico_confronto_grupo_v71(confronto_id,participante_id,tipo,titulo,detalhes)
  values(g.id,g.turno_participante_id,ev->>'tipo',ev->>'mensagem',ev);
  update public.confrontos_grupo_v71 set turno_participante_id=prox,fase='acao',atacante_id=null,alvo_id=null,
   ataque_pericia=null,ataque_total=null,ultimo_evento=ev,versao=versao+1,atualizado_em=now() where id=g.id;
 else
  select * into d from public.confrontos where id=(c->>'id')::uuid for update;
  if d.bonus_restantes>1 then lado:=d.turno_lado;bonus:=d.bonus_restantes-1;retorno:=d.bonus_retorno_lado;
  elsif d.bonus_restantes=1 then lado:=coalesce(d.bonus_retorno_lado,case d.turno_lado when 'a' then 'b' else 'a' end);bonus:=0;
  else lado:=case d.turno_lado when 'a' then 'b' else 'a' end;bonus:=0;end if;
  update public.confrontos set turno_lado=lado,fase_turno='ataque',bonus_restantes=bonus,bonus_retorno_lado=retorno,
   ataque_pericia=null,ataque_resultado=null,ultimo_evento=ev,versao=versao+1 where id=d.id;
 end if;
end $$;
create or replace function public.pular_turno_v117(tipo_ator text,ator_id uuid,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare a jsonb;c jsonb;r jsonb;ev jsonb;args jsonb;op public.turno_operacoes_v117;
begin
 a:=public.autorizar_ator_turno_v117(tipo_ator,ator_id);
 if tentativa is null or marca is null then raise exception 'Identifique a tentativa e o turno.';end if;
 c:=public.contexto_turno_v117(tipo_ator,ator_id);perform public.travar_contexto_kitsune_v113(c);
 -- Replay continua autorizado, mas não passa outro turno nem muda os parâmetros.
 args:=jsonb_build_object('marca',marca);
 select * into op from public.turno_operacoes_v117 x where x.ator_tipo=tipo_ator and x.ator_id=pular_turno_v117.ator_id and x.tentativa=pular_turno_v117.tentativa;
 if found then
  if op.parametros is distinct from args then raise exception 'Tentativa já utilizada em outro turno.';end if;
  return op.resultado||public.obter_turno_v117(tipo_ator,ator_id);
 end if;
 r:=public.obter_turno_v117(tipo_ator,ator_id);c:=r->'confronto';
 if not (r->>'pode_pular')::boolean then raise exception '%',r->>'motivo';end if;
 if c->>'marca' is distinct from marca then raise exception 'O turno mudou. Confira antes de passar.';end if;
 ev:=jsonb_build_object('tipo','turno-pulado','evento_id',tentativa,'ator_nome',a->>'nome','ator_id',ator_id,
  'mensagem',(a->>'nome')||case when (r->>'paralisia_acao')::boolean then ' perdeu a ação por paralisia.' else ' pulou o turno.' end);
 delete from public.paralisia_kitsune_v117 s where s.contexto_tipo=c->>'tipo' and s.contexto_id=(c->>'id')::uuid and s.ator_tipo=tipo_ator and s.ator_id=pular_turno_v117.ator_id;
 perform public.avancar_turno_v117(c,ev);
 r:=public.obter_turno_v117(tipo_ator,ator_id)||jsonb_build_object('evento',ev,'mensagem',ev->>'mensagem');
 insert into public.turno_operacoes_v117(ator_tipo,ator_id,tentativa,parametros,resultado) values(tipo_ator,ator_id,tentativa,args,r);
 return r;
end $$;
create or replace function public.exigir_acao_v117(tipo_ator text,ator uuid)
returns void language plpgsql stable security definer set search_path=public as $$
declare c jsonb;s public.paralisia_kitsune_v117;
begin
 c:=public.contexto_turno_v117(tipo_ator,ator);
 select * into s from public.paralisia_kitsune_v117 x where x.contexto_tipo=c->>'tipo' and x.contexto_id=(c->>'id')::uuid and x.ator_tipo=tipo_ator and x.ator_id=ator;
 if s.ator_id is not null and ((c->>'vez')::boolean or (c->>'fase'='defesa' and s.bloquear_reacao)) then
  raise exception 'Paralisia: %',case when (c->>'vez')::boolean then 'ação bloqueada; use Pular turno.' else 'ação e reação bloqueadas até passar sua próxima ação.' end;
 end if;
end $$;
revoke all on function public.contexto_turno_v117(text,uuid),public.autorizar_ator_turno_v117(text,uuid),public.avancar_turno_v117(jsonb,jsonb),public.exigir_acao_v117(text,uuid) from public,anon,authenticated;
revoke all on function public.obter_turno_v117(text,uuid),public.pular_turno_v117(text,uuid,text,uuid),public.aceitar_golpe_paralisado_v117(text,uuid,text,uuid) from public,anon;
grant execute on function public.obter_turno_v117(text,uuid),public.pular_turno_v117(text,uuid,text,uuid),public.aceitar_golpe_paralisado_v117(text,uuid,text,uuid) to authenticated;
notify pgrst,'reload schema';
commit;
