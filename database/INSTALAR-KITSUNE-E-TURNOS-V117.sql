-- ABISMO / MARVEL V117: INSTALADOR CONSOLIDADO
-- Requer base V113. Execute o arquivo inteiro, sem selecionar trechos.
-- Inclui o instalador corrigido da Kagune V115, Pular Turno e Kitsune V117.
-- Cada etapa é transacional; incompatibilidades abortam sem remover proteções.

-- INICIO INSTALAR-ATAQUE-KAGUNE-CORRIGIDO-V115.sql
-- V115: instalador corrigido e completo da V114. Ataque de Kagune como ataque físico nativo, no mesmo fluxo da Mordida.
-- Substitui o SQL anterior: funciona após erro/rollback e após V114 já instalada.
-- Mantém os arquivos do site V114. Requer V113; execute todo o arquivo.
begin;
do $$ begin
 if to_regprocedure('public.obter_fluxo_kitsune_v113(uuid,text)') is null or to_regprocedure('public.morder_vampiro_v107(uuid,uuid,uuid)') is null then raise exception 'Instale a atualização V113 antes do Ataque de Kagune V114.';end if;
end $$;
create table if not exists public.ghoul_ataques_v114(
 personagem_id uuid not null references public.personagens(id) on delete cascade,tentativa uuid not null,habilidade_id uuid not null,alvo_id uuid,resultado jsonb not null,
 primary key(personagem_id,tentativa));
alter table public.ghoul_ataques_v114 enable row level security;
revoke all on public.ghoul_ataques_v114 from public,anon,authenticated;

-- Helpers temporários: não ficam expostos como RPCs nem alteram permissões.
create or replace function pg_temp.ataque_substituir_v115(src text,expressao text,substituicao text,etapa text,multiplos boolean default false)
returns text language plpgsql as $helper$
declare encontrados integer;
begin
 select count(*) into encontrados from regexp_matches(src,expressao,'gi');
 if encontrados=0 or (not multiplos and encontrados<>1) then
  raise exception 'V115: formato não reconhecido em % (correspondências: %). Instalação cancelada sem remover proteções.',etapa,encontrados;
 end if;
 return regexp_replace(src,expressao,substituicao,case when multiplos then 'gi' else 'i' end);
end $helper$;

