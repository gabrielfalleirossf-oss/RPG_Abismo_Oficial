-- Elfo V121. Fonte do instalador: o exportador insere o catálogo compartilhado.
-- Requer V119. Não apaga fichas, inventários ou habilidades comuns.
begin;
do $$begin
 if to_regprocedure('public.fluxo_fada_v119(uuid)') is null or to_regprocedure('public.pular_turno_v117(text,uuid,text,uuid)') is null then raise exception 'Instale o combate facilitado V119 antes do Elfo V121.';end if;
end $$;
create table if not exists public.elfo_catalogo_v121(chave text primary key,definicao jsonb not null);
create table if not exists public.elfo_estado_v121(
 personagem_id uuid primary key references public.personagens(id) on delete cascade,
 instrumento_id uuid references public.itens_personagem(id) on delete set null,
 controle boolean not null default true,voz boolean not null default false,calma boolean not null default false,transe boolean not null default false,
 mental_descricao text,mental_cd integer check(mental_cd between 0 and 100000),
 contexto uuid,recargas jsonb not null default '{}',ultimas_sessoes jsonb not null default '{}',
 cobranca_turno text not null default 'elfo' check(cobranca_turno in('elfo','afetado')),
 recarga_compartilhada boolean not null default true);
create table if not exists public.elfo_operacoes_v121(
 ator_tipo text not null,ator_id uuid not null,tentativa uuid not null,parametros jsonb not null,resultado jsonb not null,
 primary key(ator_tipo,ator_id,tentativa));
create table if not exists public.elfo_efeitos_v121(
 id uuid primary key default gen_random_uuid(),fonte uuid not null references public.personagens(id) on delete cascade,
 chave text not null,tipo text not null,contexto_tipo text not null,contexto_id uuid not null,
 alvo_tipo text,alvo_id uuid,destino_tipo text,destino_id uuid,
 rodada_inicio integer not null,rodada_fim integer,ultima_marca text,dados jsonb not null default '{}');
create index if not exists elfo_efeitos_contexto_v121 on public.elfo_efeitos_v121(contexto_tipo,contexto_id,tipo);
create table if not exists public.elfo_ataques_v121(
 contexto_tipo text not null,contexto_id uuid not null,fonte uuid not null references public.personagens(id) on delete cascade,
 alvo_tipo text not null,alvo_id uuid not null,chave text not null,marca text not null,tentativa uuid not null,
 flecha integer not null default 0,rolagens jsonb not null,faces integer not null,aptidao integer not null,
 primary key(contexto_tipo,contexto_id));
create table if not exists public.elfo_livres_v121(
 contexto_tipo text not null,contexto_id uuid not null,ator_tipo text not null,ator_id uuid not null,marca text not null,
 magias integer not null default 0,habilidades integer not null default 0,
 primary key(contexto_tipo,contexto_id,ator_tipo,ator_id,marca));
create table if not exists public.elfo_continuacoes_v121(
 contexto_tipo text not null,contexto_id uuid not null,ator_tipo text not null,ator_id uuid not null,
 categoria text not null,tentativa uuid not null,marca text not null,processando_tx text,
 primary key(contexto_tipo,contexto_id));
do $$declare t text;begin
 foreach t in array array['elfo_catalogo_v121','elfo_estado_v121','elfo_operacoes_v121','elfo_efeitos_v121','elfo_ataques_v121','elfo_livres_v121','elfo_continuacoes_v121'] loop
  execute 'alter table public.'||t||' enable row level security';execute 'revoke all on public.'||t||' from public,anon,authenticated';
 end loop;
end $$;
--CATALOGO_ELFO_V121

