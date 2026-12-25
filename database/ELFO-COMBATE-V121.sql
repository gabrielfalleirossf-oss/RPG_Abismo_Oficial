-- Complemento interno; incluído na transação do instalador.
create or replace function public.dominio_elfo_v121(tipo_ator text,ator uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare c jsonb;e public.elfo_efeitos_v121;a jsonb;proprio boolean;aliado boolean;r jsonb:='{}';begin
 c:=public.contexto_turno_v117(tipo_ator,ator);
 for e in select * from public.elfo_efeitos_v121 where tipo='dominio' and contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid order by id loop
  if not public.efeito_elfo_valido_v121(e) then continue;end if;
  proprio:=tipo_ator='personagem' and ator=e.fonte;
  select x into a from jsonb_array_elements(public.alvos_elfo_v121('personagem',e.fonte)) x where x->>'tipo'=tipo_ator and x->>'id'=ator::text;
  aliado:=coalesce((a->>'aliado')::boolean,false);
  if e.chave='harmonia-sacrificial' then
   r:=r||jsonb_build_object('silencio',proprio,'magias',case when proprio then 0 else 2 end,'habilidades',2,'multiplicador',2,'chave',e.chave);
  elsif e.chave='dissonancia-soberana' then
   r:=r||jsonb_build_object('silencio',not proprio,'magias',case when proprio then 2 else 0 end,'habilidades',case when proprio then 2 else 0 end,'multiplicador',case when proprio then 2 else 1 end,'chave',e.chave);
  else
   r:=r||jsonb_build_object('silencio',not aliado,'magias',case when proprio then 3 else 0 end,'habilidades',case when proprio then 3 else 0 end,'multiplicador',case when proprio then 2.5 else 1 end,'chave',e.chave);
  end if;
 end loop;return r;
end $$;

create or replace function public.corrente_elfo_v121(tipo_ator text,ator uuid)
returns jsonb language sql stable security definer set search_path=public as $$
 select to_jsonb(e) from public.elfo_efeitos_v121 e where e.tipo='correntes' and e.alvo_tipo=tipo_ator and e.alvo_id=ator and public.efeito_elfo_valido_v121(e) order by e.id limit 1
$$;
create or replace function public.exigir_restricoes_elfo_v121(tipo_ator text,ator uuid)
returns void language plpgsql security definer set search_path=public as $$
declare c jsonb;begin
 c:=public.contexto_turno_v117(tipo_ator,ator);
 if public.corrente_elfo_v121(tipo_ator,ator) is not null then raise exception 'Preso pelas Correntes: gaste sua ação em Tentar romper ou passe o turno. Ação, reação e movimento estão bloqueados.';end if;
 if exists(select 1 from public.elfo_ataques_v121 where contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid) then raise exception 'Aguarde a Esquiva das flechas do Elfo.';end if;
end $$;
create or replace function public.exigir_acao_v117(tipo_ator text,ator uuid)
returns void language plpgsql security definer set search_path=public as $$begin
 perform public.exigir_acao_base_v121(tipo_ator,ator);perform public.exigir_restricoes_elfo_v121(tipo_ator,ator);
end $$;
create or replace function public.ajustar_dano_fada_v118(tipo_alvo text,alvo uuid,dano integer,magico boolean,atacante uuid default null)
returns integer language plpgsql security definer set search_path=public as $$
declare d jsonb;begin
 if magico and atacante is not null then d:=public.dominio_elfo_v121(case when exists(select 1 from public.personagens where id=atacante) then 'personagem' else 'npc' end,atacante);dano:=floor(dano*coalesce((d->>'multiplicador')::numeric,1));end if;
 return public.ajustar_dano_base_v121(tipo_alvo,alvo,dano,magico,atacante);
end $$;

-- Recursos explicitamente transferidos não passam pelos redutores de custo de magia.
create or replace function public.mover_mana_elfo_v121(origem_tipo text,origem uuid,destino_tipo text,destino uuid,quantidade integer,consequencias boolean default false)
returns jsonb language plpgsql security definer set search_path=public as $$
declare a jsonb;b jsonb;pm integer;sn integer:=0;hp integer:=0;falta integer;recebe integer;begin
 a:=public.ator_kitsune_v113(origem_tipo,origem);b:=public.ator_kitsune_v113(destino_tipo,destino);
 if origem=destino or quantidade<0 or quantidade>100000 or a is null or b is null or (a->>'vida_atual')::integer<=0 or (b->>'vida_atual')::integer<=0 then return jsonb_build_object('mana',0,'sanidade',0,'vida',0,'recebido',0);end if;
 pm:=least(quantidade,greatest(0,coalesce((a->>'energia_atual')::integer,0)));falta:=quantidade-pm;
 if consequencias then sn:=least(falta,greatest(0,coalesce((a->>'sanidade_atual')::integer,0)));hp:=least(falta-sn,greatest(0,(a->>'vida_atual')::integer));end if;
 recebe:=least(pm+sn+hp,greatest(0,coalesce((b->>'energia_max')::integer,0)-coalesce((b->>'energia_atual')::integer,0)));
 if origem_tipo='personagem' then update public.personagens set energia_atual=greatest(0,energia_atual-pm),sanidade_atual=greatest(0,sanidade_atual-sn),vida_atual=greatest(0,vida_atual-hp) where id=mover_mana_elfo_v121.origem;
 else update public.npcs_monstros set energia_atual=greatest(0,energia_atual-pm),sanidade_atual=greatest(0,sanidade_atual-sn),vida_atual=greatest(0,vida_atual-hp) where id=mover_mana_elfo_v121.origem;end if;
 if destino_tipo='personagem' then update public.personagens set energia_atual=least(energia_max,energia_atual+recebe) where id=destino;
 else update public.npcs_monstros set energia_atual=least(energia_max,energia_atual+recebe) where id=destino;end if;
 return jsonb_build_object('mana',pm,'sanidade',sn,'vida',hp,'recebido',recebe,'excedente',pm+sn+hp-recebe);
end $$;

create or replace function public.pulsar_elfo_v121(tipo_ator text,ator uuid)
returns void language plpgsql security definer set search_path=public as $$
declare c jsonb;e public.elfo_efeitos_v121;s public.elfo_estado_v121;a jsonb;quant integer;mov jsonb;log jsonb:='[]';begin
 c:=public.contexto_turno_v117(tipo_ator,ator);
 if c is null or c->>'rpg'<>'abismo' or not coalesce((c->>'vez')::boolean,false) or coalesce((c->>'pausado')::boolean,false) then return;end if;
 for e in select * from public.elfo_efeitos_v121 where contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid and tipo in('elo','dominio') order by id for update loop
  if not public.efeito_elfo_valido_v121(e) then continue;end if;
  select * into s from public.elfo_estado_v121 where personagem_id=e.fonte;
  if e.tipo='elo' and not (tipo_ator='personagem' and ator=e.fonte) then continue;end if;
  if e.tipo='dominio' and s.cobranca_turno='elfo' and not (tipo_ator='personagem' and ator=e.fonte) then continue;end if;
  if e.tipo='dominio' and s.cobranca_turno='afetado' and tipo_ator='personagem' and ator=e.fonte then continue;end if;
  if coalesce(e.dados->'marcas'->>(tipo_ator||':'||ator::text),'')=c->>'marca' then continue;end if;
  -- Grava antes de modificar recursos: gatilhos de derrota não duplicam o pulso.
  update public.elfo_efeitos_v121 set dados=jsonb_set(dados,'{marcas}',coalesce(dados->'marcas','{}')||jsonb_build_object(tipo_ator||':'||ator::text,c->>'marca')) where id=e.id;
  log:='[]';
  if e.tipo='elo' then
   quant:=1+floor(random()*(e.dados->>'faces')::integer)::integer;
   mov:=public.mover_mana_elfo_v121(e.alvo_tipo,e.alvo_id,e.destino_tipo,e.destino_id,quant,false);log:=jsonb_build_array(mov||jsonb_build_object('quantidade',quant,'alvo',e.alvo_id));
  else
   for a in select x from jsonb_array_elements(public.alvos_elfo_v121('personagem',e.fonte))x where (x->>'vivo')::boolean and x->>'id'<>e.fonte::text order by x->>'id' loop
    if s.cobranca_turno='afetado' and not(a->>'tipo'=tipo_ator and a->>'id'=ator::text) then continue;end if;
    if not public.elfo_presente_v121(e.fonte) then exit;end if;
    if e.chave='sinfonia-mundo' and (a->>'aliado')::boolean then continue;end if;
    if e.chave='harmonia-sacrificial' then mov:=public.mover_mana_elfo_v121('personagem',e.fonte,a->>'tipo',(a->>'id')::uuid,10,true);
    else mov:=public.mover_mana_elfo_v121(a->>'tipo',(a->>'id')::uuid,coalesce(e.destino_tipo,'personagem'),coalesce(e.destino_id,e.fonte),case when e.chave='sinfonia-mundo' then 15 else 10 end,e.chave<>'sinfonia-mundo');end if;
    log:=log||jsonb_build_array(mov||jsonb_build_object('alvo',a->>'id','nome',a->>'nome'));
   end loop;
  end if;
  perform public.registrar_elfo_v121(c,'personagem',e.fonte,jsonb_build_object('tipo','elfo-pulso','mensagem','Transferência de mana · '||e.chave,'chave',e.chave,'transferencias',log));
 end loop;
end $$;

-- Uma ação extra não cria um turno, uma rodada ou uma segunda regeneração.
create or replace function public.concluir_acao_elfo_v121(c jsonb,tipo_ator text,ator uuid,categoria text,ev jsonb)
returns boolean language plpgsql security definer set search_path=public as $$
declare d jsonb;u public.elfo_livres_v121;limite integer;usados integer;atual jsonb;begin
 atual:=public.contexto_turno_v117(tipo_ator,ator);if atual->>'id' is distinct from c->>'id' then return false;end if;
 d:=public.dominio_elfo_v121(tipo_ator,ator);
 insert into public.elfo_livres_v121(contexto_tipo,contexto_id,ator_tipo,ator_id,marca) values(c->>'tipo',(c->>'id')::uuid,tipo_ator,ator,c->>'marca') on conflict do nothing;
 select * into u from public.elfo_livres_v121 where contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid and ator_tipo=tipo_ator and ator_id=ator and marca=c->>'marca' for update;
 limite:=coalesce((d->>case when categoria in('magia','feitico') then 'magias' else 'habilidades' end)::integer,0);
 usados:=case when categoria in('magia','feitico') then u.magias else u.habilidades end;
 if usados<limite then
  update public.elfo_livres_v121 set magias=magias+case when categoria in('magia','feitico') then 1 else 0 end,habilidades=habilidades+case when categoria in('magia','feitico') then 0 else 1 end
   where contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid and ator_tipo=tipo_ator and ator_id=ator and marca=c->>'marca';
  perform public.registrar_elfo_v121(c,tipo_ator,ator,ev||jsonb_build_object('acao_adicional',true));return true;
 end if;
 perform public.avancar_turno_v117(c,ev);return false;
end $$;

create or replace function public.obter_turno_v117(tipo_ator text,ator_id uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare t jsonb;c jsonb;e jsonb;a public.elfo_ataques_v121;d jsonb;u public.elfo_livres_v121;begin
 t:=public.obter_turno_base_v121(tipo_ator,ator_id);c:=t->'confronto';if c is null or c->>'rpg'<>'abismo' then return t;end if;
 e:=public.corrente_elfo_v121(tipo_ator,ator_id);d:=public.dominio_elfo_v121(tipo_ator,ator_id);
 if e is not null then t:=t||jsonb_build_object('pode_agir',false,'paralisia_acao',true,'paralisia_reacao',true,'pode_aceitar',coalesce((c->>'defendendo')::boolean,false),'motivo_acao','Correntes: ação, reação e movimento bloqueados. Tentar romper gasta a ação.');end if;
 select * into a from public.elfo_ataques_v121 where contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid;
 if a.fonte is not null then
  t:=t||jsonb_build_object('pode_agir',false,'pode_pular',false,'motivo','Aguarde a resolução das flechas do Elfo.','elfo_flecha',jsonb_build_object('alvo',a.alvo_tipo=tipo_ator and a.alvo_id=ator_id,'chave',a.chave,'numero',a.flecha+1,'total',jsonb_array_length(a.rolagens),'ataque',a.rolagens->a.flecha,'marca',a.marca));
 end if;
 select * into u from public.elfo_livres_v121 l where l.contexto_tipo=c->>'tipo' and l.contexto_id=(c->>'id')::uuid and l.ator_tipo=tipo_ator and l.ator_id=obter_turno_v117.ator_id and l.marca=c->>'marca';
 return t||jsonb_build_object('elfo_correntes',e,'elfo_dominio',d,'elfo_magias_usadas',coalesce(u.magias,0),'elfo_habilidades_usadas',coalesce(u.habilidades,0),'elfo_reducao',public.reducao_harmonia_v121(tipo_ator,ator_id),'elfo_sobrecusto',public.sobrecusto_elfo_v121(tipo_ator,ator_id,true));
end $$;

create or replace function public.obter_elfo_v121(personagem_alvo uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare p public.personagens;s public.elfo_estado_v121;c jsonb;it jsonb;motivos jsonb:='{}';d jsonb;motivo text;r integer;cd integer;ses integer;begin
 p:=public.autorizar_elfo_v121(personagem_alvo);select * into s from public.elfo_estado_v121 where personagem_id=p.id;
 c:=public.contexto_turno_v117('personagem',p.id);r:=coalesce(public.rodada_elfo_v121(c),1);ses:=coalesce(p.sessao_racial,0)+1;
 select jsonb_build_object('id',i.id,'nome',i.nome) into it from public.itens_personagem i where i.id=s.instrumento_id and i.personagem_id=p.id;
 for d in select definicao from public.elfo_catalogo_v121 where p.etapa_raca>=(definicao->>'min')::int and (not definicao?'max' or p.etapa_raca<=(definicao->>'max')::int) loop
  motivo:='';cd:=case when s.contexto=(c->>'id')::uuid then coalesce((s.recargas->>(d->>'chave'))::int,0) else 0 end;
  if p.vida_atual<=0 then motivo:='Elfo fora de combate.';
  elsif d->>'uso'='passiva' then motivo:='Passiva permanente; não exige ativação.';
  elsif coalesce((d->>'instrumento')::boolean,false) and it is null then motivo:='O Mestre precisa vincular um item deste inventário como Instrumento de Harmonia.';
  elsif c is not null and (c->>'modo'<>'facilitado' or (c->>'pausado')::boolean or not coalesce((c->>'vez')::boolean,false)) then motivo:='Aguarde sua ação em um confronto facilitado.';
  elsif c is not null and public.corrente_elfo_v121('personagem',p.id) is not null then motivo:='Preso pelas Correntes: tente romper ou passe a ação.';
  elsif c is not null and exists(select 1 from public.elfo_ataques_v121 where contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid) then motivo:='Aguarde a Esquiva das flechas.';
  elsif c is null and not coalesce((d->>'narrativa')::boolean,false) and not coalesce((d->>'mental')::boolean,false) then motivo:='Inicie um confronto facilitado para usar esta habilidade.';
  elsif c is not null and coalesce((public.dominio_elfo_v121('personagem',p.id)->>'silencio')::boolean,false) and coalesce((d->>'magica')::boolean,false) then motivo:='Magia impedida pelo Cântico ativo.';
  elsif c is not null and cd>r then motivo:='Em recarga até a rodada '||cd||'.';
  elsif coalesce((d->>'dominio')::boolean,false) and coalesce((s.ultimas_sessoes->>case when s.recarga_compartilhada then 'cantico' else d->>'chave' end)::int,-100)+3>ses then motivo:='Em recarga até a sessão '||((s.ultimas_sessoes->>case when s.recarga_compartilhada then 'cantico' else d->>'chave' end)::int+3)||'.';
  elsif p.energia_atual<public.custo_energia_elfo_v121('personagem',p.id,(d->>'pm')::int,coalesce((d->>'magica')::boolean,false)) and not coalesce((d->>'dominio')::boolean,false) then motivo:='Energia insuficiente.';end if;
  motivos:=motivos||jsonb_build_object(d->>'chave',motivo);
 end loop;
 return jsonb_build_object('versao',121,'personagem',to_jsonb(p),'estado',to_jsonb(s),'instrumento',it,'confronto',c,'rodada',r,'sessao',ses,'mestre',public.usuario_e_mestre(p.rpg),'alvos',public.alvos_elfo_v121('personagem',p.id),'motivos',motivos,
 'turno',public.obter_turno_v117('personagem',p.id),'efeitos',coalesce((select jsonb_agg(to_jsonb(e)) from public.elfo_efeitos_v121 e where e.fonte=p.id and public.efeito_elfo_valido_v121(e)),'[]'));
end $$;

create or replace function public.configurar_elfo_v121(personagem_alvo uuid,comando text,valor jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;item uuid;begin
 p:=public.autorizar_elfo_v121(personagem_alvo);if public.usuario_e_mestre(p.rpg) is not true then raise exception 'Somente o Mestre pode configurar o Elfo.';end if;
 select id into item from public.personagens where id=p.id for update;
 insert into public.elfo_estado_v121(personagem_id) values(p.id) on conflict do nothing;
 if comando='instrumento' then
  item:=nullif(valor->>'item','')::uuid;
  if item is not null and not exists(select 1 from public.itens_personagem where id=item and personagem_id=p.id) then raise exception 'O instrumento precisa estar no inventário deste Elfo.';end if;
  update public.elfo_estado_v121 set instrumento_id=item,voz=false,calma=false where personagem_id=p.id;
  if item is null then delete from public.elfo_efeitos_v121 where fonte=p.id and chave in('sinfonia-mundo','interferencia-harmonica','voz-harmonia','calmaria','melodia-concordia');end if;
 elsif comando='controle' then update public.elfo_estado_v121 set controle=(valor->>'ativo')::boolean where personagem_id=p.id;
 elsif comando='mental' then
  if length(coalesce(valor->>'descricao',''))>1000 then raise exception 'Descrição muito longa.';end if;
  update public.elfo_estado_v121 set mental_descricao=nullif(valor->>'descricao',''),mental_cd=nullif(valor->>'cd','')::int where personagem_id=p.id;
 elsif comando='cantico' then
  if exists(select 1 from public.elfo_efeitos_v121 e where fonte=p.id and tipo='dominio' and public.efeito_elfo_valido_v121(e)) then raise exception 'Encerre o Cântico antes de alterar esta regra.';end if;
  update public.elfo_estado_v121 set cobranca_turno=valor->>'turno',recarga_compartilhada=(valor->>'compartilhada')::boolean where personagem_id=p.id;
 elsif comando='repouso' then
  if not exists(select 1 from public.elfo_estado_v121 where personagem_id=p.id and transe) then raise exception 'Inicie o Transe antes de confirmar o repouso.';end if;
  if exists(select 1 from jsonb_each_text(valor) x where x.key in('vida','energia','sanidade') and (x.value::integer<0 or x.value::integer>100000)) then raise exception 'Quantidade de recuperação inválida.';end if;
  update public.personagens set vida_atual=least(vida_max,vida_atual+coalesce((valor->>'vida')::int,0)),energia_atual=least(energia_max,energia_atual+coalesce((valor->>'energia')::int,0)),sanidade_atual=least(sanidade_max,sanidade_atual+coalesce((valor->>'sanidade')::int,0)) where id=p.id;
 else raise exception 'Comando desconhecido.';end if;
 return public.obter_elfo_v121(p.id);
end $$;

create or replace function public.dano_flecha_elfo_v121(c jsonb,fonte uuid,alvo_tipo text,alvo uuid,faces integer,apt integer,ev jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare dado integer;dano integer;real integer;a jsonb;forma text;begin
 dado:=1+floor(random()*faces)::integer;dano:=dado+apt;
 -- Dano mágico, sem redução por Defesa física; mantém proteções mágicas existentes.
 real:=public.ajustar_dano_fada_v118(alvo_tipo,alvo,dano,true,fonte);
 if alvo_tipo='personagem' then
  select s.forma into forma from public.kitsune_estado_v110 s join public.personagens p on p.id=s.personagem_id where p.id=alvo and p.raca='Kitsune';
  if forma='jardim' then real:=0;elsif forma='raposa' then real:=real*2;end if;
  update public.personagens set vida_atual=greatest(0,vida_atual-real) where id=alvo;
 else update public.npcs_monstros set vida_atual=greatest(0,vida_atual-real) where id=alvo;end if;
 ev:=ev||jsonb_build_object('dado_dano',dado,'dano_base',dano,'dano_aplicado',real,'alvo_id',alvo,'alvo_tipo',alvo_tipo,'vencedor','atacante');
 return public.registrar_elfo_v121(c,'personagem',fonte,ev);
end $$;

create or replace function public.usar_elfo_v121(personagem_alvo uuid,chave text,opcoes jsonb,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;s public.elfo_estado_v121;d jsonb;c jsonb;a jsonb;dest jsonb;ev jsonb;teste jsonb;res jsonb;prev public.elfo_operacoes_v121;params jsonb;motivo text;
 r integer;custo integer;ses integer;qt integer;rols jsonb:='[]';t_tipo text;t_id uuid;fim integer;resistencia integer;livre boolean:=false;
begin
 p:=public.autorizar_elfo_v121(personagem_alvo);c:=public.contexto_turno_v117('personagem',p.id);if c is not null then perform public.travar_contexto_kitsune_v113(c);end if;
 select * into p from public.personagens where id=p.id for update;select * into s from public.elfo_estado_v121 where personagem_id=p.id for update;
 if tentativa is null then raise exception 'Identificador da tentativa obrigatório.';end if;
 params:=jsonb_build_object('chave',chave,'opcoes',opcoes,'marca',marca);
 select * into prev from public.elfo_operacoes_v121 where ator_tipo='personagem' and ator_id=p.id and elfo_operacoes_v121.tentativa=usar_elfo_v121.tentativa;
 if found then if prev.parametros<>params then raise exception 'Tentativa já utilizada com outros parâmetros.';end if;return prev.resultado;end if;
 select definicao into d from public.elfo_catalogo_v121 where elfo_catalogo_v121.chave=usar_elfo_v121.chave;
 if d is null or p.etapa_raca<(d->>'min')::int or (d?'max' and p.etapa_raca>(d->>'max')::int) or d->>'uso'='passiva' then raise exception 'Habilidade não disponível nesta etapa.';end if;
 motivo:=public.obter_elfo_v121(p.id)->'motivos'->>chave;if coalesce(motivo,'')<>'' then raise exception '%',motivo;end if;
 if c is not null then
  if marca is distinct from c->>'marca' then raise exception 'O turno mudou. Escolha a ação novamente.';end if;
  perform public.exigir_acao_v117('personagem',p.id);
 end if;
 r:=coalesce(public.rodada_elfo_v121(c),1);ses:=coalesce(p.sessao_racial,0)+1;
 custo:=case when coalesce((d->>'dominio')::boolean,false) then 0 else public.custo_energia_elfo_v121('personagem',p.id,(d->>'pm')::int,coalesce((d->>'magica')::boolean,false)) end;
 t_tipo:=opcoes->>'alvo_tipo';t_id:=nullif(opcoes->>'alvo_id','')::uuid;
 if coalesce((d->>'ataque')::boolean,false) or coalesce((d->>'correntes')::boolean,false) or coalesce((d->>'elo')::boolean,false) then
  select x into a from jsonb_array_elements(public.alvos_elfo_v121('personagem',p.id))x where x->>'tipo'=t_tipo and x->>'id'=t_id::text and (x->>'vivo')::boolean and x->>'id'<>p.id::text;
  if a is null or (not coalesce((d->>'elo')::boolean,false) and (a->>'aliado')::boolean) then raise exception 'Selecione um alvo válido deste confronto.';end if;
 end if;
 ev:=jsonb_build_object('tipo','elfo-habilidade','chave',chave,'mensagem',d->>'nome','ator_id',p.id,'ator_tipo','personagem','custo_energia',custo);
 if coalesce((d->>'elo')::boolean,false) or chave='sinfonia-mundo' then
  select x into dest from jsonb_array_elements(public.alvos_elfo_v121('personagem',p.id))x where x->>'tipo'=coalesce(opcoes->>'destino_tipo','personagem') and x->>'id'=coalesce(opcoes->>'destino_id',p.id::text) and (x->>'vivo')::boolean and (x->>'aliado')::boolean;
  if dest is null or (chave='transferencia-mana' and dest->>'id'<>p.id::text) then raise exception 'Destinatário precisa ser o Elfo ou um aliado vivo.';end if;
 end if;
 if custo>p.energia_atual then raise exception 'Energia insuficiente.';end if;
 if coalesce((d->>'ataque')::boolean,false) then
  for qt in 1..(d->>'flechas')::int loop
   if qt<=coalesce((d->>'garantidas')::int,0) then rols:=rols||jsonb_build_array(jsonb_build_object('garantido',true,'dados','[]'::jsonb));
   else rols:=rols||jsonb_build_array(public.teste_elfo_v121('personagem',p.id,'apt_magica','Pontaria',false));end if;
  end loop;
  insert into public.elfo_ataques_v121(contexto_tipo,contexto_id,fonte,alvo_tipo,alvo_id,chave,marca,tentativa,flecha,rolagens,faces,aptidao)
  values(c->>'tipo',(c->>'id')::uuid,p.id,t_tipo,t_id,chave,marca,tentativa,coalesce((d->>'garantidas')::int,0),rols,(d->>'faces')::int,(public.atributos_totais_v117('personagem',p.id)->>'apt_magica')::int);
  if coalesce((d->>'garantidas')::int,0)>0 then
   ev:=public.dano_flecha_elfo_v121(c,p.id,t_tipo,t_id,(d->>'faces')::int,(public.atributos_totais_v117('personagem',p.id)->>'apt_magica')::int,ev||jsonb_build_object('garantido',true,'flecha',1));
   if not exists(select 1 from jsonb_array_elements(public.alvos_elfo_v121('personagem',p.id))x where x->>'id'=t_id::text and (x->>'vivo')::boolean) then delete from public.elfo_ataques_v121 where fonte=p.id and contexto_id=(c->>'id')::uuid;end if;
  end if;
  ev:=ev||jsonb_build_object('mensagem',(d->>'nome')||' · aguardando Esquiva','ataques',rols,'pendente',true);
 elsif coalesce((d->>'correntes')::boolean,false) then
  teste:=public.teste_elfo_v121('personagem',p.id,'apt_magica','Vontade',false);resistencia:=(teste->>'total')::int;
  fim:=case when (a->>'poder')::int<public.poder_combate_v117('personagem',p.id) then r+(d->>'prender')::int else null end;
  delete from public.elfo_efeitos_v121 where tipo='correntes' and alvo_tipo=t_tipo and alvo_id=t_id;
  insert into public.elfo_efeitos_v121(fonte,chave,tipo,contexto_tipo,contexto_id,alvo_tipo,alvo_id,rodada_inicio,rodada_fim,dados)
  values(p.id,chave,'correntes',c->>'tipo',(c->>'id')::uuid,t_tipo,t_id,r,fim,jsonb_build_object('resistencia',resistencia,'acumulado',0,'teste',teste));
  ev:=ev||jsonb_build_object('teste',teste,'resistencia',resistencia,'rodada_fim',fim,'alvo',a->>'nome','mensagem','Correntes aplicadas. Resistência '||resistencia||'; tentar romper consome a ação.');
 elsif coalesce((d->>'elo')::boolean,false) then
  if not public.instrumento_elfo_v121(p.id) then
   if not coalesce((opcoes->>'contato')::boolean,false) then raise exception 'Sem instrumento, confirme o contato inicial com o alvo.';end if;
   teste:=public.teste_elfo_v121('personagem',p.id,'presenca','Vontade',false);ev:=ev||jsonb_build_object('teste',teste);
  end if;
  if teste is null or (teste->>'total')::int>15 then
   delete from public.elfo_efeitos_v121 where fonte=p.id and tipo='elo';
   insert into public.elfo_efeitos_v121(fonte,chave,tipo,contexto_tipo,contexto_id,alvo_tipo,alvo_id,destino_tipo,destino_id,rodada_inicio,rodada_fim,dados)
   values(p.id,chave,'elo',c->>'tipo',(c->>'id')::uuid,t_tipo,t_id,dest->>'tipo',(dest->>'id')::uuid,r,r+5,jsonb_build_object('faces',(d->>'faces')::int));
   ev:=ev||jsonb_build_object('mensagem','Elo iniciado por cinco rodadas. O Elfo mantém seus turnos normais.');
  else ev:=ev||jsonb_build_object('mensagem','Drenagem falhou: era necessário superar 15 em Vontade.');end if;
 elsif coalesce((d->>'interferencia')::int,0)>0 then
  if not jsonb_typeof(opcoes->'alvos')='array' then raise exception 'Selecione os ouvintes/alvos.';end if;
  delete from public.elfo_efeitos_v121 where fonte=p.id and tipo='interferencia';
  for a in select x from jsonb_array_elements(public.alvos_elfo_v121('personagem',p.id))x where (x->>'vivo')::boolean and (opcoes->'alvos') ? ((x->>'tipo')||':'||(x->>'id')) loop
   if chave='dissonancia-ancestral' and (a->>'aliado')::boolean then raise exception 'Dissonância Ancestral só afeta inimigos.';end if;
   insert into public.elfo_efeitos_v121(fonte,chave,tipo,contexto_tipo,contexto_id,alvo_tipo,alvo_id,rodada_inicio,rodada_fim,dados)
    values(p.id,chave,'interferencia',c->>'tipo',(c->>'id')::uuid,a->>'tipo',(a->>'id')::uuid,r,r+(d->>'efeito_rodadas')::int,jsonb_build_object('adicional',(d->>'interferencia')::int));
  end loop;
 elsif coalesce((d->>'dominio')::boolean,false) then
  if exists(select 1 from public.elfo_efeitos_v121 e where tipo='dominio' and contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid and public.efeito_elfo_valido_v121(e)) then raise exception 'Já existe um Cântico ativo neste confronto.';end if;
  delete from public.elfo_efeitos_v121 where fonte=p.id and tipo='dominio';
  insert into public.elfo_efeitos_v121(fonte,chave,tipo,contexto_tipo,contexto_id,destino_tipo,destino_id,rodada_inicio,rodada_fim,dados)
  values(p.id,chave,'dominio',c->>'tipo',(c->>'id')::uuid,coalesce(dest->>'tipo','personagem'),coalesce((dest->>'id')::uuid,p.id),r,r+2,'{}');
  update public.elfo_estado_v121 set ultimas_sessoes=ultimas_sessoes||jsonb_build_object(case when s.recarga_compartilhada then 'cantico' else chave end,ses) where personagem_id=p.id;
 elsif coalesce((d->>'mental')::boolean,false) then
  teste:=public.teste_elfo_v121('personagem',p.id,'presenca','Vontade',true);ev:=ev||jsonb_build_object('teste',teste,'dificuldade',s.mental_cd,'sucesso',case when s.mental_cd is null then null else (teste->>'total')::int>=s.mental_cd end);
  if s.mental_cd is not null and (teste->>'total')::int>=s.mental_cd then update public.elfo_estado_v121 set mental_descricao=null,mental_cd=null where personagem_id=p.id;end if;
 elsif chave='voz-harmonia' then update public.elfo_estado_v121 set voz=not voz where personagem_id=p.id;
 elsif chave='transe-harmonico' then update public.elfo_estado_v121 set transe=not transe where personagem_id=p.id;
 elsif chave in('calmaria','melodia-concordia') then update public.elfo_estado_v121 set calma=not calma where personagem_id=p.id;
 else ev:=ev||jsonb_build_object('narrativo',true,'mensagem',(d->>'nome')||' · solicitação registrada para o Mestre.');end if;
 update public.personagens set energia_atual=greatest(0,energia_atual-custo) where id=p.id;
 update public.elfo_estado_v121 set contexto=(c->>'id')::uuid,recargas=(case when contexto is distinct from (c->>'id')::uuid then '{}'::jsonb else recargas end)||case when d?'rodadas' then jsonb_build_object(chave,r+(d->>'rodadas')::int) else '{}' end where personagem_id=p.id;
 ev:=public.registrar_elfo_v121(c,'personagem',p.id,ev);
 if c is not null then
  perform public.pulsar_elfo_v121('personagem',p.id);
  if (not coalesce((d->>'ataque')::boolean,false) or not exists(select 1 from public.elfo_ataques_v121 where fonte=p.id and contexto_id=(c->>'id')::uuid)) and not coalesce((d->>'dominio')::boolean,false) then livre:=public.concluir_acao_elfo_v121(c,'personagem',p.id,'tecnica',ev);end if;
 end if;
 res:=public.obter_elfo_v121(p.id)||jsonb_build_object('mensagem',ev->>'mensagem','evento',ev,'acao_adicional',livre);
 insert into public.elfo_operacoes_v121 values('personagem',p.id,tentativa,params,res);return res;
end $$;

create or replace function public.responder_elfo_v121(tipo_ator text,ator uuid,comando text,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c jsonb;prev public.elfo_operacoes_v121;params jsonb;a public.elfo_ataques_v121;e public.elfo_efeitos_v121;t jsonb;atk jsonb;ev jsonb;res jsonb;ac integer;livre boolean;begin
 perform public.autorizar_ator_turno_v117(tipo_ator,ator);c:=public.contexto_turno_v117(tipo_ator,ator);if c is not null then perform public.travar_contexto_kitsune_v113(c);end if;
 if tentativa is null then raise exception 'Tentativa obrigatória.';end if;params:=jsonb_build_object('comando',comando,'marca',marca);
 select * into prev from public.elfo_operacoes_v121 where ator_tipo=tipo_ator and ator_id=ator and elfo_operacoes_v121.tentativa=responder_elfo_v121.tentativa;
 if found then if prev.parametros<>params then raise exception 'Tentativa reaproveitada.';end if;return prev.resultado;end if;
 if c is null or c->>'rpg'<>'abismo' or c->>'modo'<>'facilitado' or (c->>'pausado')::boolean or c->>'marca' is distinct from marca then raise exception 'Confronto/turno mudou ou está indisponível.';end if;
 ev:=jsonb_build_object('tipo','elfo-resposta','ator_tipo',tipo_ator,'ator_id',ator);
 if comando='romper' then
  if not coalesce((c->>'vez')::boolean,false) then raise exception 'Aguarde sua ação para tentar romper.';end if;
  if exists(select 1 from public.elfo_ataques_v121 where contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid) then raise exception 'Resolva primeiro as flechas pendentes.';end if;
  select * into e from public.elfo_efeitos_v121 where id=(public.corrente_elfo_v121(tipo_ator,ator)->>'id')::uuid for update;
  if e.id is null then raise exception 'Nenhuma Corrente ativa.';end if;
  t:=public.teste_elfo_v121(tipo_ator,ator,'forca',null,false);ac:=coalesce((e.dados->>'acumulado')::int,0)+(t->>'total')::int;
  if ac>=(e.dados->>'resistencia')::int then delete from public.elfo_efeitos_v121 where id=e.id;
  else update public.elfo_efeitos_v121 set dados=dados||jsonb_build_object('acumulado',ac) where id=e.id;end if;
  ev:=ev||jsonb_build_object('teste',t,'acumulado',ac,'resistencia',(e.dados->>'resistencia')::int,'rompeu',ac>=(e.dados->>'resistencia')::int,'mensagem',case when ac>=(e.dados->>'resistencia')::int then 'Correntes rompidas. A tentativa consumiu a ação.' else 'Correntes resistiram. A tentativa consumiu a ação.' end);
  ev:=public.registrar_elfo_v121(c,tipo_ator,ator,ev);perform public.avancar_turno_v117(c,ev);
 elsif comando in('esquiva','receber') then
  select * into a from public.elfo_ataques_v121 where contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid for update;
  if a.fonte is null or a.alvo_tipo<>tipo_ator or a.alvo_id<>ator or a.marca<>marca then raise exception 'Não há flecha direcionada a esta ficha.';end if;
  if comando='esquiva' and (public.corrente_elfo_v121(tipo_ator,ator) is not null or coalesce((public.obter_turno_base_v121(tipo_ator,ator)->>'paralisia_reacao')::boolean,false)) then raise exception 'Reação impedida. Receba a flecha sem Esquiva.';end if;
  if comando='esquiva' then t:=public.teste_elfo_v121(tipo_ator,ator,'agilidade','Esquiva',false);else t:=jsonb_build_object('total',0,'dados','[]'::jsonb);end if;
  atk:=a.rolagens->a.flecha;ev:=ev||jsonb_build_object('chave',a.chave,'ataque',atk,'defesa',t,'flecha',a.flecha+1,'margem',(atk->>'total')::int-(t->>'total')::int);
  if comando='receber' or (atk->>'total')::int>(t->>'total')::int then
   ev:=public.dano_flecha_elfo_v121(c,a.fonte,tipo_ator,ator,a.faces,a.aptidao,ev||jsonb_build_object('mensagem','Flecha acertou por '||((atk->>'total')::int-(t->>'total')::int)||'.'));
  else ev:=public.registrar_elfo_v121(c,tipo_ator,ator,ev||jsonb_build_object('mensagem','Esquiva venceu por '||((t->>'total')::int-(atk->>'total')::int)||'.','vencedor','defensor','dano_aplicado',0));end if;
  if a.flecha+1>=jsonb_array_length(a.rolagens) or not exists(select 1 from jsonb_array_elements(public.alvos_elfo_v121('personagem',a.fonte))x where x->>'id'=ator::text and (x->>'vivo')::boolean) then
   delete from public.elfo_ataques_v121 where contexto_tipo=a.contexto_tipo and contexto_id=a.contexto_id;
   livre:=public.concluir_acao_elfo_v121(public.contexto_turno_v117('personagem',a.fonte),'personagem',a.fonte,'tecnica',ev);
  else update public.elfo_ataques_v121 set flecha=flecha+1 where contexto_tipo=a.contexto_tipo and contexto_id=a.contexto_id;end if;
 else raise exception 'Resposta desconhecida.';end if;
 res:=public.obter_turno_v117(tipo_ator,ator)||jsonb_build_object('evento',ev,'mensagem',ev->>'mensagem');
 insert into public.elfo_operacoes_v121 values(tipo_ator,ator,tentativa,params,res);return res;
end $$;
