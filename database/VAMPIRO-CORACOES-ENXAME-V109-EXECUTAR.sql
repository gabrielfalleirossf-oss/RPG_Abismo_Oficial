-- ABISMO V109. Requer Vampiro V107; preserva inventário, reservas e as formas já ativas.
begin;
do $$ begin
 if to_regprocedure('public.usar_vampiro_base_v106(uuid,integer,boolean,uuid)') is null or to_regclass('public.vampiro_coracoes_v107') is null then raise exception 'Instale Vampiro V107 antes da V109.';end if;
end $$;
update public.vampiro_catalogo_v106 set definicao=definicao||jsonb_build_object('duracao','Ação: até encerrar · Reação: instantânea','descricao','Evolução do Corpo de Névoa: substitui essa habilidade. Custa 20 de Sangue. Como ação, transforme-se em morcegos, voe e reapareça onde o enxame estiver, mantendo a forma até encerrá-la. Como reação, evita um golpe físico automaticamente e se desativa imediatamente após a esquiva. Não evita golpes mágicos. A imunidade ao Sol vale somente enquanto a forma estiver ativa.') where chave='enxame-noturno';
update public.habilidades_personagem set descricao='Evolução do Corpo de Névoa: substitui essa habilidade. Custa 20 de Sangue. Como ação, transforme-se em morcegos, voe e reapareça onde o enxame estiver, mantendo a forma até encerrá-la. Como reação, evita um golpe físico automaticamente e se desativa imediatamente após a esquiva. Não evita golpes mágicos. A imunidade ao Sol vale somente enquanto a forma estiver ativa.',duracao='Ação: até encerrar · Reação: instantânea' where origem_habilidade='racial' and raca_origem='Vampiro' and chave_racial='enxame-noturno';

