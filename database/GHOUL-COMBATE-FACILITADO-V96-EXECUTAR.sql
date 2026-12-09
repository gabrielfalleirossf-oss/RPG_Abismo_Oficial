-- ABISMO V96 — Ghoul nos duelos facilitados. Requer V62, V92 e V94.
-- Execute inteiro antes de publicar. Não cura/resetta fichas na instalação.
begin;
do $$ begin
  if to_regprocedure('public.acao_confronto(uuid,text,uuid,text)') is null
     or to_regprocedure('public.obter_configuracao_ghoul_v94(uuid)') is null
     or to_regprocedure('public.processar_turno_racial(uuid)') is null then
    raise exception 'Instale CONFRONTO-LIVRE-V62 e GHOUL-CORRECAO-COMPLETA-V94 (com V92) antes da V96.';
  end if;
  if to_regprocedure('public.acao_confronto_base_v95(uuid,text,uuid,text)') is null then
    alter function public.acao_confronto(uuid,text,uuid,text) rename to acao_confronto_base_v95;
  end if;
  if to_regprocedure('public.processar_turno_racial_base_v94(uuid)') is null then
    alter function public.processar_turno_racial(uuid) rename to processar_turno_racial_base_v94;
  end if;
  if to_regprocedure('public.alternar_kagune_base_v94(uuid,boolean)') is null then
    alter function public.alternar_kagune(uuid,boolean) rename to alternar_kagune_base_v94;
  end if;
end $$;
revoke all on function public.acao_confronto_base_v95(uuid,text,uuid,text) from public,anon,authenticated;
revoke all on function public.processar_turno_racial_base_v94(uuid) from public,anon,authenticated;
revoke all on function public.alternar_kagune_base_v94(uuid,boolean) from public,anon,authenticated;

-- No facilitado, não aceita "teste_aprovado=true" enviado pelo navegador.
create or replace function public.alternar_kagune(personagem_alvo uuid, teste_aprovado boolean default false)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
  if exists(select 1 from public.confrontos c where c.ativo and c.rpg='abismo' and c.modo_combate='facilitado'
    and (c.personagem_a_id=personagem_alvo or c.personagem_b_id=personagem_alvo)) then
    raise exception 'No combate facilitado, use o controle de Kagune V96 com teste oficial.';
  end if;
  return public.alternar_kagune_base_v94(personagem_alvo,teste_aprovado);
end $$;
revoke all on function public.alternar_kagune(uuid,boolean) from public,anon;
grant execute on function public.alternar_kagune(uuid,boolean) to authenticated;

-- Valores adicionais calculados, nunca gravados nos atributos-base.
create or replace function public.bonus_ghoul_v96(p public.personagens)
returns jsonb language sql immutable set search_path=public as $$
  select case when p.rpg='abismo' and p.raca='Ghoul'
    and (coalesce(p.etapa_raca,0)>=3 or coalesce((p.estado_racial->>'kagune_ativa')::boolean,false))
    then jsonb_build_object('presenca',3,'forca',case when p.etapa_raca>=2 then 3 when p.etapa_raca>=1 then 1 else 0 end,
      'resistencia',case when p.etapa_raca>=2 then 3 when p.etapa_raca>=1 then 1 else 0 end,'Bloqueio',5,'Percepção',7)
    else '{}'::jsonb end
$$;
revoke all on function public.bonus_ghoul_v96(public.personagens) from public,anon,authenticated;

