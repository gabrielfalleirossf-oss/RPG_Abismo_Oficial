-- ABISMO V93: Salto de Kagune Ação/Reação e passivas com imagens próprias.
-- Requer a V92. Execute este arquivo inteiro antes de publicar os arquivos V93.
-- Não muda o d20, a recarga ou o estado atual de Vontade Humana.
begin;
do $$ begin
  if to_regprocedure('public.obter_vontade_humana_v92(uuid)') is null
     or to_regprocedure('public.sincronizar_habilidades_raciais_base_v87(uuid)') is null then
    raise exception 'Execute GHOUL-VONTADE-HUMANA-V92-EXECUTAR.sql antes desta atualização V93.';
  end if;
end $$;

create or replace function public.sincronizar_habilidades_raciais(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
declare p public.personagens; h record; chaves text[]:='{}'; etapa integer;
begin
  select * into p from public.personagens where id=personagem_alvo;
  if not found then raise exception 'Personagem não encontrado.'; end if;
  if auth.uid() is not null and p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg) then
    raise exception 'Sem autorização para sincronizar esta ficha.';
  end if;
  -- Não altera as regras de Uchiha nem cria passivas Ghoul em outros RPGs/raças.
  if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Ghoul' then
    perform public.sincronizar_habilidades_raciais_base_v87(p.id);
    return;
  end if;
  etapa:=greatest(0,coalesce(p.etapa_raca,0));
  for h in select * from (values
    ('controle-kagune','Expor Kagune',
     'Expõe ou recolhe as Kagunes. Enquanto expostas, os bônus raciais ficam ativos e o Ghoul perde 5 de Sanidade no começo de seu turno.',
     'acao_reacao',false,0,null::integer,'Enquanto estiver exposta','Sem recarga'),
    ('salto-kagune','Salto de Kagune',
     'Utiliza as Kagunes expostas para impulsionar o corpo em um salto violento. Pode ser usado como ação ou reação. O alcance e os efeitos narrativos são definidos pelo Mestre.',
     'acao_reacao',false,1,null::integer,'Instantânea','Sem recarga'),
    ('vontade-humana','Vontade Humana',
     'Ative e role 1d20, sem bônus. Com 17 ou mais, não perde Sanidade e pode usar magias, feitiços, técnicas, itens e defesas nesta rodada, mesmo sob o instinto Ghoul. Devolve a perda da Kagune já cobrada nesta rodada. Sucesso ou falha: uma tentativa a cada 3 rodadas.',
     'acao',false,2,null::integer,'Até o fim da rodada atual','3 rodadas (mesmo se falhar)'),
    ('dieta-humanos','Dieta de Humanos',
     'O organismo Ghoul aceita somente café e carne crua recém-abatida. Outros alimentos são rejeitados. Restrição narrativa permanente, conduzida pelo Mestre.',
     'passiva',true,0,null::integer,'Permanente','Automática'),
    ('fome-descontrolada','Fome Descontrolada',
     'Enquanto a Kagune estiver exposta, perde 5 de Sanidade no início do turno, uma vez por rodada. Vontade Humana bem-sucedida impede a perda nesta rodada e devolve o desconto atual já registrado. Na forma de Quatro Kagunes, a Sanidade permanece zerada.',
     'passiva',true,0,null::integer,'Enquanto a Kagune estiver exposta','Automática'),
    ('regeneracao-natural','Regeneração Natural',
     'Recupera 2 de Vida a cada rodada, sem ultrapassar a Vida máxima. Não exige que as Kagunes estejam expostas e não concede cura extra ao abrir ou atualizar a ficha.',
     'passiva',true,0,null::integer,'Permanente','Uma aplicação por rodada'),
    ('instinto-canibal','Instinto Canibal',
     'Com menos de 30 de Sanidade, precisa obter 15 ou mais em um teste de Vontade para se defender ou usar habilidades e itens. Ao zerar a Sanidade, aplica-se Descontrolado. Vontade Humana bem-sucedida suspende essa restrição até o fim da rodada.',
     'passiva',true,0,null::integer,'Sanidade entre 1 e 29','Automática'),
    ('descontrolado','Descontrolado',
     'Com Sanidade zerada, não pode se defender, usar itens nem usar magias, feitiços, técnicas ou outras habilidades. Vontade Humana ainda pode ser tentada: com sucesso, recupera o controle até o fim da rodada.',
     'passiva',true,0,null::integer,'Enquanto a Sanidade estiver zerada','Automática'),
    ('fera-enjaulada','Fera Enjaulada',
     'Na etapa de Três Kagunes, enquanto elas estiverem expostas, não consegue usar itens nem outras habilidades. Para recolhê-las, precisa obter 17 ou mais em um teste de Vontade. Vontade Humana bem-sucedida libera o controle nesta rodada.',
     'passiva',true,2,2,'Três Kagunes expostas','Automática'),
    ('predador-completo','Predador Completo',
     'Na forma de Quatro Kagunes, todos os bônus raciais conquistados são permanentes, mesmo sem expor a Kagune. A Sanidade permanece zerada. Vontade Humana pode permitir agir nesta rodada, mas não restaura a Sanidade desta forma.',
     'passiva',true,3,null::integer,'Permanente na forma de Quatro Kagunes','Automática')
  ) as d(chave,nome,descricao,tipo,passiva,minima,maxima,duracao,recarga)
  where etapa>=d.minima and (d.maxima is null or etapa<=d.maxima)
  loop
    chaves:=array_append(chaves,h.chave);
    insert into public.habilidades_personagem as atual
      (personagem_id,nome,descricao,categoria_magica,tipo_uso,custo_magico,duracao,recarga,
       criado_por,origem_habilidade,raca_origem,etapa_minima,chave_racial,protegida,passiva,ativa)
    values(p.id,h.nome,h.descricao,'tecnica',h.tipo,null,h.duracao,h.recarga,
      p.usuario_id,'racial','Ghoul',h.minima,h.chave,true,h.passiva,h.passiva)
    on conflict(personagem_id,chave_racial) do update set
      nome=excluded.nome,descricao=excluded.descricao,categoria_magica=excluded.categoria_magica,
      tipo_uso=excluded.tipo_uso,custo_magico=excluded.custo_magico,duracao=excluded.duracao,
      recarga=excluded.recarga,origem_habilidade=excluded.origem_habilidade,raca_origem=excluded.raca_origem,
      etapa_minima=excluded.etapa_minima,protegida=true,passiva=excluded.passiva,
      ativa=case when excluded.passiva then true else atual.ativa end
    where (atual.nome,atual.descricao,atual.categoria_magica,atual.tipo_uso,atual.custo_magico,
      atual.duracao,atual.recarga,atual.origem_habilidade,atual.raca_origem,atual.etapa_minima,atual.protegida,atual.passiva)
      is distinct from (excluded.nome,excluded.descricao,excluded.categoria_magica,excluded.tipo_uso,
      excluded.custo_magico,excluded.duracao,excluded.recarga,excluded.origem_habilidade,
      excluded.raca_origem,excluded.etapa_minima,true,excluded.passiva);
  end loop;
  delete from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='racial' and not (chave_racial=any(chaves));
  delete from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='copiada';
end $$;
revoke all on function public.sincronizar_habilidades_raciais(uuid) from public,anon;
grant execute on function public.sincronizar_habilidades_raciais(uuid) to authenticated;

do $$ declare p record; begin
  for p in select id from public.personagens where rpg='abismo' and raca='Ghoul' loop
    perform public.sincronizar_habilidades_raciais(p.id);
  end loop;
end $$;
commit;
