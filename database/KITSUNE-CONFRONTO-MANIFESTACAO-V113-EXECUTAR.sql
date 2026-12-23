-- V113. Requer Kitsune V112. Não publica nem reinicia confrontos/fichas.
begin;
do $$ begin
 if to_regclass('public.kitsune_estado_v110') is null or not exists(select 1 from public.kitsune_catalogo_v110 where chave='hiraishin' and definicao->>'max'='1') then raise exception 'Instale Kitsune V112 antes desta atualização.';end if;
end $$;
alter table public.confrontos_grupo_v71 add column if not exists turno_seq_v113 bigint not null default 0;
alter table public.confrontos add column if not exists turno_seq_v113 bigint not null default 0;
create table if not exists public.kitsune_operacoes_v113(
 personagem_id uuid not null references public.kitsune_estado_v110(personagem_id) on delete cascade,
 tentativa uuid not null,comando text not null,parametros jsonb not null,resultado jsonb not null,
 primary key(personagem_id,tentativa));
create table if not exists public.kitsune_pedidos_v113(
 id uuid primary key default gen_random_uuid(),personagem_id uuid not null references public.kitsune_estado_v110(personagem_id) on delete cascade,
 alvo_tipo text not null check(alvo_tipo in('personagem','npc')),alvo_id uuid not null,
 contexto jsonb not null,aliado boolean not null,ataque jsonb,
 estado text not null default 'pendente' check(estado in('pendente','concluido','cancelado')),
 resultado jsonb,criado_em timestamptz not null default now());
create unique index if not exists kitsune_pedido_aberto_v113 on public.kitsune_pedidos_v113(personagem_id) where estado='pendente';
alter table public.kitsune_operacoes_v113 enable row level security;
alter table public.kitsune_pedidos_v113 enable row level security;
revoke all on public.kitsune_operacoes_v113,public.kitsune_pedidos_v113 from public,anon,authenticated;

-- Espírito Menor continua participando para poder remanifestar no próprio turno.
create or replace function public.manter_espirito_kitsune_v113()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.eliminado and not old.eliminado and new.tipo='personagem' and exists(
  select 1 from public.personagens p join public.kitsune_estado_v110 s on s.personagem_id=p.id
  where p.id=new.referencia_id and p.rpg::text='abismo' and p.raca='Kitsune' and p.vida_atual<=0 and p.sanidade_atual>0 and s.forma='espirito'
 ) then new.eliminado:=false;end if;return new;
end $$;
revoke all on function public.manter_espirito_kitsune_v113() from public,anon,authenticated;
drop trigger if exists manter_espirito_kitsune_v113 on public.confronto_participantes_v71;
create trigger manter_espirito_kitsune_v113 before update of eliminado on public.confronto_participantes_v71 for each row execute function public.manter_espirito_kitsune_v113();
do $$ declare src text;novo text;begin
 src:=pg_get_functiondef('public.finalizar_confronto_personagem_derrotado()'::regprocedure);
 if position('ESPIRITO_KITSUNE_V113' in src)=0 then
  novo:=regexp_replace(src,'\mbegin\M','begin -- ESPIRITO_KITSUNE_V113'||chr(10)||
   ' if new.rpg::text=''abismo'' and new.raca=''Kitsune'' and new.vida_atual<=0 and new.sanidade_atual>0 and exists(select 1 from public.kitsune_estado_v110 where personagem_id=new.id and forma=''espirito'') then return new;end if;','i');
  if novo=src then raise exception 'Gatilho de derrota incompatível: a instalação foi cancelada sem remover proteções.';end if;execute novo;
 end if;
end $$;

create or replace function public.sequencia_turno_kitsune_v113()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 if tg_table_name='confrontos_grupo_v71' then
  if new.ativo and new.fase='acao' and (old.fase is distinct from 'acao' or new.turno_participante_id is distinct from old.turno_participante_id) then new.turno_seq_v113:=old.turno_seq_v113+1;end if;
 else
  if new.ativo and new.fase_turno='ataque' and (old.fase_turno is distinct from 'ataque' or new.turno_lado is distinct from old.turno_lado or new.bonus_restantes is distinct from old.bonus_restantes) then new.turno_seq_v113:=old.turno_seq_v113+1;end if;
 end if;return new;
end $$;
revoke all on function public.sequencia_turno_kitsune_v113() from public,anon,authenticated;
drop trigger if exists zz_sequencia_kitsune_v113 on public.confrontos_grupo_v71;
create trigger zz_sequencia_kitsune_v113 before update on public.confrontos_grupo_v71 for each row execute function public.sequencia_turno_kitsune_v113();
drop trigger if exists zz_sequencia_kitsune_v113 on public.confrontos;
create trigger zz_sequencia_kitsune_v113 before update on public.confrontos for each row execute function public.sequencia_turno_kitsune_v113();

