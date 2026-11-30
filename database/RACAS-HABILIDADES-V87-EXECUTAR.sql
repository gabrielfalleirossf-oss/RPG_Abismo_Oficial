-- SISTEMA RACIAL ATIVO — UCHIHA E GHOUL — V87
-- Execute uma única vez no SQL Editor do Supabase, depois publique os arquivos do site.
-- Preserva personagens e habilidades existentes.

alter table public.personagens
  add column if not exists estado_racial jsonb not null default '{}'::jsonb,
  add column if not exists sessao_racial integer not null default 0;

alter table public.habilidades_personagem
  add column if not exists origem_habilidade text not null default 'comum',
  add column if not exists raca_origem text,
  add column if not exists etapa_minima integer,
  add column if not exists chave_racial text,
  add column if not exists protegida boolean not null default false,
  add column if not exists passiva boolean not null default false,
  add column if not exists ativa boolean not null default false,
  add column if not exists habilidade_fonte_id uuid references public.habilidades_personagem(id) on delete set null;

alter table public.habilidades_personagem
  drop constraint if exists habilidades_personagem_origem_habilidade_check,
  add constraint habilidades_personagem_origem_habilidade_check
    check (origem_habilidade in ('comum','racial','copiada')),
  drop constraint if exists habilidades_personagem_tipo_uso_check,
  add constraint habilidades_personagem_tipo_uso_check
    check (tipo_uso in ('acao','reacao','acao_reacao','passiva'));

alter table public.habilidades_npc
  drop constraint if exists habilidades_npc_tipo_uso_check,
  add constraint habilidades_npc_tipo_uso_check
    check (tipo_uso in ('acao','reacao','acao_reacao','passiva'));

create unique index if not exists habilidade_racial_unica_idx
  on public.habilidades_personagem(personagem_id,chave_racial);
create index if not exists habilidade_origem_idx
  on public.habilidades_personagem(personagem_id,origem_habilidade);

create or replace function public.sincronizar_habilidades_raciais(personagem_alvo uuid)
returns void language plpgsql security definer set search_path='public' as $$
declare
  p public.personagens;
  chaves text[] := array[]::text[];
