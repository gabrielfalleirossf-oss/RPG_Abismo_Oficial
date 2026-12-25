-- Integração explícita, sem desabilitar RLS, gatilhos de segurança ou validações.
create or replace function public.mudar_rpg_elfo_v121()
returns trigger language plpgsql security definer set search_path=public as $$begin
 if old.rpg is distinct from new.rpg and (old.raca='Elfo' or new.raca='Elfo') then perform public.sincronizar_habilidades_raciais(new.id);end if;return new;
end $$;
drop trigger if exists sincronizar_rpg_elfo_v121 on public.personagens;
create trigger sincronizar_rpg_elfo_v121 after update of rpg on public.personagens for each row execute function public.mudar_rpg_elfo_v121();
create or replace function public.validar_magia_elfo_v121(tipo_ator text,ator uuid)
returns void language plpgsql stable security definer set search_path=public as $$begin
 if coalesce((public.dominio_elfo_v121(tipo_ator,ator)->>'silencio')::boolean,false) then raise exception 'Magias impedidas pelo Cântico ativo.';end if;
end $$;
create or replace function public.definir_habilidade_ativa(habilidade_alvo uuid,nova_ativa boolean)
returns boolean language plpgsql security definer set search_path=public as $$
declare h public.habilidades_personagem;begin
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 if h.raca_origem='Elfo' and h.origem_habilidade='racial' then raise exception 'Use o controle próprio do Elfo para esta habilidade.';end if;
 if nova_ativa then perform public.exigir_acao_v117('personagem',h.personagem_id);if h.categoria_magica in('magia','feitico') then perform public.validar_magia_elfo_v121('personagem',h.personagem_id);end if;end if;
 return public.definir_habilidade_base_v121(habilidade_alvo,nova_ativa);