create or replace function public.ator_kitsune_v113(tipo_ator text,ator_id uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v jsonb;
begin
 if tipo_ator='personagem' then select to_jsonb(p) into v from public.personagens p where id=ator_id;
 elsif tipo_ator='npc' then select to_jsonb(n) into v from public.npcs_monstros n where id=ator_id;end if;
 return v;
end $$;
create or replace function public.contexto_kitsune_v113(tipo_ator text,ator_id uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare g public.confrontos_grupo_v71;c public.confrontos;a public.confronto_participantes_v71;v_lado text;v_vez boolean;
begin
 select p.* into a from public.confronto_participantes_v71 p join public.confrontos_grupo_v71 x on x.id=p.confronto_id
 where x.ativo and x.rpg='abismo' and p.tipo=tipo_ator and p.referencia_id=ator_id and not p.eliminado order by x.criado_em desc,x.id limit 1;
 if a.id is not null then
  select * into g from public.confrontos_grupo_v71 where id=a.confronto_id;
  return jsonb_build_object('tipo','grupo','id',g.id,'fase',g.fase,'pausado',g.pausado,'modo',g.modo,'equipe',a.equipe,'participante',a.id,
   'vez',not g.pausado and g.fase='acao' and g.turno_participante_id=a.id,'marca',g.id||':'||g.turno_seq_v113);
 end if;
 select * into c from public.confrontos where ativo and rpg='abismo' and
 ((tipo_ator='personagem' and ator_id in(personagem_a_id,personagem_b_id)) or (tipo_ator='npc' and npc_b_id=ator_id)) order by criado_em desc,id limit 1;
 if c.id is null then return null;end if;
 v_lado:=case when tipo_ator='personagem' and c.personagem_a_id=ator_id then 'a' else 'b' end;
 v_vez:=not coalesce(c.pausado,false) and c.fase_v60 is distinct from 'votacao' and c.fase_turno='ataque' and c.turno_lado=v_lado;
 return jsonb_build_object('tipo','duelo','id',c.id,'fase',c.fase_turno,'pausado',c.pausado,'modo',c.modo_combate,'equipe',v_lado,'vez',v_vez,'marca',c.id||':'||c.turno_seq_v113);
end $$;
create or replace function public.travar_contexto_kitsune_v113(v_ctx jsonb)
returns void language plpgsql security definer set search_path=public as $$
begin
 if v_ctx->>'tipo'='grupo' then perform 1 from public.confrontos_grupo_v71 where id=(v_ctx->>'id')::uuid for update;
 elsif v_ctx->>'tipo'='duelo' then perform 1 from public.confrontos where id=(v_ctx->>'id')::uuid for update;end if;
end $$;
create or replace function public.pedido_valido_kitsune_v113(v_p public.kitsune_pedidos_v113)
returns boolean language plpgsql stable security definer set search_path=public as $$
declare v_ctx jsonb;v_alvo jsonb;
begin
 v_ctx:=public.contexto_kitsune_v113('personagem',v_p.personagem_id);
 v_alvo:=public.contexto_kitsune_v113(v_p.alvo_tipo,v_p.alvo_id);
 return coalesce(v_p.estado='pendente' and (v_ctx->>'vez')::boolean and v_ctx->>'marca'=v_p.contexto->>'marca' and v_ctx->>'id'=v_alvo->>'id'
  and exists(select 1 from public.kitsune_estado_v110 where personagem_id=v_p.personagem_id and forma='espirito' and (bloqueio_sessao is null or sessao>bloqueio_sessao)),false);
end $$;
create or replace function public.passar_turno_kitsune_v113(v_pid uuid,v_marca text,v_evento jsonb)
returns void language plpgsql security definer set search_path=public as $$
declare v_ctx jsonb;g public.confrontos_grupo_v71;c public.confrontos;v_prox uuid;v_lado text;v_bonus integer;v_retorno text;
begin
 v_ctx:=public.contexto_kitsune_v113('personagem',v_pid);perform public.travar_contexto_kitsune_v113(v_ctx);
 v_ctx:=public.contexto_kitsune_v113('personagem',v_pid);
 if not coalesce((v_ctx->>'vez')::boolean,false) or v_ctx->>'marca' is distinct from v_marca then raise exception 'O turno mudou. Confira o confronto antes de tentar novamente.';end if;
 if v_ctx->>'tipo'='grupo' then
  select * into g from public.confrontos_grupo_v71 where id=(v_ctx->>'id')::uuid;
  v_prox:=public.proximo_turno_v71(g.id,(v_ctx->>'participante')::uuid);
  insert into public.historico_confronto_grupo_v71(confronto_id,participante_id,tipo,titulo,detalhes)
  values(g.id,(v_ctx->>'participante')::uuid,'kitsune',v_evento->>'mensagem',v_evento);
  update public.confrontos_grupo_v71 set turno_participante_id=v_prox,fase='acao',atacante_id=null,alvo_id=null,ataque_pericia=null,ataque_total=null,ultimo_evento=v_evento,versao=versao+1,atualizado_em=now() where id=g.id;
 else
  select * into c from public.confrontos where id=(v_ctx->>'id')::uuid;
  if c.bonus_restantes>1 then v_lado:=c.turno_lado;v_bonus:=c.bonus_restantes-1;v_retorno:=c.bonus_retorno_lado;
  elsif c.bonus_restantes=1 then v_lado:=coalesce(c.bonus_retorno_lado,case c.turno_lado when 'a' then 'b' else 'a' end);v_bonus:=0;
  else v_lado:=case c.turno_lado when 'a' then 'b' else 'a' end;v_bonus:=0;end if;
  update public.confrontos set turno_lado=v_lado,fase_turno='ataque',bonus_restantes=v_bonus,bonus_retorno_lado=v_retorno,ataque_pericia=null,ataque_resultado=null,ultimo_evento=v_evento,versao=versao+1 where id=c.id;
 end if;
end $$;

create or replace function public.obter_fluxo_kitsune_v113(ator_id uuid,tipo_ator text default 'personagem')
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare v_actor jsonb;v_ctx jsonb;v_mestre boolean;v_kit public.kitsune_estado_v110;v_pendencias jsonb;v_alvos jsonb;v_pedido jsonb;v_resultado jsonb;
begin
 v_actor:=public.ator_kitsune_v113(tipo_ator,ator_id);v_mestre:=public.usuario_e_mestre((v_actor->>'rpg')::public.rpg_nome);
 if auth.uid() is null or v_actor is null or v_actor->>'rpg'<>'abismo' or not coalesce(v_mestre or (tipo_ator='personagem' and v_actor->>'usuario_id'=auth.uid()::text),false) then raise exception 'Sem autorização.';end if;
 v_ctx:=public.contexto_kitsune_v113(tipo_ator,ator_id);
 if tipo_ator='personagem' and v_actor->>'raca'='Kitsune' then select * into v_kit from public.kitsune_estado_v110 where personagem_id=ator_id;end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'kitsune_id',x.personagem_id,'nome_kitsune',p.nome,'alvo_tipo',x.alvo_tipo,'alvo_id',x.alvo_id,'nome_alvo',public.ator_kitsune_v113(x.alvo_tipo,x.alvo_id)->>'nome','aliado',x.aliado,'ataque',x.ataque,
  'maximo',least(100-s.reserva,greatest(0,coalesce((public.ator_kitsune_v113(x.alvo_tipo,x.alvo_id)->>'energia_atual')::integer,0)))) order by x.criado_em),'[]') into v_pendencias
 from public.kitsune_pedidos_v113 x join public.personagens p on p.id=x.personagem_id join public.kitsune_estado_v110 s on s.personagem_id=p.id
 where public.pedido_valido_kitsune_v113(x) and ((x.alvo_id=ator_id and x.alvo_tipo=tipo_ator) or (v_mestre and p.campanha=v_actor->>'campanha'));
 select jsonb_build_object('id',x.id,'aliado',x.aliado,'alvo_tipo',x.alvo_tipo,'alvo_id',x.alvo_id,'nome_alvo',public.ator_kitsune_v113(x.alvo_tipo,x.alvo_id)->>'nome','ataque',x.ataque) into v_pedido from public.kitsune_pedidos_v113 x where x.personagem_id=ator_id and public.pedido_valido_kitsune_v113(x) limit 1;
 if v_kit.personagem_id is not null then
  if v_ctx->>'tipo'='grupo' then
   select coalesce(jsonb_agg(jsonb_build_object('id',a.referencia_id,'tipo',a.tipo,'nome',public.ator_kitsune_v113(a.tipo,a.referencia_id)->>'nome','aliado',a.equipe=v_ctx->>'equipe','mana',greatest(0,coalesce((public.ator_kitsune_v113(a.tipo,a.referencia_id)->>'energia_atual')::integer,0))) order by a.ordem),'[]') into v_alvos
   from public.confronto_participantes_v71 a where a.confronto_id=(v_ctx->>'id')::uuid and not a.eliminado and not(a.tipo='personagem' and a.referencia_id=ator_id) and coalesce((public.ator_kitsune_v113(a.tipo,a.referencia_id)->>'vida_atual')::integer,0)>0;
  elsif v_ctx->>'tipo'='duelo' then
   select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'tipo',r.tipo,'nome',public.ator_kitsune_v113(r.tipo,r.id)->>'nome','aliado',false,'mana',greatest(0,coalesce((public.ator_kitsune_v113(r.tipo,r.id)->>'energia_atual')::integer,0)))),'[]') into v_alvos
   from public.confrontos c cross join lateral (select c.personagem_a_id id,'personagem'::text tipo union all select coalesce(c.personagem_b_id,c.npc_b_id),case when c.personagem_b_id is null then 'npc' else 'personagem' end) r where c.id=(v_ctx->>'id')::uuid and r.id is not null and r.id<>ator_id;
  elsif v_mestre then
   select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'tipo',x.tipo,'nome',x.nome,'mana',x.mana,'aliado',true)),'[]') into v_alvos from
   (select p.id,'personagem'::text tipo,p.nome,greatest(0,p.energia_atual) mana from public.personagens p where p.rpg::text='abismo' and p.campanha=v_actor->>'campanha' and p.id<>ator_id and p.vida_atual>0
    union all select n.id,'npc',n.nome,greatest(0,coalesce((to_jsonb(n)->>'energia_atual')::integer,0)) from public.npcs_monstros n where n.rpg::text='abismo' and n.campanha=v_actor->>'campanha' and n.vida_atual>0)x;
  end if;
 end if;
 select x.resultado into v_resultado from public.kitsune_pedidos_v113 x where x.estado='concluido' and ((tipo_ator='personagem' and x.personagem_id=ator_id) or (x.alvo_tipo=tipo_ator and x.alvo_id=ator_id)) order by x.criado_em desc,x.id limit 1;
 return jsonb_build_object('versao',113,'ator_id',ator_id,'tipo_ator',tipo_ator,'mestre',v_mestre,'confronto',v_ctx,'kitsune',to_jsonb(v_kit),'alvos',coalesce(v_alvos,'[]'),'pendencias',v_pendencias,'pedido',v_pedido,'resultado',v_resultado,'energia_atual',(v_actor->>'energia_atual')::integer,
  'decisao_raposa',v_kit.forma='raposa' and coalesce((v_ctx->>'vez')::boolean,false),
  'pode_manifestar',v_kit.forma='espirito' and (v_kit.bloqueio_sessao is null or v_kit.sessao>v_kit.bloqueio_sessao) and v_pedido is null and (v_mestre or coalesce((v_ctx->>'vez')::boolean,false)));