-- Preserva as versões anteriores com nome privado, inclusive referências qualificadas a parâmetros.
do $$declare x record;src text;begin
 for x in select * from(values
 ('sincronizar_habilidades_raciais','sincronizar_racial_base_v121','uuid'),
 ('obter_turno_v117','obter_turno_base_v121','text,uuid'),
 ('exigir_acao_v117','exigir_acao_base_v121','text,uuid'),
 ('rolar_confronto_grupo_v71','rolar_grupo_base_v121','uuid,uuid,text,uuid'),
 ('acao_confronto','acao_duelo_base_v121','uuid,text,uuid,text'),
 ('ajustar_dano_fada_v118','ajustar_dano_base_v121','text,uuid,integer,boolean,uuid'),
 ('bonus_ghoul_v96','bonus_racial_base_v121','public.personagens'),
 ('perdas_ghoul_v103','perdas_ghoul_base_v121','public.personagens'),
 ('definir_habilidade_ativa','definir_habilidade_base_v121','uuid,boolean')) t(origem,destino,args) loop
  if to_regprocedure('public.'||x.destino||'('||x.args||')') is null then
   execute 'alter function public.'||x.origem||'('||x.args||') rename to '||x.destino;
   src:=pg_get_functiondef(to_regprocedure('public.'||x.destino||'('||x.args||')'));
   execute replace(src,x.origem||'.',x.destino||'.');
  end if;
 end loop;
end $$;

create or replace function public.autorizar_elfo_v121(pid uuid)
returns public.personagens language plpgsql stable security definer set search_path=public as $$
declare p public.personagens;begin
 perform public.autorizar_ator_turno_v117('personagem',pid);select * into p from public.personagens where id=pid;
 if p.rpg::text is distinct from 'abismo' or p.raca is distinct from 'Elfo' or p.etapa_raca not between 0 and 3 then raise exception 'Exclusivo das fichas de Elfo do Abismo.';end if;return p;
end $$;
create or replace function public.instrumento_elfo_v121(pid uuid)
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.elfo_estado_v121 s join public.itens_personagem i on i.id=s.instrumento_id
 join public.personagens p on p.id=s.personagem_id where p.id=pid and i.personagem_id=p.id and p.rpg::text='abismo' and p.raca='Elfo')
$$;
create or replace function public.elfo_presente_v121(pid uuid)
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.personagens p join public.elfo_estado_v121 s on s.personagem_id=p.id where p.id=pid
 and p.rpg::text='abismo' and p.raca='Elfo' and p.vida_atual>0 and p.sanidade_atual>0 and s.controle)
$$;
create or replace function public.bonus_elfo_v121(p public.personagens)
returns jsonb language sql immutable set search_path=public as $$
 select case when p.rpg::text='abismo' and p.raca='Elfo' then jsonb_build_object(
 'presenca',case when p.etapa_raca>=1 then 6 else 1 end,'apt_magica',case when p.etapa_raca>=2 then 7 when p.etapa_raca>=1 then 3 else 0 end,
 'agilidade',case when p.etapa_raca>=2 then 2 else 0 end,'Percepção',case when p.etapa_raca>=2 then 5 else 2 end,
 'Vontade',case when p.etapa_raca>=2 then 9 when p.etapa_raca>=1 then 5 else 2 end,'Pontaria',case when p.etapa_raca>=2 then 8 else 5 end,
 'Bloqueio',case when p.etapa_raca>=2 then 6 when p.etapa_raca>=1 then 3 else 0 end) else '{}'::jsonb end
$$;
create or replace function public.bonus_ghoul_v96(p public.personagens)
returns jsonb language sql stable security definer set search_path=public as $$
 select case when p.rpg::text='abismo' and p.raca='Elfo' then public.bonus_elfo_v121(p) else public.bonus_racial_base_v121(p) end