create or replace function public.obter_vampiro_v106(personagem_alvo uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare r jsonb;ctx jsonb;g public.confrontos_grupo_v71;c public.confrontos;a uuid;acao boolean:=false;reacao boolean:=false;magico boolean:=false;
begin
 r:=public.obter_vampiro_base_v106(personagem_alvo);if not coalesce((r->>'aplica')::boolean,false) then return r;end if;
 ctx:=r->'confronto';
 if ctx->>'tipo'='grupo' then
  select * into g from public.confrontos_grupo_v71 where id=(ctx->>'id')::uuid;
  select id into a from public.confronto_participantes_v71 where confronto_id=g.id and tipo='personagem' and referencia_id=personagem_alvo and not eliminado;
  acao:=g.ativo and not g.pausado and g.fase='acao' and a=g.turno_participante_id;
  reacao:=g.ativo and not g.pausado and g.fase='defesa' and a=g.alvo_id;magico:=g.ataque_magico_v107;
 elsif ctx->>'tipo'='duelo' then
  select * into c from public.confrontos where id=(ctx->>'id')::uuid;
  acao:=c.ativo and not coalesce(c.pausado,false) and c.fase_turno='ataque' and personagem_alvo=(case c.turno_lado when 'a' then c.personagem_a_id else c.personagem_b_id end);
  reacao:=c.ativo and not coalesce(c.pausado,false) and c.fase_turno='defesa' and personagem_alvo=(case c.turno_lado when 'a' then c.personagem_b_id else c.personagem_a_id end);magico:=c.ataque_magico_v107;
 end if;
 return r||jsonb_build_object('regras',107,'enxame_reacao_instantanea_v109',true,'pode_atacar',coalesce(acao,false),'pode_reagir',coalesce(reacao,false),'ataque_magico',magico,
 'golpe_confirmado',exists(select 1 from public.vampiro_golpes_v107 where personagem_id=personagem_alvo and tipo=ctx->>'tipo' and confronto_id=(ctx->>'id')::uuid));
end $$;
revoke all on function public.obter_vampiro_v106(uuid) from public,anon;
grant execute on function public.obter_vampiro_v106(uuid) to authenticated;


create or replace function public.usar_vampiro_v106(habilidade_alvo uuid,quantidade integer default 0,encerrar boolean default false,tentativa uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare h public.habilidades_personagem;p public.personagens;ctx jsonb;g public.confrontos_grupo_v71;c public.confrontos;a public.confronto_participantes_v71;r jsonb;ev jsonb;reacao boolean:=false;lado text;prox text;bonus integer;retorno text;token uuid:=coalesce(tentativa,gen_random_uuid());
begin
 encerrar:=coalesce(encerrar,false);
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 select * into p from public.personagens where id=h.personagem_id;
 if p.id is null or p.raca is distinct from 'Vampiro' or p.rpg is distinct from 'abismo' or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.';end if;
 if h.chave_racial='armazenamento-sanguineo' then return public.cristalizar_sangue_v107(p.id,quantidade,token);end if;
 if h.chave_racial='mordida' then return public.morder_vampiro_v107(h.id,null,token);end if;
 ctx:=public.contexto_salto_ghoul_v104(p.id);
 if ctx->>'tipo'='grupo' then select * into g from public.confrontos_grupo_v71 where id=(ctx->>'id')::uuid for update;
 elsif ctx->>'tipo'='duelo' then select * into c from public.confrontos where id=(ctx->>'id')::uuid for update;end if;
 select * into p from public.personagens where id=p.id for update;
 select resultado into r from public.vampiro_tentativas_v106 where personagem_id=p.id and vampiro_tentativas_v106.tentativa=token;
 if found then return r||public.obter_vampiro_v106(p.id);end if;
 if not encerrar and h.chave_racial in('soberania-carmesim','soberania-carmesim-aprimorada') and not exists(select 1 from public.vampiro_golpes_v107 where personagem_id=p.id and tipo=ctx->>'tipo' and confronto_id=(ctx->>'id')::uuid) then raise exception 'Acerte um golpe com HtH, Pontaria, Esgrima ou Combate com haste neste confronto primeiro.';end if;
 if not encerrar and h.chave_racial in('corpo-nevoa','enxame-noturno') and ctx->>'modo'='facilitado' then
  r:=public.obter_vampiro_v106(p.id);reacao:=coalesce((r->>'pode_reagir')::boolean,false);
  if not reacao and not coalesce((r->>'pode_atacar')::boolean,false) then raise exception 'Aguarde seu turno ou um ataque contra você.';end if;
  if reacao and coalesce((r->>'ataque_magico')::boolean,false) then raise exception 'Esta transformação não evita golpes mágicos.';end if;
 end if;
 r:=public.usar_vampiro_base_v106(h.id,quantidade,encerrar,token);
 if reacao then
  -- A reação só esquiva: encerra antes da resolução avançar o turno e aplicar efeitos.
  if h.chave_racial='enxame-noturno' then
   update public.vampiro_estado_v106 set enxame=false where personagem_id=p.id;
   perform public.espelhar_vampiro_v106(p.id);
  end if;
  if g.id is not null then
   select * into a from public.confronto_participantes_v71 where confronto_id=g.id and tipo='personagem' and referencia_id=p.id;
   ev:=public.resolver_golpe_grupo_v101(g,a,h.nome,null,'{}',true,null);
  else
   lado:=case when c.personagem_a_id=p.id then 'a' else 'b' end;
   if c.bonus_restantes>1 then prox:=c.turno_lado;bonus:=c.bonus_restantes-1;retorno:=c.bonus_retorno_lado;
   elsif c.bonus_restantes=1 then prox:=c.bonus_retorno_lado;bonus:=0;else prox:=lado;bonus:=0;end if;
   ev:=jsonb_build_object('tipo','resolucao','defensor_nome',p.nome,'defesa_pericia',h.nome,'esquiva_automatica',true,'acertou',false,'dano',0,'dano_vida',0,'dano_defesa',0,'ataque_total',c.ataque_resultado);
   update public.confrontos set fase_turno='ataque',turno_lado=prox,bonus_restantes=bonus,bonus_retorno_lado=retorno,ataque_pericia=null,ataque_resultado=null,ultimo_evento=ev,versao=versao+1 where id=c.id;
  end if;
 end if;
 r:=r||public.obter_vampiro_v106(p.id)||jsonb_build_object('combate_evento',ev);
 if reacao and h.chave_racial='enxame-noturno' then r:=r||jsonb_build_object('reacao_instantanea',true,'mensagem','Enxame Noturno: esquiva garantida. A forma se encerrou imediatamente.');end if;
 update public.vampiro_tentativas_v106 set resultado=r where personagem_id=p.id and vampiro_tentativas_v106.tentativa=token;return r;
end $$;
revoke all on function public.usar_vampiro_v106(uuid,integer,boolean,uuid) from public,anon;
grant execute on function public.usar_vampiro_v106(uuid,integer,boolean,uuid) to authenticated;
notify pgrst,'reload schema';
commit;

