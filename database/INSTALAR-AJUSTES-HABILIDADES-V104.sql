-- ABISMO: INSTALADOR ÚNICO V104 (inclui V103). Requer V101 instalada.
-- Execute tudo, inclusive se já instalou V103. Não reinicia os usos.
begin;
-- ABISMO V103: Fome por sangue separada do custo da Kagune.
-- Requer a V101. Execute o arquivo inteiro. Não cura nem cobra turnos na instalação.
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

-- ABISMO V104: dois Saltos de Kagune por personagem e confronto.
-- Requer V103. Reaplicar não reinicia os usos. Nenhum confronto é criado/encerrado.
do $$ begin
 if to_regprocedure('public.definir_presenca_sangue_v103(uuid,boolean)') is null
 or to_regprocedure('public.usar_salto_kagune_v101(uuid)') is null then
   raise exception 'Instale a V103 (sobre a V101) antes da V104.';
 end if;
 if to_regprocedure('public.usar_salto_kagune_base_v103(uuid)') is null then
   alter function public.usar_salto_kagune_v101(uuid) rename to usar_salto_kagune_base_v103;
 end if;
 if to_regprocedure('public.sincronizar_habilidades_raciais_base_v103(uuid)') is null then
   alter function public.sincronizar_habilidades_raciais(uuid) rename to sincronizar_habilidades_raciais_base_v103;
 end if;
end $$;
revoke all on function public.usar_salto_kagune_base_v103(uuid),public.sincronizar_habilidades_raciais_base_v103(uuid) from public,anon,authenticated;

create table if not exists public.ghoul_saltos_v104 (
 tipo_confronto text not null check(tipo_confronto in('grupo','duelo')),
 confronto_id uuid not null,
 personagem_id uuid not null references public.personagens(id) on delete cascade,
 usos integer not null default 0 check(usos between 0 and 2),
 tentativas jsonb not null default '{}'::jsonb,
 primary key(tipo_confronto,confronto_id,personagem_id)
);
alter table public.ghoul_saltos_v104 enable row level security;
revoke all on public.ghoul_saltos_v104 from public,anon,authenticated;