end $$;
create or replace function public.rolar_confronto_grupo_v71(confronto_alvo uuid,participante_alvo uuid,pericia text,alvo_participante uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare a public.confronto_participantes_v71;g public.confrontos_grupo_v71;c jsonb;begin
 select * into g from public.confrontos_grupo_v71 where id=confronto_alvo and ativo for update;
 select * into a from public.confronto_participantes_v71 where id=participante_alvo and confronto_id=confronto_alvo;
 if a.id is null or not public.pode_controlar_participante_v71(a) then raise exception 'Sem autorização.';end if;
 c:=public.contexto_turno_v117(a.tipo,a.referencia_id);
 if exists(select 1 from public.elfo_ataques_v121 where contexto_tipo='grupo' and contexto_id=g.id) then raise exception 'Responda às flechas no painel do Elfo. Apenas Esquiva é permitida.';end if;
 if public.corrente_elfo_v121(a.tipo,a.referencia_id) is not null then
  if g.fase='defesa' and g.alvo_id=a.id and not g.pausado then return public.resolver_golpe_grupo_v101(g,a,'Sem defesa',0,'{}',false,null);end if;
  raise exception 'Correntes: tente romper ou passe sua ação.';
 end if;
 if g.fase='acao' and g.ataque_magico_v107 then perform public.validar_magia_elfo_v121(a.tipo,a.referencia_id);end if;
 return public.rolar_grupo_base_v121(confronto_alvo,participante_alvo,pericia,alvo_participante);
end $$;
create or replace function public.acao_confronto(confronto_alvo uuid,ator_tipo text,ator_id uuid,pericia text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c public.confrontos;begin
 perform public.autorizar_ator_turno_v117(ator_tipo,ator_id);select * into c from public.confrontos where id=confronto_alvo and ativo for update;
 if exists(select 1 from public.elfo_ataques_v121 where contexto_tipo='duelo' and contexto_id=c.id) then raise exception 'Responda às flechas no painel do Elfo.';end if;
 if c.fase_turno='ataque' then perform public.exigir_acao_v117(ator_tipo,ator_id);if c.ataque_magico_v107 then perform public.validar_magia_elfo_v121(ator_tipo,ator_id);end if;
 elsif public.corrente_elfo_v121(ator_tipo,ator_id) is not null then pericia:='Sem defesa';end if;
 return public.acao_duelo_base_v121(confronto_alvo,ator_tipo,ator_id,pericia);
end $$;

-- Gatilho anterior à contagem de rodadas, usado exclusivamente nas ações extras
-- de ataques raciais reconhecidos. Não modifica ataques comuns ou subturnos do Guardião.
create or replace function public.continuacao_elfo_v121(tabela text,contexto uuid)
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.elfo_continuacoes_v121 where contexto_id=contexto and contexto_tipo=case when tabela='confrontos' then 'duelo' else 'grupo' end and processando_tx=pg_current_xact_id()::text)
$$;
create or replace function public.continuar_ataque_elfo_v121()
returns trigger language plpgsql security definer set search_path=public as $$
declare tipo text;ator uuid;actor_tipo text;c jsonb;d jsonb;u public.elfo_livres_v121;meta jsonb;v_marca text;lim integer;begin
 if new.rpg::text<>'abismo' or not new.ativo then return new;end if;
 if tg_table_name='confrontos_grupo_v71' then
  if old.fase<>'defesa' or new.fase<>'acao' then return new;end if;tipo:='grupo';
  select a.tipo,a.referencia_id into actor_tipo,ator from public.confronto_participantes_v71 a where a.id=old.atacante_id;
 else
  if old.fase_turno<>'defesa' or new.fase_turno<>'ataque' then return new;end if;tipo:='duelo';actor_tipo:='personagem';
  if old.turno_lado='a' then ator:=old.personagem_a_id;else actor_tipo:=case when old.oponente_tipo='npc' then 'npc' else 'personagem' end;ator:=coalesce(old.personagem_b_id,old.npc_b_id);end if;
 end if;
 meta:=old.ultimo_evento->'kitsune_v117';
 if (meta is null and old.ataque_pericia not in('Mordida','Ataque de Kagune')) or coalesce((meta->>'guardiao')::boolean,false) then return new;end if;
 d:=public.dominio_elfo_v121(actor_tipo,ator);lim:=coalesce((d->>'habilidades')::int,0);if lim=0 then return new;end if;
 c:=public.contexto_turno_v117(actor_tipo,ator);v_marca:=c->>'marca';
 insert into public.elfo_livres_v121(contexto_tipo,contexto_id,ator_tipo,ator_id,marca) values(tipo,new.id,actor_tipo,ator,v_marca) on conflict do nothing;
 select * into u from public.elfo_livres_v121 where contexto_tipo=tipo and contexto_id=new.id and ator_tipo=actor_tipo and ator_id=ator and marca=v_marca for update;
 if u.habilidades>=lim then return new;end if;
 update public.elfo_livres_v121 set habilidades=habilidades+1 where contexto_tipo=tipo and contexto_id=new.id and ator_tipo=actor_tipo and ator_id=ator and marca=v_marca;
 insert into public.elfo_continuacoes_v121(contexto_tipo,contexto_id,ator_tipo,ator_id,categoria,tentativa,marca,processando_tx)
 values(tipo,new.id,actor_tipo,ator,'tecnica',gen_random_uuid(),v_marca,pg_current_xact_id()::text)
 on conflict(contexto_tipo,contexto_id) do update set ator_tipo=excluded.ator_tipo,ator_id=excluded.ator_id,marca=excluded.marca,processando_tx=excluded.processando_tx;
 if tipo='grupo' then new.turno_participante_id:=old.atacante_id;new.rodada_racial_v101:=old.rodada_racial_v101;
 else new.turno_lado:=old.turno_lado;new.rodada_racial_v92:=old.rodada_racial_v92;new.bonus_restantes:=old.bonus_restantes;end if;
 new.turno_seq_v113:=old.turno_seq_v113;new.ultimo_evento:=new.ultimo_evento||jsonb_build_object('acao_adicional',true);
 return new;
end $$;
drop trigger if exists a00_continuar_elfo_v121 on public.confrontos;
create trigger a00_continuar_elfo_v121 before update on public.confrontos for each row execute function public.continuar_ataque_elfo_v121();
drop trigger if exists a00_continuar_elfo_v121 on public.confrontos_grupo_v71;
create trigger a00_continuar_elfo_v121 before update on public.confrontos_grupo_v71 for each row execute function public.continuar_ataque_elfo_v121();

-- Ações extras não repetem efeitos de começo de turno. Guarda privada por transação.
do $$declare nome text;src text;begin
 foreach nome in array array['subturno_guardiao_v118','contar_rodada_racial_v92','contar_rodada_grupo_v101','efeito_turno_grupo_v101','turno_ghoul_automatico_v96','turno_duelo_vampiro_v106','turno_grupo_vampiro_v106','rodada_kitsune_trigger_v110','rodada_sangue_v107','sequencia_turno_kitsune_v113','rodada_fada_trigger_v118'] loop
  if to_regprocedure('public.'||nome||'()') is null then continue;end if;
  src:=replace(pg_get_functiondef(to_regprocedure('public.'||nome||'()')),chr(13)||chr(10),chr(10));
  if position('--CONTINUACAO_ELFO_V121' in src)=0 then
   src:=regexp_replace(src,'\m[Bb][Ee][Gg][Ii][Nn]\M',E'begin --CONTINUACAO_ELFO_V121\n if tg_op=\'UPDATE\' and public.continuacao_elfo_v121(tg_table_name,old.id) then return new;end if;');execute src;
  end if;
 end loop;
end $$;
create or replace function public.turno_elfo_v121()
returns trigger language plpgsql security definer set search_path=public as $$
declare tipo text;ator uuid;atipo text;mudou boolean;begin
 if new.rpg::text<>'abismo' or not new.ativo then return new;end if;
 if tg_op='UPDATE' then
  if public.continuacao_elfo_v121(tg_table_name,new.id) then
   delete from public.elfo_continuacoes_v121 where contexto_id=new.id and processando_tx=pg_current_xact_id()::text;return new;
  end if;
  if new.turno_seq_v113=old.turno_seq_v113 then return new;end if;
 end if;
 if tg_table_name='confrontos_grupo_v71' then
  if new.fase<>'acao' then return new;end if;
  select a.tipo,a.referencia_id into atipo,ator from public.confronto_participantes_v71 a where a.id=new.turno_participante_id;
 else
  if new.fase_turno<>'ataque' or new.fase_v60='votacao' then return new;end if;
  if new.turno_lado='a' then atipo:='personagem';ator:=new.personagem_a_id;else atipo:=case when new.oponente_tipo='npc' then 'npc' else 'personagem' end;ator:=coalesce(new.personagem_b_id,new.npc_b_id);end if;
 end if;
 if ator is not null then perform public.pulsar_elfo_v121(atipo,ator);end if;return new;
end $$;
drop trigger if exists zzzz_turno_elfo_v121 on public.confrontos;
create trigger zzzz_turno_elfo_v121 after insert or update on public.confrontos for each row execute function public.turno_elfo_v121();
drop trigger if exists zzzz_turno_elfo_v121 on public.confrontos_grupo_v71;
create trigger zzzz_turno_elfo_v121 after insert or update on public.confrontos_grupo_v71 for each row execute function public.turno_elfo_v121();

-- Patches de custo limitados a funções conhecidas, com validação do ponto exato.
do $$declare x record;src text;begin
 for x in select * from(values
 ('selecionar_fada_base_v119(uuid,text,boolean,text,uuid)','  if p.energia_atual<custo then','  perform public.validar_magia_elfo_v121(''personagem'',p.id);custo:=public.custo_energia_elfo_v121(''personagem'',p.id,custo,true);'),
 ('atacar_fada_base_v119(uuid,boolean,text,uuid,text,uuid,text,integer)','   if custo>p.energia_atual then','   custo:=public.custo_energia_elfo_v121(''personagem'',p.id,custo,true);'),
 ('usar_kitsune_base_v113(uuid,uuid,integer,boolean,uuid)','  if p.energia_atual<custo then','  perform public.validar_magia_elfo_v121(''personagem'',p.id);custo:=public.custo_energia_elfo_v121(''personagem'',p.id,custo,true);')
 )v(assinatura,antes,trecho) loop
  src:=replace(pg_get_functiondef(to_regprocedure('public.'||x.assinatura)),chr(13)||chr(10),chr(10));
  if position('--CUSTO_ELFO_V121' in src)=0 then
   if position(x.antes in src)=0 then raise exception 'Função % mudou: ponto de custo não reconhecido. Nenhuma proteção será removida.',x.assinatura;end if;
   src:=replace(src,x.antes,x.trecho||E' --CUSTO_ELFO_V121\n'||x.antes);execute src;
  end if;
 end loop;
 -- Fada usa um guardião independente: preserva essa exceção, bloqueia magia da própria Fada.
 src:=replace(pg_get_functiondef('public.atacar_fada_base_v119(uuid,boolean,text,uuid,text,uuid,text,integer)'::regprocedure),chr(13)||chr(10),chr(10));
 if position('--SILENCIO_ELFO_V121' in src)=0 then
  src:=replace(src,' tc:=public.contexto_turno_v117(alvo_tipo,alvo_id);',E' if not com_guardiao then perform public.validar_magia_elfo_v121(\'personagem\',p.id);end if; --SILENCIO_ELFO_V121\n tc:=public.contexto_turno_v117(alvo_tipo,alvo_id);');execute src;
 end if;
end $$;

-- O motor da Fada preserva seu subturno do Guardião e, por isso, chama um
-- validador anterior. Acrescenta apenas as restrições élficas, sem tirar a exceção.
do $$declare sig text;src text;begin
 foreach sig in array array['selecionar_fada_base_v119(uuid,text,boolean,text,uuid)','atacar_fada_base_v119(uuid,boolean,text,uuid,text,uuid,text,integer)','interceptar_guardiao_v118(uuid,text,uuid)','usar_fada_especial_v118(uuid,text,text,uuid)'] loop
  src:=replace(pg_get_functiondef(to_regprocedure('public.'||sig)),chr(13)||chr(10),chr(10));
  if position('--RESTRICAO_ELFO_V121' in src)=0 and position('perform public.exigir_acao_anterior_v118(''personagem'',p.id);' in src)>0 then
   src:=replace(src,'perform public.exigir_acao_anterior_v118(''personagem'',p.id);',E'perform public.exigir_acao_anterior_v118(\'personagem\',p.id);perform public.exigir_restricoes_elfo_v121(\'personagem\',p.id); --RESTRICAO_ELFO_V121\n');execute src;
  end if;
 end loop;
end $$;

-- Habilidades comuns sob um campo élfico: custo e ação reais, sem inventar dano,
-- alcance ou dificuldade que não constam no cadastro do Mestre.
create or replace function public.usar_comum_elfo_v121(habilidade_alvo uuid,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare h public.habilidades_personagem;p public.personagens;c jsonb;ev jsonb;prev public.elfo_operacoes_v121;params jsonb;cust integer;r jsonb;begin
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 perform public.autorizar_ator_turno_v117('personagem',h.personagem_id);select * into p from public.personagens where id=h.personagem_id;
 c:=public.contexto_turno_v117('personagem',p.id);if c is not null then perform public.travar_contexto_kitsune_v113(c);end if;
 select * into p from public.personagens where id=h.personagem_id for update;
 params:=jsonb_build_object('habilidade',h.id,'marca',marca);
 select * into prev from public.elfo_operacoes_v121 where ator_tipo='personagem' and ator_id=p.id and elfo_operacoes_v121.tentativa=usar_comum_elfo_v121.tentativa;
 if found then if prev.parametros<>params then raise exception 'Tentativa reutilizada.';end if;return prev.resultado;end if;
 if tentativa is null or p.rpg::text<>'abismo' or coalesce(h.origem_habilidade,'comum')='racial' or h.passiva or h.tipo_uso not in('acao','acao_reacao') or c is null or c->>'modo'<>'facilitado' or not (c->>'vez')::boolean or (c->>'pausado')::boolean or c->>'marca' is distinct from marca then raise exception 'Habilidade comum exige sua ação em confronto facilitado.';end if;
 perform public.exigir_acao_v117('personagem',p.id);
 if h.categoria_magica in('magia','feitico') then perform public.validar_magia_elfo_v121('personagem',p.id);end if;
 if p.raca='Kitsune' and exists(select 1 from public.kitsune_estado_v110 where personagem_id=p.id and forma<>'corporal') then raise exception 'Forma espiritual impede habilidades comuns.';end if;
 if p.raca='Ghoul' then
  if c->>'tipo'='grupo' then r:=public.autorizar_acao_grupo_v101(p.id,'habilidade',h.id);else r:=public.autorizar_acao_ghoul_v96(p.id,'habilidade',h.id);end if;
  if not coalesce((r->>'permitida')::boolean,false) then raise exception 'Instinto Ghoul impede esta habilidade.';end if;
 end if;
 cust:=public.custo_energia_elfo_v121('personagem',p.id,coalesce(h.custo_magico,0),h.categoria_magica in('magia','feitico'));
 if cust>p.energia_atual then raise exception 'Energia insuficiente: custo efetivo %.',cust;end if;
 update public.personagens set energia_atual=energia_atual-cust where id=p.id;
 if coalesce(h.duracao,'') !~* '^instant[âa]nea$' then update public.habilidades_personagem set ativa=true where id=h.id;end if;
 ev:=public.registrar_elfo_v121(c,'personagem',p.id,jsonb_build_object('tipo','habilidade-comum','mensagem',h.nome||' usada. O Mestre resolve seu efeito cadastrado.','habilidade_id',h.id,'custo_energia',cust));
 perform public.concluir_acao_elfo_v121(c,'personagem',p.id,h.categoria_magica,ev);
 r:=jsonb_build_object('versao',121,'mensagem',ev->>'mensagem','evento',ev);insert into public.elfo_operacoes_v121 values('personagem',p.id,tentativa,params,r);return r;
end $$;

create or replace function public.resistencia_mental_elfo_v121(personagem_alvo uuid,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;prev public.elfo_operacoes_v121;c jsonb;ev jsonb;r jsonb;begin
 p:=public.autorizar_elfo_v121(personagem_alvo);if tentativa is null then raise exception 'Tentativa obrigatória.';end if;
 c:=public.contexto_turno_v117('personagem',p.id);if c is not null then perform public.travar_contexto_kitsune_v113(c);end if;
 select * into p from public.personagens where id=p.id for update;
 select * into prev from public.elfo_operacoes_v121 where ator_tipo='personagem' and ator_id=p.id and elfo_operacoes_v121.tentativa=resistencia_mental_elfo_v121.tentativa;
 if found then if prev.parametros<>'{"comando":"mental"}'::jsonb then raise exception 'Tentativa reutilizada.';end if;return prev.resultado;end if;
 if p.vida_atual<=0 then raise exception 'Elfo fora de combate.';end if;
 ev:=public.registrar_elfo_v121(c,'personagem',p.id,jsonb_build_object('tipo','resistencia-mental','mensagem','Resistência mental · Vontade + 2d8. O Mestre confirma o efeito resistido.','teste',public.teste_elfo_v121('personagem',p.id,'presenca','Vontade',true)));
 r:=jsonb_build_object('versao',121,'evento',ev,'mensagem',ev->>'mensagem');insert into public.elfo_operacoes_v121 values('personagem',p.id,tentativa,'{"comando":"mental"}',r);return r;
end $$;