-- Só o motor/trigger chama este helper; não é uma RPC de cura livre.
create or replace function public.processar_ghoul_facilitado_v96(confronto_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c public.confrontos; p public.personagens; pid uuid; inseriu integer;
  exposta boolean; protegida boolean; vida integer; sanidade integer;
begin
  select * into c from public.confrontos where id=confronto_alvo and ativo for update;
  if not found or c.rpg<>'abismo' or c.modo_combate is distinct from 'facilitado'
     or c.fase_turno<>'ataque' or coalesce(c.pausado,false) or c.fase_v60='votacao' then return null; end if;
  pid:=case when c.turno_lado='a' then c.personagem_a_id else c.personagem_b_id end;
  select * into p from public.personagens where id=pid for update;
  if not found or p.rpg<>'abismo' or p.raca is distinct from 'Ghoul' or coalesce(p.vida_atual,0)<=0 then return null; end if;
  insert into public.ghoul_turno_v92(confronto_id,rodada,personagem_id)
    values(c.id,c.rodada_racial_v92,p.id) on conflict do nothing;
  get diagnostics inseriu=row_count;if inseriu=0 then return null; end if;
  exposta:=coalesce((p.estado_racial->>'kagune_ativa')::boolean,false);
  protegida:=public.vontade_humana_ativa_v92(p.id);
  vida:=least(p.vida_max,p.vida_atual+2);
  sanidade:=case when exposta and coalesce(p.etapa_raca,0)>=3 then 0
    when exposta and not protegida then greatest(0,p.sanidade_atual-5) else p.sanidade_atual end;
  update public.personagens set vida_atual=vida,sanidade_atual=sanidade where id=p.id;
  update public.ghoul_turno_v92 set perda_sanidade=greatest(0,p.sanidade_atual-sanidade)
    where confronto_id=c.id and rodada=c.rodada_racial_v92 and personagem_id=p.id;
  return jsonb_build_object('personagem_id',p.id,'vida_atual',vida,'sanidade_atual',sanidade,
    'kagune_ativa',exposta,'vida_recuperada',vida-p.vida_atual,
    'sanidade_perdida',greatest(0,p.sanidade_atual-sanidade),'vontade_humana',protegida);
end $$;
revoke all on function public.processar_ghoul_facilitado_v96(uuid) from public,anon,authenticated;

create or replace function public.processar_turno_racial(confronto_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c public.confrontos;
begin
  select * into c from public.confrontos where id=confronto_alvo;
  if auth.uid() is null or not (public.usuario_e_mestre(c.rpg) or exists(
    select 1 from public.personagens p where p.id in(c.personagem_a_id,c.personagem_b_id) and p.usuario_id=auth.uid())) then return null; end if;
  if c.rpg='abismo' and c.modo_combate='facilitado' then return public.processar_ghoul_facilitado_v96(c.id); end if;
  return public.processar_turno_racial_base_v94(confronto_alvo);
end $$;
revoke all on function public.processar_turno_racial(uuid) from public,anon;
grant execute on function public.processar_turno_racial(uuid) to authenticated;

create or replace function public.turno_ghoul_automatico_v96()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.ativo and new.rpg='abismo' and new.modo_combate='facilitado' and new.fase_turno='ataque' then
    perform public.processar_ghoul_facilitado_v96(new.id);
  end if;
  return new;
end $$;
revoke all on function public.turno_ghoul_automatico_v96() from public,anon,authenticated;
drop trigger if exists turno_ghoul_automatico_v96 on public.confrontos;
create trigger turno_ghoul_automatico_v96 after insert or update on public.confrontos
for each row execute function public.turno_ghoul_automatico_v96();

-- Teste racial normal: melhor de Presença d20 (1–5), mais bônus de Vontade.
-- Não confundir com Vontade Humana, que continua sendo 1d20 PURO.
create or replace function public.testar_instinto_ghoul_v96(p public.personagens, dificuldade integer, contexto text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare quantidade integer; dados integer[]:='{}'; dado integer; melhor integer:=0;
  bonus integer; total integer; registro uuid; i integer;
begin
  quantidade:=least(5,greatest(1,coalesce(p.presenca,0)+case p.origem when 'Nerd' then 3 else 0 end+coalesce((public.bonus_ghoul_v96(p)->>'presenca')::integer,0)));
  bonus:=case when coalesce(p.bonus_pericias,'{}'::jsonb)?'Vontade' then coalesce((p.bonus_pericias->>'Vontade')::integer,0)
    when p.origem='Bodybuilder' then 3 else 0 end;
  for i in 1..quantidade loop dado:=floor(random()*20)::integer+1;dados:=array_append(dados,dado);melhor:=greatest(melhor,dado); end loop;
  total:=melhor+bonus;
  insert into public.rolagens_campanha(personagem_id,usuario_id,rpg,campanha,jogador_nome,personagem_nome,faces,resultados,total,origem,critico,modificador)
    values(p.id,auth.uid(),p.rpg,p.campanha,'Ghoul',p.nome,20,dados,total,'Instinto Ghoul · '||contexto||' · CD '||dificuldade,20=any(dados),bonus) returning id into registro;
  update public.rolagens_campanha set total=melhor+bonus,modificador=bonus where id=registro;
  return jsonb_build_object('dados',dados,'melhor',melhor,'bonus',bonus,'total',total,'dificuldade',dificuldade,'sucesso',total>=dificuldade);
end $$;
revoke all on function public.testar_instinto_ghoul_v96(public.personagens,integer,text) from public,anon,authenticated;

-- Mestre pode registrar rolagens de personagens do RPG que administra.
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
    if p.id is null or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Personagem sem autorização.'; end if;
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

create or replace function public.autorizar_acao_ghoul_v96(personagem_alvo uuid, tipo text, habilidade_alvo uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens; c public.confrontos; h public.habilidades_personagem; teste jsonb; uso text;
begin
  select * into c from public.confrontos where ativo and (personagem_a_id=personagem_alvo or personagem_b_id=personagem_alvo) order by criado_em desc,id limit 1 for update;
  select * into p from public.personagens where id=personagem_alvo for update;
  if not found or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.'; end if;
  if tipo is null or tipo not in ('habilidade','item','kagune') then raise exception 'Ação racial inválida.'; end if;
  if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Ghoul' or c.modo_combate is distinct from 'facilitado' or c.id is null then
    return jsonb_build_object('aplica',false,'permitida',true);
  end if;
  if coalesce(c.pausado,false) or c.fase_v60='votacao' or c.fase_turno='iniciativa' then return jsonb_build_object('aplica',true,'permitida',false,'motivo','Aguarde a votação, a Iniciativa e a liberação do confronto.'); end if;
  uso:=case when tipo='kagune' then 'acao_reacao' else 'acao' end;
  if tipo='habilidade' then
    select * into h from public.habilidades_personagem where id=habilidade_alvo and personagem_id=p.id;
    if not found or h.passiva or h.tipo_uso='passiva' then raise exception 'Habilidade não disponível nesta ficha.'; end if;
    uso:=h.tipo_uso;
  end if;
  if not ((uso in ('acao','acao_reacao') and c.fase_turno='ataque' and
      p.id=case c.turno_lado when 'a' then c.personagem_a_id else c.personagem_b_id end)
    or (uso in ('reacao','acao_reacao') and c.fase_turno='defesa' and
      p.id=case c.turno_lado when 'a' then c.personagem_b_id else c.personagem_a_id end)) then
    return jsonb_build_object('aplica',true,'permitida',false,'motivo','Esta ação/reação não está disponível para você nesta fase do confronto.');
  end if;
  if tipo='habilidade' and h.chave_racial='salto-kagune' and not coalesce((p.estado_racial->>'kagune_ativa')::boolean,false) then
    return jsonb_build_object('aplica',true,'permitida',false,'motivo','O Salto de Kagune exige Kagunes expostas.');
  end if;
  if public.vontade_humana_ativa_v92(p.id) then return jsonb_build_object('aplica',true,'permitida',true); end if;
  if p.sanidade_atual<=0 then return jsonb_build_object('aplica',true,'permitida',false,'motivo','Sanidade zerada: use Vontade Humana para retomar o controle.'); end if;
  if tipo<>'kagune' and coalesce(p.etapa_raca,0)=2 and coalesce((p.estado_racial->>'kagune_ativa')::boolean,false) then
    return jsonb_build_object('aplica',true,'permitida',false,'motivo','Três Kagunes expostas: habilidades e itens exigem Vontade Humana nesta rodada.');
  end if;
  if tipo='kagune' and coalesce(p.etapa_raca,0)=2 and coalesce((p.estado_racial->>'kagune_ativa')::boolean,false) then
    teste:=public.testar_instinto_ghoul_v96(p,17,'recolher três Kagunes');
  elsif p.sanidade_atual<30 then teste:=public.testar_instinto_ghoul_v96(p,15,tipo); end if;
  return jsonb_build_object('aplica',true,'permitida',coalesce((teste->>'sucesso')::boolean,true),'teste',teste,
    'motivo',case when teste is not null and not (teste->>'sucesso')::boolean then 'O instinto venceu o teste de Vontade.' else null end);
end $$;
revoke all on function public.autorizar_acao_ghoul_v96(uuid,text,uuid) from public,anon;
grant execute on function public.autorizar_acao_ghoul_v96(uuid,text,uuid) to authenticated;

create or replace function public.controlar_kagune_facilitado_v96(personagem_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare permissao jsonb; resultado jsonb;
begin
  permissao:=public.autorizar_acao_ghoul_v96(personagem_alvo,'kagune');
  if not (permissao->>'aplica')::boolean then raise exception 'Esta ação exige um Ghoul em duelo facilitado.'; end if;
  if not (permissao->>'permitida')::boolean then return permissao; end if;
  resultado:=public.alternar_kagune_base_v94(personagem_alvo,true);
  return permissao||resultado;
end $$;
revoke all on function public.controlar_kagune_facilitado_v96(uuid) from public,anon;
grant execute on function public.controlar_kagune_facilitado_v96(uuid) to authenticated;

create or replace function public.obter_ghoul_combate_v96(personagem_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens; c public.confrontos;
begin
  select * into p from public.personagens where id=personagem_alvo;
  if not found or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.'; end if;
  select * into c from public.confrontos where ativo and (personagem_a_id=p.id or personagem_b_id=p.id) order by criado_em desc,id limit 1;
  return jsonb_build_object('versao',96,'confronto_id',c.id,'modo',c.modo_combate,'rodada',c.rodada_racial_v92,
    'aplica',p.rpg='abismo' and p.raca='Ghoul' and c.modo_combate='facilitado','bonus',public.bonus_ghoul_v96(p));
end $$;
revoke all on function public.obter_ghoul_combate_v96(uuid) from public,anon;
grant execute on function public.obter_ghoul_combate_v96(uuid) to authenticated;

-- Vontade Humana continua uma ação, não uma reação livre fora do turno.
do $$ begin
  if to_regprocedure('public.ativar_vontade_humana_base_v95(uuid)') is null then
    alter function public.ativar_vontade_humana_v92(uuid) rename to ativar_vontade_humana_base_v95;
  end if;
end $$;
revoke all on function public.ativar_vontade_humana_base_v95(uuid) from public,anon,authenticated;
create or replace function public.ativar_vontade_humana_v92(personagem_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c public.confrontos;
begin
  select * into c from public.confrontos where ativo and (personagem_a_id=personagem_alvo or personagem_b_id=personagem_alvo) order by criado_em desc,id limit 1 for update;
  if c.rpg='abismo' and c.modo_combate='facilitado' and
    (coalesce(c.pausado,false) or c.fase_v60='votacao' or c.fase_turno<>'ataque' or
      personagem_alvo is distinct from case c.turno_lado when 'a' then c.personagem_a_id else c.personagem_b_id end) then
    raise exception 'Vontade Humana é uma ação: aguarde seu turno de ataque e a liberação do confronto.';
  end if;
  return public.ativar_vontade_humana_base_v95(personagem_alvo);
end $$;
revoke all on function public.ativar_vontade_humana_v92(uuid) from public,anon;
grant execute on function public.ativar_vontade_humana_v92(uuid) to authenticated;

create or replace function public.acao_confronto(confronto_alvo uuid, ator_tipo text, ator_id uuid, pericia text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  c public.confrontos; p public.personagens; n public.npcs_monstros;
  lado_ator text; lado_esperado text; bonus integer:=0; agi_ator integer:=0;
  forca_atacante integer:=0; agi_atacante integer:=0; agi_defensor integer:=0;
  dado integer; total integer; dano_dado integer; dano integer:=0;
  faces_dano integer:=0; defesa_antes integer:=0; absorvido integer:=0; dano_vida integer:=0;
  acertou boolean:=false; motivo text; evento jsonb; nome_ator text; rolagem_id uuid;
  proximo_lado text; proximos_bonus integer; proximo_retorno text;
  empate_agilidade boolean:=false; nome_vencedor text; escolha_livre boolean:=false;
  sem_defesa boolean:=false; teste_instinto jsonb; rb jsonb;
begin
  select * into c from public.confrontos where id=confronto_alvo for update;
  if not found or not c.ativo then raise exception 'Este confronto não está ativo.'; end if;
  if c.rpg is distinct from 'abismo' or c.modo_combate is distinct from 'facilitado' or not exists(
    select 1 from public.personagens x where x.id in(c.personagem_a_id,c.personagem_b_id) and x.rpg='abismo' and x.raca='Ghoul') then
    return public.acao_confronto_base_v95(confronto_alvo,ator_tipo,ator_id,pericia);
  end if;
  if auth.uid() is null then raise exception 'Sem autorização.'; end if;
  if coalesce(c.pausado,false) or c.fase_v60='votacao' then raise exception 'Conclua a votação ou aguarde o Mestre liberar o confronto.'; end if;
  if pericia is null or length(trim(pericia))=0 then raise exception 'Perícia inválida.'; end if;
  if ator_tipo='personagem' and ator_id=c.personagem_a_id then lado_ator:='a';
  elsif ator_tipo='personagem' and ator_id=c.personagem_b_id then lado_ator:='b';
  elsif ator_tipo='npc' and ator_id=c.npc_b_id then lado_ator:='b';
  else raise exception 'Este combatente não pertence ao confronto.'; end if;
  if ator_tipo='personagem' then
    select * into p from public.personagens where id=ator_id;
    if not found or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização para este combatente.'; end if;
    bonus:=case when coalesce(p.bonus_pericias,'{}'::jsonb) ? pericia
      then coalesce((p.bonus_pericias->>pericia)::integer,0)
      else case
        when p.origem='Nerd' and pericia='Medicina' then 2
        when p.origem='Nerd' and pericia='Sobrevivência' then 1
        when p.origem='Nerd' and pericia='Percepção' then 3
        when p.origem='Nerd' and pericia='Investigação' then 1
        when p.origem='Lutador' and pericia='Esquiva' then 2
        when p.origem='Lutador' and pericia='HtH' then 3
        when p.origem='Lutador' and pericia='Bloqueio' then 2
        when p.origem='Bodybuilder' and pericia='Bloqueio' then 3
        when p.origem='Bodybuilder' and pericia='Vontade' then 3
        when p.origem='Bodybuilder' and pericia='Iniciativa' then 1
        else 0 end end;
    agi_ator:=coalesce(p.agilidade,0)+case p.origem when 'Nerd' then -2 when 'Lutador' then 2 when 'Bodybuilder' then -2 else 0 end;
    nome_ator:=p.nome;
  elsif ator_tipo='npc' then
    select * into n from public.npcs_monstros where id=ator_id;
    if not found or not public.usuario_e_mestre(n.rpg) then raise exception 'Somente o Mestre controla este NPC/monstro.'; end if;
    bonus:=coalesce((n.bonus_pericias->>pericia)::integer,0);
    agi_ator:=coalesce(n.agilidade,0);nome_ator:=n.nome;
  else raise exception 'Tipo de combatente inválido.'; end if;

  lado_esperado:=case when c.fase_turno='defesa' then case when c.turno_lado='a' then 'b' else 'a' end
                       when c.fase_turno='iniciativa' then case when c.iniciativa_a is null then 'a' else 'b' end
                       else c.turno_lado end;
  if lado_ator<>lado_esperado then raise exception 'Ainda não é a vez deste combatente.'; end if;
  if c.fase_turno='iniciativa' and pericia<>'Iniciativa' then raise exception 'Role Iniciativa para começar o confronto.'; end if;
  perform public.processar_ghoul_facilitado_v96(c.id);
  if ator_tipo='personagem' then
    select * into p from public.personagens where id=ator_id for update;
    rb:=public.bonus_ghoul_v96(p);bonus:=bonus+coalesce((rb->>pericia)::integer,0);
    if c.fase_turno='defesa' and p.raca='Ghoul' and not public.vontade_humana_ativa_v92(p.id) then
      if p.sanidade_atual<=0 then sem_defesa:=true;
      elsif p.sanidade_atual<30 then
        teste_instinto:=public.testar_instinto_ghoul_v96(p,15,'defesa');
        sem_defesa:=not (teste_instinto->>'sucesso')::boolean;
      end if;
    end if;
  end if;
  escolha_livre:=c.fase_turno='defesa' and pericia not in ('Esquiva','Bloqueio') and not sem_defesa;

  if not sem_defesa then
  dado:=floor(random()*20)::integer+1;total:=dado+bonus;
  insert into public.rolagens_campanha(personagem_id,npc_id,usuario_id,rpg,campanha,jogador_nome,personagem_nome,faces,resultados,total,origem,critico,modificador)
  values(case when ator_tipo='personagem' then ator_id end,case when ator_tipo='npc' then ator_id end,auth.uid(),c.rpg,c.campanha,
    case when ator_tipo='npc' then 'Mestre · NPC/Monstro' else 'Jogador' end,nome_ator,20,array[dado],total,pericia,dado=20,bonus)
  returning id into rolagem_id;
  update public.rolagens_campanha set modificador=bonus,total=dado+bonus where id=rolagem_id;
  else dado:=0;total:=0;bonus:=0; end if;

  if c.fase_turno='iniciativa' then
    if lado_ator='a' then
      evento:=jsonb_build_object('tipo','iniciativa','ator_lado','a','ator_nome',nome_ator,'dado',dado,'bonus',bonus,'total',total,'aguardando',true);
      update public.confrontos set iniciativa_a=total,iniciativa_agilidade_a=agi_ator,
        ultimo_evento=evento,versao=versao+1 where id=c.id;
      return evento;
    end if;
    empate_agilidade:=total=c.iniciativa_a and agi_ator<>c.iniciativa_agilidade_a;
    -- Empate completo: lado A começa por ser o primeiro inscrito.
    proximo_lado:=case when total>c.iniciativa_a or (total=c.iniciativa_a and agi_ator>c.iniciativa_agilidade_a) then 'b' else 'a' end;
    if proximo_lado='a' then
      select nome into nome_vencedor from public.personagens where id=c.personagem_a_id;
    else nome_vencedor:=nome_ator;end if;
    evento:=jsonb_build_object('tipo','iniciativa_resultado','ator_lado','b','dado',dado,'bonus',bonus,'total',total,
      'total_a',c.iniciativa_a,'total_b',total,'agilidade_a',c.iniciativa_agilidade_a,'agilidade_b',agi_ator,
      'vencedor_lado',proximo_lado,'vencedor_nome',nome_vencedor,'desempate_agilidade',empate_agilidade,
      'empate_completo',total=c.iniciativa_a and agi_ator=c.iniciativa_agilidade_a);
    update public.confrontos set iniciativa_b=total,iniciativa_agilidade_b=agi_ator,
      turno_lado=proximo_lado,fase_turno='ataque',ultimo_evento=evento,versao=versao+1 where id=c.id;
    return evento;
  end if;

  if c.fase_turno='ataque' and pericia not in ('Pontaria','HtH','Combate com haste','Esgrima') then
    evento:=jsonb_build_object('tipo','acao_livre','ator_lado',lado_ator,'ator_nome',nome_ator,
      'pericia',pericia,'dado',dado,'bonus',bonus,'total',total);
    proximo_lado:=case when lado_ator='a' then 'b' else 'a' end;
    update public.confrontos set turno_lado=proximo_lado,fase_turno='ataque',
      ultimo_evento=evento,versao=versao+1 where id=c.id;
    return evento||jsonb_build_object('fase','ataque','proximo_lado',proximo_lado);
  end if;

  if c.fase_turno='ataque' then
    evento:=jsonb_build_object('tipo','ataque','ator_lado',lado_ator,'ator_nome',nome_ator,
      'pericia',pericia,'dado',dado,'bonus',bonus,'total',total,'critico',dado=20);
    update public.confrontos set fase_turno='defesa',ataque_pericia=pericia,ataque_resultado=total,
      ultimo_evento=evento,versao=versao+1 where id=c.id;
    return evento||jsonb_build_object('fase','defesa','proximo_lado',case when lado_ator='a' then 'b' else 'a' end);
  end if;

  if c.turno_lado='a' then
    select coalesce(agilidade,0)+case origem when 'Nerd' then -2 when 'Lutador' then 2 when 'Bodybuilder' then -2 else 0 end,
      coalesce(forca,0)+case origem when 'Nerd' then -2 when 'Lutador' then 1 when 'Bodybuilder' then 3 else 0 end+coalesce((public.bonus_ghoul_v96(personagens)->>'forca')::integer,0)
      into agi_atacante,forca_atacante from public.personagens where id=c.personagem_a_id;
  elsif c.oponente_tipo='personagem' then
    select coalesce(agilidade,0)+case origem when 'Nerd' then -2 when 'Lutador' then 2 when 'Bodybuilder' then -2 else 0 end,
      coalesce(forca,0)+case origem when 'Nerd' then -2 when 'Lutador' then 1 when 'Bodybuilder' then 3 else 0 end+coalesce((public.bonus_ghoul_v96(personagens)->>'forca')::integer,0)
      into agi_atacante,forca_atacante from public.personagens where id=c.personagem_b_id;
  else
    select coalesce(agilidade,0),coalesce(forca,0) into agi_atacante,forca_atacante from public.npcs_monstros where id=c.npc_b_id;
  end if;
  agi_defensor:=agi_ator;
  acertou:=sem_defesa or escolha_livre or total<c.ataque_resultado or (total=c.ataque_resultado and agi_atacante>agi_defensor);
  motivo:=case when sem_defesa then case when p.sanidade_atual<=0 then 'Descontrolado: Sanidade zerada, sem defesa' else 'Instinto Canibal: falhou Vontade 15, sem defesa' end
    when escolha_livre then 'O defensor escolheu outra perícia e aceitou o golpe'
    else case when total=c.ataque_resultado then
    case when agi_atacante>agi_defensor then 'Empate: atacante venceu pela Agilidade'
      when agi_defensor>agi_atacante then 'Empate: defensor venceu pela Agilidade'
      else 'Empate completo: a defesa venceu' end
    when acertou then 'Defesa menor que o ataque' else 'Defesa maior que o ataque' end end;

  if acertou then
    faces_dano:=case c.ataque_pericia when 'HtH' then 4 when 'Combate com haste' then 10 else 6 end;
    dano_dado:=floor(random()*faces_dano)::integer+1;
    -- Crítico no D20 de ataque dobra apenas a Força, não o dado de dano.
    dano:=greatest(0,dano_dado+forca_atacante*case when (c.ultimo_evento->>'critico')::boolean then 2 else 1 end);
    if ator_tipo='personagem' then
      defesa_antes:=greatest(0,coalesce(p.defesa,0));
      absorvido:=least(defesa_antes,dano);dano_vida:=dano-absorvido;
      update public.personagens set defesa=greatest(0,defesa_antes-absorvido),
        vida_atual=greatest(0,vida_atual-dano_vida) where id=ator_id;
    else
      defesa_antes:=greatest(0,coalesce(n.defesa,0));
      absorvido:=least(defesa_antes,dano);dano_vida:=dano-absorvido;
      update public.npcs_monstros set defesa=greatest(0,defesa_antes-absorvido),
        vida_atual=greatest(0,vida_atual-dano_vida) where id=ator_id;
    end if;
  end if;

  -- Crítico de defesa concede dois ataques ao defensor: resposta e golpe adicional.
  if not escolha_livre and dado=20 and c.bonus_restantes=0 then
    proximo_lado:=lado_ator;proximos_bonus:=2;proximo_retorno:=c.turno_lado;
  elsif c.bonus_restantes>1 then
    proximo_lado:=c.turno_lado;proximos_bonus:=c.bonus_restantes-1;proximo_retorno:=c.bonus_retorno_lado;
  elsif c.bonus_restantes=1 then
    proximo_lado:=c.bonus_retorno_lado;proximos_bonus:=0;proximo_retorno:=null;
  else
    proximo_lado:=lado_ator;proximos_bonus:=0;proximo_retorno:=null;
  end if;
  evento:=jsonb_build_object('tipo','resolucao','atacante_lado',c.turno_lado,'defensor_lado',lado_ator,'defensor_nome',nome_ator,
    'defesa_pericia',case when sem_defesa then 'Sem defesa' else pericia end,'defesa_dado',dado,'defesa_bonus',bonus,'defesa_total',total,
    'ataque_pericia',c.ataque_pericia,'ataque_total',c.ataque_resultado,'acertou',acertou,'motivo',motivo,
    'dano_faces',faces_dano,'dano_dado',dano_dado,'forca',forca_atacante,'dano',dano,
    'defesa_antes',defesa_antes,'dano_defesa',absorvido,'dano_vida',dano_vida,
    'sem_defesa',sem_defesa,'teste_instinto',teste_instinto,
    'ataque_critico',coalesce((c.ultimo_evento->>'critico')::boolean,false),
    'defesa_critica',(not escolha_livre) and dado=20 and c.bonus_restantes=0,'escolha_livre',escolha_livre,'bonus_restantes',proximos_bonus);
  -- O gatilho de morte encerra o confronto no mesmo UPDATE da Vida.
  -- Preserve o evento de vitória e o estado inativo gravados pelo gatilho.
  if not (select ativo from public.confrontos where id=c.id) then
    return evento||jsonb_build_object('fase','encerrado');
  end if;
  update public.confrontos set turno_lado=proximo_lado,fase_turno='ataque',
    ataque_pericia=null,ataque_resultado=null,bonus_restantes=proximos_bonus,
    bonus_retorno_lado=proximo_retorno,ultimo_evento=evento,versao=versao+1 where id=c.id;
  return evento||jsonb_build_object('fase','ataque','proximo_lado',proximo_lado);
end $$;
revoke all on function public.acao_confronto(uuid,text,uuid,text) from public;
grant execute on function public.acao_confronto(uuid,text,uuid,text) to authenticated;

notify pgrst,'reload schema';
commit;
select 96 as versao_instalada;