end $$;

create or replace function public.decidir_raposa_v113(personagem_alvo uuid,continuar boolean,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;s public.kitsune_estado_v110;v_ctx jsonb;v_old public.kitsune_operacoes_v113;v_args jsonb:=jsonb_build_object('continuar',continuar,'marca',marca);v_ev jsonb;
begin
 v_ctx:=public.contexto_kitsune_v113('personagem',personagem_alvo);perform public.travar_contexto_kitsune_v113(v_ctx);
 select * into p from public.personagens where id=personagem_alvo for update;
 if auth.uid() is null or p.raca is distinct from 'Kitsune' or p.rpg::text<>'abismo' or (p.usuario_id is distinct from auth.uid() and public.usuario_e_mestre(p.rpg) is not true) then raise exception 'Sem autorização.';end if;
 if tentativa is null or continuar is null then raise exception 'Confirme a decisão.';end if;
 select * into v_old from public.kitsune_operacoes_v113 where personagem_id=p.id and kitsune_operacoes_v113.tentativa=decidir_raposa_v113.tentativa;
 if found then if v_old.comando<>'raposa' or v_old.parametros<>v_args then raise exception 'Tentativa já usada para outra ação.';end if;return public.obter_fluxo_kitsune_v113(p.id)||v_old.resultado;end if;
 select * into s from public.kitsune_estado_v110 where personagem_id=p.id for update;
 v_ctx:=public.contexto_kitsune_v113('personagem',p.id);
 if s.forma<>'raposa' or not coalesce((v_ctx->>'vez')::boolean,false) or v_ctx->>'marca' is distinct from marca then raise exception 'Esta decisão não está disponível neste turno.';end if;
 v_ev:=jsonb_build_object('tipo','kitsune','evento_id',tentativa,'mensagem',case when continuar then 'Raposa Espiritual: continua recuperando e passa o turno.' else 'Raposa Espiritual desativada. Jogue seu turno.' end);
 if continuar then perform public.passar_turno_kitsune_v113(p.id,marca,v_ev);
 else update public.kitsune_estado_v110 set forma='corporal' where personagem_id=p.id;perform public.espelhar_kitsune_v110(p.id);end if;
 insert into public.kitsune_operacoes_v113 values(p.id,tentativa,'raposa',v_args,v_ev);
 return public.obter_fluxo_kitsune_v113(p.id)||v_ev;
end $$;

-- O teste usa a convenção do confronto: até 5d20 conforme atributo, maior dado + bônus.
create or replace function public.teste_manifestacao_v113(tipo_ator text,ator_id uuid,pericia text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;v_a jsonb;v_o jsonb:='{}';v_r jsonb:='{}';v_attr text;v_quant integer;v_bonus integer:=0;v_dados integer[]:='{}';v_d integer;v_best integer:=0;v_total integer;v_reg uuid;
begin
 if pericia not in('Aptidão Mágica','Vontade') then raise exception 'Teste inválido.';end if;
 v_attr:=case when pericia='Aptidão Mágica' then 'apt_magica' else 'presenca' end;v_a:=public.ator_kitsune_v113(tipo_ator,ator_id);
 if tipo_ator='personagem' then
  select * into p from public.personagens where id=ator_id;
  v_o:=public.origem_vampiro_v106(p);
  if p.raca='Kitsune' then v_r:=jsonb_build_object('apt_magica',case when p.etapa_raca>=2 then 10 when p.etapa_raca>=1 then 4 else 3 end,'presenca',case when p.etapa_raca>=2 then 4 when p.etapa_raca>=1 then 2 else 0 end);
  elsif p.raca='Elfo' then v_r:=jsonb_build_object('apt_magica',case when p.etapa_raca>=2 then 7 when p.etapa_raca>=1 then 3 else 0 end,'presenca',case when p.etapa_raca>=1 then 6 else 1 end,'Vontade',case when p.etapa_raca>=2 then 9 when p.etapa_raca>=1 then 5 else 2 end);
  elsif p.raca='Fada' then v_r:=jsonb_build_object('apt_magica',case when p.etapa_raca>=2 then 18 when p.etapa_raca>=1 then 11 else 8 end,'presenca',case when p.etapa_raca>=2 then 2 else 0 end,'Vontade',case when p.etapa_raca>=1 then 5 else 3 end);
  elsif p.raca='Uchiha' then v_r:=jsonb_build_object('presenca',case when p.etapa_raca>=1 then 1 else 0 end);
  elsif p.raca='Ghoul' then v_r:=public.bonus_ghoul_v96(p);
  elsif p.raca='Vampiro' then v_r:=public.bonus_vampiro_v106(p);end if;
 end if;
 v_quant:=least(5,greatest(1,coalesce((v_a->>v_attr)::integer,0)+coalesce((v_o->'atributos'->>v_attr)::integer,0)+coalesce((v_r->>v_attr)::integer,0)));
 if pericia='Vontade' then v_bonus:=coalesce((v_a->'bonus_pericias'->>pericia)::integer,(v_o->'pericias'->>pericia)::integer,0)+coalesce((v_r->>pericia)::integer,0);end if;
 for i in 1..v_quant loop v_d:=floor(random()*20)::integer+1;v_dados:=array_append(v_dados,v_d);v_best:=greatest(v_best,v_d);end loop;v_total:=v_best+v_bonus;
 insert into public.rolagens_campanha(personagem_id,npc_id,usuario_id,rpg,campanha,jogador_nome,personagem_nome,faces,resultados,total,origem,critico,modificador)
 values(case when tipo_ator='personagem' then ator_id end,case when tipo_ator='npc' then ator_id end,auth.uid(),'abismo',v_a->>'campanha','Manifestação',v_a->>'nome',20,v_dados,v_total,'Manifestação · '||pericia,20=any(v_dados),v_bonus) returning id into v_reg;
 update public.rolagens_campanha set total=v_total,modificador=v_bonus where id=v_reg;
 return jsonb_build_object('pericia',pericia,'nome',v_a->>'nome','dados',v_dados,'bonus',v_bonus,'total',v_total);
end $$;

create or replace function public.iniciar_manifestacao_v113(personagem_alvo uuid,alvo_tipo text,alvo_id uuid,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;s public.kitsune_estado_v110;v_ctx jsonb;v_target jsonb;v_tctx jsonb;v_old public.kitsune_operacoes_v113;v_args jsonb:=jsonb_build_object('tipo',alvo_tipo,'id',alvo_id);v_aliado boolean;v_id uuid;v_ataque jsonb;v_result jsonb;
begin
 v_ctx:=public.contexto_kitsune_v113('personagem',personagem_alvo);perform public.travar_contexto_kitsune_v113(v_ctx);
 perform 1 from public.personagens where id in(personagem_alvo,alvo_id) order by id for update;
 select * into p from public.personagens where id=personagem_alvo;
 if auth.uid() is null or p.raca is distinct from 'Kitsune' or p.rpg::text<>'abismo' or (p.usuario_id is distinct from auth.uid() and public.usuario_e_mestre(p.rpg) is not true) then raise exception 'Sem autorização.';end if;
 if tentativa is null then raise exception 'Confirme a tentativa.';end if;
 select * into v_old from public.kitsune_operacoes_v113 where personagem_id=p.id and kitsune_operacoes_v113.tentativa=iniciar_manifestacao_v113.tentativa;
 if found then if v_old.comando<>'manifestacao' or v_old.parametros<>v_args then raise exception 'Tentativa já usada para outra ação.';end if;return public.obter_fluxo_kitsune_v113(p.id)||v_old.resultado;end if;
 select * into s from public.kitsune_estado_v110 where personagem_id=p.id for update;
 v_ctx:=public.contexto_kitsune_v113('personagem',p.id);v_tctx:=public.contexto_kitsune_v113(alvo_tipo,alvo_id);v_target:=public.ator_kitsune_v113(alvo_tipo,alvo_id);
 if s.forma is distinct from 'espirito' or s.bloqueio_sessao>=s.sessao then raise exception 'Disponível apenas como Espírito Menor, após o bloqueio do Jardim.';end if;
 if not coalesce((v_ctx->>'vez')::boolean,false) then raise exception 'Ative Manifestação no seu turno de um confronto em andamento.';end if;
 if v_target is null or (alvo_tipo='personagem' and alvo_id=p.id) or v_tctx->>'id' is distinct from v_ctx->>'id' or coalesce((v_target->>'vida_atual')::integer,0)<=0 or coalesce((v_target->>'energia_atual')::integer,0)<=0 then raise exception 'Escolha um combatente vivo, com mana, deste confronto.';end if;
 update public.kitsune_pedidos_v113 x set estado='cancelado' where x.personagem_id=p.id and x.estado='pendente' and not public.pedido_valido_kitsune_v113(x);
 if exists(select 1 from public.kitsune_pedidos_v113 where personagem_id=p.id and estado='pendente') then raise exception 'Aguarde a resposta da solicitação atual.';end if;
 v_aliado:=v_ctx->>'equipe'=v_tctx->>'equipe';
 if not v_aliado then v_ataque:=public.teste_manifestacao_v113('personagem',p.id,'Aptidão Mágica');end if;
 insert into public.kitsune_pedidos_v113(personagem_id,alvo_tipo,alvo_id,contexto,aliado,ataque) values(p.id,alvo_tipo,alvo_id,v_ctx,v_aliado,v_ataque) returning id into v_id;
 v_result:=jsonb_build_object('solicitacao',v_id,'mensagem',case when v_aliado then 'Doação solicitada. Aguarde a escolha do aliado.' else 'Aptidão Mágica rolada. Aguarde o teste de Vontade do inimigo.' end);
 insert into public.kitsune_operacoes_v113 values(p.id,tentativa,'manifestacao',v_args,v_result);
 return public.obter_fluxo_kitsune_v113(p.id)||v_result;
end $$;

create or replace function public.transferir_manifestacao_v113(v_pid uuid,v_tipo text,v_alvo uuid,v_quant integer)
returns integer language plpgsql security definer set search_path=public as $$
declare s public.kitsune_estado_v110;v_a jsonb;v_max integer;
begin
 select * into s from public.kitsune_estado_v110 where personagem_id=v_pid for update;
 v_a:=public.ator_kitsune_v113(v_tipo,v_alvo);v_max:=least(100-s.reserva,greatest(0,coalesce((v_a->>'energia_atual')::integer,0)));
 if s.forma is distinct from 'espirito' or s.bloqueio_sessao>=s.sessao or v_quant is null or v_quant<0 or v_quant>v_max then raise exception 'Quantidade indisponível. Limite atual: % de mana.',v_max;end if;
 if v_tipo='personagem' then update public.personagens set energia_atual=energia_atual-v_quant where id=v_alvo;
 else update public.npcs_monstros set energia_atual=energia_atual-v_quant where id=v_alvo;end if;
 update public.kitsune_estado_v110 set reserva=reserva+v_quant where personagem_id=v_pid returning * into s;
 if s.reserva=100 then
  update public.kitsune_estado_v110 set forma='corporal',caudas=1,feridas=0,reserva=0 where personagem_id=v_pid;
  update public.personagens set vida_atual=greatest(1,ceil(vida_max*0.2)::integer),energia_atual=0 where id=v_pid;
 end if;
 perform public.espelhar_kitsune_v110(v_pid);return v_quant;
end $$;

create or replace function public.responder_manifestacao_v113(solicitacao uuid,quantidade integer default 0,aceitar boolean default true,manual_mestre boolean default false)
returns jsonb language plpgsql security definer set search_path=public as $$
declare x public.kitsune_pedidos_v113;v_target jsonb;v_p public.personagens;v_s public.kitsune_estado_v110;v_defesa jsonb;v_q integer:=0;v_dado integer;v_result jsonb;v_mestre boolean;
begin
 select * into x from public.kitsune_pedidos_v113 where id=solicitacao;
 if x.id is null then raise exception 'Solicitação não encontrada.';end if;
 perform public.travar_contexto_kitsune_v113(x.contexto);
 select * into x from public.kitsune_pedidos_v113 where id=solicitacao for update;
 perform 1 from public.personagens where id in(x.personagem_id,x.alvo_id) order by id for update;
 if x.alvo_tipo='npc' then perform 1 from public.npcs_monstros where id=x.alvo_id for update;end if;
 v_target:=public.ator_kitsune_v113(x.alvo_tipo,x.alvo_id);select * into v_p from public.personagens where id=x.personagem_id;
 v_mestre:=public.usuario_e_mestre(v_p.rpg);
 if auth.uid() is null or not coalesce(v_mestre or (x.alvo_tipo='personagem' and v_target->>'usuario_id'=auth.uid()::text),false) then raise exception 'Somente o alvo escolhido ou o Mestre pode responder.';end if;
 if x.estado='concluido' then return x.resultado;end if;
 if not public.pedido_valido_kitsune_v113(x) or coalesce((v_target->>'vida_atual')::integer,0)<=0 then raise exception 'A solicitação expirou: confira o confronto.';end if;
 if quantidade is null or aceitar is null then raise exception 'Confirme sua resposta.';end if;
 select * into v_s from public.kitsune_estado_v110 where personagem_id=x.personagem_id for update;
 if manual_mestre and v_mestre is not true then raise exception 'Somente o Mestre pode definir a drenagem.';end if;
 if manual_mestre then v_q:=public.transferir_manifestacao_v113(x.personagem_id,x.alvo_tipo,x.alvo_id,quantidade);
 elsif x.aliado then
  if aceitar then v_q:=public.transferir_manifestacao_v113(x.personagem_id,x.alvo_tipo,x.alvo_id,quantidade);end if;
 else
  if not aceitar then raise exception 'Contra inimigo, responda com o teste de Vontade.';end if;
  v_defesa:=public.teste_manifestacao_v113(x.alvo_tipo,x.alvo_id,'Vontade');
  if (x.ataque->>'total')::integer>(v_defesa->>'total')::integer then
   v_dado:=floor(random()*10)::integer+1;v_q:=least(v_dado,100-v_s.reserva,greatest(0,coalesce((v_target->>'energia_atual')::integer,0)));
   perform public.transferir_manifestacao_v113(x.personagem_id,x.alvo_tipo,x.alvo_id,v_q);
  end if;
 end if;
 v_result:=jsonb_build_object('tipo','manifestacao','evento_id',x.id,'solicitacao',x.id,'ataque',x.ataque,'defesa',v_defesa,'dados_absorcao',v_dado,'absorvido',v_q,'aliado',x.aliado,
  'diferenca',case when not x.aliado then (x.ataque->>'total')::integer-(v_defesa->>'total')::integer end,
  'mensagem',case when manual_mestre then 'Mestre: confirmou drenagem de '||v_q||' de mana.' when x.aliado then case when aceitar then 'Manifestação: aliado doou '||v_q||' de mana.' else 'Manifestação: aliado recusou a doação.' end else 'Manifestação: Aptidão Mágica '||(x.ataque->>'total')||' × Vontade '||(v_defesa->>'total')||'. Absorveu '||v_q||' de mana.' end);
 update public.kitsune_pedidos_v113 set estado='concluido',resultado=v_result where id=x.id;
 perform public.passar_turno_kitsune_v113(x.personagem_id,x.contexto->>'marca',v_result);
 return v_result;
end $$;

create or replace function public.drenar_manifestacao_mestre_v113(personagem_alvo uuid,alvo_tipo text,alvo_id uuid,quantidade integer,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;v_ctx jsonb;v_target jsonb;v_old public.kitsune_operacoes_v113;v_args jsonb:=jsonb_build_object('tipo',alvo_tipo,'id',alvo_id,'quantidade',quantidade);v_result jsonb;v_q integer;
begin
 v_ctx:=public.contexto_kitsune_v113('personagem',personagem_alvo);perform public.travar_contexto_kitsune_v113(v_ctx);
 perform 1 from public.personagens where id in(personagem_alvo,alvo_id) order by id for update;
 select * into p from public.personagens where id=personagem_alvo;
 if auth.uid() is null or public.usuario_e_mestre(p.rpg) is not true or p.raca is distinct from 'Kitsune' or p.rpg::text<>'abismo' then raise exception 'Somente o Mestre pode definir a drenagem.';end if;
 if tentativa is null then raise exception 'Confirme a tentativa.';end if;
 select * into v_old from public.kitsune_operacoes_v113 where personagem_id=p.id and kitsune_operacoes_v113.tentativa=drenar_manifestacao_mestre_v113.tentativa;
 if found then if v_old.comando<>'drenagem-mestre' or v_old.parametros<>v_args then raise exception 'Tentativa já usada para outra ação.';end if;return public.obter_fluxo_kitsune_v113(p.id)||v_old.resultado;end if;
 if alvo_tipo='npc' then perform 1 from public.npcs_monstros where id=alvo_id for update;end if;
 v_target:=public.ator_kitsune_v113(alvo_tipo,alvo_id);
 if v_target is null or (alvo_tipo='personagem' and alvo_id=p.id) or v_target->>'rpg'<>'abismo' or v_target->>'campanha' is distinct from p.campanha or coalesce((v_target->>'vida_atual')::integer,0)<=0 then raise exception 'Escolha um alvo vivo desta campanha.';end if;
 if v_ctx is not null and public.contexto_kitsune_v113(alvo_tipo,alvo_id)->>'id' is distinct from v_ctx->>'id' then raise exception 'Escolha um participante deste confronto.';end if;
 if exists(select 1 from public.kitsune_pedidos_v113 x where x.personagem_id=p.id and public.pedido_valido_kitsune_v113(x)) then raise exception 'Responda a solicitação pendente antes de fazer uma drenagem manual.';end if;
 if quantidade<=0 then raise exception 'Escolha uma quantidade positiva.';end if;
 v_q:=public.transferir_manifestacao_v113(p.id,alvo_tipo,alvo_id,quantidade);
 v_result:=jsonb_build_object('tipo','manifestacao','evento_id',tentativa,'absorvido',v_q,'mensagem','Mestre: drenou '||v_q||' de mana de '||(v_target->>'nome')||'.');
 if v_ctx->>'tipo'='grupo' then insert into public.historico_confronto_grupo_v71(confronto_id,tipo,titulo,detalhes) values((v_ctx->>'id')::uuid,'kitsune',v_result->>'mensagem',v_result);end if;
 insert into public.kitsune_operacoes_v113 values(p.id,tentativa,'drenagem-mestre',v_args,v_result);
 return public.obter_fluxo_kitsune_v113(p.id)||v_result;
end $$;

-- Mantém o resolvedor V112 e acrescenta o consumo de turno apenas à Raposa.
do $$ begin
 if to_regprocedure('public.usar_kitsune_base_v113(uuid,uuid,integer,boolean,uuid)') is null then alter function public.usar_kitsune_v110(uuid,uuid,integer,boolean,uuid) rename to usar_kitsune_base_v113;end if;
 if to_regprocedure('public.rolar_grupo_base_v113(uuid,uuid,text,uuid)') is null then alter function public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid) rename to rolar_grupo_base_v113;end if;
 if to_regprocedure('public.acao_confronto_base_v113(uuid,text,uuid,text)') is null then alter function public.acao_confronto(uuid,text,uuid,text) rename to acao_confronto_base_v113;end if;
end $$;
create or replace function public.usar_kitsune_v110(habilidade_alvo uuid,alvo uuid default null,quantidade integer default 0,encerrar boolean default false,tentativa uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare h public.habilidades_personagem;p public.personagens;v_ctx jsonb;v_r jsonb;v_token uuid:=coalesce(tentativa,gen_random_uuid());v_ev jsonb;
begin
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 v_ctx:=public.contexto_kitsune_v113('personagem',h.personagem_id);perform public.travar_contexto_kitsune_v113(v_ctx);
 select * into p from public.personagens where id=h.personagem_id for update;
 if auth.uid() is null or p.raca is distinct from 'Kitsune' or p.rpg::text<>'abismo' or (p.usuario_id is distinct from auth.uid() and public.usuario_e_mestre(p.rpg) is not true) then raise exception 'Sem autorização.';end if;
 select resultado into v_r from public.kitsune_tentativas_v110 where personagem_id=p.id and kitsune_tentativas_v110.tentativa=v_token;
 if found then return v_r||public.obter_kitsune_v110(p.id);end if;
 if exists(select 1 from public.kitsune_pedidos_v113 x where x.personagem_id=p.id and public.pedido_valido_kitsune_v113(x)) then raise exception 'Aguarde a resposta à Manifestação.';end if;
 if h.chave_racial='remanifestacao' then raise exception 'Use a seleção de alvos de Manifestação V113.';end if;
 if h.chave_racial='raposa-espiritual' and v_ctx is not null and not coalesce((v_ctx->>'vez')::boolean,false) then raise exception 'Aguarde seu turno para ativar ou desativar Raposa Espiritual.';end if;
 v_r:=public.usar_kitsune_base_v113(h.id,alvo,quantidade,encerrar,v_token);
 if h.chave_racial='raposa-espiritual' and not coalesce(encerrar,false) and v_ctx is not null then
  v_ev:=jsonb_build_object('tipo','kitsune','evento_id',v_token,'mensagem','Raposa Espiritual ativada. Turno passado; escolha se continua na sua próxima vez.');
  perform public.passar_turno_kitsune_v113(p.id,v_ctx->>'marca',v_ev);
  v_r:=v_r||public.obter_kitsune_v110(p.id)||v_ev;
  update public.kitsune_tentativas_v110 set resultado=v_r where personagem_id=p.id and kitsune_tentativas_v110.tentativa=v_token;
 end if;return v_r;
end $$;
create or replace function public.rolar_confronto_grupo_v71(confronto_alvo uuid,participante_alvo uuid,pericia text,alvo_participante uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
 perform 1 from public.confrontos_grupo_v71 where id=confronto_alvo for update;
 if exists(select 1 from public.kitsune_pedidos_v113 x where x.contexto->>'id'=confronto_alvo::text and public.pedido_valido_kitsune_v113(x)) then raise exception 'Aguarde a doação ou o teste de Vontade da Manifestação.';end if;
 return public.rolar_grupo_base_v113(confronto_alvo,participante_alvo,pericia,alvo_participante);
end $$;
create or replace function public.acao_confronto(confronto_alvo uuid,ator_tipo text,ator_id uuid,pericia text)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
 perform 1 from public.confrontos where id=confronto_alvo for update;
 if exists(select 1 from public.kitsune_pedidos_v113 x where x.contexto->>'id'=confronto_alvo::text and public.pedido_valido_kitsune_v113(x)) then raise exception 'Aguarde a resposta da Manifestação.';end if;
 if ator_tipo='personagem' and exists(select 1 from public.kitsune_estado_v110 where personagem_id=ator_id and forma in('raposa','espirito','jardim')) and exists(select 1 from public.confrontos where id=confronto_alvo and fase_turno<>'defesa') then raise exception 'Nesta forma espiritual não pode realizar esta ação.';end if;
 return public.acao_confronto_base_v113(confronto_alvo,ator_tipo,ator_id,pericia);
end $$;

revoke all on function public.ator_kitsune_v113(text,uuid),public.contexto_kitsune_v113(text,uuid),public.travar_contexto_kitsune_v113(jsonb),public.pedido_valido_kitsune_v113(public.kitsune_pedidos_v113),public.passar_turno_kitsune_v113(uuid,text,jsonb),public.teste_manifestacao_v113(text,uuid,text),public.transferir_manifestacao_v113(uuid,text,uuid,integer),public.usar_kitsune_base_v113(uuid,uuid,integer,boolean,uuid),public.rolar_grupo_base_v113(uuid,uuid,text,uuid),public.acao_confronto_base_v113(uuid,text,uuid,text) from public,anon,authenticated;
revoke all on function public.obter_fluxo_kitsune_v113(uuid,text),public.decidir_raposa_v113(uuid,boolean,text,uuid),public.iniciar_manifestacao_v113(uuid,text,uuid,uuid),public.responder_manifestacao_v113(uuid,integer,boolean,boolean),public.drenar_manifestacao_mestre_v113(uuid,text,uuid,integer,uuid),public.usar_kitsune_v110(uuid,uuid,integer,boolean,uuid),public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid),public.acao_confronto(uuid,text,uuid,text) from public,anon;
grant execute on function public.obter_fluxo_kitsune_v113(uuid,text),public.decidir_raposa_v113(uuid,boolean,text,uuid),public.iniciar_manifestacao_v113(uuid,text,uuid,uuid),public.responder_manifestacao_v113(uuid,integer,boolean,boolean),public.drenar_manifestacao_mestre_v113(uuid,text,uuid,integer,uuid),public.usar_kitsune_v110(uuid,uuid,integer,boolean,uuid),public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid),public.acao_confronto(uuid,text,uuid,text) to authenticated;
update public.kitsune_catalogo_v110 set definicao=definicao||jsonb_build_object('descricao','Assume Raposa Espiritual para recuperar uma cauda por rodada. Em confronto, ativar passa seu turno imediatamente. Na próxima vez, escolha desativar e jogar ou continuar recuperando e passar. Não pode mover-se, atacar, defender ou usar outras habilidades nesta forma e recebe dano dobrado. Caudas feridas só se recuperam nesta forma durante descanso completo.') where chave='raposa-espiritual';
update public.kitsune_catalogo_v110 set definicao=definicao||jsonb_build_object('descricao','Como Espírito Menor, acumule 100 na Reserva de Manifestação. O jogador só ativa no próprio turno de confronto: escolha um aliado para solicitar doação consentida, ou um inimigo para disputar Aptidão Mágica contra Vontade. Vencendo, absorve 1d10, limitado à mana do alvo e à reserva restante. Após a resposta, o turno passa. O Mestre pode escolher alvo e quantidade diretamente. Ao completar a reserva, retorna com uma cauda, 20% da Vida máxima e 0 de Energia Mágica.') where chave='remanifestacao';
update public.habilidades_personagem h set descricao=c.definicao->>'descricao' from public.kitsune_catalogo_v110 c
where h.origem_habilidade='racial' and h.raca_origem='Kitsune' and h.chave_racial=c.chave and c.chave in('raposa-espiritual','remanifestacao');
notify pgrst,'reload schema';
commit;
