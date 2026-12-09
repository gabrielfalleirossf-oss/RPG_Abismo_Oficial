-- ABISMO V98 — habilidades ativas Uchiha e menu do Mangekyou.
-- Requer V92/V94. Não altera os bônus raciais, recursos nem regras Ghoul V96.
begin;
do $$ begin
  if to_regprocedure('public.obter_configuracao_ghoul_v94(uuid)') is null
     or to_regprocedure('public.definir_habilidade_ativa(uuid,boolean)') is null then
    raise exception 'Instale as regras raciais V92/V94 antes da V98.';
  end if;
  if to_regprocedure('public.sincronizar_habilidades_raciais_base_v96(uuid)') is null then
    alter function public.sincronizar_habilidades_raciais(uuid) rename to sincronizar_habilidades_raciais_base_v96;
  end if;
  if to_regprocedure('public.definir_habilidade_ativa_base_v96(uuid,boolean)') is null then
    alter function public.definir_habilidade_ativa(uuid,boolean) rename to definir_habilidade_ativa_base_v96;
  end if;
end $$;
revoke all on function public.sincronizar_habilidades_raciais_base_v96(uuid) from public,anon,authenticated;
revoke all on function public.definir_habilidade_ativa_base_v96(uuid,boolean) from public,anon,authenticated;

create or replace function public.sincronizar_habilidades_raciais(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
declare p public.personagens; h record; chaves text[]:='{}'; etapa integer;
begin
  select * into p from public.personagens where id=personagem_alvo;
  if not found then raise exception 'Personagem não encontrado.'; end if;
  if auth.uid() is not null and p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg) then raise exception 'Sem autorização para sincronizar esta ficha.'; end if;
  if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Uchiha' then
    perform public.sincronizar_habilidades_raciais_base_v96(personagem_alvo);return;
  end if;
  etapa:=least(4,greatest(0,coalesce(p.etapa_raca,0)));
  for h in select * from (values
    ('sharingan','Sharingan','Ative ou desative o Sharingan desperto. A ativação fica registrada na ficha. Custos, duração mecânica e efeitos adicionais são definidos pelo Mestre; os bônus raciais existentes não foram alterados por esta atualização.',1,null::integer,'acao_reacao'),
    ('olho-ilusao','Olho da Ilusão','Habilidade ativa do Sharingan de Dois Tomoe ou superior. Registre sua ativação para conduzir a ilusão na cena. Alvos, resistência, custo e efeitos são definidos pelo Mestre.',2,null::integer,'acao'),
    ('copia-carmesim','Cópia Carmesim','Habilidade ativa: permite registrar uma habilidade comum presenciada na sessão. O Mestre confirma e registra a técnica observada. A cópia aparece no arsenal com uma borda especial e conserva a arte e as informações da habilidade original.',2,2,'acao_reacao'),
    ('copia-carmesim-aprimorada','Cópia Carmesim Aprimorada','Habilidade ativa da progressão avançada do Sharingan. Mantém o registro de uma habilidade comum presenciada, confirmado pelo Mestre. Conserva a borda de kunais e shurikens na habilidade copiada. Efeitos adicionais da versão aprimorada são definidos pelo Mestre.',3,null::integer,'acao_reacao'),
    ('previsao-futuro','Previsão do Futuro','Habilidade ativa do Sharingan de Três Tomoe ou superior. Representa a leitura antecipada dos movimentos do oponente. A aplicação narrativa, vantagens, custo e limites são definidos pelo Mestre.',3,null::integer,'acao_reacao'),
    ('olhos-choram-sangue','Olhos que choram sangue','Ative Olhos que choram sangue para abrir o repertório do Mangekyou e escolher Susanoo, Kamui ou Amaterasu. Os três poderes ficam somente dentro dessa interface. Desativar esta habilidade encerra seus poderes ativos.',4,null::integer,'acao'),
    ('susanoo','Susanoo','Poder do Mangekyou: manifesta o guardião espiritual do Uchiha. Ative ou desative para registrar o estado na ficha. Forma, arma mítica, proteção, custo e duração são definidos pelo Mestre.',4,null::integer,'acao_reacao'),
    ('kamui','Kamui','Poder do Mangekyou ligado à distorção do espaço. Ative ou desative para registrar o uso na cena. Alcance, alvos, limites, custo e efeitos são definidos pelo Mestre.',4,null::integer,'acao_reacao'),
    ('amaterasu','Amaterasu','Poder do Mangekyou associado às chamas negras. Ative ou desative para registrar o uso. Dano, alcance, duração, custo e resistência são definidos pelo Mestre.',4,null::integer,'acao')
  ) as d(chave,nome,descricao,minima,maxima,tipo)
  where etapa>=d.minima and (d.maxima is null or etapa<=d.maxima)
  loop
    chaves:=array_append(chaves,h.chave);
    insert into public.habilidades_personagem as atual
      (personagem_id,nome,descricao,categoria_magica,tipo_uso,custo_magico,duracao,recarga,
       criado_por,origem_habilidade,raca_origem,etapa_minima,chave_racial,protegida,passiva,ativa)
    values(p.id,h.nome,h.descricao,'tecnica',h.tipo,null,
      case when h.chave='olhos-choram-sangue' then 'Enquanto ativada · repertório Mangekyou' else 'Até desativar · efeitos a definir' end,
      'A definir pelo Mestre',p.usuario_id,'racial','Uchiha',h.minima,h.chave,true,false,false)
    on conflict(personagem_id,chave_racial) do update set nome=excluded.nome,descricao=excluded.descricao,
      categoria_magica=excluded.categoria_magica,tipo_uso=excluded.tipo_uso,duracao=excluded.duracao,recarga=excluded.recarga,
      origem_habilidade='racial',raca_origem='Uchiha',etapa_minima=excluded.etapa_minima,protegida=true,passiva=false,
      ativa=case when atual.passiva or atual.tipo_uso='passiva' then false else atual.ativa end
    where (atual.nome,atual.descricao,atual.categoria_magica,atual.tipo_uso,atual.duracao,atual.recarga,
      atual.origem_habilidade,atual.raca_origem,atual.etapa_minima,atual.protegida,atual.passiva)
      is distinct from (excluded.nome,excluded.descricao,excluded.categoria_magica,excluded.tipo_uso,excluded.duracao,excluded.recarga,
      'racial','Uchiha',excluded.etapa_minima,true,false);
  end loop;
  delete from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='racial' and not(chave_racial=any(chaves));
  if etapa<2 then delete from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='copiada'; end if;