-- Encontra a definição real do catálogo, mesmo quando a função-base é um wrapper.
do $instalacao$
declare candidato record;alvo oid;quantidade integer;src text;novo text;
begin
 select count(*),min(p.oid::bigint)::oid into quantidade,alvo
 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
 where n.nspname='public' and p.prokind='f' and p.proname like 'sincronizar_habilidades%' and p.proargtypes='2950'::oidvector
 and p.prosrc ~* $v115txt$\(\s*'salto-kagune'\s*,$v115txt$
 and p.prosrc ~* $v115txt$\(\s*\mchave\M\s*,\s*\mnome\M\s*,\s*\mdescricao\M\s*,\s*\mtipo\M\s*,\s*\mpassiva\M\s*,\s*\mminima\M\s*,\s*\mmaxima\M\s*,\s*\mduracao\M\s*,\s*\mrecarga\M\s*\)$v115txt$;
 if quantidade<>1 then raise exception 'V115: esperado um catálogo Ghoul compatível, encontrados %. Envie a definição da sincronização para conferir; nenhuma proteção foi removida.',quantidade;end if;
 src:=pg_get_functiondef(alvo);
 if position('ATAQUE_KAGUNE_CATALOGO_V114' in src)=0 then
  novo:=pg_temp.ataque_substituir_v115(src,$v115txt$\(\s*'salto-kagune'\s*,$v115txt$,$v115txt$('ataque-kagune','Ataque de Kagune','Ataque físico básico com as Kagunes expostas. Role 1d20 puro para acertar; o alvo responde com Esquiva ou Bloqueio. Se acertar, causa 1d6 + Força total. Usa sua ação e o turno segue após a defesa. Não é magia nem uma técnica de controle: as restrições de uso de habilidades da Fera Enjaulada não bloqueiam este ataque básico.','acao',false,0,null::integer,'Ataque e defesa do alvo','Sem recarga'), -- ATAQUE_KAGUNE_CATALOGO_V114
 ('salto-kagune',$v115txt$,'catálogo Ghoul');
  execute novo;
 end if;
end $instalacao$;

do $instalacao$ declare src text;novo text;begin
 src:=pg_get_functiondef('public.rolar_confronto_grupo_base_v106(uuid,uuid,text,uuid)'::regprocedure);
 if position('ATAQUE_KAGUNE_GRUPO_V114' in src)=0 then
  novo:=src;
  novo:=pg_temp.ataque_substituir_v115(novo,$v115txt$(\mpericia\M\s+(?:not\s+)?in\s*\([^)]*'Mordida'\s*)\)$v115txt$,$v115txt$\1,'Ataque de Kagune')$v115txt$,$v115txt$listas de perícias do grupo$v115txt$,true);
  novo:=pg_temp.ataque_substituir_v115(novo,$v115txt$\mfor\M\s*\mi\M\s*\min\M\s*1\s*\.\.\s*\mleast\M\s*\(\s*5\s*,\s*\mgreatest\M\s*\(\s*1\s*,\s*\mcoalesce\M\s*\(\s*\mattr\M\s*,\s*1\s*\)\s*\)\s*\)\s*\mloop\M$v115txt$,$v115txt$if pericia='Ataque de Kagune' then -- ATAQUE_KAGUNE_GRUPO_V114
 if p.tipo<>'personagem' or x.raca is distinct from 'Ghoul' or x.vida_atual<=0 or g.fase<>'acao' or not coalesce((x.estado_racial->>'kagune_ativa')::boolean,false) then raise exception 'Ataque de Kagune exige um Ghoul vivo, no próprio turno e com as Kagunes expostas.';end if;attr:=1;bonus:=0;end if;
for i in 1..least(5,greatest(1,coalesce(attr,1))) loop$v115txt$,$v115txt$rolagem do grupo$v115txt$,false);
  if position('ATAQUE_KAGUNE_GRUPO_V114' in novo)=0 then raise exception 'V115: alteração não confirmada em public.rolar_confronto_grupo_base_v106(uuid,uuid,text,uuid).';end if;
  execute novo;
 end if;
end $instalacao$;

do $instalacao$ declare src text;novo text;begin
 src:=pg_get_functiondef('public.resolver_golpe_grupo_base_v106(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb)'::regprocedure);
 if position('ATAQUE_KAGUNE_DANO_V114' in src)=0 then
  novo:=src;
  novo:=pg_temp.ataque_substituir_v115(novo,$v115txt$\mdado\M\s*:=\s*\mfloor\M\s*\(\s*\mrandom\M\s*\(\s*\)\s*\*\s*\mcase\M\s*\mwhen\M\s*\mg\M\s*\.\s*\mataque_pericia\M\s*=\s*'Mordida'\s*\mthen\M\s*7$v115txt$,$v115txt$if g.ataque_pericia='Ataque de Kagune' and atacante.tipo='personagem' then forca:=greatest(0,coalesce(rp.forca,0)+coalesce((public.origem_vampiro_v106(rp)->'atributos'->>'forca')::integer,0)+coalesce((public.bonus_ghoul_v96(rp)->>'forca')::integer,0));end if; -- ATAQUE_KAGUNE_DANO_V114
dado:=floor(random()*case when g.ataque_pericia='Ataque de Kagune' then 6 when g.ataque_pericia='Mordida' then 7$v115txt$,$v115txt$dano do grupo$v115txt$,false);
  novo:=pg_temp.ataque_substituir_v115(novo,$v115txt$'dano'\s*,\s*\mdano\M\s*,\s*'dano_dado'\s*,\s*\mdado\M\s*,$v115txt$,$v115txt$'forca',forca,'dano_faces',case when g.ataque_pericia='Ataque de Kagune' then 6 else null end,'dano',dano,'dano_dado',dado,$v115txt$,$v115txt$evento de dano do grupo$v115txt$,false);
  if position('ATAQUE_KAGUNE_DANO_V114' in novo)=0 then raise exception 'V115: alteração não confirmada em public.resolver_golpe_grupo_base_v106(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb).';end if;
  execute novo;
 end if;
end $instalacao$;

do $instalacao$ declare src text;novo text;begin
 src:=pg_get_functiondef('public.acao_confronto_base_v106(uuid,text,uuid,text)'::regprocedure);
 if position('ATAQUE_KAGUNE_DUELO_V114' in src)=0 then
  novo:=src;
  novo:=pg_temp.ataque_substituir_v115(novo,$v115txt$(\mpericia\M\s+(?:not\s+)?in\s*\([^)]*'Mordida'\s*)\)$v115txt$,$v115txt$\1,'Ataque de Kagune')$v115txt$,$v115txt$listas de perícias do duelo$v115txt$,true);
  novo:=pg_temp.ataque_substituir_v115(novo,$v115txt$\mdado\M\s*:=\s*\mfloor\M\s*\(\s*\mrandom\M\s*\(\s*\)\s*\*\s*20\s*\)\s*::\s*\m(?:integer|int|int4)\M\s*\+\s*1\s*;\s*\mtotal\M\s*:=\s*\mdado\M\s*\+\s*\mbonus\M\s*;$v115txt$,$v115txt$if pericia='Ataque de Kagune' then -- ATAQUE_KAGUNE_DUELO_V114
 if ator_tipo<>'personagem' or p.raca is distinct from 'Ghoul' or p.vida_atual<=0 or c.fase_turno<>'ataque' or not coalesce((p.estado_racial->>'kagune_ativa')::boolean,false) then raise exception 'Ataque de Kagune exige um Ghoul vivo, no próprio turno e com as Kagunes expostas.';end if;bonus:=0;end if;
dado:=floor(random()*20)::integer+1;total:=dado+bonus;$v115txt$,$v115txt$rolagem do duelo$v115txt$,false);
  novo:=pg_temp.ataque_substituir_v115(novo,$v115txt$\mfaces_dano\M\s*:=\s*\mcase\M\s*\mwhen\M\s*\mc\M\s*\.\s*\mataque_pericia\M\s*=\s*'Mordida'\s*\mthen\M\s*7$v115txt$,$v115txt$if c.ataque_pericia='Ataque de Kagune' then select greatest(0,coalesce(p114.forca,0)+coalesce((public.origem_vampiro_v106(p114)->'atributos'->>'forca')::integer,0)+coalesce((public.bonus_ghoul_v96(p114)->>'forca')::integer,0)) into forca_atacante from public.personagens p114 where p114.id=case c.turno_lado when 'a' then c.personagem_a_id else c.personagem_b_id end;end if;
faces_dano:=case when c.ataque_pericia='Ataque de Kagune' then 6 when c.ataque_pericia='Mordida' then 7$v115txt$,$v115txt$dano do duelo$v115txt$,false);
  if position('ATAQUE_KAGUNE_DUELO_V114' in novo)=0 then raise exception 'V115: alteração não confirmada em public.acao_confronto_base_v106(uuid,text,uuid,text).';end if;
  execute novo;
 end if;
end $instalacao$;

do $instalacao$ declare src text;novo text;begin
 src:=pg_get_functiondef('public.ataque_grupo_v107(uuid,uuid,text,uuid,boolean)'::regprocedure);
 if position('KAGUNE_FISICA_V114' in src)=0 then
  novo:=src;
  novo:=pg_temp.ataque_substituir_v115(novo,$v115txt$\mbegin\M$v115txt$,$v115txt$begin -- KAGUNE_FISICA_V114
 if pericia='Ataque de Kagune' and coalesce(magico,false) then raise exception 'Ataque de Kagune é físico.';end if;$v115txt$,$v115txt$natureza física$v115txt$,false);
  if position('KAGUNE_FISICA_V114' in novo)=0 then raise exception 'V115: alteração não confirmada em public.ataque_grupo_v107(uuid,uuid,text,uuid,boolean).';end if;
  execute novo;
 end if;
end $instalacao$;

do $instalacao$ declare src text;novo text;begin
 src:=pg_get_functiondef('public.ataque_duelo_v107(uuid,text,uuid,text,boolean)'::regprocedure);
 if position('KAGUNE_FISICA_V114' in src)=0 then
  novo:=src;
  novo:=pg_temp.ataque_substituir_v115(novo,$v115txt$\mbegin\M$v115txt$,$v115txt$begin -- KAGUNE_FISICA_V114
 if pericia='Ataque de Kagune' and coalesce(magico,false) then raise exception 'Ataque de Kagune é físico.';end if;$v115txt$,$v115txt$natureza física$v115txt$,false);
  if position('KAGUNE_FISICA_V114' in novo)=0 then raise exception 'V115: alteração não confirmada em public.ataque_duelo_v107(uuid,text,uuid,text,boolean).';end if;
  execute novo;
 end if;
end $instalacao$;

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

-- FIM INSTALAR-ATAQUE-KAGUNE-CORRIGIDO-V115.sql

-- INICIO CONFRONTO-PULAR-TURNO-V117.sql
-- V117. Pular uma ação, sem rolagem: jogadores e NPCs, Abismo e Marvel,
-- grupo e duelo, modos original e facilitado. Requer V113 ou posterior.
begin;
do $$begin
 if to_regprocedure('public.obter_fluxo_kitsune_v113(uuid,text)') is null then raise exception 'Instale a V113 antes de Pular Turno V117.';end if;
end $$;
create table if not exists public.turno_operacoes_v117(
 ator_tipo text not null check(ator_tipo in('personagem','npc')),ator_id uuid not null,tentativa uuid not null,
 parametros jsonb not null,resultado jsonb not null,criado_em timestamptz not null default now(),
 primary key(ator_tipo,ator_id,tentativa));
create table if not exists public.paralisia_kitsune_v117(
 contexto_tipo text not null check(contexto_tipo in('grupo','duelo')),contexto_id uuid not null,
 ator_tipo text not null check(ator_tipo in('personagem','npc')),ator_id uuid not null,
 bloquear_reacao boolean not null default false,origem uuid not null,
 primary key(contexto_tipo,contexto_id,ator_tipo,ator_id));
alter table public.turno_operacoes_v117 enable row level security;
alter table public.paralisia_kitsune_v117 enable row level security;
revoke all on public.turno_operacoes_v117,public.paralisia_kitsune_v117 from public,anon,authenticated;
create or replace function public.limpar_paralisia_v117()
returns trigger language plpgsql security definer set search_path=public as $$
declare tipo text:=case when tg_table_name='confrontos_grupo_v71' then 'grupo' else 'duelo' end;
begin
 if tg_op='TRUNCATE' then delete from public.paralisia_kitsune_v117 where contexto_tipo=tipo;return null;end if;
 delete from public.paralisia_kitsune_v117 where contexto_tipo=tipo and contexto_id=old.id;return old;
end $$;
revoke all on function public.limpar_paralisia_v117() from public,anon,authenticated;
drop trigger if exists limpar_paralisia_v117 on public.confrontos_grupo_v71;
create trigger limpar_paralisia_v117 after delete on public.confrontos_grupo_v71 for each row execute function public.limpar_paralisia_v117();
drop trigger if exists limpar_paralisia_truncate_v117 on public.confrontos_grupo_v71;
create trigger limpar_paralisia_truncate_v117 after truncate on public.confrontos_grupo_v71 for each statement execute function public.limpar_paralisia_v117();
drop trigger if exists limpar_paralisia_v117 on public.confrontos;
create trigger limpar_paralisia_v117 after delete on public.confrontos for each row execute function public.limpar_paralisia_v117();
drop trigger if exists limpar_paralisia_truncate_v117 on public.confrontos;
create trigger limpar_paralisia_truncate_v117 after truncate on public.confrontos for each statement execute function public.limpar_paralisia_v117();

create or replace function public.contexto_turno_v117(tipo_ator text,ator uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare g public.confrontos_grupo_v71;c public.confrontos;a public.confronto_participantes_v71;lado text;
begin
 if tipo_ator not in('personagem','npc') or ator is null then return null;end if;
 select p.* into a from public.confronto_participantes_v71 p join public.confrontos_grupo_v71 x on x.id=p.confronto_id
 where x.ativo and p.tipo=tipo_ator and p.referencia_id=ator and not p.eliminado order by x.criado_em desc,x.id limit 1;
 if a.id is not null then
  select * into g from public.confrontos_grupo_v71 where id=a.confronto_id;
  return jsonb_build_object('tipo','grupo','id',g.id,'rpg',g.rpg,'campanha',g.campanha,'modo',g.modo,'fase',g.fase,
   'pausado',g.pausado,'participante',a.id,'equipe',a.equipe,'vez',g.fase='acao' and g.turno_participante_id=a.id,
   'marca',g.id||':'||g.turno_seq_v113,'defendendo',g.fase='defesa' and g.alvo_id=a.id,'evento',g.ultimo_evento);
 end if;
 select * into c from public.confrontos where ativo and
 ((tipo_ator='personagem' and ator in(personagem_a_id,personagem_b_id)) or (tipo_ator='npc' and npc_b_id=ator)) order by criado_em desc,id limit 1;
 if c.id is null then return null;end if;
 lado:=case when tipo_ator='personagem' and c.personagem_a_id=ator then 'a' else 'b' end;
 return jsonb_build_object('tipo','duelo','id',c.id,'rpg',c.rpg,'campanha',c.campanha,'modo',c.modo_combate,
  'fase',case when c.fase_v60='votacao' then 'votacao' else c.fase_turno end,'pausado',coalesce(c.pausado,false),
  'equipe',lado,'vez',c.fase_turno='ataque' and c.turno_lado=lado,'marca',c.id||':'||c.turno_seq_v113,
  'defendendo',c.fase_turno='defesa' and c.turno_lado<>lado,'evento',c.ultimo_evento);
end $$;
create or replace function public.autorizar_ator_turno_v117(tipo_ator text,ator uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare a jsonb;
begin
 if auth.uid() is null then raise exception 'Sem autorização.';end if;
 if tipo_ator='personagem' then select to_jsonb(p) into a from public.personagens p where p.id=ator;
 elsif tipo_ator='npc' then select to_jsonb(n) into a from public.npcs_monstros n where n.id=ator;end if;
 if a is null or (public.usuario_e_mestre((a->>'rpg')::public.rpg_nome) is not true and (tipo_ator<>'personagem' or a->>'usuario_id' is distinct from auth.uid()::text)) then raise exception 'Sem autorização.';end if;
 return a;
end $$;
create or replace function public.obter_turno_v117(tipo_ator text,ator_id uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare a jsonb;c jsonb;motivo text:='';par public.paralisia_kitsune_v117;forma text;pedido boolean:=false;
begin
 a:=public.autorizar_ator_turno_v117(tipo_ator,ator_id);c:=public.contexto_turno_v117(tipo_ator,ator_id);
 select * into par from public.paralisia_kitsune_v117 s where s.contexto_tipo=c->>'tipo' and s.contexto_id=(c->>'id')::uuid and s.ator_tipo=tipo_ator and s.ator_id=obter_turno_v117.ator_id;
 if tipo_ator='personagem' and a->>'raca'='Kitsune' then select s.forma into forma from public.kitsune_estado_v110 s where s.personagem_id=ator_id;end if;
 if c is not null then select exists(select 1 from public.kitsune_pedidos_v113 x where x.contexto->>'id'=c->>'id' and public.pedido_valido_kitsune_v113(x)) into pedido;end if;
 if c is null then motivo:='Nenhum confronto ativo.';
 elsif coalesce((c->>'pausado')::boolean,false) then motivo:='Confronto pausado pelo Mestre.';
 elsif c->>'fase' in('votacao','iniciativa') or c->>'modo' is null then motivo:='Conclua a votação e a iniciativa antes de passar o turno.';
 elsif pedido then motivo:='Aguarde a resposta da Manifestação.';
 elsif c->>'fase'='defesa' then motivo:='Resolva a defesa pendente antes de passar o turno.';
 elsif not coalesce((c->>'vez')::boolean,false) then motivo:='Aguarde seu turno.';
 end if;
 return jsonb_build_object('versao',117,'ator_tipo',tipo_ator,'ator_id',ator_id,'nome',a->>'nome','confronto',c,
  'marca',c->>'marca','pode_pular',motivo='','motivo',motivo,'pode_agir',motivo='' and par.ator_id is null and coalesce(forma,'corporal')='corporal',
  'paralisia_acao',par.ator_id is not null,'paralisia_reacao',coalesce(par.bloquear_reacao,false),'forma',forma,
  'pode_aceitar',coalesce((c->>'defendendo')::boolean,false) and (coalesce(par.bloquear_reacao,false) or forma in('raposa','espirito','jardim')) and not coalesce((c->>'pausado')::boolean,false) and not pedido);
end $$;
create or replace function public.aceitar_golpe_paralisado_v117(tipo_ator text,ator_id uuid,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c jsonb;r jsonb;ev jsonb;args jsonb;op public.turno_operacoes_v117;
begin
 perform public.autorizar_ator_turno_v117(tipo_ator,ator_id);c:=public.contexto_turno_v117(tipo_ator,ator_id);perform public.travar_contexto_kitsune_v113(c);
 if tentativa is null or marca is null then raise exception 'Identifique o turno e a tentativa.';end if;
 args:=jsonb_build_object('comando','aceitar','marca',marca);
 select * into op from public.turno_operacoes_v117 x where x.ator_tipo=tipo_ator and x.ator_id=aceitar_golpe_paralisado_v117.ator_id and x.tentativa=aceitar_golpe_paralisado_v117.tentativa;
 if found then if op.parametros is distinct from args then raise exception 'Tentativa já usada.';end if;return op.resultado||public.obter_turno_v117(tipo_ator,ator_id);end if;
 r:=public.obter_turno_v117(tipo_ator,ator_id);c:=r->'confronto';
 if not coalesce((r->>'pode_aceitar')::boolean,false) or marca is distinct from c->>'marca' then raise exception 'Não há golpe pendente sem reação disponível.';end if;
 if c->>'tipo'='grupo' then ev:=public.rolar_confronto_grupo_v71((c->>'id')::uuid,(c->>'participante')::uuid,'Sem defesa',null);
 else ev:=public.acao_confronto((c->>'id')::uuid,tipo_ator,ator_id,'Sem defesa');end if;
 r:=public.obter_turno_v117(tipo_ator,ator_id)||jsonb_build_object('evento',ev,'mensagem','Golpe resolvido sem rolagem de defesa.');
 insert into public.turno_operacoes_v117(ator_tipo,ator_id,tentativa,parametros,resultado) values(tipo_ator,ator_id,tentativa,args,r);return r;
end $$;
-- Interna: só chamada depois da autorização e com a linha do confronto travada.
create or replace function public.avancar_turno_v117(c jsonb,ev jsonb)
returns void language plpgsql security definer set search_path=public as $$
declare g public.confrontos_grupo_v71;d public.confrontos;prox uuid;lado text;bonus integer;retorno text;
begin
 if c->>'tipo'='grupo' then
  select * into g from public.confrontos_grupo_v71 where id=(c->>'id')::uuid for update;
  prox:=public.proximo_turno_v71(g.id,g.turno_participante_id);
  insert into public.historico_confronto_grupo_v71(confronto_id,participante_id,tipo,titulo,detalhes)
  values(g.id,g.turno_participante_id,ev->>'tipo',ev->>'mensagem',ev);
  update public.confrontos_grupo_v71 set turno_participante_id=prox,fase='acao',atacante_id=null,alvo_id=null,
   ataque_pericia=null,ataque_total=null,ultimo_evento=ev,versao=versao+1,atualizado_em=now() where id=g.id;
 else
  select * into d from public.confrontos where id=(c->>'id')::uuid for update;
  if d.bonus_restantes>1 then lado:=d.turno_lado;bonus:=d.bonus_restantes-1;retorno:=d.bonus_retorno_lado;
  elsif d.bonus_restantes=1 then lado:=coalesce(d.bonus_retorno_lado,case d.turno_lado when 'a' then 'b' else 'a' end);bonus:=0;
  else lado:=case d.turno_lado when 'a' then 'b' else 'a' end;bonus:=0;end if;
  update public.confrontos set turno_lado=lado,fase_turno='ataque',bonus_restantes=bonus,bonus_retorno_lado=retorno,
   ataque_pericia=null,ataque_resultado=null,ultimo_evento=ev,versao=versao+1 where id=d.id;
 end if;
end $$;
create or replace function public.pular_turno_v117(tipo_ator text,ator_id uuid,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare a jsonb;c jsonb;r jsonb;ev jsonb;args jsonb;op public.turno_operacoes_v117;
begin
 a:=public.autorizar_ator_turno_v117(tipo_ator,ator_id);
 if tentativa is null or marca is null then raise exception 'Identifique a tentativa e o turno.';end if;
 c:=public.contexto_turno_v117(tipo_ator,ator_id);perform public.travar_contexto_kitsune_v113(c);
 -- Replay continua autorizado, mas não passa outro turno nem muda os parâmetros.
 args:=jsonb_build_object('marca',marca);
 select * into op from public.turno_operacoes_v117 x where x.ator_tipo=tipo_ator and x.ator_id=pular_turno_v117.ator_id and x.tentativa=pular_turno_v117.tentativa;
 if found then
  if op.parametros is distinct from args then raise exception 'Tentativa já utilizada em outro turno.';end if;
  return op.resultado||public.obter_turno_v117(tipo_ator,ator_id);
 end if;
 r:=public.obter_turno_v117(tipo_ator,ator_id);c:=r->'confronto';
 if not (r->>'pode_pular')::boolean then raise exception '%',r->>'motivo';end if;
 if c->>'marca' is distinct from marca then raise exception 'O turno mudou. Confira antes de passar.';end if;
 ev:=jsonb_build_object('tipo','turno-pulado','evento_id',tentativa,'ator_nome',a->>'nome','ator_id',ator_id,
  'mensagem',(a->>'nome')||case when (r->>'paralisia_acao')::boolean then ' perdeu a ação por paralisia.' else ' pulou o turno.' end);
 delete from public.paralisia_kitsune_v117 s where s.contexto_tipo=c->>'tipo' and s.contexto_id=(c->>'id')::uuid and s.ator_tipo=tipo_ator and s.ator_id=pular_turno_v117.ator_id;
 perform public.avancar_turno_v117(c,ev);
 r:=public.obter_turno_v117(tipo_ator,ator_id)||jsonb_build_object('evento',ev,'mensagem',ev->>'mensagem');
 insert into public.turno_operacoes_v117(ator_tipo,ator_id,tentativa,parametros,resultado) values(tipo_ator,ator_id,tentativa,args,r);
 return r;
end $$;
create or replace function public.exigir_acao_v117(tipo_ator text,ator uuid)
returns void language plpgsql stable security definer set search_path=public as $$
declare c jsonb;s public.paralisia_kitsune_v117;
begin
 c:=public.contexto_turno_v117(tipo_ator,ator);
 select * into s from public.paralisia_kitsune_v117 x where x.contexto_tipo=c->>'tipo' and x.contexto_id=(c->>'id')::uuid and x.ator_tipo=tipo_ator and x.ator_id=ator;
 if s.ator_id is not null and ((c->>'vez')::boolean or (c->>'fase'='defesa' and s.bloquear_reacao)) then
  raise exception 'Paralisia: %',case when (c->>'vez')::boolean then 'ação bloqueada; use Pular turno.' else 'ação e reação bloqueadas até passar sua próxima ação.' end;
 end if;
end $$;
revoke all on function public.contexto_turno_v117(text,uuid),public.autorizar_ator_turno_v117(text,uuid),public.avancar_turno_v117(jsonb,jsonb),public.exigir_acao_v117(text,uuid) from public,anon,authenticated;
revoke all on function public.obter_turno_v117(text,uuid),public.pular_turno_v117(text,uuid,text,uuid),public.aceitar_golpe_paralisado_v117(text,uuid,text,uuid) from public,anon;
grant execute on function public.obter_turno_v117(text,uuid),public.pular_turno_v117(text,uuid,text,uuid),public.aceitar_golpe_paralisado_v117(text,uuid,text,uuid) to authenticated;
notify pgrst,'reload schema';
commit;

-- FIM CONFRONTO-PULAR-TURNO-V117.sql

-- INICIO KITSUNE-COMBATE-V117.sql
-- V117: ataques mágicos da Kitsune e paralisia. Instale após PULAR-TURNO-V117.
-- Poder = soma dos cinco atributos totais exibidos na ficha, incluindo origem e raça.
begin;
do $$begin
 if to_regprocedure('public.pular_turno_v117(text,uuid,text,uuid)') is null or to_regprocedure('public.atacar_kagune_v114(uuid,uuid,uuid)') is null then raise exception 'Instale Pular Turno V117 e o Ataque de Kagune corrigido V115 primeiro.';end if;
 if to_regprocedure('public.usar_kitsune_anterior_v117(uuid,uuid,integer,boolean,uuid)') is null then alter function public.usar_kitsune_v110(uuid,uuid,integer,boolean,uuid) rename to usar_kitsune_anterior_v117;end if;
 if to_regprocedure('public.rolar_grupo_anterior_v117(uuid,uuid,text,uuid)') is null then alter function public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid) rename to rolar_grupo_anterior_v117;end if;
 if to_regprocedure('public.acao_duelo_anterior_v117(uuid,text,uuid,text)') is null then alter function public.acao_confronto(uuid,text,uuid,text) rename to acao_duelo_anterior_v117;end if;
 if to_regprocedure('public.resolver_grupo_anterior_v117(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb)') is null then alter function public.resolver_golpe_grupo_v101(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb) rename to resolver_grupo_anterior_v117;end if;
end $$;
create or replace function public.atributos_totais_v117(tipo_ator text,ator uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare p public.personagens;a jsonb;o jsonb:='{}';r jsonb:='{}';resultado jsonb:='{}';campo text;e integer;
begin
 if tipo_ator='npc' then select to_jsonb(n) into a from public.npcs_monstros n where id=ator;
 else
  select * into p from public.personagens where id=ator;a:=to_jsonb(p);o:=public.origem_vampiro_v106(p)->'atributos';e:=coalesce(p.etapa_raca,0);
  if p.raca='Kitsune' then r:=public.bonus_kitsune_v117(p);
  elsif p.raca in('Vampiro','Ghoul') then r:=public.bonus_ghoul_v96(p);
  elsif p.raca='Uchiha' and e>=1 then r:=jsonb_build_object('agilidade',3,'presenca',1);
  elsif p.raca='Elfo' then r:=jsonb_build_object('apt_magica',case when e>=2 then 7 when e>=1 then 3 else 0 end,'agilidade',case when e>=2 then 2 else 0 end,'presenca',case when e>=1 then 6 else 1 end);
  elsif p.raca='Fada' then r:=jsonb_build_object('apt_magica',case when e>=2 then 18 when e>=1 then 11 else 8 end,'agilidade',case when e>=2 then 7 when e>=1 then 5 else 3 end,'presenca',case when e>=2 then 2 else 0 end);end if;
 end if;
 foreach campo in array array['forca','agilidade','resistencia','presenca','apt_magica'] loop
  resultado:=resultado||jsonb_build_object(campo,coalesce((a->>campo)::integer,0)+coalesce((o->>campo)::integer,0)+coalesce((r->>campo)::integer,0));
 end loop;return resultado;
end $$;
create or replace function public.poder_combate_v117(tipo_ator text,ator uuid)
returns integer language sql stable security definer set search_path=public as $$
 select coalesce(sum(value::integer),0)::integer from jsonb_each_text(public.atributos_totais_v117(tipo_ator,ator))
$$;
create table if not exists public.kitsune_combate_tentativas_v117(personagem_id uuid not null references public.personagens(id) on delete cascade,tentativa uuid not null,parametros jsonb not null,resultado jsonb not null,primary key(personagem_id,tentativa));
alter table public.kitsune_combate_tentativas_v117 enable row level security;
revoke all on public.kitsune_combate_tentativas_v117 from public,anon,authenticated;
create or replace function public.bonus_kitsune_v117(p public.personagens)
returns jsonb language sql immutable set search_path=public as $$
 select case when p.rpg::text='abismo' and p.raca='Kitsune' then jsonb_build_object(
 'apt_magica',case when p.etapa_raca>=2 then 10 when p.etapa_raca>=1 then 4 else 3 end,
 'agilidade',case when p.etapa_raca>=2 then 3 else 2 end,
 'presenca',case when p.etapa_raca>=2 then 4 when p.etapa_raca>=1 then 2 else 0 end,
 'resistencia',case when p.etapa_raca>=2 then 8 when p.etapa_raca>=1 then 4 else 2 end,
 'Esquiva',case when p.etapa_raca>=2 then 5 else 2 end,'Furtividade',3,
 'Percepção',case when p.etapa_raca>=2 then 9 when p.etapa_raca>=1 then 4 else 0 end) else '{}'::jsonb end
$$;
create or replace function public.aptidao_combate_v117(tipo_ator text,ator uuid)
returns integer language sql stable security definer set search_path=public as $$
 select coalesce((public.atributos_totais_v117(tipo_ator,ator)->>'apt_magica')::integer,0)
$$;
-- Sem bônus-base gravados na ficha e sem contaminar o dano das outras raças.
do $$begin if to_regprocedure('public.bonus_ghoul_anterior_v117(public.personagens)') is null then alter function public.bonus_ghoul_v96(public.personagens) rename to bonus_ghoul_anterior_v117;end if;end $$;
create or replace function public.bonus_ghoul_v96(p public.personagens)
returns jsonb language sql stable security definer set search_path=public as $$
 select case when p.rpg::text='abismo' and p.raca='Kitsune' then public.bonus_kitsune_v117(p) else public.bonus_ghoul_anterior_v117(p) end
$$;
create or replace function public.alvos_kitsune_v117(pid uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare c jsonb;r jsonb;
begin
 c:=public.contexto_turno_v117('personagem',pid);
 if c->>'tipo'='grupo' then
  select coalesce(jsonb_agg(jsonb_build_object('tipo',x.tipo,'id',x.referencia_id,'participante',x.id,'nome',coalesce(p.nome,n.nome),
  'aliado',x.equipe=c->>'equipe','vivo',coalesce(p.vida_atual,n.vida_atual)>0,'poder',public.poder_combate_v117(x.tipo,x.referencia_id)) order by x.ordem),'[]') into r
  from public.confronto_participantes_v71 x left join public.personagens p on x.tipo='personagem' and p.id=x.referencia_id left join public.npcs_monstros n on x.tipo='npc' and n.id=x.referencia_id where x.confronto_id=(c->>'id')::uuid and not x.eliminado;
 elsif c->>'tipo'='duelo' then
  select jsonb_agg(jsonb_build_object('tipo',x.tipo,'id',x.id,'nome',x.a->>'nome','aliado',x.id=pid,'vivo',(x.a->>'vida_atual')::integer>0,'poder',public.poder_combate_v117(x.tipo,x.id))) into r
  from public.confrontos d cross join lateral(values('personagem',d.personagem_a_id),
   (case when d.oponente_tipo='npc' then 'npc' else 'personagem' end,coalesce(d.npc_b_id,d.personagem_b_id))) b(tipo,id)
  cross join lateral(select b.tipo,b.id,public.ator_kitsune_v113(b.tipo,b.id) a)x where d.id=(c->>'id')::uuid;
 end if;return coalesce(r,'[]'::jsonb);
end $$;
create or replace function public.obter_combate_kitsune_v117(personagem_alvo uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare p jsonb;
begin
 p:=public.autorizar_ator_turno_v117('personagem',personagem_alvo);
 if p->>'raca' is distinct from 'Kitsune' or p->>'rpg'<>'abismo' then raise exception 'Exclusivo de Kitsune.';end if;
 return jsonb_build_object('versao',117,'personagem_id',personagem_alvo,'turno',public.obter_turno_v117('personagem',personagem_alvo),'alvos',public.alvos_kitsune_v117(personagem_alvo),'poder',public.poder_combate_v117('personagem',personagem_alvo),'criterio_poder','Soma de Força, Agilidade, Resistência, Presença e Aptidão Mágica totais');
end $$;
create or replace function public.dano_kitsune_v117(meta jsonb)
returns jsonb language plpgsql volatile security definer set search_path=public as $$
declare dados integer[]:='{}';d integer;soma integer:=0;n integer;f integer;a integer;
begin
 n:=case when meta->>'chave'='tempestade-flamejante' then 4 else 2 end;f:=case when n=4 then 8 else 4 end;a:=(meta->>'aptidao')::integer;
 for i in 1..n loop d:=floor(random()*f)::integer+1;dados:=array_append(dados,d);soma:=soma+d;end loop;
 return jsonb_build_object('dados',dados,'soma_dados',soma,'aptidao',a,'dano',greatest(0,soma+a),'formula',n||'d'||f||case when a<0 then ' − '||abs(a) else ' + '||a end);
end $$;
create or replace function public.paralisar_kitsune_v117(c jsonb,meta jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
 if meta->>'chave'<>'tempestade-flamejante' then return '{}'::jsonb;end if;
 insert into public.paralisia_kitsune_v117(contexto_tipo,contexto_id,ator_tipo,ator_id,bloquear_reacao,origem)
 values(c->>'tipo',(c->>'id')::uuid,meta->>'alvo_tipo',(meta->>'alvo_id')::uuid,(meta->>'reacao')::boolean,(meta->>'tentativa')::uuid)
 on conflict(contexto_tipo,contexto_id,ator_tipo,ator_id) do update set bloquear_reacao=paralisia_kitsune_v117.bloquear_reacao or excluded.bloquear_reacao,origem=excluded.origem;
 return jsonb_build_object('paralisia_acao',true,'paralisia_reacao',(meta->>'reacao')::boolean,'paralisia_duracao','Até passar a próxima ação do alvo');
end $$;

-- Inserções pontuais no motor: dano mágico no lugar de dado físico + Força.
create or replace function pg_temp.substituir_kitsune_v117(src text,expressao text,substituicao text,etapa text)
returns text language plpgsql as $$declare n integer;begin
 select count(*) into n from regexp_matches(src,expressao,'gi');
 if n<>1 then raise exception 'V117: formato incompatível em % (% correspondências). Nenhuma proteção foi removida.',etapa,n;end if;
 return regexp_replace(src,expressao,substituicao,'i');end $$;
do $patch$declare src text;novo text;begin
 src:=pg_get_functiondef('public.resolver_golpe_grupo_base_v106(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb)'::regprocedure);
 if position('KITSUNE_MAGIA_GRUPO_V117' in src)=0 then
  novo:=pg_temp.substituir_kitsune_v117(src,'\mdeclare\M','declare k117 jsonb; /* KITSUNE_MAGIA_GRUPO_V117 */','variável de dano do grupo');
  novo:=pg_temp.substituir_kitsune_v117(novo,$rx$case when rp.raca='Vampiro' then coalesce$rx$,$repl$case when rp.raca in('Vampiro','Kitsune') then coalesce$repl$,'Força total física da Kitsune');
  novo:=pg_temp.substituir_kitsune_v117(novo,$rx$if p.tipo='personagem' and exists\(select 1 from public.kitsune_estado_v110$rx$,
   $repl$if g.ultimo_evento ? 'kitsune_v117' and acertou then k117:=public.dano_kitsune_v117(g.ultimo_evento->'kitsune_v117');dado:=(k117->>'soma_dados')::integer;forca:=0;dano:=(k117->>'dano')::integer;end if;
 if p.tipo='personagem' and exists(select 1 from public.kitsune_estado_v110$repl$,'dano mágico do grupo');
  novo:=pg_temp.substituir_kitsune_v117(novo,$rx$'dano',dano,'dano_dado',dado$rx$,
   $repl$'kitsune_v117',g.ultimo_evento->'kitsune_v117','dano_dados',k117->'dados','dano_formula',k117->>'formula','acerto_garantido',coalesce((g.ultimo_evento->>'acerto_garantido')::boolean,false),'dano',dano,'dano_dado',dado$repl$,'evento mágico do grupo');execute novo;
 end if;
 src:=pg_get_functiondef('public.acao_confronto_base_v106(uuid,text,uuid,text)'::regprocedure);
 if position('KITSUNE_MAGIA_DUELO_V117' in src)=0 then
  novo:=pg_temp.substituir_kitsune_v117(src,'\mdeclare\M','declare k117 jsonb; /* KITSUNE_MAGIA_DUELO_V117 */','variável de dano do duelo');
  novo:=pg_temp.substituir_kitsune_v117(novo,$rx$x.raca in\('Ghoul','Vampiro'\)$rx$,$repl$x.raca in('Ghoul','Vampiro','Kitsune')$repl$,'habilitar motor racial no duelo');
  novo:=pg_temp.substituir_kitsune_v117(novo,$rx$agi_defensor:=agi_ator;$rx$,
   $repl$if exists(select 1 from public.personagens pk where pk.raca='Kitsune' and pk.id=case c.turno_lado when 'a' then c.personagem_a_id else c.personagem_b_id end) then k117:=public.atributos_totais_v117('personagem',case c.turno_lado when 'a' then c.personagem_a_id else c.personagem_b_id end);forca_atacante:=(k117->>'forca')::integer;agi_atacante:=(k117->>'agilidade')::integer;end if;
 agi_defensor:=agi_ator;$repl$,'atributos físicos do atacante Kitsune no duelo');
  novo:=pg_temp.substituir_kitsune_v117(novo,$rx$if not sem_defesa then$rx$,
   $repl$if p.raca='Kitsune' then bonus:=coalesce((p.bonus_pericias->>pericia)::integer,(public.origem_vampiro_v106(p)->'pericias'->>pericia)::integer,0)+coalesce((public.bonus_kitsune_v117(p)->>pericia)::integer,0);agi_ator:=p.agilidade+coalesce((public.origem_vampiro_v106(p)->'atributos'->>'agilidade')::integer,0)+coalesce((public.bonus_kitsune_v117(p)->>'agilidade')::integer,0);end if;
 if c.fase_turno='defesa' and (exists(select 1 from public.paralisia_kitsune_v117 s where s.contexto_tipo='duelo' and s.contexto_id=c.id and s.ator_tipo=case when p.id is not null then 'personagem' else 'npc' end and s.ator_id=coalesce(p.id,n.id) and s.bloquear_reacao) or exists(select 1 from public.kitsune_estado_v110 where personagem_id=p.id and forma in('raposa','espirito','jardim'))) then sem_defesa:=true;end if;
 if not sem_defesa then$repl$,'sem reação no duelo');
  novo:=pg_temp.substituir_kitsune_v117(novo,$rx$if ator_tipo='personagem' then\s+defesa_antes:=$rx$,
   $repl$if c.ultimo_evento ? 'kitsune_v117' then k117:=public.dano_kitsune_v117(c.ultimo_evento->'kitsune_v117');dano_dado:=(k117->>'soma_dados')::integer;forca_atacante:=0;faces_dano:=case when c.ultimo_evento->'kitsune_v117'->>'chave'='tempestade-flamejante' then 8 else 4 end;dano:=(k117->>'dano')::integer;end if;
 if ator_tipo='personagem' and exists(select 1 from public.kitsune_estado_v110 where personagem_id=ator_id and forma='raposa') then dano:=dano*2;end if;
 if ator_tipo='personagem' and exists(select 1 from public.kitsune_estado_v110 where personagem_id=ator_id and (forma='jardim' or (forma='espirito' and not c.ataque_magico_v107))) then dano:=0;acertou:=false;end if;
 if ator_tipo='personagem' then
 defesa_antes:=$repl$,'dano mágico/forma do duelo');
  novo:=pg_temp.substituir_kitsune_v117(novo,$rx$'dano_faces',faces_dano,'dano_dado',dano_dado$rx$,
   $repl$'kitsune_v117',c.ultimo_evento->'kitsune_v117','dano_dados',k117->'dados','dano_formula',k117->>'formula','dano_faces',faces_dano,'dano_dado',dano_dado$repl$,'evento mágico do duelo');execute novo;
 end if;
 -- Atributos e perícias da Kitsune iguais aos exibidos, sem alterar os pontos-base.
 src:=pg_get_functiondef('public.rolar_confronto_grupo_base_v106(uuid,uuid,text,uuid)'::regprocedure);
 if position('KITSUNE_ATRIBUTOS_V117' in src)=0 then
  novo:=pg_temp.substituir_kitsune_v117(src,$rx$if x.raca='Vampiro' then attr:=$rx$,$repl$if x.raca in('Vampiro','Kitsune') then attr:=$repl$,'origem da Kitsune');
  novo:=pg_temp.substituir_kitsune_v117(novo,$rx$if x.raca in\('Ghoul','Vampiro'\) then$rx$,$repl$if x.raca in('Ghoul','Vampiro','Kitsune') then -- KITSUNE_ATRIBUTOS_V117$repl$,'bônus raciais da Kitsune');
  novo:=pg_temp.substituir_kitsune_v117(novo,$rx$if x.raca='Vampiro' then bonus:=$rx$,$repl$if x.raca in('Vampiro','Kitsune') then bonus:=$repl$,'perícias da Kitsune');execute novo;
 end if;
end $patch$;

create or replace function public.resolver_golpe_grupo_v101(g public.confrontos_grupo_v71,p public.confronto_participantes_v71,pericia text,defesa_total integer,defesa_dados integer[],automatico boolean default false,teste jsonb default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare r jsonb;
begin
 r:=public.resolver_grupo_anterior_v117(g,p,pericia,defesa_total,defesa_dados,automatico,teste);
 if g.ultimo_evento ? 'kitsune_v117' and (r->>'acertou')::boolean then
  r:=r||public.paralisar_kitsune_v117(jsonb_build_object('tipo','grupo','id',g.id),g.ultimo_evento->'kitsune_v117');
  update public.confrontos_grupo_v71 set ultimo_evento=r where id=g.id;
  update public.historico_confronto_grupo_v71 set detalhes=r where id=(r->>'evento_id')::uuid;
 end if;return r;
end $$;
create or replace function public.rolar_confronto_grupo_v71(confronto_alvo uuid,participante_alvo uuid,pericia text,alvo_participante uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare a public.confronto_participantes_v71;g public.confrontos_grupo_v71;
begin
 select * into g from public.confrontos_grupo_v71 where id=confronto_alvo and ativo for update;
 select * into a from public.confronto_participantes_v71 where id=participante_alvo and confronto_id=confronto_alvo;
 if a.id is null or not public.pode_controlar_participante_v71(a) then raise exception 'Sem autorização.';end if;
 if g.fase='defesa' and g.alvo_id=a.id and (exists(select 1 from public.paralisia_kitsune_v117 s where s.contexto_tipo='grupo' and s.contexto_id=g.id and s.ator_tipo=a.tipo and s.ator_id=a.referencia_id and s.bloquear_reacao) or (a.tipo='personagem' and exists(select 1 from public.kitsune_estado_v110 where personagem_id=a.referencia_id and forma in('raposa','espirito','jardim')))) then
  if g.pausado then raise exception 'Confronto pausado.';end if;
  return public.resolver_golpe_grupo_v101(g,a,'Sem defesa',0,'{}',false,null);
 end if;
 perform public.exigir_acao_v117(a.tipo,a.referencia_id);
 return public.rolar_grupo_anterior_v117(confronto_alvo,participante_alvo,pericia,alvo_participante);
end $$;
create or replace function public.acao_confronto(confronto_alvo uuid,ator_tipo text,ator_id uuid,pericia text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c public.confrontos;r jsonb;
begin
 select * into c from public.confrontos where id=confronto_alvo and ativo for update;
 if c.fase_turno<>'defesa' then perform public.exigir_acao_v117(ator_tipo,ator_id);end if;
 r:=public.acao_duelo_anterior_v117(confronto_alvo,ator_tipo,ator_id,pericia);
 if c.fase_turno='defesa' and c.ultimo_evento ? 'kitsune_v117' and (r->>'acertou')::boolean then
  r:=r||public.paralisar_kitsune_v117(jsonb_build_object('tipo','duelo','id',c.id),c.ultimo_evento->'kitsune_v117');
  update public.confrontos set ultimo_evento=r where id=c.id and ativo;
 end if;return r;
end $$;

create or replace function public.resolver_magia_garantida_duelo_v117(c public.confrontos,meta jsonb,ev jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare a jsonb;d jsonb;dano integer;defesa_antes_v117 integer;vida_perdida_v117 integer;forma text;r jsonb;ctx jsonb;
begin
 a:=public.ator_kitsune_v113(meta->>'alvo_tipo',(meta->>'alvo_id')::uuid);d:=public.dano_kitsune_v117(meta);dano:=(d->>'dano')::integer;
 if meta->>'alvo_tipo'='personagem' then select s.forma into forma from public.kitsune_estado_v110 s where s.personagem_id=(meta->>'alvo_id')::uuid;end if;
 if forma='raposa' then dano:=dano*2;elsif forma='jardim' then dano:=0;end if;
 defesa_antes_v117:=greatest(0,(a->>'defesa')::integer);vida_perdida_v117:=greatest(0,dano-defesa_antes_v117);
 r:=ev||jsonb_build_object('tipo','resolucao','atacante_nome',meta->>'nome','ataque_pericia',meta->>'nome_habilidade','defensor_nome',a->>'nome',
  'acerto_garantido',true,'acertou',forma is distinct from 'jardim','dano',dano,'dano_dados',d->'dados','dano_formula',d->>'formula','dano_defesa',least(defesa_antes_v117,dano),'dano_vida',least((a->>'vida_atual')::integer,vida_perdida_v117));
 if meta->>'alvo_tipo'='personagem' then update public.personagens set defesa=greatest(0,defesa-dano),vida_atual=greatest(0,vida_atual-vida_perdida_v117) where id=(meta->>'alvo_id')::uuid;
 else update public.npcs_monstros set defesa=greatest(0,defesa-dano),vida_atual=greatest(0,vida_atual-vida_perdida_v117) where id=(meta->>'alvo_id')::uuid;end if;
 if (r->>'acertou')::boolean then r:=r||public.paralisar_kitsune_v117(jsonb_build_object('tipo','duelo','id',c.id),meta);end if;
 if (select ativo from public.confrontos where id=c.id) then ctx:=jsonb_build_object('tipo','duelo','id',c.id);perform public.avancar_turno_v117(ctx,r);end if;
 return r;
end $$;

create or replace function public.atacar_kitsune_v117(habilidade_alvo uuid,alvo_tipo text,alvo_id uuid,tentativa uuid,marca_turno text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare h public.habilidades_personagem;p public.personagens;ctx jsonb;tctx jsonb;s jsonb;r jsonb;args jsonb;op public.kitsune_combate_tentativas_v117;meta jsonb;ev jsonb;rolagem jsonb;
 g public.confrontos_grupo_v71;c public.confrontos;alvo public.confronto_participantes_v71;apt integer;apta integer;garantido boolean;
begin
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 perform public.autorizar_ator_turno_v117('personagem',h.personagem_id);
 ctx:=public.contexto_turno_v117('personagem',h.personagem_id);perform public.travar_contexto_kitsune_v113(ctx);
 select * into p from public.personagens where id=h.personagem_id for update;
 if tentativa is null or p.rpg::text<>'abismo' or p.raca is distinct from 'Kitsune' or h.origem_habilidade is distinct from 'racial' or h.raca_origem is distinct from 'Kitsune' or h.chave_racial not in('raposas-flamejantes','tempestade-flamejante') then raise exception 'Ataque Kitsune inválido.';end if;
 args:=jsonb_build_object('habilidade',h.id,'alvo_tipo',alvo_tipo,'alvo_id',alvo_id,'marca',marca_turno);
 select * into op from public.kitsune_combate_tentativas_v117 x where x.personagem_id=p.id and x.tentativa=atacar_kitsune_v117.tentativa;
 if found then if op.parametros is distinct from args then raise exception 'Tentativa já usada com outro alvo.';end if;return op.resultado||public.obter_kitsune_v110(p.id);end if;
 s:=public.obter_turno_v117('personagem',p.id);ctx:=s->'confronto';
 if ctx->>'modo' is distinct from 'facilitado' or not (s->>'pode_agir')::boolean then raise exception 'Ataque exige seu turno corporal em confronto facilitado. %',s->>'motivo';end if;
 if marca_turno is null or ctx->>'marca' is distinct from marca_turno then raise exception 'O turno mudou. Escolha novamente o ataque.';end if;
 tctx:=public.contexto_turno_v117(alvo_tipo,alvo_id);
 if tctx->>'id' is distinct from ctx->>'id' or tctx->>'equipe'=ctx->>'equipe' or not exists(select 1 from jsonb_array_elements(public.alvos_kitsune_v117(p.id)) x where x->>'tipo'=alvo_tipo and x->>'id'=alvo_id::text and (x->>'vivo')::boolean and not (x->>'aliado')::boolean) then raise exception 'Escolha um inimigo vivo deste confronto.';end if;
 apt:=(public.atributos_totais_v117('personagem',p.id)->>'apt_magica')::integer;apta:=public.poder_combate_v117(alvo_tipo,alvo_id);garantido:=public.poder_combate_v117('personagem',p.id)>=apta;
 -- Custos/recargas/etapa são validados e cobrados na mesma transação que o ataque.
 perform public.usar_kitsune_base_v113(h.id,null,0,false,tentativa);
 meta:=jsonb_build_object('chave',h.chave_racial,'nome',p.nome,'nome_habilidade',h.nome,'aptidao',apt,'poder_atacante',public.poder_combate_v117('personagem',p.id),'poder_alvo',apta,'reacao',garantido,'alvo_tipo',alvo_tipo,'alvo_id',alvo_id,'tentativa',tentativa);
 if not garantido then rolagem:=public.teste_manifestacao_v113('personagem',p.id,'Aptidão Mágica');end if;
 ev:=jsonb_build_object('tipo','ataque','evento_id',tentativa,'ator_nome',p.nome,'atacante_nome',p.nome,'pericia',h.nome,
  'dados',coalesce(rolagem->'dados','[]'::jsonb),'total',rolagem->'total','bonus',0,'kitsune_v117',meta,'acerto_garantido',garantido,
  'mensagem',case when garantido then 'Acerto garantido: o alvo tem poder igual ou menor.' else 'Ataque de Aptidão Mágica: o alvo escolhe Esquiva ou Bloqueio.' end);
 if ctx->>'tipo'='grupo' then
  select * into g from public.confrontos_grupo_v71 where id=(ctx->>'id')::uuid;
  select * into alvo from public.confronto_participantes_v71 where confronto_id=g.id and tipo=alvo_tipo and referencia_id=alvo_id;
  update public.confrontos_grupo_v71 set fase='defesa',atacante_id=(ctx->>'participante')::uuid,alvo_id=alvo.id,ataque_pericia=h.nome,ataque_total=coalesce((rolagem->>'total')::integer,0),ataque_magico_v107=true,ultimo_evento=ev,versao=versao+1 where id=g.id;
  select * into g from public.confrontos_grupo_v71 where id=g.id;
  insert into public.historico_confronto_grupo_v71(id,confronto_id,participante_id,tipo,titulo,detalhes) values(tentativa,g.id,(ctx->>'participante')::uuid,'ataque',h.nome,ev);
  if garantido then ev:=public.resolver_golpe_grupo_v101(g,alvo,'Sem defesa',null,'{}',false,null);end if;
 else
  select * into c from public.confrontos where id=(ctx->>'id')::uuid;
  if garantido then ev:=public.resolver_magia_garantida_duelo_v117(c,meta,ev);
  else update public.confrontos set fase_turno='defesa',ataque_pericia=h.nome,ataque_resultado=(rolagem->>'total')::integer,ataque_magico_v107=true,ultimo_evento=ev,versao=versao+1 where id=c.id;end if;
 end if;
 r:=public.obter_kitsune_v110(p.id)||jsonb_build_object('combate_evento',ev,'mensagem',case when garantido then 'Ataque resolvido automaticamente.' else 'Aguardando Esquiva ou Bloqueio do alvo.' end);
 insert into public.kitsune_combate_tentativas_v117 values(p.id,tentativa,args,r);return r;
end $$;

-- Suportes resolvidos passam a vez. Ilusões permanecem livres: encerramento
-- manual com Pular turno, sem inventar penalidades, alvos ou durações.
create or replace function public.usar_kitsune_v110(habilidade_alvo uuid,alvo uuid default null,quantidade integer default 0,encerrar boolean default false,tentativa uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare h public.habilidades_personagem;ctx jsonb;tctx jsonb;r jsonb;ev jsonb;token uuid:=coalesce(tentativa,gen_random_uuid());
begin
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 perform public.autorizar_ator_turno_v117('personagem',h.personagem_id);
 ctx:=public.contexto_turno_v117('personagem',h.personagem_id);perform public.travar_contexto_kitsune_v113(ctx);
 if exists(select 1 from public.kitsune_tentativas_v110 x where x.personagem_id=h.personagem_id and x.tentativa=token) then return public.usar_kitsune_anterior_v117(h.id,alvo,quantidade,encerrar,token);end if;
 perform public.exigir_acao_v117('personagem',h.personagem_id);
 if ctx is not null and ctx->>'modo'='facilitado' and not coalesce((ctx->>'vez')::boolean,false) then raise exception 'Aguarde seu turno para usar a habilidade.';end if;
 if h.chave_racial in('raposas-flamejantes','tempestade-flamejante') and ctx->>'modo'='facilitado' then raise exception 'Use a seleção de alvo do ataque Kitsune V117.';end if;
 if alvo is not null and ctx is not null and h.chave_racial in('protecao-raposa','blindagem-nove-caudas','hiraishin-iryo') then
  tctx:=public.contexto_turno_v117('personagem',alvo);
  if tctx->>'id' is distinct from ctx->>'id' or tctx->>'equipe' is distinct from ctx->>'equipe' then raise exception 'Escolha um aliado deste confronto.';end if;
 end if;
 r:=public.usar_kitsune_anterior_v117(h.id,alvo,quantidade,encerrar,token);
 if ctx is not null and ctx->>'modo'='facilitado' and not encerrar and h.chave_racial not in('raposa-espiritual','raposa-traicoeira','mundo-mentira') then
  ev:=jsonb_build_object('tipo','kitsune','evento_id',token,'ator_nome',(r->'personagem'->>'nome'),'mensagem',h.nome||' usada. Ação encerrada; efeitos narrativos conduzidos pelo Mestre.');
  perform public.avancar_turno_v117(ctx,ev);r:=r||public.obter_kitsune_v110(h.personagem_id)||jsonb_build_object('combate_evento',ev,'mensagem',ev->>'mensagem');
  update public.kitsune_tentativas_v110 set resultado=r where personagem_id=h.personagem_id and kitsune_tentativas_v110.tentativa=token;
 end if;return r;
end $$;

-- Bloqueio de ações/reações paralisa também poderes que usam RPC própria.
do $gates$declare f record;src text;novo text;expr text;begin
 for f in select p.oid,p.proname,p.proargnames from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prokind='f' and p.proname in(
 'definir_habilidade_ativa','definir_uchiha_habilidade_v98','copiar_habilidade_carmesim','alternar_kagune','usar_salto_kagune_v104','ativar_vontade_humana_v92','usar_vampiro_v106','cristalizar_sangue_v107','morder_vampiro_v107','atacar_kagune_v114','iniciar_manifestacao_v113','decidir_raposa_v113') loop
  src:=pg_get_functiondef(f.oid);if position('PARALISIA_RPC_V117' in src)>0 then continue;end if;
  if 'habilidade_alvo'=any(f.proargnames) then expr:='(select personagem_id from public.habilidades_personagem where id=habilidade_alvo)';
  elsif 'personagem_alvo'=any(f.proargnames) then expr:='personagem_alvo';else raise exception 'RPC incompatível com paralisia: %',f.proname;end if;
  novo:=pg_temp.substituir_kitsune_v117(src,'\mbegin\M','begin -- PARALISIA_RPC_V117'||chr(10)||' perform public.exigir_acao_v117(''personagem'','||expr||');','bloqueio de '||f.proname);execute novo;
 end loop;
end $gates$;

revoke all on function public.bonus_kitsune_v117(public.personagens),public.aptidao_combate_v117(text,uuid),public.bonus_ghoul_anterior_v117(public.personagens),public.alvos_kitsune_v117(uuid),public.dano_kitsune_v117(jsonb),public.paralisar_kitsune_v117(jsonb,jsonb),public.resolver_magia_garantida_duelo_v117(public.confrontos,jsonb,jsonb),public.usar_kitsune_anterior_v117(uuid,uuid,integer,boolean,uuid),public.rolar_grupo_anterior_v117(uuid,uuid,text,uuid),public.acao_duelo_anterior_v117(uuid,text,uuid,text),public.resolver_grupo_anterior_v117(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb) from public,anon,authenticated;
revoke all on function public.bonus_ghoul_v96(public.personagens),public.resolver_golpe_grupo_v101(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb) from public,anon,authenticated;
revoke all on function public.atributos_totais_v117(text,uuid),public.poder_combate_v117(text,uuid) from public,anon,authenticated;
update public.kitsune_catalogo_v110 set definicao=definicao||jsonb_build_object('descricao','Sacrifica uma cauda e causa 2d4 + Aptidão Mágica. Poder é a soma dos cinco atributos totais. Contra poder igual ou menor, acerta sem teste de ataque ou defesa. Contra poder maior, rola Aptidão Mágica e o alvo escolhe Esquiva ou Bloqueio. No confronto facilitado, dano, custo e passagem de turno são automáticos.') where chave='raposas-flamejantes';
update public.kitsune_catalogo_v110 set definicao=definicao||jsonb_build_object('descricao','Sacrifica duas caudas, causa 4d8 + Aptidão Mágica e recarrega em quatro rodadas. Poder é a soma dos cinco atributos totais. Contra poder igual ou menor, acerta automaticamente e paralisa a próxima ação e as reações até passar essa ação. Contra poder maior, rola Aptidão Mágica contra Esquiva ou Bloqueio; se acertar, paralisa somente a próxima ação. Use Pular turno para encerrar a ação paralisada.') where chave='tempestade-flamejante';
update public.habilidades_personagem h set descricao=c.definicao->>'descricao' from public.kitsune_catalogo_v110 c where h.raca_origem='Kitsune' and h.origem_habilidade='racial' and h.chave_racial=c.chave and c.chave in('raposas-flamejantes','tempestade-flamejante') and h.descricao is distinct from c.definicao->>'descricao';
revoke all on function public.obter_combate_kitsune_v117(uuid),public.atacar_kitsune_v117(uuid,text,uuid,uuid,text),public.usar_kitsune_v110(uuid,uuid,integer,boolean,uuid),public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid),public.acao_confronto(uuid,text,uuid,text) from public,anon;
grant execute on function public.obter_combate_kitsune_v117(uuid),public.atacar_kitsune_v117(uuid,text,uuid,uuid,text),public.usar_kitsune_v110(uuid,uuid,integer,boolean,uuid),public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid),public.acao_confronto(uuid,text,uuid,text) to authenticated;
notify pgrst,'reload schema';
commit;

-- FIM KITSUNE-COMBATE-V117.sql
