-- Complemento V119. Requer Fadas V118. Não altera custos, atributos ou dano.
begin;
do $$declare x record;src text;begin
 if to_regprocedure('public.obter_fada_v118(uuid)') is null then raise exception 'Instale Fadas V118 primeiro.';end if;
 for x in select * from (values
  ('obter_turno_v117','obter_turno_base_v119','text,uuid'),
  ('obter_fada_v118','obter_fada_base_v119','uuid'),
  ('selecionar_configuracao_fada_v118','selecionar_fada_base_v119','uuid,text,boolean,text,uuid'),
  ('atacar_fada_v118','atacar_fada_base_v119','uuid,boolean,text,uuid,text,uuid,text,integer'),
  ('interceptar_guardiao_v118','interceptar_guardiao_base_v119','uuid,text,uuid'),
  ('usar_fada_especial_v118','usar_fada_especial_base_v119','uuid,text,text,uuid')) t(origem,destino,args)
 loop
  if to_regprocedure('public.'||x.destino||'('||x.args||')') is null then
   execute 'alter function public.'||x.origem||'('||x.args||') rename to '||x.destino;
   src:=pg_get_functiondef(to_regprocedure('public.'||x.destino||'('||x.args||')'));
   execute replace(src,x.origem||'.',x.destino||'.');
  end if;
 end loop;
end $$;

create or replace function public.fluxo_fada_v119(pid uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare c jsonb;t jsonb;pedido boolean:=false;guardiao boolean;acao text:='';reacao text:='';begin
 perform public.autorizar_fada_v118(pid);t:=public.obter_turno_base_v119('personagem',pid);c:=t->'confronto';
 guardiao:=coalesce(public.guardiao_pendente_v118(pid),false);
 if c is not null then select exists(select 1 from public.kitsune_pedidos_v113 x where x.contexto->>'id'=c->>'id' and public.pedido_valido_kitsune_v113(x)) into pedido;end if;
 acao:=coalesce(t->>'motivo','');
 if acao='' and coalesce((t->>'paralisia_acao')::boolean,false) then acao:='Ação paralisada: use Pular turno.';
 elsif acao='' and guardiao then acao:='O Guardião age primeiro. Ataque com ele ou passe sua ação antes de agir com a Fada.';end if;
 if c is null then reacao:='Nenhum confronto ativo.';
 elsif c->>'modo'<>'facilitado' then reacao:='Reações automáticas exigem combate facilitado.';
 elsif coalesce((c->>'pausado')::boolean,false) then reacao:='Confronto pausado pelo Mestre.';
 elsif pedido then reacao:='Aguarde a resposta da Manifestação.';
 elsif coalesce((t->>'paralisia_reacao')::boolean,false) then reacao:='Sua reação está paralisada.';
 elsif not coalesce((c->>'defendendo')::boolean,false) then reacao:='Aguarde um golpe contra você para reagir.';end if;
 return jsonb_build_object('versao',119,'pedido_pendente',pedido,'guardiao_pendente',guardiao,
 'pode_agir',coalesce((t->>'pode_agir')::boolean,false) and not guardiao,
 'pode_guardiao',coalesce((t->>'pode_agir')::boolean,false) and guardiao,
 'pode_reagir',reacao='','motivo_acao',acao,'motivo_reacao',reacao);
end $$;
create or replace function public.obter_turno_v117(tipo_ator text,ator_id uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare t jsonb;a jsonb;f jsonb;begin
 t:=public.obter_turno_base_v119(tipo_ator,ator_id);
 if tipo_ator='personagem' then select to_jsonb(p) into a from public.personagens p where id=ator_id;
  if a->>'rpg'='abismo' and a->>'raca'='Fada' then
   f:=public.fluxo_fada_v119(ator_id);
   -- Pular continua permitido no subturno: só a ação da Fada fica bloqueada.
   t:=t||jsonb_build_object('pode_agir',(f->>'pode_agir')::boolean,'guardiao_pendente',(f->>'guardiao_pendente')::boolean,'motivo_acao',f->>'motivo_acao','versao_fada',119);
  end if;
 end if;return t;
end $$;
create or replace function public.obter_fada_v118(personagem_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare r jsonb;begin
 r:=public.obter_fada_base_v119(personagem_alvo);
 return r||jsonb_build_object('versao_combate',119,'fluxo',public.fluxo_fada_v119(personagem_alvo));
end $$;
-- Mantém o bloqueio de Manifestação também nos RPCs, não apenas nos botões.
create or replace function public.validar_operacao_fada_v119(pid uuid,token uuid)
returns void language plpgsql security definer set search_path=public as $$
declare c jsonb;begin
 perform public.autorizar_fada_v118(pid);c:=public.contexto_turno_v117('personagem',pid);perform public.travar_contexto_kitsune_v113(c);
 if token is null then raise exception 'Identifique a tentativa.';end if;
 if exists(select 1 from public.fada_operacoes_v118 where personagem_id=pid and tentativa=token) then return;end if;
 if exists(select 1 from public.kitsune_pedidos_v113 x where x.contexto->>'id'=c->>'id' and public.pedido_valido_kitsune_v113(x)) then raise exception 'Aguarde a resposta da Manifestação antes de continuar o confronto.';end if;
end $$;
create or replace function public.selecionar_configuracao_fada_v118(personagem_alvo uuid,chave text,encerrar boolean,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$begin
 perform public.validar_operacao_fada_v119(personagem_alvo,tentativa);
 return public.selecionar_fada_base_v119(personagem_alvo,chave,encerrar,marca,tentativa);
end $$;
create or replace function public.atacar_fada_v118(personagem_alvo uuid,com_guardiao boolean,alvo_tipo text,alvo_id uuid,marca text,tentativa uuid,configuracao text default null,quantidade integer default 1)
returns jsonb language plpgsql security definer set search_path=public as $$begin
 perform public.validar_operacao_fada_v119(personagem_alvo,tentativa);
 return public.atacar_fada_base_v119(personagem_alvo,com_guardiao,alvo_tipo,alvo_id,marca,tentativa,configuracao,quantidade);
end $$;
create or replace function public.interceptar_guardiao_v118(personagem_alvo uuid,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$begin
 perform public.validar_operacao_fada_v119(personagem_alvo,tentativa);
 return public.interceptar_guardiao_base_v119(personagem_alvo,marca,tentativa);
end $$;
create or replace function public.usar_fada_especial_v118(personagem_alvo uuid,chave text,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$begin
 perform public.validar_operacao_fada_v119(personagem_alvo,tentativa);
 return public.usar_fada_especial_base_v119(personagem_alvo,chave,marca,tentativa);
end $$;
do $$declare f record;begin
 for f in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and (p.proname like '%v119' or p.proname in('obter_turno_v117','obter_fada_v118','selecionar_configuracao_fada_v118','atacar_fada_v118','interceptar_guardiao_v118','usar_fada_especial_v118')) loop execute 'revoke all on function '||f.sig||' from public,anon,authenticated';end loop;
end $$;
grant execute on function public.obter_turno_v117(text,uuid),public.obter_fada_v118(uuid),public.selecionar_configuracao_fada_v118(uuid,text,boolean,text,uuid),public.atacar_fada_v118(uuid,boolean,text,uuid,text,uuid,text,integer),public.interceptar_guardiao_v118(uuid,text,uuid),public.usar_fada_especial_v118(uuid,text,text,uuid) to authenticated;
notify pgrst,'reload schema';
commit;