begin
  select * into p from public.personagens where id=personagem_alvo;
  if not found then raise exception 'Personagem não encontrado.'; end if;
  if auth.uid() is not null and p.usuario_id<>auth.uid() and not public.usuario_e_mestre(p.rpg) then
    raise exception 'Sem autorização para sincronizar esta ficha.';
  end if;

  if p.raca='Uchiha' and coalesce(p.etapa_raca,0)>=2 then
    chaves:=array_append(chaves,'olho-ilusao');
    insert into public.habilidades_personagem
      (personagem_id,nome,descricao,categoria_magica,tipo_uso,custo_magico,duracao,recarga,
       criado_por,origem_habilidade,raca_origem,etapa_minima,chave_racial,protegida,passiva)
    values
      (p.id,'Olho da Ilusão','Passiva narrativa do Sharingan. Seus efeitos são definidos pelo Mestre conforme a cena.',
       'tecnica','passiva',null,'Passiva','Narrativa',p.usuario_id,'racial','Uchiha',2,'olho-ilusao',true,true)
    on conflict(personagem_id,chave_racial) do update set
      nome=excluded.nome,descricao=excluded.descricao,tipo_uso=excluded.tipo_uso,
      etapa_minima=excluded.etapa_minima,protegida=true,passiva=true,ativa=true;

    if coalesce(p.etapa_raca,0)=2 then
      chaves:=array_append(chaves,'copia-carmesim');
      insert into public.habilidades_personagem
        (personagem_id,nome,descricao,categoria_magica,tipo_uso,custo_magico,duracao,recarga,
         criado_por,origem_habilidade,raca_origem,etapa_minima,chave_racial,protegida,passiva)
      values
        (p.id,'Cópia Carmesim','Permite ao Uchiha copiar uma habilidade não racial que tenha presenciado durante a sessão. O Mestre registra a habilidade copiada.',
         'tecnica','acao_reacao',null,'Até ser substituída','Definida pela habilidade copiada',p.usuario_id,'racial','Uchiha',2,'copia-carmesim',true,false)
      on conflict(personagem_id,chave_racial) do update set
        nome=excluded.nome,descricao=excluded.descricao,tipo_uso=excluded.tipo_uso,
        etapa_minima=excluded.etapa_minima,protegida=true,passiva=false;
    else
      chaves:=array_append(chaves,'copia-carmesim-aprimorada');
      insert into public.habilidades_personagem
        (personagem_id,nome,descricao,categoria_magica,tipo_uso,custo_magico,duracao,recarga,
         criado_por,origem_habilidade,raca_origem,etapa_minima,chave_racial,protegida,passiva)
      values
        (p.id,'Cópia Carmesim Aprimorada','Versão aprimorada da Cópia Carmesim. Copia uma habilidade não racial presenciada na sessão; o Mestre registra ou substitui a cópia.',
         'tecnica','acao_reacao',null,'Até ser substituída','Definida pela habilidade copiada',p.usuario_id,'racial','Uchiha',3,'copia-carmesim-aprimorada',true,false)
      on conflict(personagem_id,chave_racial) do update set
        nome=excluded.nome,descricao=excluded.descricao,tipo_uso=excluded.tipo_uso,
        etapa_minima=excluded.etapa_minima,protegida=true,passiva=false;
    end if;
  end if;

  if p.raca='Ghoul' then
    chaves:=array_append(chaves,'controle-kagune');
    insert into public.habilidades_personagem
      (personagem_id,nome,descricao,categoria_magica,tipo_uso,custo_magico,duracao,recarga,
       criado_por,origem_habilidade,raca_origem,etapa_minima,chave_racial,protegida,passiva)
    values
      (p.id,'Expor Kagune','Expõe ou recolhe as Kagunes. Enquanto expostas, os bônus raciais ficam ativos e o Ghoul perde 5 de Sanidade no começo de seu turno.',
       'tecnica','acao_reacao',null,'Enquanto estiver exposta','Sem recarga',p.usuario_id,'racial','Ghoul',0,'controle-kagune',true,false)
    on conflict(personagem_id,chave_racial) do update set
      nome=excluded.nome,descricao=excluded.descricao,tipo_uso=excluded.tipo_uso,
      etapa_minima=0,protegida=true,passiva=false;

    if coalesce(p.etapa_raca,0)>=1 then
      chaves:=array_append(chaves,'salto-kagune');
      insert into public.habilidades_personagem
        (personagem_id,nome,descricao,categoria_magica,tipo_uso,custo_magico,duracao,recarga,
         criado_por,origem_habilidade,raca_origem,etapa_minima,chave_racial,protegida,passiva)
      values
        (p.id,'Salto de Kagune','Utiliza as Kagunes expostas para impulsionar o corpo em um salto violento. O alcance e os efeitos narrativos são definidos pelo Mestre.',
         'tecnica','acao',null,'Instantânea','Sem recarga',p.usuario_id,'racial','Ghoul',1,'salto-kagune',true,false)
      on conflict(personagem_id,chave_racial) do update set
        nome=excluded.nome,descricao=excluded.descricao,tipo_uso=excluded.tipo_uso,
        etapa_minima=1,protegida=true,passiva=false;
    end if;

    if coalesce(p.etapa_raca,0)>=2 then
      chaves:=array_append(chaves,'vontade-humana');
      insert into public.habilidades_personagem
        (personagem_id,nome,descricao,categoria_magica,tipo_uso,custo_magico,duracao,recarga,
         criado_por,origem_habilidade,raca_origem,etapa_minima,chave_racial,protegida,passiva)
      values
        (p.id,'Vontade Humana','Com três Kagunes expostas, o Ghoul não utiliza itens nem outras habilidades. Para recolhê-las, precisa obter 17 ou mais em um teste de Vontade.',
         'tecnica','passiva',null,'Enquanto as Kagunes estiverem expostas','Teste de Vontade 17',p.usuario_id,'racial','Ghoul',2,'vontade-humana',true,true)
      on conflict(personagem_id,chave_racial) do update set
        nome=excluded.nome,descricao=excluded.descricao,tipo_uso=excluded.tipo_uso,
        etapa_minima=2,protegida=true,passiva=true,ativa=true;
    end if;
  end if;

  delete from public.habilidades_personagem h
   where h.personagem_id=p.id and h.origem_habilidade='racial'
     and not (h.chave_racial=any(chaves));

  if p.raca is distinct from 'Uchiha' or coalesce(p.etapa_raca,0)<2 then
    delete from public.habilidades_personagem
     where personagem_id=p.id and origem_habilidade='copiada';
  end if;
