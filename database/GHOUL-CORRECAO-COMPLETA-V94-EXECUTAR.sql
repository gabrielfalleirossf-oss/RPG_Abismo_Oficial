-- ABISMO V94: passivas, Salto Ação/Reação e Sanidade das Quatro Kagunes.
-- Execute TODO este arquivo no SQL Editor. Requer V92; NÃO precisa executar V93.
-- Não restaura automaticamente Sanidade perdida em versões antigas.
begin;
do $$ begin
  if to_regprocedure('public.obter_vontade_humana_v92(uuid)') is null or to_regprocedure('public.sincronizar_habilidades_raciais_base_v87(uuid)') is null then
    raise exception 'Execute o SQL GHOUL-VONTADE-HUMANA-V92 antes da V94.';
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
     'Expõe ou recolhe as Kagunes. Nas etapas de Uma a Três Kagunes, a exposição ativa os bônus e custa 5 de Sanidade no início do turno. Com Quatro Kagunes, os bônus são permanentes: evoluir preserva a Sanidade e expor as quatro é que a zera. Recolher não devolve Sanidade automaticamente.',
     'acao_reacao',false,0,null::integer,'Enquanto estiver exposta','Sem recarga'),
    ('salto-kagune','Salto de Kagune',
     'Utiliza as Kagunes expostas para impulsionar o corpo em um salto violento. Pode ser usado como ação ou reação. O alcance e os efeitos narrativos são definidos pelo Mestre.',
     'acao_reacao',false,1,null::integer,'Instantânea','Sem recarga'),
    ('vontade-humana','Vontade Humana',
     'Ative e role 1d20, sem bônus. Com 17 ou mais, não perde Sanidade e pode usar magias, feitiços, técnicas, itens e defesas nesta rodada, mesmo sob o instinto Ghoul. Devolve o desconto de 5 da Kagune já registrado nesta rodada. Sucesso ou falha: uma tentativa a cada 3 rodadas. Não anula nem reembolsa o custo especial de zerar Sanidade ao expor as quatro Kagunes.',
     'acao',false,2,null::integer,'Até o fim da rodada atual','3 rodadas (mesmo se falhar)'),
    ('dieta-humanos','Dieta de Humanos',
     'O organismo Ghoul aceita somente café e carne crua recém-abatida. Outros alimentos são rejeitados. Restrição narrativa permanente, conduzida pelo Mestre.',
     'passiva',true,0,null::integer,'Permanente','Automática'),
    ('fome-descontrolada','Fome Descontrolada',
     'Enquanto a Kagune estiver exposta, perde 5 de Sanidade no início do turno, uma vez por rodada. Vontade Humana bem-sucedida impede a perda nesta rodada e devolve o desconto atual já registrado. Com Quatro Kagunes, a Sanidade zera ao expor as quatro, não ao evoluir.',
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
     'Na forma de Quatro Kagunes, todos os bônus raciais conquistados são permanentes, mesmo sem expor a Kagune. Evoluir não zera a Sanidade. Ela zera ao expor as quatro Kagunes; recolher não devolve os pontos automaticamente. Vontade Humana pode permitir agir nesta rodada, mas não anula nem reembolsa esse custo de exposição.',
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

-- A evolução sincroniza habilidades, mas não cobra exposição nem zera recursos.
create or replace function public.sincronizar_habilidades_raciais_trigger()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  perform public.sincronizar_habilidades_raciais(new.id);
  return new;
end $$;

-- Na entrada da quarta etapa, começa recolhida e mantém a Sanidade anterior.
-- Enquanto as quatro estiverem expostas, a Sanidade é zero (inclusive sob Vontade).
create or replace function public.proteger_sanidade_uchiha()
returns trigger language plpgsql set search_path=public as $$
begin
  if old.raca='Uchiha' and new.sanidade_atual>old.sanidade_atual
     and not coalesce((new.estado_racial->>'liberar_sanidade')::boolean,false) then
    new.sanidade_atual:=old.sanidade_atual;
  end if;
  if new.rpg='abismo' and new.raca='Ghoul' and coalesce(new.etapa_raca,0)>=3 then
    if old.raca is distinct from 'Ghoul' or coalesce(old.etapa_raca,0)<3 then
      new.sanidade_atual:=least(old.sanidade_atual,new.sanidade_max);
      new.estado_racial:=coalesce(new.estado_racial,'{}'::jsonb)||jsonb_build_object('kagune_ativa',false,'kagunes_expostas',0);
    end if;
    if coalesce((new.estado_racial->>'kagune_ativa')::boolean,false) then new.sanidade_atual:=0; end if;
  end if;
  return new;
end $$;

create or replace function public.preparar_quatro_kagunes_v94()
returns trigger language plpgsql set search_path=public as $$
begin
  if new.rpg='abismo' and new.raca='Ghoul' and coalesce(new.etapa_raca,0)>=3 then
    new.estado_racial:=coalesce(new.estado_racial,'{}'::jsonb)||jsonb_build_object('kagune_ativa',false,'kagunes_expostas',0);
  end if;
  return new;
end $$;
drop trigger if exists preparar_quatro_kagunes_v94 on public.personagens;
create trigger preparar_quatro_kagunes_v94 before insert on public.personagens
for each row execute function public.preparar_quatro_kagunes_v94();

create or replace function public.proteger_sanidade_vontade_v92()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if old.raca='Ghoul' and new.raca='Ghoul'
     and not (coalesce(new.etapa_raca,0)>=3 and coalesce((new.estado_racial->>'kagune_ativa')::boolean,false))
     and new.sanidade_atual<old.sanidade_atual and public.vontade_humana_ativa_v92(old.id) then
    new.sanidade_atual:=old.sanidade_atual;
  end if;
  return new;
end $$;

create or replace function public.alternar_kagune(personagem_alvo uuid, teste_aprovado boolean default false)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens; ligada boolean; nova boolean; qtd integer; humana boolean;
begin
  select * into p from public.personagens where id=personagem_alvo for update;
  if not found or p.rpg is distinct from 'abismo' or p.raca is distinct from 'Ghoul' then raise exception 'Esta ficha não pertence a um Ghoul de Abismo.'; end if;
  if auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.'; end if;
  ligada:=coalesce((p.estado_racial->>'kagune_ativa')::boolean,false);
  humana:=public.vontade_humana_ativa_v92(p.id);
  if p.sanidade_atual<=0 and not humana then raise exception 'Com Sanidade zerada, use Vontade Humana para recuperar o controle antes de manipular as Kagunes.'; end if;
  if ligada and coalesce(p.etapa_raca,0)=2 and not (teste_aprovado or humana) then
    raise exception 'Para recolher as três Kagunes, faça o teste de Vontade e obtenha 17 ou mais.';
  end if;
  if p.sanidade_atual<30 and not (teste_aprovado or humana) then raise exception 'Faça o teste de Vontade 15 para controlar a Kagune com Sanidade baixa.'; end if;
  nova:=not ligada;qtd:=least(4,greatest(1,coalesce(p.etapa_raca,0)+1));
  update public.personagens set
    estado_racial=coalesce(estado_racial,'{}'::jsonb)||jsonb_build_object('kagune_ativa',nova,'kagunes_expostas',case when nova then qtd else 0 end),
    sanidade_atual=case when nova and coalesce(etapa_raca,0)>=3 then 0 else sanidade_atual end
  where id=p.id returning * into p;
  return jsonb_build_object('ativa',nova,'quantidade',case when nova then qtd else 0 end,'sanidade_atual',p.sanidade_atual);
end $$;
revoke all on function public.alternar_kagune(uuid,boolean) from public,anon;
grant execute on function public.alternar_kagune(uuid,boolean) to authenticated;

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
  get diagnostics inseriu=row_count;if inseriu=0 then return null; end if;
  exposta:=coalesce((p.estado_racial->>'kagune_ativa')::boolean,false);
  protegida:=public.vontade_humana_ativa_v92(p.id);
  vida:=least(p.vida_max,p.vida_atual+2);
  sanidade:=case when exposta and coalesce(p.etapa_raca,0)>=3 then 0 when exposta and not protegida then greatest(0,p.sanidade_atual-5) else p.sanidade_atual end;
  update public.personagens set vida_atual=vida,sanidade_atual=sanidade where id=p.id;
  update public.ghoul_turno_v92 set perda_sanidade=greatest(0,p.sanidade_atual-sanidade) where confronto_id=c.id and rodada=c.rodada_racial_v92 and personagem_id=p.id;
  return jsonb_build_object('personagem_id',p.id,'vida_atual',vida,'sanidade_atual',sanidade,'kagune_ativa',exposta,
    'vida_recuperada',vida-p.vida_atual,'sanidade_perdida',greatest(0,p.sanidade_atual-sanidade),'vontade_humana',protegida);
end $$;

create or replace function public.resetar_recursos_combate(personagem_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens; nova_sanidade integer; novo_estado jsonb;
begin
  select * into p from public.personagens where id=personagem_alvo for update;
  if not found then raise exception 'Personagem não encontrado.'; end if;
  if auth.uid() is null or not (public.usuario_e_mestre(p.rpg) or (p.usuario_id=auth.uid() and p.campanha='Testes')) then
    raise exception 'Somente o Mestre ou o dono de uma ficha de treino pode restaurar estes recursos.';
  end if;
  nova_sanidade:=case when p.raca='Ghoul' and coalesce(p.etapa_raca,0)>=3 and coalesce((p.estado_racial->>'kagune_ativa')::boolean,false) then 0 else greatest(0,coalesce(p.sanidade_max,0)) end;
  novo_estado:=coalesce(p.estado_racial,'{}'::jsonb);
  if p.raca='Uchiha' then novo_estado:=novo_estado||jsonb_build_object('liberar_sanidade',true); end if;
  update public.personagens set vida_atual=greatest(0,coalesce(vida_max,0)),defesa=10,sanidade_atual=nova_sanidade,estado_racial=novo_estado where id=p.id returning * into p;
  if p.raca='Uchiha' then update public.personagens set estado_racial=estado_racial-'liberar_sanidade' where id=p.id; end if;
  return jsonb_build_object('id',p.id,'vida_atual',p.vida_atual,'vida_max',p.vida_max,'defesa',p.defesa,'sanidade_atual',p.sanidade_atual,'sanidade_max',p.sanidade_max);
end $$;

revoke all on function public.processar_turno_racial(uuid) from public,anon;
grant execute on function public.processar_turno_racial(uuid) to authenticated;
revoke all on function public.resetar_recursos_combate(uuid) from public,anon;
grant execute on function public.resetar_recursos_combate(uuid) to authenticated;

-- Sanidade zero é descontrole racial do Ghoul, não derrota automática.
-- Mantém a derrota por Vida zero e o comportamento das outras raças.
create or replace function public.finalizar_confronto_personagem_derrotado()
returns trigger language plpgsql security definer set search_path='' as $$
declare c public.confrontos; vencedor public.personagens;
begin
  if not (
    (coalesce(old.vida_atual,0)>0 and coalesce(new.vida_atual,0)<=0)
    or ((new.rpg is distinct from 'abismo' or new.raca is distinct from 'Ghoul') and coalesce(old.sanidade_atual,0)>0 and coalesce(new.sanidade_atual,0)<=0)
  ) then return new; end if;

  select * into c from public.confrontos
  where ativo and (personagem_a_id=new.id or personagem_b_id=new.id)
  order by criado_em desc limit 1 for update;
  if not found then return new; end if;

  if c.oponente_tipo='personagem' then
    select * into vencedor from public.personagens
    where id=case when c.personagem_a_id=new.id then c.personagem_b_id else c.personagem_a_id end;
    update public.confrontos set ativo=false,encerrado_em=now(),resultado='vitoria_jogador',
      vencedor_personagem_id=vencedor.id,
      ultimo_evento=jsonb_build_object('tipo','vitoria','vencedor_nome',vencedor.nome,'derrotado_nome',new.nome),
      versao=versao+1 where id=c.id;
  else
    update public.confrontos set ativo=false,encerrado_em=now(),resultado='vitoria_npc',
      vencedor_personagem_id=null,
      ultimo_evento=jsonb_build_object('tipo','derrota','derrotado_nome',new.nome),
      versao=versao+1 where id=c.id;
  end if;
  return new;
end $$;

-- Diagnóstico autorizado: diferencia arquivos novos de banco ainda antigo.
create or replace function public.obter_configuracao_ghoul_v94(personagem_alvo uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare p public.personagens; esperadas text[]; qtd integer; salto text;
begin
  select * into p from public.personagens where id=personagem_alvo;
  if not found or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.'; end if;
  if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Ghoul' then return jsonb_build_object('versao',94,'ok',true,'aplica',false); end if;
  esperadas:=array['dieta-humanos','fome-descontrolada','regeneracao-natural','instinto-canibal','descontrolado'];
  if coalesce(p.etapa_raca,0)=2 then esperadas:=array_append(esperadas,'fera-enjaulada'); end if;
  if coalesce(p.etapa_raca,0)>=3 then esperadas:=array_append(esperadas,'predador-completo'); end if;
  select count(*) into qtd from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='racial' and raca_origem='Ghoul' and passiva and tipo_uso='passiva' and chave_racial=any(esperadas);
  select tipo_uso into salto from public.habilidades_personagem where personagem_id=p.id and chave_racial='salto-kagune' and origem_habilidade='racial';
  return jsonb_build_object('versao',94,'ok',qtd=cardinality(esperadas) and (coalesce(p.etapa_raca,0)<1 or coalesce(salto,'')='acao_reacao'),'aplica',true,'passivas',qtd,'esperadas',cardinality(esperadas),'salto',salto);
end $$;
revoke all on function public.obter_configuracao_ghoul_v94(uuid) from public,anon;
grant execute on function public.obter_configuracao_ghoul_v94(uuid) to authenticated;

do $$ declare p record; qtd integer; uso_salto text; begin
  for p in select id from public.personagens where rpg='abismo' and raca='Ghoul' loop
    perform public.sincronizar_habilidades_raciais(p.id);
    select count(*) into qtd from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='racial' and raca_origem='Ghoul' and passiva and tipo_uso='passiva';
    select tipo_uso into uso_salto from public.habilidades_personagem where personagem_id=p.id and chave_racial='salto-kagune';
    if qtd<>(select case when coalesce(etapa_raca,0)>=2 then 6 else 5 end from public.personagens where id=p.id)
       or ((select coalesce(etapa_raca,0)>=1 from public.personagens where id=p.id) and coalesce(uso_salto,'')<>'acao_reacao') then
      raise exception 'A sincronização Ghoul não foi concluída. Nenhuma alteração desta consulta será aplicada.';
    end if;
  end loop;
end $$;
notify pgrst,'reload schema';
commit;
select 94 as versao_instalada,count(*) as fichas_ghoul_sincronizadas from public.personagens where rpg='abismo' and raca='Ghoul';


