-- ABISMO V103: Fome por sangue separada do custo da Kagune.
-- Requer a V101. Execute o arquivo inteiro. Não cura nem cobra turnos na instalação.
begin;
do $$ begin
  if to_regprocedure('public.grupo_do_personagem_v101(uuid)') is null
     or to_regprocedure('public.processar_ghoul_facilitado_v96(uuid)') is null then
    raise exception 'Instale GHOUL-GRUPO-RESULTADOS-SALTO-V101 antes da V103.';
  end if;
  if to_regprocedure('public.sincronizar_habilidades_raciais_base_v102(uuid)') is null then
    alter function public.sincronizar_habilidades_raciais(uuid) rename to sincronizar_habilidades_raciais_base_v102;
  end if;
end $$;
revoke all on function public.sincronizar_habilidades_raciais_base_v102(uuid) from public,anon,authenticated;

alter table public.personagens add column if not exists presenciando_sangue_v103 boolean not null default false;

-- O jogador não pode marcar/desmarcar a condição por update direto na ficha.
create or replace function public.proteger_sangue_ghoul_v103()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.rpg is distinct from 'abismo' or new.raca is distinct from 'Ghoul' then
    new.presenciando_sangue_v103:=false;
    return new;
  end if;
  if (tg_op='INSERT' and new.presenciando_sangue_v103)
     or (tg_op='UPDATE' and new.presenciando_sangue_v103 is distinct from old.presenciando_sangue_v103) then
    if auth.uid() is null or not public.usuario_e_mestre(new.rpg) then
      raise exception 'Somente o Mestre pode marcar ou encerrar a presença de sangue.';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.proteger_sangue_ghoul_v103() from public,anon,authenticated;
drop trigger if exists proteger_sangue_ghoul_v103 on public.personagens;
create trigger proteger_sangue_ghoul_v103 before insert or update on public.personagens
for each row execute function public.proteger_sangue_ghoul_v103();

create or replace function public.definir_presenca_sangue_v103(personagem_alvo uuid,presenciando boolean)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;
begin
  select * into p from public.personagens where id=personagem_alvo for update;
  if p.id is null or auth.uid() is null or not public.usuario_e_mestre(p.rpg) then raise exception 'Somente o Mestre pode marcar ou encerrar a presença de sangue.'; end if;
  if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Ghoul' then raise exception 'Esta condição pertence somente aos Ghouls de Abismo.'; end if;
  if presenciando is null then raise exception 'Informe se há presença de sangue.'; end if;
  update public.personagens set presenciando_sangue_v103=presenciando where id=p.id returning * into p;
  return to_jsonb(p);
end $$;
revoke all on function public.definir_presenca_sangue_v103(uuid,boolean) from public,anon;
grant execute on function public.definir_presenca_sangue_v103(uuid,boolean) to authenticated;