end $$;
revoke all on function public.sincronizar_habilidades_raciais(uuid) from public,anon;
grant execute on function public.sincronizar_habilidades_raciais(uuid) to authenticated;

create or replace function public.definir_uchiha_habilidade_v98(habilidade_alvo uuid, nova_ativa boolean)
returns boolean language plpgsql security definer set search_path=public as $$
declare h public.habilidades_personagem; p public.personagens; minima integer;
begin
  select * into h from public.habilidades_personagem where id=habilidade_alvo;
  if not found then raise exception 'Habilidade não encontrada.'; end if;
  select * into p from public.personagens where id=h.personagem_id for update;
  if not found or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.'; end if;
  if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Uchiha' or h.origem_habilidade is distinct from 'racial' or h.raca_origem is distinct from 'Uchiha' then
    raise exception 'Esta habilidade não pertence à progressão Uchiha.';
  end if;
  select * into h from public.habilidades_personagem where id=habilidade_alvo and personagem_id=p.id for update;
  if not found then raise exception 'A habilidade mudou; atualize o arsenal.'; end if;
  minima:=case h.chave_racial when 'sharingan' then 1 when 'olho-ilusao' then 2 when 'copia-carmesim' then 2
    when 'copia-carmesim-aprimorada' then 3 when 'previsao-futuro' then 3 when 'susanoo' then 4 when 'kamui' then 4 when 'amaterasu' then 4 when 'olhos-choram-sangue' then 4 else null end;
  if minima is null then raise exception 'Abra o menu Olhos que choram sangue para escolher um poder.'; end if;
  if coalesce(p.etapa_raca,0)<minima or (h.chave_racial='copia-carmesim' and p.etapa_raca<>2) then raise exception 'Esta etapa ainda não libera a habilidade.'; end if;
  if nova_ativa is null then raise exception 'Informe ativar ou desativar.'; end if;
  if nova_ativa and h.chave_racial in ('susanoo','kamui','amaterasu') and not exists(
    select 1 from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='racial'
      and chave_racial='olhos-choram-sangue' and ativa
  ) then raise exception 'Ative Olhos que choram sangue antes de escolher um poder do Mangekyou.'; end if;
  update public.habilidades_personagem set ativa=nova_ativa where id=h.id;
  if h.chave_racial='olhos-choram-sangue' and not nova_ativa then
    update public.habilidades_personagem set ativa=false where personagem_id=p.id and origem_habilidade='racial' and chave_racial in ('susanoo','kamui','amaterasu') and ativa;
  end if;
  return nova_ativa;