create or replace function public.contexto_salto_ghoul_v104(personagem_alvo uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare g public.confrontos_grupo_v71;c public.confrontos;
begin
 select x.* into g from public.confrontos_grupo_v71 x join public.confronto_participantes_v71 a on a.confronto_id=x.id
 where x.ativo and x.rpg='abismo' and a.tipo='personagem' and a.referencia_id=personagem_alvo and not a.eliminado
 order by x.criado_em desc,x.id limit 1;
 if g.id is not null then return jsonb_build_object('tipo','grupo','id',g.id,'modo',g.modo,'fase',g.fase,'pausado',g.pausado);end if;
 select * into c from public.confrontos where ativo and rpg='abismo'
 and (personagem_a_id=personagem_alvo or personagem_b_id=personagem_alvo) order by criado_em desc,id limit 1;
 if c.id is not null then return jsonb_build_object('tipo','duelo','id',c.id,'modo',c.modo_combate,'fase',c.fase_turno,'pausado',coalesce(c.pausado,false),'votacao',c.fase_v60='votacao');end if;
 return null;
end $$;
revoke all on function public.contexto_salto_ghoul_v104(uuid) from public,anon,authenticated;

create or replace function public.obter_estado_ghoul_v104(personagem_alvo uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare p public.personagens;ctx jsonb;usados integer:=0;
begin
 select * into p from public.personagens where id=personagem_alvo;
 if p.id is null or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização para esta ficha.';end if;
 if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Ghoul' then return jsonb_build_object('versao',104,'aplica',false,'mestre',false);end if;
 ctx:=public.contexto_salto_ghoul_v104(p.id);
 if ctx is not null then select usos into usados from public.ghoul_saltos_v104 where tipo_confronto=ctx->>'tipo' and confronto_id=(ctx->>'id')::uuid and personagem_id=p.id;end if;
 usados:=coalesce(usados,0);
 return jsonb_build_object('versao',104,'aplica',true,'mestre',public.usuario_e_mestre(p.rpg),
 'personagem_id',p.id,'presenciando_sangue',p.presenciando_sangue_v103,'confronto',ctx,'limite',2,'usados',usados,'restantes',2-usados,'esgotado',ctx is not null and usados>=2);
end $$;
revoke all on function public.obter_estado_ghoul_v104(uuid) from public,anon;
grant execute on function public.obter_estado_ghoul_v104(uuid) to authenticated;

create or replace function public.usar_salto_kagune_v104(habilidade_alvo uuid,tentativa uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare h public.habilidades_personagem;p public.personagens;ctx jsonb;g public.confrontos_grupo_v71;c public.confrontos;
 ledger public.ghoul_saltos_v104;resultado jsonb;perm jsonb;chave text:=coalesce(tentativa,gen_random_uuid())::text;
begin
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 select * into p from public.personagens where id=h.personagem_id;
 if h.id is null or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg))
 or p.rpg is distinct from 'abismo' or p.raca is distinct from 'Ghoul' or coalesce(p.etapa_raca,0)<1
 or h.chave_racial is distinct from 'salto-kagune' or h.origem_habilidade is distinct from 'racial' then raise exception 'Salto de Kagune não disponível nesta ficha.';end if;
 ctx:=public.contexto_salto_ghoul_v104(p.id);
 -- Mesma ordem dos motores: confronto, personagem, contador.
 if ctx->>'tipo'='grupo' then
   select * into g from public.confrontos_grupo_v71 where id=(ctx->>'id')::uuid for update;
 elsif ctx->>'tipo'='duelo' then
   select * into c from public.confrontos where id=(ctx->>'id')::uuid for update;
 end if;
 select * into p from public.personagens where id=p.id for update;
 if ctx is distinct from public.contexto_salto_ghoul_v104(p.id) then raise exception 'O confronto mudou. Confira a ficha antes de tentar novamente.';end if;
 if ctx is not null then
   insert into public.ghoul_saltos_v104(tipo_confronto,confronto_id,personagem_id) values(ctx->>'tipo',(ctx->>'id')::uuid,p.id) on conflict do nothing;
   select * into ledger from public.ghoul_saltos_v104 where tipo_confronto=ctx->>'tipo' and confronto_id=(ctx->>'id')::uuid and personagem_id=p.id for update;
   if ledger.tentativas ? chave then return ledger.tentativas->chave;end if;
   if ledger.usos>=2 then raise exception 'Salto de Kagune esgotado: 2 de 2 usos neste confronto.';end if;
 end if;
 if not coalesce((p.estado_racial->>'kagune_ativa')::boolean,false) then raise exception 'Salto de Kagune exige Kagunes expostas.';end if;
 if p.vida_atual<=0 then raise exception 'Personagem fora de combate.';end if;
 if coalesce((ctx->>'pausado')::boolean,false) or coalesce((ctx->>'votacao')::boolean,false) or ctx->>'fase' in('votacao','iniciativa','encerrado') then raise exception 'Aguarde o início/retorno do confronto para usar o Salto.';end if;
 if ctx is not null and ctx->>'modo'='facilitado' then
   resultado:=public.usar_salto_kagune_base_v103(h.id);
 else
   perm:=public.instinto_grupo_v101(p,'habilidade');
   if not coalesce((perm->>'permitida')::boolean,false) then return perm;end if;
   resultado:=jsonb_build_object('permitida',true,'tipo','salto','ator_nome',p.nome,'mensagem',
     case when ctx is null then 'Salto preparado fora de confronto. Nenhum uso de combate foi consumido.' else 'Salto preparado como ação/reação no modo original; o Mestre conduz o efeito narrativo.' end);
 end if;
 if not coalesce((resultado->>'permitida')::boolean,false) then return resultado;end if;
 if ctx is null then return resultado||jsonb_build_object('usados',0,'restantes',2,'limite',2,'confronto',null);end if;
 resultado:=resultado||jsonb_build_object('usados',ledger.usos+1,'restantes',1-ledger.usos,'limite',2,'confronto',ctx);
 update public.ghoul_saltos_v104 set usos=usos+1,tentativas=tentativas||jsonb_build_object(chave,resultado)
 where tipo_confronto=ctx->>'tipo' and confronto_id=(ctx->>'id')::uuid and personagem_id=p.id;
 return resultado;
end $$;
revoke all on function public.usar_salto_kagune_v104(uuid,uuid) from public,anon;
grant execute on function public.usar_salto_kagune_v104(uuid,uuid) to authenticated;

-- Clientes antigos também respeitam o limite, sem acesso à implementação privada.
create or replace function public.usar_salto_kagune_v101(habilidade_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
begin return public.usar_salto_kagune_v104(habilidade_alvo,null);end $$;
revoke all on function public.usar_salto_kagune_v101(uuid) from public,anon;
grant execute on function public.usar_salto_kagune_v101(uuid) to authenticated;

create or replace function public.corrigir_salto_ghoul_v104(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 update public.habilidades_personagem set recarga='2 usos por confronto',descricao='Utiliza as Kagunes expostas para saltar como ação ou reação. Como reação no combate facilitado, evita o golpe recebido sem rolagem de defesa. Pode usar somente duas vezes por confronto, somando ações e reações; depois fica bloqueado até outro confronto. Respeita as restrições de Sanidade e Vontade Humana; o Mestre define o alcance do deslocamento.'
 where personagem_id=personagem_alvo and origem_habilidade='racial' and raca_origem='Ghoul' and chave_racial='salto-kagune'
 and (recarga is distinct from '2 usos por confronto' or descricao not like '%duas vezes por confronto%');
end $$;
revoke all on function public.corrigir_salto_ghoul_v104(uuid) from public,anon,authenticated;
create or replace function public.sincronizar_habilidades_raciais(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 perform public.sincronizar_habilidades_raciais_base_v103(personagem_alvo);
 perform public.corrigir_salto_ghoul_v104(personagem_alvo);
end $$;
revoke all on function public.sincronizar_habilidades_raciais(uuid) from public,anon;
grant execute on function public.sincronizar_habilidades_raciais(uuid) to authenticated;
do $$ declare p record;begin
 for p in select id from public.personagens where rpg='abismo' and raca='Ghoul' loop perform public.corrigir_salto_ghoul_v104(p.id);end loop;
end $$;
commit;