end $$;
revoke all on function public.sincronizar_habilidades_raciais(uuid) from public;
grant execute on function public.sincronizar_habilidades_raciais(uuid) to authenticated;

create or replace function public.sincronizar_habilidades_raciais_trigger()
returns trigger language plpgsql security definer set search_path='public' as $$
begin
  perform public.sincronizar_habilidades_raciais(new.id);
  if new.raca='Ghoul' and coalesce(new.etapa_raca,0)>=3 then
    update public.personagens
       set sanidade_atual=0,
           estado_racial=coalesce(estado_racial,'{}'::jsonb)||jsonb_build_object('kagune_ativa',false)
     where id=new.id and (sanidade_atual<>0 or coalesce((estado_racial->>'kagune_ativa')::boolean,false));
  end if;
  return new;
end $$;

drop trigger if exists sincronizar_habilidades_raciais_after on public.personagens;
create trigger sincronizar_habilidades_raciais_after
after insert or update of raca,etapa_raca on public.personagens
for each row execute function public.sincronizar_habilidades_raciais_trigger();

create or replace function public.proteger_sanidade_uchiha()
returns trigger language plpgsql set search_path='public' as $$
begin
  if old.raca='Uchiha' and new.sanidade_atual>old.sanidade_atual
     and not coalesce((new.estado_racial->>'liberar_sanidade')::boolean,false) then
    new.sanidade_atual:=old.sanidade_atual;
  end if;
  if new.raca='Ghoul' and coalesce(new.etapa_raca,0)>=3 then new.sanidade_atual:=0; end if;
  return new;
end $$;
drop trigger if exists zz_proteger_sanidade_racial on public.personagens;
create trigger zz_proteger_sanidade_racial before update on public.personagens
for each row execute function public.proteger_sanidade_uchiha();

create or replace function public.alternar_kagune(personagem_alvo uuid, teste_aprovado boolean default false)
returns jsonb language plpgsql security definer set search_path='public' as $$
declare p public.personagens; ativa boolean; nova boolean; qtd integer;
begin
  select * into p from public.personagens where id=personagem_alvo for update;
  if not found or p.raca<>'Ghoul' then raise exception 'Esta ficha não pertence a um Ghoul.'; end if;
  if p.usuario_id<>auth.uid() and not public.usuario_e_mestre(p.rpg) then raise exception 'Sem autorização.'; end if;
  ativa:=coalesce((p.estado_racial->>'kagune_ativa')::boolean,false);
  qtd:=least(4,greatest(1,coalesce(p.etapa_raca,0)+1));
  if ativa and coalesce(p.etapa_raca,0)=2 and not teste_aprovado then
    raise exception 'Para recolher as três Kagunes, faça o teste de Vontade e obtenha 17 ou mais.';
  end if;
  nova:=not ativa;
  if coalesce(p.etapa_raca,0)>=3 then nova:=false; end if;
  update public.personagens set estado_racial=coalesce(estado_racial,'{}'::jsonb)||
    jsonb_build_object('kagune_ativa',nova,'kagunes_expostas',case when nova then qtd else 0 end)
  where id=p.id;
  return jsonb_build_object('ativa',nova,'quantidade',case when nova then qtd else 0 end);
end $$;
revoke all on function public.alternar_kagune(uuid,boolean) from public;
grant execute on function public.alternar_kagune(uuid,boolean) to authenticated;

create or replace function public.iniciar_nova_sessao_racial(personagem_alvo uuid)
returns void language plpgsql security definer set search_path='public' as $$
declare p public.personagens;
begin
  select * into p from public.personagens where id=personagem_alvo for update;
  if not found or p.raca<>'Uchiha' or not public.usuario_e_mestre(p.rpg) then raise exception 'Somente o Mestre pode iniciar a nova sessão de um Uchiha.'; end if;
  update public.personagens
     set sessao_racial=coalesce(sessao_racial,0)+1,
         estado_racial=coalesce(estado_racial,'{}'::jsonb)||jsonb_build_object('liberar_sanidade',true),
         sanidade_atual=sanidade_max
   where id=p.id;
  update public.personagens
     set estado_racial=estado_racial-'liberar_sanidade'
   where id=p.id;
