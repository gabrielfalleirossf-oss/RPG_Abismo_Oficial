-- V114. Ataque de Kagune como ataque físico nativo, no mesmo fluxo da Mordida.
-- Requer o site/banco atualizados até V113. Execute todo o arquivo.
begin;
do $$ begin
 if to_regprocedure('public.obter_fluxo_kitsune_v113(uuid,text)') is null or to_regprocedure('public.morder_vampiro_v107(uuid,uuid,uuid)') is null then raise exception 'Instale a atualização V113 antes do Ataque de Kagune V114.';end if;
end $$;
create table if not exists public.ghoul_ataques_v114(
 personagem_id uuid not null references public.personagens(id) on delete cascade,tentativa uuid not null,habilidade_id uuid not null,alvo_id uuid,resultado jsonb not null,
 primary key(personagem_id,tentativa));
alter table public.ghoul_ataques_v114 enable row level security;
revoke all on public.ghoul_ataques_v114 from public,anon,authenticated;

-- Acrescenta a definição ao catálogo Ghoul que já controla evolução e remoção.
-- Assim o ID não muda a cada sincronização e as demais habilidades são preservadas.
do $$ declare src text;novo text;begin
 src:=pg_get_functiondef('public.sincronizar_habilidades_raciais_base_v100(uuid)'::regprocedure);
 if position('ATAQUE_KAGUNE_CATALOGO_V114' in src)=0 then
  novo:=replace(src,'(''salto-kagune'',''Salto de Kagune'',',
   '(''ataque-kagune'',''Ataque de Kagune'',''Ataque físico básico com as Kagunes expostas. Role 1d20 puro para acertar; o alvo responde com Esquiva ou Bloqueio. Se acertar, causa 1d6 + Força total. Usa sua ação e o turno segue após a defesa. Não é magia nem uma técnica de controle: as restrições de uso de habilidades da Fera Enjaulada não bloqueiam este ataque básico.'',''acao'',false,0,null::integer,''Ataque e defesa do alvo'',''Sem recarga''), -- ATAQUE_KAGUNE_CATALOGO_V114'||chr(10)||
   ' (''salto-kagune'',''Salto de Kagune'',');
  if novo=src then raise exception 'Catálogo Ghoul incompatível. Nenhuma proteção foi removida.';end if;execute novo;
 end if;
end $$;

