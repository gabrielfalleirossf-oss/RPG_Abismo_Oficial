-- ABISMO V92. Requer RACAS-HABILIDADES-V87 e o sistema de confrontos existentes.
-- Execute TODO este arquivo no SQL Editor antes de publicar o site. Pode repetir.
begin;

alter table public.confrontos
  add column if not exists rodada_racial_v92 bigint not null default 1,
  add column if not exists lados_atuaram_racial_v92 text[] not null default '{}';

create table if not exists public.ghoul_vontade_v92 (
  personagem_id uuid primary key references public.personagens(id) on delete cascade,
  rodada bigint not null default 1,
  ultima_tentativa bigint,
  rodada_ativa bigint,
  contexto_livre boolean not null default true,
  confronto_ativo uuid references public.confrontos(id) on delete set null,
  dado integer check(dado between 1 and 20)
);
create table if not exists public.ghoul_turno_v92 (
  confronto_id uuid not null references public.confrontos(id) on delete cascade,
  rodada bigint not null,
  personagem_id uuid not null references public.personagens(id) on delete cascade,
  perda_sanidade integer not null default 0,
  reembolsado boolean not null default false,
  primary key(confronto_id,rodada,personagem_id)
);
alter table public.ghoul_vontade_v92 enable row level security;
alter table public.ghoul_turno_v92 enable row level security;
revoke all on public.ghoul_vontade_v92,public.ghoul_turno_v92 from public,anon,authenticated;
-- O dono/Mestre pode receber mudanças em tempo real, mas não escrever na recarga.
grant select on public.ghoul_vontade_v92 to authenticated;
drop policy if exists "dono ou mestre consulta vontade v92" on public.ghoul_vontade_v92;
create policy "dono ou mestre consulta vontade v92" on public.ghoul_vontade_v92 for select to authenticated
using(exists(select 1 from public.personagens p where p.id=personagem_id and (p.usuario_id=auth.uid() or public.usuario_e_mestre(p.rpg))));
do $$ begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime')
     and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='ghoul_vontade_v92') then
    alter publication supabase_realtime add table public.ghoul_vontade_v92;
  end if;
end $$;

-- Um relógio persistente por personagem: iniciar outra luta ou recarregar NÃO zera a recarga.
create or replace function public.contar_rodada_racial_v92()
returns trigger language plpgsql security definer set search_path=public as $$
declare lados text[]; pid uuid; manual boolean:=false;
begin
  if tg_op='INSERT' then
    new.rodada_racial_v92:=1; new.lados_atuaram_racial_v92:='{}';
  else
    manual:=new.rpg='abismo' and new.ativo and old.ativo and old.modo_combate='original'
      and new.rodada_racial_v92=old.rodada_racial_v92+1
      and auth.uid() is not null and (public.usuario_e_mestre(new.rpg) or exists(
        select 1 from public.personagens p where p.id in (new.personagem_a_id,new.personagem_b_id)
        and p.usuario_id=auth.uid() and p.campanha='Testes'));
    new.rodada_racial_v92:=old.rodada_racial_v92;
    new.lados_atuaram_racial_v92:=old.lados_atuaram_racial_v92;
    if manual or (new.rpg='abismo' and old.ativo and new.ativo and new.modo_combate is distinct from 'original'
       and new.fase_turno='ataque' and old.fase_turno in ('ataque','defesa')
       and new.turno_lado is distinct from old.turno_lado
       and coalesce(old.bonus_restantes,0)=0) then
      lados:=old.lados_atuaram_racial_v92;
      if not old.turno_lado=any(lados) then lados:=array_append(lados,old.turno_lado); end if;
      if manual or ('a'=any(lados) and 'b'=any(lados)) then
        new.rodada_racial_v92:=old.rodada_racial_v92+1; lados:='{}';
        foreach pid in array array[new.personagem_a_id,new.personagem_b_id] loop
          if pid is not null then
            insert into public.ghoul_vontade_v92(personagem_id,rodada) values(pid,2)
            on conflict(personagem_id) do update set rodada=ghoul_vontade_v92.rodada+1,rodada_ativa=null;
          end if;
        end loop;
      end if;
      new.lados_atuaram_racial_v92:=lados;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists contar_rodada_racial_v92 on public.confrontos;