end $$;
revoke all on function public.iniciar_nova_sessao_racial(uuid) from public;
grant execute on function public.iniciar_nova_sessao_racial(uuid) to authenticated;

create or replace function public.copiar_habilidade_carmesim(personagem_alvo uuid, habilidade_fonte uuid)
returns uuid language plpgsql security definer set search_path='public' as $$
declare p public.personagens; fonte public.habilidades_personagem; dono public.personagens; novo uuid;
begin
  select * into p from public.personagens where id=personagem_alvo for update;
  if not found or p.raca<>'Uchiha' or coalesce(p.etapa_raca,0)<2 then raise exception 'O Sharingan ainda não permite a Cópia Carmesim.'; end if;
  if not public.usuario_e_mestre(p.rpg) then raise exception 'O Mestre precisa confirmar a habilidade presenciada.'; end if;
  select * into fonte from public.habilidades_personagem where id=habilidade_fonte;
  if not found or fonte.origem_habilidade<>'comum' then raise exception 'Somente habilidades comuns podem ser copiadas.'; end if;
  select * into dono from public.personagens where id=fonte.personagem_id;
  if not found or dono.rpg<>p.rpg or dono.campanha<>p.campanha or dono.id=p.id then raise exception 'Habilidade inválida para esta sessão.'; end if;
  delete from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='copiada';
  insert into public.habilidades_personagem
    (personagem_id,nome,descricao,foto_path,categoria_magica,tipo_uso,custo_magico,duracao,recarga,
     dano,efeito,tipo_efeito,criado_por,origem_habilidade,raca_origem,etapa_minima,chave_racial,
     protegida,passiva,habilidade_fonte_id)
  values
    (p.id,fonte.nome,fonte.descricao,fonte.foto_path,fonte.categoria_magica,fonte.tipo_uso,
     fonte.custo_magico,fonte.duracao,fonte.recarga,fonte.dano,fonte.efeito,fonte.tipo_efeito,
     auth.uid(),'copiada','Uchiha',p.etapa_raca,'copia-atual',true,fonte.passiva,fonte.id)
  returning id into novo;
  return novo;
end $$;
revoke all on function public.copiar_habilidade_carmesim(uuid,uuid) from public;
grant execute on function public.copiar_habilidade_carmesim(uuid,uuid) to authenticated;

-- Mantém o estado de habilidades de duração contínua entre recarregamentos da página.
-- Passivas são sempre consideradas ativas e não podem ser desligadas manualmente.
create or replace function public.definir_habilidade_ativa(habilidade_alvo uuid, nova_ativa boolean)
returns boolean language plpgsql security definer set search_path='public' as $$
declare h public.habilidades_personagem; p public.personagens;
begin
  select * into h from public.habilidades_personagem where id=habilidade_alvo for update;
  if not found then raise exception 'Habilidade não encontrada.'; end if;
  select * into p from public.personagens where id=h.personagem_id;
  if not found then raise exception 'Personagem não encontrado.'; end if;
  if p.usuario_id<>auth.uid() and not public.usuario_e_mestre(p.rpg) then
    raise exception 'Sem autorização para alterar esta habilidade.';
  end if;
  if h.passiva or h.tipo_uso='passiva' then
    update public.habilidades_personagem set ativa=true where id=h.id;
    return true;
  end if;
  if h.chave_racial='controle-kagune' then
    raise exception 'O estado desta habilidade é controlado pela Kagune.';
  end if;
  update public.habilidades_personagem set ativa=coalesce(nova_ativa,false) where id=h.id;
  return coalesce(nova_ativa,false);
end $$;
revoke all on function public.definir_habilidade_ativa(uuid,boolean) from public;
grant execute on function public.definir_habilidade_ativa(uuid,boolean) to authenticated;