-- Só metadados: conserva IDs, fotos, ativação, recargas e os valores da ficha.
create or replace function public.corrigir_descricoes_ghoul_v103(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
  update public.habilidades_personagem h set descricao=d.descricao,duracao=d.duracao
  from (values
    ('fome-descontrolada',
     'Quando o Ghoul presencia sangue, perde 5 de Sanidade por turno. Esta passiva não concede bônus. O Mestre marca e encerra a presença de sangue. A perda é separada do custo da Kagune: se ambas as condições estiverem ativas, perde 10 de Sanidade por turno. Vontade Humana bem-sucedida impede as perdas nesta rodada.',
     'Enquanto presenciar sangue'),
    ('controle-kagune',
     'Expõe ou recolhe as Kagunes. Nas etapas de Uma a Três Kagunes, a exposição ativa os bônus da etapa e custa 5 de Sanidade no início do turno, independentemente da presença de sangue. Com Quatro Kagunes, os bônus são permanentes: evoluir preserva a Sanidade e expor as quatro é que a zera. Recolher não devolve Sanidade automaticamente. Este custo pertence à Kagune, não à passiva Fome Descontrolada.',
     'Enquanto estiver exposta'),
    ('vontade-humana',
     'Ative e role 1d20, sem bônus. Com 17 ou mais, não perde Sanidade e pode usar magias, feitiços, técnicas, itens e defesas nesta rodada, mesmo sob o instinto Ghoul. Devolve as perdas por sangue e pelo custo da Kagune já cobradas nesta rodada, até o total efetivamente perdido. Sucesso ou falha: uma tentativa a cada 3 rodadas. Não anula nem reembolsa o zeramento de Sanidade por expor as quatro Kagunes.',
     'Até o fim da rodada atual')
  ) as d(chave,descricao,duracao)
  where h.personagem_id=personagem_alvo and h.origem_habilidade='racial' and h.raca_origem='Ghoul'
    and h.chave_racial=d.chave
    and exists(select 1 from public.personagens p where p.id=h.personagem_id and p.rpg='abismo' and p.raca='Ghoul')
    and (h.descricao,h.duracao) is distinct from (d.descricao,d.duracao);
end $$;
revoke all on function public.corrigir_descricoes_ghoul_v103(uuid) from public,anon,authenticated;
create or replace function public.sincronizar_habilidades_raciais(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
  perform public.sincronizar_habilidades_raciais_base_v102(personagem_alvo);
  perform public.corrigir_descricoes_ghoul_v103(personagem_alvo);
end $$;
revoke all on function public.sincronizar_habilidades_raciais(uuid) from public,anon;
grant execute on function public.sincronizar_habilidades_raciais(uuid) to authenticated;

-- As perdas são independentes e limitadas à Sanidade realmente disponível.
-- Quatro expostas continuam zerando Sanidade, sem ser reembolsadas por Vontade.
create or replace function public.perdas_ghoul_v103(p public.personagens)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare san integer:=greatest(0,coalesce(p.sanidade_atual,0)); kagune integer:=0; sangue integer:=0;
  exposta boolean:=coalesce((p.estado_racial->>'kagune_ativa')::boolean,false);
begin
  if p.rpg='abismo' and p.raca='Ghoul' then
    if exposta and coalesce(p.etapa_raca,0)>=3 then
      kagune:=san;san:=0;
    elsif not public.vontade_humana_ativa_v92(p.id) then
      if exposta then kagune:=least(san,5);san:=san-kagune;end if;
      if p.presenciando_sangue_v103 then sangue:=least(san,5);san:=san-sangue;end if;
    end if;
    -- Na quarta forma recolhida, sangue também causa Fome, sem zeramento instantâneo.
  end if;
  return jsonb_build_object('sanidade_atual',san,'perda_kagune',kagune,'perda_sangue',sangue,
    'sanidade_perdida',kagune+sangue,'presenciando_sangue',p.presenciando_sangue_v103);
end $$;
revoke all on function public.perdas_ghoul_v103(public.personagens) from public,anon,authenticated;

-- Um registro por rodada e personagem: refresh, ações extras e mudanças de condição
-- não repetem uma cobrança. Marcar sangue não cobra retroativamente o turno atual.
create or replace function public.efeito_turno_grupo_v101()
returns trigger language plpgsql security definer set search_path=public as $$
declare p public.personagens;novo integer;san integer;vida integer;ev jsonb;perdas jsonb;
begin
  if new.rpg<>'abismo' or new.modo is distinct from 'facilitado' or not new.ativo or new.pausado or new.fase<>'acao' then return new;end if;
  select x.* into p from public.confronto_participantes_v71 a join public.personagens x on a.tipo='personagem' and a.referencia_id=x.id
    where a.id=new.turno_participante_id and not a.eliminado for update of x;
  if not found or p.raca is distinct from 'Ghoul' or p.vida_atual<=0 then return new;end if;
  insert into public.ghoul_grupo_turno_v101(confronto_id,rodada,personagem_id)
    values(new.id,new.rodada_racial_v101,p.id) on conflict do nothing;
  get diagnostics novo=row_count;if novo=0 then return new;end if;
  insert into public.ghoul_vontade_v92(personagem_id) values(p.id) on conflict do nothing;
  update public.ghoul_vontade_v92 set grupo_ativo_v101=new.id,confronto_ativo=null,contexto_livre=false,
    rodada_ativa=case when grupo_ativo_v101 is distinct from new.id then null else rodada_ativa end where personagem_id=p.id;
  perdas:=public.perdas_ghoul_v103(p);san:=(perdas->>'sanidade_atual')::integer;
  vida:=least(p.vida_max,p.vida_atual+2);
  update public.personagens set vida_atual=vida,sanidade_atual=san where id=p.id;
  update public.ghoul_grupo_turno_v101 set perda_sanidade=(perdas->>'sanidade_perdida')::integer
    where confronto_id=new.id and rodada=new.rodada_racial_v101 and personagem_id=p.id;
  ev:=perdas||jsonb_build_object('personagem_id',p.id,'ator_nome',p.nome,'rodada',new.rodada_racial_v101,'vida_recuperada',vida-p.vida_atual);
  insert into public.historico_confronto_grupo_v71(confronto_id,participante_id,tipo,titulo,detalhes)
    values(new.id,new.turno_participante_id,'turno-ghoul','Início de turno Ghoul',ev);
  return new;
end $$;
revoke all on function public.efeito_turno_grupo_v101() from public,anon,authenticated;

-- O motor antigo de duelos/original utiliza o mesmo cálculo de custos.
create or replace function public.processar_ghoul_duelo_v103(confronto_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c public.confrontos;p public.personagens;pid uuid;novo integer;vida integer;san integer;perdas jsonb;
begin
  select * into c from public.confrontos where id=confronto_alvo and ativo for update;
  if not found or c.rpg<>'abismo' or c.fase_turno<>'ataque' or coalesce(c.pausado,false) or c.fase_v60='votacao' then return null;end if;
  pid:=case when c.turno_lado='a' then c.personagem_a_id else c.personagem_b_id end;
  select * into p from public.personagens where id=pid for update;
  if not found or p.raca is distinct from 'Ghoul' or p.rpg<>'abismo' or p.vida_atual<=0 then return null;end if;
  insert into public.ghoul_turno_v92(confronto_id,rodada,personagem_id) values(c.id,c.rodada_racial_v92,p.id) on conflict do nothing;
  get diagnostics novo=row_count;if novo=0 then return null;end if;
  perdas:=public.perdas_ghoul_v103(p);san:=(perdas->>'sanidade_atual')::integer;vida:=least(p.vida_max,p.vida_atual+2);
  update public.personagens set vida_atual=vida,sanidade_atual=san where id=p.id;
  update public.ghoul_turno_v92 set perda_sanidade=(perdas->>'sanidade_perdida')::integer
    where confronto_id=c.id and rodada=c.rodada_racial_v92 and personagem_id=p.id;
  return perdas||jsonb_build_object('personagem_id',p.id,'vida_atual',vida,'kagune_ativa',coalesce((p.estado_racial->>'kagune_ativa')::boolean,false),
    'vida_recuperada',vida-p.vida_atual,'vontade_humana',public.vontade_humana_ativa_v92(p.id));
end $$;
revoke all on function public.processar_ghoul_duelo_v103(uuid) from public,anon,authenticated;
create or replace function public.processar_ghoul_facilitado_v96(confronto_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from public.confrontos where id=confronto_alvo and modo_combate='facilitado') then return null;end if;
  return public.processar_ghoul_duelo_v103(confronto_alvo);
end $$;
revoke all on function public.processar_ghoul_facilitado_v96(uuid) from public,anon,authenticated;
create or replace function public.processar_turno_racial(confronto_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c public.confrontos;
begin
  select * into c from public.confrontos where id=confronto_alvo;
  if c.id is null or auth.uid() is null or not (public.usuario_e_mestre(c.rpg) or exists(
    select 1 from public.personagens p where p.id in(c.personagem_a_id,c.personagem_b_id) and p.usuario_id=auth.uid())) then return null;end if;
  return public.processar_ghoul_duelo_v103(c.id);
end $$;
revoke all on function public.processar_turno_racial(uuid) from public,anon;
grant execute on function public.processar_turno_racial(uuid) to authenticated;

-- As rotinas V101/V92 já reembolsam o total efetivamente cobrado nas etapas 1–3.
-- Na quarta recolhida, permitem também devolver a perda por sangue; nunca devolvem
-- o zeramento causado pela exposição das quatro Kagunes.
do $$ begin
  if to_regprocedure('public.ativar_vontade_humana_base_v102(uuid)') is null then
    alter function public.ativar_vontade_humana_v92(uuid) rename to ativar_vontade_humana_base_v102;
  end if;
end $$;
revoke all on function public.ativar_vontade_humana_base_v102(uuid) from public,anon,authenticated;
create or replace function public.ativar_vontade_humana_v92(personagem_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare resultado jsonb;p public.personagens;gid uuid;cid uuid;rodada_atual bigint;perdido integer;devolvido integer;
begin
  resultado:=public.ativar_vontade_humana_base_v102(personagem_alvo);
  select * into p from public.personagens where id=personagem_alvo for update;
  if (resultado->>'sucesso')::boolean and p.etapa_raca>=3 and not coalesce((p.estado_racial->>'kagune_ativa')::boolean,false) then
    gid:=public.grupo_do_personagem_v101(p.id);
    if gid is not null then
      select rodada_racial_v101 into rodada_atual from public.confrontos_grupo_v71 where id=gid;
      select perda_sanidade into perdido from public.ghoul_grupo_turno_v101
        where confronto_id=gid and rodada=rodada_atual and personagem_id=p.id and not reembolsado for update;
    else
      select id,rodada_racial_v92 into cid,rodada_atual from public.confrontos
        where ativo and (personagem_a_id=p.id or personagem_b_id=p.id) order by criado_em desc,id limit 1;
      select perda_sanidade into perdido from public.ghoul_turno_v92
        where confronto_id=cid and rodada=rodada_atual and personagem_id=p.id and not reembolsado for update;
    end if;
    devolvido:=least(coalesce(perdido,0),greatest(0,p.sanidade_max-p.sanidade_atual));
    if devolvido>0 then update public.personagens set sanidade_atual=sanidade_atual+devolvido where id=p.id;end if;
    if gid is not null then
      update public.ghoul_grupo_turno_v101 set reembolsado=true where confronto_id=gid and rodada=rodada_atual and personagem_id=p.id;
    else
      update public.ghoul_turno_v92 set reembolsado=true where confronto_id=cid and rodada=rodada_atual and personagem_id=p.id;
    end if;
    resultado:=resultado||jsonb_build_object('restaurado',devolvido);
  end if;
  return resultado;
end $$;
revoke all on function public.ativar_vontade_humana_v92(uuid) from public,anon;
grant execute on function public.ativar_vontade_humana_v92(uuid) to authenticated;

do $$ declare p record;begin
  for p in select id from public.personagens where rpg='abismo' and raca='Ghoul' loop
    perform public.corrigir_descricoes_ghoul_v103(p.id);
  end loop;
end $$;
commit;