$$;
create or replace function public.sincronizar_habilidades_raciais(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
declare p public.personagens;d jsonb;chaves text[]:='{}';begin
 select * into p from public.personagens where id=personagem_alvo;
 if p.id is null then raise exception 'Personagem não encontrado.';end if;
 if auth.uid() is not null and p.usuario_id is distinct from auth.uid() and public.usuario_e_mestre(p.rpg) is not true then raise exception 'Sem autorização.';end if;
 if p.rpg::text<>'abismo' or p.raca is distinct from 'Elfo' then
  delete from public.elfo_estado_v121 where personagem_id=p.id;delete from public.elfo_efeitos_v121 where fonte=p.id;delete from public.elfo_ataques_v121 where fonte=p.id;
  delete from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='racial' and raca_origem='Elfo';
  perform public.sincronizar_racial_base_v121(personagem_alvo);return;
 end if;
 insert into public.elfo_estado_v121(personagem_id) values(p.id) on conflict do nothing;
 for d in select definicao from public.elfo_catalogo_v121 where coalesce(p.etapa_raca,0)>=(definicao->>'min')::integer
 and (not definicao ? 'max' or p.etapa_raca<=(definicao->>'max')::integer) loop
  chaves:=array_append(chaves,d->>'chave');
  insert into public.habilidades_personagem(personagem_id,nome,descricao,categoria_magica,tipo_uso,custo_magico,duracao,recarga,dano,criado_por,origem_habilidade,raca_origem,etapa_minima,chave_racial,protegida,passiva,ativa)
  values(p.id,d->>'nome',d->>'descricao','tecnica',d->>'uso',(d->>'pm')::integer,d->>'duracao',d->>'recarga',d->>'dano',p.usuario_id,'racial','Elfo',(d->>'min')::integer,d->>'chave',true,d->>'uso'='passiva',d->>'uso'='passiva')
  on conflict(personagem_id,chave_racial) do update set nome=excluded.nome,descricao=excluded.descricao,categoria_magica=excluded.categoria_magica,tipo_uso=excluded.tipo_uso,
  custo_magico=excluded.custo_magico,duracao=excluded.duracao,recarga=excluded.recarga,dano=excluded.dano,origem_habilidade='racial',raca_origem='Elfo',etapa_minima=excluded.etapa_minima,protegida=true,passiva=excluded.passiva;
 end loop;
 delete from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='racial' and (raca_origem is distinct from 'Elfo' or not chave_racial=any(chaves));
 -- Efeitos de formas que deixaram de existir não continuam após uma regressão de estágio.
 delete from public.elfo_efeitos_v121 where fonte=p.id and not chave=any(chaves);
end $$;

create or replace function public.rodada_elfo_v121(c jsonb)
returns integer language sql stable security definer set search_path=public as $$
 select case when c->>'tipo'='grupo' then (select rodada_racial_v101 from public.confrontos_grupo_v71 where id=(c->>'id')::uuid)
 else (select rodada_racial_v92 from public.confrontos where id=(c->>'id')::uuid) end
$$;
create or replace function public.efeito_elfo_valido_v121(e public.elfo_efeitos_v121)
returns boolean language plpgsql stable security definer set search_path=public as $$
declare c jsonb;begin
 if not public.elfo_presente_v121(e.fonte) then return false;end if;
 c:=public.contexto_turno_v117('personagem',e.fonte);
 if c is null or c->>'rpg'<>'abismo' or c->>'id' is distinct from e.contexto_id::text or c->>'tipo' is distinct from e.contexto_tipo then return false;end if;
 if e.rodada_fim is not null and public.rodada_elfo_v121(c)>=e.rodada_fim then return false;end if;
 if e.chave in('voz-harmonia','calmaria','melodia-concordia','interferencia-harmonica','sinfonia-mundo') and not public.instrumento_elfo_v121(e.fonte) then return false;end if;
 return true;
end $$;
create or replace function public.alvos_elfo_v121(tipo_ator text,ator uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare c jsonb;r jsonb;begin
 c:=public.contexto_turno_v117(tipo_ator,ator);
 if c->>'tipo'='grupo' then
  select coalesce(jsonb_agg(jsonb_build_object('tipo',a.tipo,'id',a.referencia_id,'participante',a.id,'nome',coalesce(p.nome,n.nome),
   'aliado',a.equipe=c->>'equipe','vivo',coalesce(p.vida_atual,n.vida_atual)>0,'poder',public.poder_combate_v117(a.tipo,a.referencia_id),
   'energia',coalesce(p.energia_atual,n.energia_atual),'energia_max',coalesce(p.energia_max,n.energia_max)) order by a.ordem),'[]') into r
  from public.confronto_participantes_v71 a left join public.personagens p on a.tipo='personagem' and p.id=a.referencia_id
  left join public.npcs_monstros n on a.tipo='npc' and n.id=a.referencia_id where a.confronto_id=(c->>'id')::uuid and not a.eliminado;
 elsif c->>'tipo'='duelo' then
  select coalesce(jsonb_agg(jsonb_build_object('tipo',t.tipo,'id',t.id,'nome',a->>'nome','aliado',t.tipo=tipo_ator and t.id=ator,
   'vivo',(a->>'vida_atual')::integer>0,'poder',public.poder_combate_v117(t.tipo,t.id),'energia',(a->>'energia_atual')::integer,'energia_max',(a->>'energia_max')::integer)),'[]') into r
  from public.confrontos d cross join lateral(values('personagem',d.personagem_a_id),
  (case when d.oponente_tipo='npc' then 'npc' else 'personagem' end,coalesce(d.npc_b_id,d.personagem_b_id)))t(tipo,id)
  cross join lateral(select public.ator_kitsune_v113(t.tipo,t.id) a)x where d.id=(c->>'id')::uuid;
 end if;return coalesce(r,'[]'::jsonb);
end $$;
create or replace function public.reducao_harmonia_v121(tipo_ator text,ator uuid)
returns integer language plpgsql stable security definer set search_path=public as $$
declare c jsonb;bonus integer;begin
 c:=public.contexto_turno_v117(tipo_ator,ator);if c->>'rpg' is distinct from 'abismo' then return 0;end if;
 select coalesce(max(case when p.etapa_raca>=2 then 2 else 1 end),0) into bonus
 from public.personagens p join public.elfo_estado_v121 s on s.personagem_id=p.id
 cross join lateral(select public.contexto_turno_v117('personagem',p.id) ec)x
 where public.elfo_presente_v121(p.id) and not(tipo_ator='personagem' and p.id=ator)
 and ec->>'tipo'=c->>'tipo' and ec->>'id'=c->>'id' and ec->>'equipe'=c->>'equipe';return bonus;
end $$;
create or replace function public.sobrecusto_elfo_v121(tipo_ator text,ator uuid,magica boolean)
returns integer language plpgsql stable security definer set search_path=public as $$
declare c jsonb;n integer;begin
 c:=public.contexto_turno_v117(tipo_ator,ator);
 select coalesce(max((e.dados->>'adicional')::integer),0) into n from public.elfo_efeitos_v121 e
 where e.tipo='interferencia' and e.contexto_tipo=c->>'tipo' and e.contexto_id=(c->>'id')::uuid
 and e.alvo_tipo=tipo_ator and e.alvo_id=ator and public.efeito_elfo_valido_v121(e)
 and (e.chave='interferencia-harmonica' or magica);return n;
end $$;
create or replace function public.custo_energia_elfo_v121(tipo_ator text,ator uuid,base integer,magica boolean default true)
returns integer language sql stable security definer set search_path=public as $$
 select greatest(0,coalesce(base,0)-public.reducao_harmonia_v121(tipo_ator,ator)+public.sobrecusto_elfo_v121(tipo_ator,ator,magica))
$$;
create or replace function public.custo_sanidade_elfo_v121(pid uuid,base integer)
returns integer language sql stable security definer set search_path=public as $$select greatest(0,base-public.reducao_harmonia_v121('personagem',pid))$$;
create or replace function public.perdas_ghoul_v103(p public.personagens)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare r jsonb;k integer;b integer;begin
 r:=public.perdas_ghoul_base_v121(p);
 if p.rpg::text='abismo' and p.raca='Ghoul' and p.etapa_raca<3 and coalesce((p.estado_racial->>'kagune_ativa')::boolean,false) and not public.vontade_humana_ativa_v92(p.id) then
  k:=least(greatest(0,p.sanidade_atual),public.custo_sanidade_elfo_v121(p.id,5));
  b:=case when p.presenciando_sangue_v103 then least(greatest(0,p.sanidade_atual-k),5) else 0 end;
  r:=r||jsonb_build_object('sanidade_atual',greatest(0,p.sanidade_atual-k-b),'perda_kagune',k,'perda_sangue',b,'sanidade_perdida',k+b);
 end if;return r;
end $$;

create or replace function public.teste_elfo_v121(tipo_ator text,ator uuid,atributo text,pericia text default null,mental boolean default false)
returns jsonb language plpgsql security definer set search_path=public as $$
declare a jsonb;p public.personagens;attr jsonb;o jsonb:='{}';b jsonb:='{}';bonus integer:=0;dados integer[]:='{}';extras integer[]:='{}';v integer;best integer:=0;som integer:=0;n integer;rid uuid;
begin
 if atributo not in('agilidade','forca','apt_magica','presenca','resistencia') then raise exception 'Atributo inválido.';end if;
 a:=public.ator_kitsune_v113(tipo_ator,ator);attr:=public.atributos_totais_v117(tipo_ator,ator);
 if tipo_ator='personagem' then select * into p from public.personagens where id=ator;o:=public.origem_vampiro_v106(p);
  if p.raca='Elfo' then b:=public.bonus_elfo_v121(p);else b:=public.bonus_ghoul_v96(p);end if;
 end if;
 if pericia is not null then bonus:=coalesce((a->'bonus_pericias'->>pericia)::integer,(o->'pericias'->>pericia)::integer,0)+coalesce((b->>pericia)::integer,0);end if;
 n:=least(5,greatest(1,coalesce((attr->>atributo)::integer,0)));
 for i in 1..n loop v:=floor(random()*20)::integer+1;dados:=array_append(dados,v);best:=greatest(best,v);end loop;
 if mental and p.rpg::text='abismo' and p.raca='Elfo' then
  for i in 1..2 loop v:=floor(random()*8)::integer+1;extras:=array_append(extras,v);som:=som+v;end loop;
 end if;
 insert into public.rolagens_campanha(personagem_id,npc_id,usuario_id,rpg,campanha,jogador_nome,personagem_nome,faces,resultados,total,origem,critico,modificador)
 values(case when tipo_ator='personagem' then ator end,case when tipo_ator='npc' then ator end,auth.uid(),'abismo',a->>'campanha','Elfo',a->>'nome',20,dados,best+bonus+som,
  'Elfo · '||coalesce(pericia,atributo)||case when mental then ' · resistência mental +2d8' else '' end,20=any(dados),bonus+som) returning id into rid;
 -- O validador legado normaliza o total do histórico; conserva o teste oficial.
 update public.rolagens_campanha set total=best+bonus+som,modificador=bonus+som where id=rid;
 return jsonb_build_object('dados',dados,'maior',best,'bonus',bonus,'dados_mentais',extras,'bonus_mental',som,'total',best+bonus+som,'nome',a->>'nome','pericia',coalesce(pericia,atributo));
end $$;
create or replace function public.registrar_elfo_v121(c jsonb,tipo_ator text,ator uuid,ev jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare id_ev uuid:=coalesce((ev->>'evento_id')::uuid,gen_random_uuid());part uuid;begin
 ev:=ev||jsonb_build_object('evento_id',id_ev,'elfo_v121',true);
 if c->>'tipo'='grupo' then
  select id into part from public.confronto_participantes_v71 where confronto_id=(c->>'id')::uuid and tipo=tipo_ator and referencia_id=ator;
  insert into public.historico_confronto_grupo_v71(id,confronto_id,participante_id,tipo,titulo,detalhes)
  values(id_ev,(c->>'id')::uuid,part,coalesce(ev->>'tipo','elfo'),coalesce(ev->>'mensagem','Ação do Elfo'),ev) on conflict(id) do nothing;
  update public.confrontos_grupo_v71 set ultimo_evento=ev,versao=versao+1 where id=(c->>'id')::uuid;
 elsif c->>'tipo'='duelo' then
  update public.confrontos set ultimo_evento=ev,versao=versao+1 where id=(c->>'id')::uuid;
 end if;return ev;
end $$;

-- Blocos de combate, poderes finais e integração inseridos abaixo.
--ELFO_COMBATE_V121
--ELFO_INTEGRACAO_V121

do $$declare ficha record;f record;begin
 for ficha in select id from public.personagens where rpg::text='abismo' and raca='Elfo' loop perform public.sincronizar_habilidades_raciais(ficha.id);end loop;
 for f in select proc.oid::regprocedure assinatura from pg_proc proc join pg_namespace n on n.oid=proc.pronamespace
  where n.nspname='public' and (proc.proname like '%v121' or proc.proname in('sincronizar_habilidades_raciais','bonus_ghoul_v96','perdas_ghoul_v103','obter_turno_v117','exigir_acao_v117','acao_confronto','rolar_confronto_grupo_v71','ajustar_dano_fada_v118','definir_habilidade_ativa')) loop
  execute 'revoke all on function '||f.assinatura||' from public,anon,authenticated';
 end loop;
end $$;
--GRANTS_ELFO_V121
notify pgrst,'reload schema';
commit;