-- O mesmo motor registra ataque, defesa, dano, diferença e avanço de turno.
do $$ declare src text;novo text;begin
 src:=pg_get_functiondef('public.rolar_confronto_grupo_base_v106(uuid,uuid,text,uuid)'::regprocedure);
 if position('ATAQUE_KAGUNE_GRUPO_V114' in src)=0 then
  novo:=replace(src,'''Mordida'')','''Mordida'',''Ataque de Kagune'')');
  novo:=replace(novo,'for i in 1..least(5,greatest(1,coalesce(attr,1))) loop',
   'if pericia=''Ataque de Kagune'' then -- ATAQUE_KAGUNE_GRUPO_V114'||chr(10)||
   ' if p.tipo<>''personagem'' or x.raca is distinct from ''Ghoul'' or x.vida_atual<=0 or g.fase<>''acao'' or not coalesce((x.estado_racial->>''kagune_ativa'')::boolean,false) then raise exception ''Ataque de Kagune exige um Ghoul vivo, no próprio turno e com as Kagunes expostas.'';end if;attr:=1;bonus:=0;end if;'||chr(10)||
   'for i in 1..least(5,greatest(1,coalesce(attr,1))) loop');
  if position('ATAQUE_KAGUNE_GRUPO_V114' in novo)=0 or novo=src then raise exception 'Motor de grupo incompatível com o ataque V114.';end if;execute novo;
 end if;
 src:=pg_get_functiondef('public.resolver_golpe_grupo_base_v106(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb)'::regprocedure);
 if position('ATAQUE_KAGUNE_DANO_V114' in src)=0 then
  novo:=replace(src,'dado:=floor(random()*case when g.ataque_pericia=''Mordida'' then 7',
   'if g.ataque_pericia=''Ataque de Kagune'' and atacante.tipo=''personagem'' then forca:=greatest(0,coalesce(rp.forca,0)+coalesce((public.origem_vampiro_v106(rp)->''atributos''->>''forca'')::integer,0)+coalesce((public.bonus_ghoul_v96(rp)->>''forca'')::integer,0));end if; -- ATAQUE_KAGUNE_DANO_V114'||chr(10)||
   'dado:=floor(random()*case when g.ataque_pericia=''Ataque de Kagune'' then 6 when g.ataque_pericia=''Mordida'' then 7');
  novo:=replace(novo,'''dano'',dano,''dano_dado'',dado,','''forca'',forca,''dano_faces'',case when g.ataque_pericia=''Ataque de Kagune'' then 6 else null end,''dano'',dano,''dano_dado'',dado,');
  if position('ATAQUE_KAGUNE_DANO_V114' in novo)=0 or novo=src then raise exception 'Resolvedor de grupo incompatível com o dano V114.';end if;execute novo;
 end if;
 src:=pg_get_functiondef('public.acao_confronto_base_v106(uuid,text,uuid,text)'::regprocedure);
 if position('ATAQUE_KAGUNE_DUELO_V114' in src)=0 then
  novo:=replace(src,'''Mordida'')','''Mordida'',''Ataque de Kagune'')');
  novo:=replace(novo,'dado:=floor(random()*20)::integer+1;total:=dado+bonus;',
   'if pericia=''Ataque de Kagune'' then -- ATAQUE_KAGUNE_DUELO_V114'||chr(10)||
   ' if ator_tipo<>''personagem'' or p.raca is distinct from ''Ghoul'' or p.vida_atual<=0 or c.fase_turno<>''ataque'' or not coalesce((p.estado_racial->>''kagune_ativa'')::boolean,false) then raise exception ''Ataque de Kagune exige um Ghoul vivo, no próprio turno e com as Kagunes expostas.'';end if;bonus:=0;end if;'||chr(10)||
   'dado:=floor(random()*20)::integer+1;total:=dado+bonus;');
  novo:=replace(novo,'faces_dano:=case when c.ataque_pericia=''Mordida'' then 7',
   'if c.ataque_pericia=''Ataque de Kagune'' then select greatest(0,coalesce(p114.forca,0)+coalesce((public.origem_vampiro_v106(p114)->''atributos''->>''forca'')::integer,0)+coalesce((public.bonus_ghoul_v96(p114)->>''forca'')::integer,0)) into forca_atacante from public.personagens p114 where p114.id=case c.turno_lado when ''a'' then c.personagem_a_id else c.personagem_b_id end;end if;'||chr(10)||
   'faces_dano:=case when c.ataque_pericia=''Ataque de Kagune'' then 6 when c.ataque_pericia=''Mordida'' then 7');
  if position('ATAQUE_KAGUNE_DUELO_V114' in novo)=0 or novo=src then raise exception 'Motor de duelo incompatível com o ataque V114.';end if;execute novo;
 end if;
 -- Não permite converter esse ataque natural em mágico pelo parâmetro genérico.
 src:=pg_get_functiondef('public.ataque_grupo_v107(uuid,uuid,text,uuid,boolean)'::regprocedure);
 if position('KAGUNE_FISICA_V114' in src)=0 then
  novo:=regexp_replace(src,'\mbegin\M','begin -- KAGUNE_FISICA_V114'||chr(10)||' if pericia=''Ataque de Kagune'' and coalesce(magico,false) then raise exception ''Ataque de Kagune é físico.'';end if;','i');execute novo;
 end if;
 src:=pg_get_functiondef('public.ataque_duelo_v107(uuid,text,uuid,text,boolean)'::regprocedure);
 if position('KAGUNE_FISICA_V114' in src)=0 then
  novo:=regexp_replace(src,'\mbegin\M','begin -- KAGUNE_FISICA_V114'||chr(10)||' if pericia=''Ataque de Kagune'' and coalesce(magico,false) then raise exception ''Ataque de Kagune é físico.'';end if;','i');execute novo;
 end if;
end $$;

create or replace function public.obter_ataque_kagune_v114(personagem_alvo uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare p public.personagens;v_ctx jsonb;g public.confrontos_grupo_v71;c public.confrontos;v_vez boolean:=false;v_motivo text:='';
begin
 select * into p from public.personagens where id=personagem_alvo;
 if p.id is null or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and public.usuario_e_mestre(p.rpg) is not true) then raise exception 'Sem autorização.';end if;
 if p.rpg::text<>'abismo' or p.raca is distinct from 'Ghoul' then return jsonb_build_object('versao',114,'personagem_id',p.id,'aplica',false);end if;
 v_ctx:=public.contexto_salto_ghoul_v104(p.id);
 if v_ctx->>'tipo'='grupo' then
  select * into g from public.confrontos_grupo_v71 where id=(v_ctx->>'id')::uuid;
  v_vez:=g.fase='acao' and not g.pausado and exists(select 1 from public.confronto_participantes_v71 a where a.id=g.turno_participante_id and a.tipo='personagem' and a.referencia_id=p.id and not a.eliminado);
 elsif v_ctx->>'tipo'='duelo' then
  select * into c from public.confrontos where id=(v_ctx->>'id')::uuid;
  v_vez:=c.fase_turno='ataque' and not coalesce(c.pausado,false) and c.fase_v60 is distinct from 'votacao' and p.id=case c.turno_lado when 'a' then c.personagem_a_id else c.personagem_b_id end;
 end if;
 if p.vida_atual<=0 then v_motivo:='Personagem fora de combate.';
 elsif not coalesce((p.estado_racial->>'kagune_ativa')::boolean,false) then v_motivo:='Exponha a Kagune para atacar.';
 elsif v_ctx is null or v_ctx->>'modo' is distinct from 'facilitado' then v_motivo:='Inicie um confronto facilitado para usar este ataque.';
 elsif not coalesce(v_vez,false) then v_motivo:='Aguarde seu turno de ataque.';end if;
 return jsonb_build_object('versao',114,'personagem_id',p.id,'aplica',true,'confronto',v_ctx,'marca',coalesce(g.id::text||':'||g.turno_seq_v113,c.id::text||':'||c.turno_seq_v113),'disponivel',v_motivo='','motivo',v_motivo,'personagem',to_jsonb(p));
end $$;
create or replace function public.atacar_kagune_v114(habilidade_alvo uuid,alvo_participante uuid default null,tentativa uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare h public.habilidades_personagem;p public.personagens;v_ctx jsonb;g public.confrontos_grupo_v71;c public.confrontos;a public.confronto_participantes_v71;v_alvo uuid;v_token uuid:=coalesce(tentativa,gen_random_uuid());v_old public.ghoul_ataques_v114;v_status jsonb;v_ev jsonb;v_r jsonb;
begin
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 select * into p from public.personagens where id=h.personagem_id;
 if h.id is null or h.origem_habilidade is distinct from 'racial' or h.raca_origem is distinct from 'Ghoul' or h.chave_racial is distinct from 'ataque-kagune' or p.rpg::text<>'abismo' or p.raca is distinct from 'Ghoul' or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and public.usuario_e_mestre(p.rpg) is not true) then raise exception 'Ataque de Kagune não disponível.';end if;
 v_ctx:=public.contexto_salto_ghoul_v104(p.id);
 if v_ctx->>'tipo'='grupo' then select * into g from public.confrontos_grupo_v71 where id=(v_ctx->>'id')::uuid for update;
 elsif v_ctx->>'tipo'='duelo' then select * into c from public.confrontos where id=(v_ctx->>'id')::uuid for update;end if;
 select * into p from public.personagens where id=p.id for update;
 select * into v_old from public.ghoul_ataques_v114 where personagem_id=p.id and ghoul_ataques_v114.tentativa=v_token;
 if found then
  if v_old.habilidade_id<>h.id or v_old.alvo_id is distinct from alvo_participante then raise exception 'Tentativa já utilizada para outro ataque.';end if;
  return v_old.resultado||public.obter_ataque_kagune_v114(p.id);
 end if;
 v_status:=public.obter_ataque_kagune_v114(p.id);
 if not coalesce((v_status->>'disponivel')::boolean,false) then raise exception '%',coalesce(v_status->>'motivo','Ataque indisponível.');end if;
 if v_status->'confronto' is distinct from v_ctx then raise exception 'O confronto mudou. Confira antes de atacar.';end if;
 if g.id is not null then
  select * into a from public.confronto_participantes_v71 where confronto_id=g.id and tipo='personagem' and referencia_id=p.id and not eliminado;
  v_alvo:=alvo_participante;
  if v_alvo is null then
   if (select count(*) from public.confronto_participantes_v71 where confronto_id=g.id and equipe<>a.equipe and not eliminado)<>1 then raise exception 'Escolha o alvo do Ataque de Kagune.';end if;
   select id into v_alvo from public.confronto_participantes_v71 where confronto_id=g.id and equipe<>a.equipe and not eliminado;
  end if;
  v_ev:=public.rolar_confronto_grupo_v71(g.id,a.id,'Ataque de Kagune',v_alvo);
 else v_ev:=public.acao_confronto(c.id,'personagem',p.id,'Ataque de Kagune');v_ev:=v_ev||jsonb_build_object('dados',jsonb_build_array(v_ev->'dado'),'melhor',v_ev->'dado');end if;
 v_r:=public.obter_ataque_kagune_v114(p.id)||jsonb_build_object('combate_evento',v_ev,'mensagem','Ataque de Kagune: o alvo responde com Esquiva ou Bloqueio. Dano ao acertar: 1d6 + Força.');
 insert into public.ghoul_ataques_v114 values(p.id,v_token,h.id,alvo_participante,v_r);return v_r;
end $$;
revoke all on function public.obter_ataque_kagune_v114(uuid),public.atacar_kagune_v114(uuid,uuid,uuid) from public,anon;
grant execute on function public.obter_ataque_kagune_v114(uuid),public.atacar_kagune_v114(uuid,uuid,uuid) to authenticated;
do $$ declare p record;begin
 for p in select id from public.personagens where rpg::text='abismo' and raca='Ghoul' loop perform public.sincronizar_habilidades_raciais(p.id);end loop;
end $$;
notify pgrst,'reload schema';
commit;