end $$;
revoke all on function public.definir_uchiha_habilidade_v98(uuid,boolean) from public,anon;
grant execute on function public.definir_uchiha_habilidade_v98(uuid,boolean) to authenticated;

create or replace function public.definir_habilidade_ativa(habilidade_alvo uuid, nova_ativa boolean)
returns boolean language plpgsql security definer set search_path=public as $$
begin
  if exists(select 1 from public.habilidades_personagem h join public.personagens p on p.id=h.personagem_id
    where h.id=habilidade_alvo and p.rpg='abismo' and p.raca='Uchiha' and h.origem_habilidade='racial') then
    return public.definir_uchiha_habilidade_v98(habilidade_alvo,nova_ativa);
  end if;
  return public.definir_habilidade_ativa_base_v96(habilidade_alvo,nova_ativa);
end $$;
revoke all on function public.definir_habilidade_ativa(uuid,boolean) from public,anon;
grant execute on function public.definir_habilidade_ativa(uuid,boolean) to authenticated;

create or replace function public.obter_uchiha_v98(personagem_alvo uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare p public.personagens; qtd integer;
begin
  select * into p from public.personagens where id=personagem_alvo;
  if not found or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.'; end if;
  select count(*) into qtd from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='racial' and raca_origem='Uchiha' and not passiva;
  return jsonb_build_object('versao',98,'aplica',p.rpg='abismo' and p.raca='Uchiha','etapa',p.etapa_raca,'habilidades',qtd,
    'ok',qtd=case least(4,greatest(0,coalesce(p.etapa_raca,0))) when 0 then 0 when 1 then 1 when 2 then 3 when 3 then 4 else 8 end);
end $$;
revoke all on function public.obter_uchiha_v98(uuid) from public,anon;
grant execute on function public.obter_uchiha_v98(uuid) to authenticated;

do $$ declare p record; begin
  for p in select id from public.personagens where rpg='abismo' and raca='Uchiha' loop perform public.sincronizar_habilidades_raciais(p.id); end loop;
end $$;
-- Compatibilidade com chamadas da V97 sem abrir atalho para os poderes filhos.
create or replace function public.definir_uchiha_habilidade_v97(habilidade_alvo uuid,nova_ativa boolean)
returns boolean language sql security definer set search_path=public as $$
  select public.definir_uchiha_habilidade_v98(habilidade_alvo,nova_ativa)
$$;
revoke all on function public.definir_uchiha_habilidade_v97(uuid,boolean) from public,anon;
grant execute on function public.definir_uchiha_habilidade_v97(uuid,boolean) to authenticated;
create or replace function public.obter_uchiha_v97(personagem_alvo uuid)
returns jsonb language sql security definer set search_path=public as $$
  select public.obter_uchiha_v98(personagem_alvo)||jsonb_build_object('versao',97)
$$;
revoke all on function public.obter_uchiha_v97(uuid) from public,anon;
grant execute on function public.obter_uchiha_v97(uuid) to authenticated;
-- Preserva um poder que já estava ativo na V97, tornando seu estado-pai coerente.
update public.habilidades_personagem pai set ativa=true
where pai.origem_habilidade='racial' and pai.chave_racial='olhos-choram-sangue' and not pai.ativa
  and exists(select 1 from public.personagens p where p.id=pai.personagem_id and p.rpg='abismo' and p.raca='Uchiha' and p.etapa_raca>=4)
  and exists(select 1 from public.habilidades_personagem filha where filha.personagem_id=pai.personagem_id
    and filha.origem_habilidade='racial' and filha.chave_racial in ('susanoo','kamui','amaterasu') and filha.ativa);
notify pgrst,'reload schema';
commit;
select 98 as versao_instalada;