create trigger contar_rodada_racial_v92 before insert or update on public.confrontos
for each row execute function public.contar_rodada_racial_v92();

create or replace function public.vontade_humana_ativa_v92(personagem_alvo uuid)
returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.ghoul_vontade_v92 s join public.personagens p on p.id=s.personagem_id
    where p.id=personagem_alvo and p.rpg='abismo' and p.raca='Ghoul' and coalesce(p.etapa_raca,0)>=2
    and s.rodada_ativa=s.rodada and s.dado>=17
    and (s.contexto_livre or s.confronto_ativo is not null)
    and s.confronto_ativo is not distinct from
      (select c.id from public.confrontos c where c.ativo and c.rpg=p.rpg
       and (c.personagem_a_id=p.id or c.personagem_b_id=p.id) order by c.criado_em desc,c.id limit 1)
    and (s.confronto_ativo is null or exists(select 1 from public.confrontos c where c.id=s.confronto_ativo and c.ativo)))
$$;
revoke all on function public.vontade_humana_ativa_v92(uuid) from public,anon,authenticated;

create or replace function public.obter_vontade_humana_v92(personagem_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens; s public.ghoul_vontade_v92; c public.confrontos; restante bigint;
begin
  select * into p from public.personagens where id=personagem_alvo;
  if not found or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.'; end if;
  if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Ghoul' or coalesce(p.etapa_raca,0)<2 then return jsonb_build_object('possui',false,'ativa',false); end if;
  insert into public.ghoul_vontade_v92(personagem_id) values(p.id) on conflict do nothing;
  select * into s from public.ghoul_vontade_v92 where personagem_id=p.id;
  select * into c from public.confrontos where ativo and rpg=p.rpg and (personagem_a_id=p.id or personagem_b_id=p.id) order by criado_em desc,id limit 1;
  restante:=greatest(0,coalesce(s.ultima_tentativa+3-s.rodada,0));
  return jsonb_build_object('possui',true,'ativa',public.vontade_humana_ativa_v92(p.id),
    'rodada',s.rodada,'rodada_combate',c.rodada_racial_v92,'recarga_restante',restante,
    'disponivel',restante=0,'dado',s.dado,'confronto_id',c.id,
    'pode_avancar',(c.id is null or c.modo_combate='original') and (public.usuario_e_mestre(p.rpg) or (p.usuario_id=auth.uid() and p.campanha='Testes')));
end $$;
revoke all on function public.obter_vontade_humana_v92(uuid) from public,anon;
grant execute on function public.obter_vontade_humana_v92(uuid) to authenticated;

-- Mantém a validação V42. Exceção estrita para o Mestre registrar a rolagem
-- de Vontade Humana de outra ficha, já sorteada e persistida por esta RPC.
create or replace function public.validar_rolagem_campanha()
returns trigger language plpgsql security definer set search_path='' as $$
declare p public.personagens; n public.npcs_monstros; valor integer; vontade boolean:=false;
begin
  if (new.personagem_id is null)=(new.npc_id is null) then raise exception 'Informe exatamente um personagem ou NPC/monstro.'; end if;
  if cardinality(new.resultados) is null or cardinality(new.resultados) not between 1 and 100 then raise exception 'Quantidade inválida.'; end if;
  if new.npc_id is not null then
    select * into n from public.npcs_monstros where id=new.npc_id;
    if not found or not public.usuario_e_mestre(n.rpg) then raise exception 'NPC/Monstro sem autorização de Mestre.'; end if;
    new.modificador:=coalesce((n.bonus_pericias->>new.origem)::integer,0);
    new.rpg:=n.rpg;new.campanha:=n.campanha;new.personagem_nome:=n.nome;new.jogador_nome:='Mestre · '||n.tipo;
  else
    select * into p from public.personagens where id=new.personagem_id;
    vontade:=new.origem='Vontade Humana · 1d20 puro · CD 17' and new.faces=20 and cardinality(new.resultados)=1
      and exists(select 1 from public.ghoul_vontade_v92 s where s.personagem_id=new.personagem_id and s.ultima_tentativa=s.rodada and s.dado=new.resultados[1]);
    if p.id is null or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not coalesce(vontade and public.usuario_e_mestre(p.rpg),false)) then raise exception 'Personagem sem autorização.'; end if;
    new.modificador:=case
      when vontade then 0
      when p.origem='Nerd' and new.origem='Medicina' then 2
      when p.origem='Nerd' and new.origem='Sobrevivência' then 1
      when p.origem='Nerd' and new.origem='Percepção' then 3
      when p.origem='Nerd' and new.origem='Investigação' then 1
      when p.origem='Lutador' and new.origem='Esquiva' then 2
      when p.origem='Lutador' and new.origem='HtH' then 3
      when p.origem='Lutador' and new.origem='Bloqueio' then 2
      when p.origem='Bodybuilder' and new.origem='Bloqueio' then 3
      when p.origem='Bodybuilder' and new.origem='Vontade' then 3
      when p.origem='Bodybuilder' and new.origem='Iniciativa' then 1 else 0 end;
    new.rpg:=p.rpg;new.campanha:=p.campanha;new.personagem_nome:=p.nome;
    select nome_exibicao into new.jogador_nome from public.membros_rpg where usuario_id=auth.uid() and rpg=p.rpg and perfil='jogador';
    new.jogador_nome:=coalesce(new.jogador_nome,case when vontade and p.usuario_id<>auth.uid() then 'Mestre · Vontade Humana' else 'Jogador' end);
  end if;
  new.total:=new.modificador;new.critico:=false;
  foreach valor in array new.resultados loop
    if valor is null or valor<1 or valor>new.faces then raise exception 'Resultado inválido.'; end if;
    new.total:=new.total+valor;new.critico:=new.critico or valor=new.faces;
  end loop;
  new.usuario_id:=auth.uid();new.criado_em:=now();return new;