-- Reset seguro para a campanha de treino: não toca em nível, XP, atributos,
-- Energia, inventário, habilidades, raça ou progresso racial.
create or replace function public.resetar_recursos_combate(personagem_alvo uuid)
returns jsonb language plpgsql security definer set search_path='public' as $$
declare p public.personagens; nova_sanidade integer; novo_estado jsonb;
begin
  select * into p from public.personagens where id=personagem_alvo for update;
  if not found then raise exception 'Personagem não encontrado.'; end if;
  if not public.usuario_e_mestre(p.rpg) and not (p.usuario_id=auth.uid() and p.campanha='Testes') then
    raise exception 'Somente o Mestre ou o dono de uma ficha de treino pode restaurar estes recursos.';
  end if;

  nova_sanidade:=case
    when p.raca='Ghoul' and coalesce(p.etapa_raca,0)>=3 then 0
    else greatest(0,coalesce(p.sanidade_max,0))
  end;
  novo_estado:=coalesce(p.estado_racial,'{}'::jsonb);
  if p.raca='Uchiha' then novo_estado:=novo_estado||jsonb_build_object('liberar_sanidade',true); end if;

  update public.personagens
     set vida_atual=greatest(0,coalesce(vida_max,0)),
         defesa=10,
         sanidade_atual=nova_sanidade,
         estado_racial=novo_estado
   where id=p.id;

  if p.raca='Uchiha' then
    update public.personagens set estado_racial=estado_racial-'liberar_sanidade' where id=p.id;
  end if;
  return jsonb_build_object(
    'id',p.id,
    'vida_atual',greatest(0,coalesce(p.vida_max,0)),
    'vida_max',greatest(0,coalesce(p.vida_max,0)),
    'defesa',10,
    'sanidade_atual',nova_sanidade,
    'sanidade_max',greatest(0,coalesce(p.sanidade_max,0))
  );
end $$;
revoke all on function public.resetar_recursos_combate(uuid) from public;
grant execute on function public.resetar_recursos_combate(uuid) to authenticated;

create table if not exists public.turnos_raciais_processados(
  confronto_id uuid not null references public.confrontos(id) on delete cascade,
  versao bigint not null,
  personagem_id uuid not null references public.personagens(id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key(confronto_id,versao,personagem_id)
);
alter table public.turnos_raciais_processados enable row level security;
revoke all on public.turnos_raciais_processados from anon,authenticated;

create or replace function public.processar_turno_racial(confronto_alvo uuid)
returns jsonb language plpgsql security definer set search_path='public' as $$
declare c public.confrontos; pid uuid; p public.personagens; inseriu integer; ativa boolean; nova_vida integer; nova_sanidade integer;
begin
  select * into c from public.confrontos where id=confronto_alvo and ativo for update;
  if not found or c.fase_turno<>'ataque' then return null; end if;
  pid:=case when c.turno_lado='a' then c.personagem_a_id else c.personagem_b_id end;
  if pid is null then return null; end if;
  select * into p from public.personagens where id=pid for update;
  if not found or p.raca<>'Ghoul' then return null; end if;
  if p.usuario_id<>auth.uid() and not public.usuario_e_mestre(p.rpg) then return null; end if;
  insert into public.turnos_raciais_processados(confronto_id,versao,personagem_id)
  values(c.id,c.versao,p.id) on conflict do nothing;
  get diagnostics inseriu=row_count;
  if inseriu=0 then return null; end if;
  ativa:=coalesce((p.estado_racial->>'kagune_ativa')::boolean,false);
  nova_vida:=least(p.vida_max,p.vida_atual+2);
  nova_sanidade:=case when coalesce(p.etapa_raca,0)>=3 then 0 when ativa then greatest(0,p.sanidade_atual-5) else p.sanidade_atual end;
  update public.personagens set vida_atual=nova_vida,sanidade_atual=nova_sanidade where id=p.id;
  return jsonb_build_object('personagem_id',p.id,'vida_atual',nova_vida,'sanidade_atual',nova_sanidade,'kagune_ativa',ativa);
end $$;
revoke all on function public.processar_turno_racial(uuid) from public;
grant execute on function public.processar_turno_racial(uuid) to authenticated;

-- A interface não oferece edição/exclusão para registros protegidos. A remoção não é
-- bloqueada por trigger porque a própria sincronização precisa substituir habilidades
-- quando a raça ou a etapa muda (por exemplo: Cópia Carmesim -> versão aprimorada).
drop trigger if exists proteger_exclusao_habilidade_racial on public.habilidades_personagem;
drop function if exists public.proteger_exclusao_habilidade_racial();

do $$ declare p record; begin
  for p in select id from public.personagens where rpg='abismo' loop
    perform public.sincronizar_habilidades_raciais(p.id);
  end loop;
end $$;

update public.habilidades_personagem
   set ativa=true
 where passiva=true or tipo_uso='passiva';