end $$;

create or replace function public.ativar_vontade_humana_v92(personagem_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens; s public.ghoul_vontade_v92; c public.confrontos;
  v_dado integer; passou boolean; devolvido integer:=0; perdido integer:=0; registro uuid;
begin
  -- Mesma ordem de bloqueios do processamento do turno: confronto, ficha, estado.
  select * into c from public.confrontos where ativo and (personagem_a_id=personagem_alvo or personagem_b_id=personagem_alvo) order by criado_em desc,id limit 1 for update;
  select * into p from public.personagens where id=personagem_alvo for update;
  if not found or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.'; end if;
  if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Ghoul' or coalesce(p.etapa_raca,0)<2 then raise exception 'Vontade Humana exige a etapa de Três Kagunes ou superior.'; end if;
  insert into public.ghoul_vontade_v92(personagem_id) values(p.id) on conflict do nothing;
  select * into s from public.ghoul_vontade_v92 where personagem_id=p.id for update;
  if s.ultima_tentativa+3>s.rodada then raise exception 'Vontade Humana em recarga: faltam % rodada(s).',s.ultima_tentativa+3-s.rodada; end if;
  v_dado:=floor(random()*20)::integer+1; passou:=v_dado>=17;
  update public.ghoul_vontade_v92 set ultima_tentativa=s.rodada,dado=v_dado,
    rodada_ativa=case when passou then s.rodada else null end,confronto_ativo=c.id,contexto_livre=c.id is null where personagem_id=p.id;
  if passou and coalesce(p.etapa_raca,0)<3 then
    select perda_sanidade into perdido from public.ghoul_turno_v92
      where confronto_id=c.id and rodada=c.rodada_racial_v92 and personagem_id=p.id and not reembolsado for update;
    devolvido:=least(coalesce(perdido,0),greatest(0,p.sanidade_max-p.sanidade_atual));
    if devolvido>0 then update public.personagens set sanidade_atual=sanidade_atual+devolvido where id=p.id; end if;
    update public.ghoul_turno_v92 set reembolsado=true where confronto_id=c.id and rodada=c.rodada_racial_v92 and personagem_id=p.id;
  end if;
  insert into public.rolagens_campanha(personagem_id,usuario_id,rpg,campanha,jogador_nome,personagem_nome,faces,resultados,total,origem,critico,modificador)
    values(p.id,auth.uid(),p.rpg,p.campanha,'Vontade Humana',p.nome,20,array[v_dado],v_dado,'Vontade Humana · 1d20 puro · CD 17',v_dado=20,0) returning id into registro;
  -- Neutraliza o bônus de origem de versões antigas do histórico de rolagens.
  update public.rolagens_campanha set total=v_dado,modificador=0 where id=registro;
  return public.obter_vontade_humana_v92(p.id)||jsonb_build_object('sucesso',passou,'restaurado',devolvido,'dado',v_dado);
end $$;
revoke all on function public.ativar_vontade_humana_v92(uuid) from public,anon;
grant execute on function public.ativar_vontade_humana_v92(uuid) to authenticated;

-- Fora de confronto ou no modo original, a rodada é conduzida pelo Mestre.
create or replace function public.avancar_rodada_racial_v92(personagem_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens; c public.confrontos;
begin
  select * into c from public.confrontos where ativo and (personagem_a_id=personagem_alvo or personagem_b_id=personagem_alvo) order by criado_em desc,id limit 1 for update;
  select * into p from public.personagens where id=personagem_alvo for update;
  if not found or auth.uid() is null or not (public.usuario_e_mestre(p.rpg) or (p.usuario_id=auth.uid() and p.campanha='Testes')) then raise exception 'Somente o Mestre pode avançar a rodada fora de combate (exceto fichas Testes).'; end if;
  if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Ghoul' or coalesce(p.etapa_raca,0)<2 then raise exception 'Esta ficha não possui Vontade Humana.'; end if;
  if c.id is not null and c.modo_combate is distinct from 'original' then raise exception 'O confronto controla as rodadas automaticamente.'; end if;
  if c.id is not null then
    update public.confrontos set rodada_racial_v92=rodada_racial_v92+1 where id=c.id;
  else
    insert into public.ghoul_vontade_v92(personagem_id,rodada) values(p.id,2)
      on conflict(personagem_id) do update set rodada=ghoul_vontade_v92.rodada+1,rodada_ativa=null;
  end if;
  return public.obter_vontade_humana_v92(p.id);
end $$;
revoke all on function public.avancar_rodada_racial_v92(uuid) from public,anon;
grant execute on function public.avancar_rodada_racial_v92(uuid) to authenticated;

create or replace function public.proteger_sanidade_vontade_v92()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if old.raca='Ghoul' and new.raca='Ghoul' and coalesce(new.etapa_raca,0)<3
     and new.sanidade_atual<old.sanidade_atual and public.vontade_humana_ativa_v92(old.id) then
    new.sanidade_atual:=old.sanidade_atual;
  end if;
  return new;
end $$;
drop trigger if exists zy_proteger_sanidade_vontade_v92 on public.personagens;
create trigger zy_proteger_sanidade_vontade_v92 before update on public.personagens
for each row execute function public.proteger_sanidade_vontade_v92();

-- Uma regeneração/cobrança por rodada, não por versão de ação/ataque extra.
create or replace function public.processar_turno_racial(confronto_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c public.confrontos; pid uuid; p public.personagens; inseriu integer;
  exposta boolean; protegida boolean; vida integer; sanidade integer;
begin
  select * into c from public.confrontos where id=confronto_alvo and ativo for update;
  if not found or c.rpg<>'abismo' or c.fase_turno<>'ataque' then return null; end if;
  pid:=case when c.turno_lado='a' then c.personagem_a_id else c.personagem_b_id end;
  select * into p from public.personagens where id=pid for update;
  if not found or p.raca is distinct from 'Ghoul' or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then return null; end if;
  insert into public.ghoul_turno_v92(confronto_id,rodada,personagem_id) values(c.id,c.rodada_racial_v92,p.id) on conflict do nothing;
  get diagnostics inseriu=row_count; if inseriu=0 then return null; end if;
  exposta:=coalesce((p.estado_racial->>'kagune_ativa')::boolean,false);
  protegida:=public.vontade_humana_ativa_v92(p.id);
  vida:=least(p.vida_max,p.vida_atual+2);
  sanidade:=case when coalesce(p.etapa_raca,0)>=3 then 0 when exposta and not protegida then greatest(0,p.sanidade_atual-5) else p.sanidade_atual end;
  update public.personagens set vida_atual=vida,sanidade_atual=sanidade where id=p.id;
  update public.ghoul_turno_v92 set perda_sanidade=greatest(0,p.sanidade_atual-sanidade) where confronto_id=c.id and rodada=c.rodada_racial_v92 and personagem_id=p.id;
  return jsonb_build_object('personagem_id',p.id,'vida_atual',vida,'sanidade_atual',sanidade,'kagune_ativa',exposta,
    'vida_recuperada',vida-p.vida_atual,'sanidade_perdida',greatest(0,p.sanidade_atual-sanidade),'vontade_humana',protegida);
end $$;

-- Preserva a sincronização anterior (Uchiha, cópias e demais habilidades), corrigindo só Vontade Humana.
do $$ begin
  if to_regprocedure('public.sincronizar_habilidades_raciais_base_v87(uuid)') is null then
    alter function public.sincronizar_habilidades_raciais(uuid) rename to sincronizar_habilidades_raciais_base_v87;
  end if;
end $$;
revoke all on function public.sincronizar_habilidades_raciais_base_v87(uuid) from public,anon,authenticated;
create or replace function public.sincronizar_habilidades_raciais(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
  perform public.sincronizar_habilidades_raciais_base_v87(personagem_alvo);
  update public.habilidades_personagem set
    descricao='Ative e role 1d20, sem bônus. Com 17 ou mais, não perde Sanidade e pode usar magias, feitiços, técnicas, itens e defesas nesta rodada, mesmo sob o instinto Ghoul. Devolve a perda da Kagune já cobrada nesta rodada. Sucesso ou falha: uma tentativa a cada 3 rodadas.',
    categoria_magica='tecnica',tipo_uso='acao',passiva=false,ativa=false,
    custo_magico=null,duracao='Até o fim da rodada atual',recarga='3 rodadas (mesmo se falhar)'
  where personagem_id=personagem_alvo and chave_racial='vontade-humana' and origem_habilidade='racial';
end $$;
revoke all on function public.sincronizar_habilidades_raciais(uuid) from public,anon;
grant execute on function public.sincronizar_habilidades_raciais(uuid) to authenticated;

-- Evita que a RPC genérica contorne o d20 e a recarga.
create or replace function public.bloquear_toggle_vontade_v92()
returns trigger language plpgsql set search_path=public as $$
begin
  if new.chave_racial='vontade-humana' and new.origem_habilidade='racial' then new.ativa:=false; end if;
  return new;
end $$;
drop trigger if exists bloquear_toggle_vontade_v92 on public.habilidades_personagem;
create trigger bloquear_toggle_vontade_v92 before insert or update on public.habilidades_personagem
for each row execute function public.bloquear_toggle_vontade_v92();

-- Uma cobrança da versão anterior não é cobrada novamente ao instalar no meio
-- de um confronto. Ela não entra no reembolso, pois a V87 não guardava o valor real.
insert into public.ghoul_turno_v92(confronto_id,rodada,personagem_id)
select c.id,c.rodada_racial_v92,t.personagem_id from public.confrontos c
join public.turnos_raciais_processados t on t.confronto_id=c.id and t.versao=c.versao
where c.ativo and c.rpg='abismo'
on conflict do nothing;

do $$ declare p record; begin
  for p in select id from public.personagens where rpg='abismo' and raca='Ghoul' loop
    perform public.sincronizar_habilidades_raciais(p.id);
  end loop;
end $$;
commit;
