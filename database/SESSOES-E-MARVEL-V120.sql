-- Abismo V120: sessões privadas do Mestre e isolamento das regras da Marvel.
-- Instalação atômica e repetível. Não apaga personagens, contas ou inventários.
begin;

create table if not exists public.sessoes_abismo_v120 (
 id uuid primary key default gen_random_uuid(),
 campanha text not null check(length(btrim(campanha)) between 1 and 120),
 numero integer not null check(numero>0),
 titulo text not null check(length(btrim(titulo)) between 1 and 120),
 prevista_em date,
 planejamento text not null default '' check(length(planejamento)<=20000),
 relato text not null default '' check(length(relato)<=30000),
 status text not null default 'planejada' check(status in ('planejada','ativa','encerrada')),
 iniciada_em timestamptz, encerrada_em timestamptz,
 criado_por uuid not null, criado_em timestamptz not null default now(),
 atualizado_em timestamptz not null default now(), versao integer not null default 1,
 unique(campanha,numero)
);
create unique index if not exists uma_sessao_ativa_v120 on public.sessoes_abismo_v120(campanha) where status='ativa';
create table if not exists public.eventos_sessao_v120 (
 id bigint generated always as identity primary key,
 sessao_id uuid not null references public.sessoes_abismo_v120(id),
 tipo text not null, personagem_id uuid, personagem_nome text,
 descricao text not null, detalhes jsonb not null default '{}',
 criado_em timestamptz not null default clock_timestamp()
);
create index if not exists eventos_sessao_ordem_v120 on public.eventos_sessao_v120(sessao_id,id desc);
alter table public.sessoes_abismo_v120 enable row level security;
alter table public.eventos_sessao_v120 enable row level security;
revoke all on public.sessoes_abismo_v120,public.eventos_sessao_v120 from public,anon,authenticated;
grant select on public.sessoes_abismo_v120,public.eventos_sessao_v120 to authenticated;
drop policy if exists mestre_le_sessoes_v120 on public.sessoes_abismo_v120;
create policy mestre_le_sessoes_v120 on public.sessoes_abismo_v120 for select to authenticated
 using(auth.uid() is not null and public.usuario_e_mestre('abismo'::public.rpg_nome));
drop policy if exists mestre_le_eventos_v120 on public.eventos_sessao_v120;
create policy mestre_le_eventos_v120 on public.eventos_sessao_v120 for select to authenticated
 using(auth.uid() is not null and public.usuario_e_mestre('abismo'::public.rpg_nome));

create or replace function public.exigir_mestre_sessao_v120()
returns void language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is null or public.usuario_e_mestre('abismo'::public.rpg_nome) is not true then
  raise exception 'Somente o Mestre do Abismo pode gerenciar sessões.';
 end if;
end $$;
revoke all on function public.exigir_mestre_sessao_v120() from public,anon,authenticated;

create or replace function public.salvar_sessao_v120(campanha_alvo text,sessao_alvo uuid,versao_esperada integer,
 titulo_novo text,data_prevista date,plano text,resumo text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare s public.sessoes_abismo_v120;n integer;
begin
 perform public.exigir_mestre_sessao_v120();
 if campanha_alvo is null or length(btrim(campanha_alvo)) not between 1 and 120
 or titulo_novo is null or length(btrim(titulo_novo)) not between 1 and 120
 or length(coalesce(plano,''))>20000 or length(coalesce(resumo,''))>30000 then
  raise exception 'Confira o título, a campanha e os limites dos textos.';
 end if;
 -- Serializa a numeração e o início de sessões somente nesta campanha.
 perform pg_advisory_xact_lock(hashtextextended('sessao-abismo-v120:'||campanha_alvo,0));
 if sessao_alvo is null or versao_esperada is null then
  if sessao_alvo is not null then
   select * into s from public.sessoes_abismo_v120 where id=sessao_alvo for update;
   if found then
    if s.campanha=campanha_alvo and s.criado_por=auth.uid() and s.titulo=btrim(titulo_novo)
     and s.prevista_em is not distinct from data_prevista and s.planejamento=coalesce(plano,'') and s.relato=coalesce(resumo,'') then return to_jsonb(s);end if;
    raise exception 'Esta solicitação de criação já foi usada. Atualize a lista antes de continuar.';
   end if;
  end if;
  select coalesce(max(numero),0)+1 into n from public.sessoes_abismo_v120 where campanha=campanha_alvo;
  insert into public.sessoes_abismo_v120(id,campanha,numero,titulo,prevista_em,planejamento,relato,criado_por)
   values(coalesce(sessao_alvo,gen_random_uuid()),campanha_alvo,n,btrim(titulo_novo),data_prevista,coalesce(plano,''),coalesce(resumo,''),auth.uid()) returning * into s;
 else
  select * into s from public.sessoes_abismo_v120 where id=sessao_alvo and campanha=campanha_alvo for update;
  if not found then raise exception 'Sessão não encontrada nesta campanha.';end if;
  if s.versao is distinct from versao_esperada then raise exception 'Esta sessão mudou em outra aba. Atualize antes de salvar; seu texto continua no formulário.';end if;
  update public.sessoes_abismo_v120 set titulo=btrim(titulo_novo),prevista_em=data_prevista,
   planejamento=coalesce(plano,''),relato=coalesce(resumo,''),atualizado_em=now(),versao=versao+1
   where id=s.id returning * into s;
 end if;
 return to_jsonb(s);
end $$;
revoke all on function public.salvar_sessao_v120(text,uuid,integer,text,date,text,text) from public,anon;
grant execute on function public.salvar_sessao_v120(text,uuid,integer,text,date,text,text) to authenticated;

create or replace function public.gerir_sessao_v120(sessao_alvo uuid,acao text,versao_esperada integer)
returns jsonb language plpgsql security definer set search_path=public as $$
declare s public.sessoes_abismo_v120;c text;anterior boolean;retrato jsonb;pid uuid;
begin
 perform public.exigir_mestre_sessao_v120();
 select campanha into c from public.sessoes_abismo_v120 where id=sessao_alvo;
 if c is null then raise exception 'Sessão não encontrada.';end if;
 perform pg_advisory_xact_lock(hashtextextended('sessao-abismo-v120:'||c,0));
 select * into s from public.sessoes_abismo_v120 where id=sessao_alvo for update;
 if s.versao is distinct from versao_esperada then raise exception 'Esta sessão mudou. Atualize antes de continuar.';end if;
 if acao='iniciar' then
  if s.status<>'planejada' then raise exception 'Somente uma sessão planejada pode ser iniciada.';end if;
  if exists(select 1 from public.sessoes_abismo_v120 where campanha=c and status='ativa') then
   raise exception 'Encerre a sessão ativa desta campanha antes de iniciar outra.';
  end if;
  select exists(select 1 from public.sessoes_abismo_v120 where campanha=c and iniciada_em is not null) into anterior;
  update public.sessoes_abismo_v120 set status='ativa',iniciada_em=now(),atualizado_em=now(),versao=versao+1
   where id=s.id returning * into s;
  select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'nome',p.nome,'nivel',p.nivel,'xp',p.experiencia)
   order by p.nome),'[]') into retrato from public.personagens p where p.rpg::text='abismo' and p.campanha=c;
  insert into public.eventos_sessao_v120(sessao_id,tipo,descricao,detalhes)
   values(s.id,'inicio','Sessão iniciada. O registro automático começa aqui.',jsonb_build_object('personagens',retrato));
  -- A primeira sessão estabelece a referência. As seguintes avançam o contador
  -- racial uma vez, sem chamar os comandos antigos que curam/restauram recursos.
  if anterior then
   update public.personagens set sessao_racial=coalesce(sessao_racial,0)+1 where rpg::text='abismo' and campanha=c;
   -- A Kitsune mantém o contador em seu estado privado, não em sessao_racial.
   for pid in select id from public.personagens where rpg::text='abismo' and campanha=c and raca='Kitsune' loop
    perform public.configurar_kitsune_v110(pid,'sessao',0);
   end loop;
  end if;
 elsif acao='encerrar' then
  if s.status<>'ativa' then raise exception 'Somente a sessão ativa pode ser encerrada.';end if;
  insert into public.eventos_sessao_v120(sessao_id,tipo,descricao) values(s.id,'fim','Sessão encerrada.');
  update public.sessoes_abismo_v120 set status='encerrada',encerrada_em=now(),atualizado_em=now(),versao=versao+1
   where id=s.id returning * into s;
 else raise exception 'Ação de sessão inválida.';
 end if;
 return to_jsonb(s);
end $$;
revoke all on function public.gerir_sessao_v120(uuid,text,integer) from public,anon;
grant execute on function public.gerir_sessao_v120(uuid,text,integer) to authenticated;

create or replace function public.anotar_sessao_v120(sessao_alvo uuid,anotacao text)
returns void language plpgsql security definer set search_path=public as $$
begin
 perform public.exigir_mestre_sessao_v120();
 if anotacao is null or length(btrim(anotacao)) not between 1 and 5000 then raise exception 'A anotação deve ter de 1 a 5.000 caracteres.';end if;
 perform 1 from public.sessoes_abismo_v120 where id=sessao_alvo for share;
 if not found then raise exception 'Sessão não encontrada.';end if;
 insert into public.eventos_sessao_v120(sessao_id,tipo,descricao) values(sessao_alvo,'anotacao',btrim(anotacao));
end $$;
revoke all on function public.anotar_sessao_v120(uuid,text) from public,anon;
grant execute on function public.anotar_sessao_v120(uuid,text) to authenticated;

-- Gravador privado, chamado apenas pelos triggers (jogadores não podem inventar eventos).
create or replace function public.registrar_evento_sessao_v120(c text,t text,pid uuid,nome text,frase text,dados jsonb default '{}')
returns void language plpgsql security definer set search_path=public as $$
declare sid uuid;
begin
 select id into sid from public.sessoes_abismo_v120 where campanha=c and status='ativa';
 if sid is not null then
  insert into public.eventos_sessao_v120(sessao_id,tipo,personagem_id,personagem_nome,descricao,detalhes)
   values(sid,t,pid,nome,frase,coalesce(dados,'{}'));
 end if;
end $$;
revoke all on function public.registrar_evento_sessao_v120(text,text,uuid,text,text,jsonb) from public,anon,authenticated;

create or replace function public.auditar_personagem_sessao_v120()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.rpg::text<>'abismo' then return new;end if;
 if tg_op='INSERT' then
  perform public.registrar_evento_sessao_v120(new.campanha,'personagem',new.id,new.nome,new.nome||' entrou na campanha.',jsonb_build_object('nivel',new.nivel,'xp',new.experiencia));
  return new;
 end if;
 if new.nivel is distinct from old.nivel then
  perform public.registrar_evento_sessao_v120(new.campanha,'nivel',new.id,new.nome,
   new.nome||case when new.nivel>old.nivel then ' subiu' else ' mudou' end||' do nível '||old.nivel||' para '||new.nivel||'.',
   jsonb_build_object('antes',old.nivel,'depois',new.nivel,'xp_antes',old.experiencia,'xp_depois',new.experiencia));
 elsif new.experiencia is distinct from old.experiencia then
  perform public.registrar_evento_sessao_v120(new.campanha,'xp',new.id,new.nome,new.nome||': XP '||old.experiencia||' → '||new.experiencia||'.',jsonb_build_object('antes',old.experiencia,'depois',new.experiencia,'nivel',new.nivel));
 end if;
 if new.raca is distinct from old.raca or new.etapa_raca is distinct from old.etapa_raca then
  perform public.registrar_evento_sessao_v120(new.campanha,'evolucao',new.id,new.nome,new.nome||': raça/evolução atualizada.',
   jsonb_build_object('raca_antes',old.raca,'raca_depois',new.raca,'etapa_antes',old.etapa_raca,'etapa_depois',new.etapa_raca));
 end if;
 if new.origem is distinct from old.origem then
  perform public.registrar_evento_sessao_v120(new.campanha,'origem',new.id,new.nome,new.nome||': origem alterada para '||coalesce(new.origem,'não definida')||'.',jsonb_build_object('antes',old.origem,'depois',new.origem));
 end if;
 return new;
end $$;
revoke all on function public.auditar_personagem_sessao_v120() from public,anon,authenticated;
drop trigger if exists sessao_personagem_v120 on public.personagens;
create trigger sessao_personagem_v120 after insert or update on public.personagens for each row execute function public.auditar_personagem_sessao_v120();

create or replace function public.auditar_objeto_sessao_v120()
returns trigger language plpgsql security definer set search_path=public as $$
declare a jsonb;b jsonb;p public.personagens;t text;verbo text;
begin
 if tg_op='DELETE' then a:=to_jsonb(old);else a:=to_jsonb(new);end if;
 select * into p from public.personagens where id=(a->>'personagem_id')::uuid;
 if not found or p.rpg::text<>'abismo' then return null;end if;
 if tg_table_name='habilidades_personagem' then
  if coalesce(a->>'origem_habilidade','comum')='racial' then return null;end if;
  t:='habilidade';
 else t:='item';end if;
 if tg_op='UPDATE' then
  b:=to_jsonb(old);
  if a->>'nome' is not distinct from b->>'nome' and a->>'descricao' is not distinct from b->>'descricao'
    and a->>'bonus' is not distinct from b->>'bonus' and a->>'vampiro_sangue_v107' is not distinct from b->>'vampiro_sangue_v107' then return null;end if;
 end if;
 verbo:=case tg_op when 'INSERT' then ' recebeu ' when 'DELETE' then ' perdeu/consumiu ' else ' atualizou ' end;
 perform public.registrar_evento_sessao_v120(p.campanha,t,p.id,p.nome,p.nome||verbo||coalesce(a->>'nome',t)||'.',
  jsonb_build_object('operacao',tg_op,'id',a->>'id','nome',a->>'nome','descricao',a->>'descricao','bonus',a->>'bonus'));
 return null;
end $$;
revoke all on function public.auditar_objeto_sessao_v120() from public,anon,authenticated;
drop trigger if exists sessao_item_v120 on public.itens_personagem;
create trigger sessao_item_v120 after insert or update or delete on public.itens_personagem for each row execute function public.auditar_objeto_sessao_v120();
drop trigger if exists sessao_habilidade_v120 on public.habilidades_personagem;
create trigger sessao_habilidade_v120 after insert or update or delete on public.habilidades_personagem for each row execute function public.auditar_objeto_sessao_v120();

create or replace function public.auditar_confronto_sessao_v120()
returns trigger language plpgsql security definer set search_path=public as $$
declare a jsonb:=to_jsonb(new);b jsonb;fim boolean;frase text;
begin
 if a->>'rpg'<>'abismo' then return new;end if;
 if tg_op='UPDATE' then b:=to_jsonb(old);end if;
 fim:=coalesce((a->>'ativo')::boolean,false)=false;
 if tg_op='INSERT' and not fim then frase:='Confronto iniciado.';
 elsif tg_op='UPDATE' and fim and coalesce((b->>'ativo')::boolean,false) then frase:='Confronto encerrado.';
 else return new;end if;
 perform public.registrar_evento_sessao_v120(a->>'campanha','confronto',null,null,frase,
  jsonb_build_object('id',a->>'id','tipo',tg_table_name,'resultado',a->'resultado','vencedor_personagem_id',a->'vencedor_personagem_id','ultimo_evento',a->'ultimo_evento'));
 return new;
end $$;
revoke all on function public.auditar_confronto_sessao_v120() from public,anon,authenticated;
drop trigger if exists sessao_confronto_v120 on public.confrontos;
create trigger sessao_confronto_v120 after insert or update on public.confrontos for each row execute function public.auditar_confronto_sessao_v120();
drop trigger if exists sessao_grupo_v120 on public.confrontos_grupo_v71;
create trigger sessao_grupo_v120 after insert or update on public.confrontos_grupo_v71 for each row execute function public.auditar_confronto_sessao_v120();

-- MARVEL: arquiva apenas regras derivadas do Abismo antes de neutralizá-las.
-- Nome, foto, textos, atributos investidos, nível/XP, itens e habilidades comuns ficam intactos.
create table if not exists public.marvel_regras_backup_v120(personagem_id uuid primary key,antes jsonb not null,criado_em timestamptz not null default now());
create table if not exists public.marvel_habilidades_backup_v120(habilidade_id uuid primary key,antes jsonb not null,criado_em timestamptz not null default now());
alter table public.marvel_regras_backup_v120 enable row level security;
alter table public.marvel_habilidades_backup_v120 enable row level security;
revoke all on public.marvel_regras_backup_v120,public.marvel_habilidades_backup_v120 from public,anon,authenticated;
insert into public.marvel_regras_backup_v120(personagem_id,antes)
 select p.id,to_jsonb(p) from public.personagens p where p.rpg::text='marvel' on conflict do nothing;
insert into public.marvel_habilidades_backup_v120(habilidade_id,antes)
 select h.id,to_jsonb(h) from public.habilidades_personagem h join public.personagens p on p.id=h.personagem_id
 where p.rpg::text='marvel' and h.origem_habilidade in('racial','copiada') on conflict do nothing;

create or replace function public.isolar_marvel_v120()
returns trigger language plpgsql set search_path=public as $$
begin
 if new.rpg::text='marvel' then
  new.origem:=null;new.raca:=null;new.etapa_raca:=0;new.estado_racial:='{}'::jsonb;
 end if;
 return new;
end $$;
revoke all on function public.isolar_marvel_v120() from public,anon,authenticated;
drop trigger if exists a00_isolar_marvel_v120 on public.personagens;
create trigger a00_isolar_marvel_v120 before insert or update on public.personagens for each row execute function public.isolar_marvel_v120();

-- As alterações de atributos/nível continuam validadas. Atualizar apenas regras
-- derivadas não revalida pontos já concedidos pelo Mestre (mesmo princípio V111).
do $$ declare src text;novo text;begin
 src:=pg_get_functiondef('public.sincronizar_valores_ficha()'::regprocedure);
 if position('MARVEL_ORIGEM_V120' in src)=0 then
  novo:=replace(src,'bonus_apt:=case new.origem','bonus_apt:=case when new.rpg::text=''abismo'' then case new.origem');
  novo:=replace(novo,'else 0'||chr(10)||'  end;','else 0'||chr(10)||'  end else 0 end; -- MARVEL_ORIGEM_V120');
  if novo=src or position('MARVEL_ORIGEM_V120' in novo)=0 then raise exception 'A função de atributos divergiu da V67. Nenhuma alteração foi aplicada.';end if;
  novo:=replace(novo,'and new.origem is distinct from old.origem','and new.rpg::text=''abismo'' and new.origem is distinct from old.origem');
  novo:=replace(novo,'or new.origem is distinct from old.origem','or (new.rpg::text=''abismo'' and new.origem is distinct from old.origem)');
  if position('ATRIBUTOS_V111' in novo)>0 then
   novo:=replace(novo,'new.rpg::text is distinct from ''abismo'' or tg_op=''INSERT'' or','tg_op=''INSERT'' or');
  else
   novo:=replace(novo,'if total_atributos>limite_atributos and not eh_mestre then',
    'if total_atributos>limite_atributos and not eh_mestre and (tg_op=''INSERT'' or (new.agilidade,new.forca,new.apt_magica,new.presenca,new.resistencia,new.nivel,new.rpg) is distinct from (old.agilidade,old.forca,old.apt_magica,old.presenca,old.resistencia,old.nivel,old.rpg)) then -- ATRIBUTOS_V111');
  end if;
  execute novo;
 end if;
 -- Encapsula os leitores compartilhados sem reescrever as regras do Abismo.
 if to_regprocedure('public.origem_abismo_anterior_v120(public.personagens)') is null then
  alter function public.origem_vampiro_v106(public.personagens) rename to origem_abismo_anterior_v120;
 end if;
 if to_regprocedure('public.atributos_abismo_anterior_v120(text,uuid)') is null then
  alter function public.atributos_totais_v117(text,uuid) rename to atributos_abismo_anterior_v120;
 end if;
end $$;
revoke all on function public.origem_abismo_anterior_v120(public.personagens),public.atributos_abismo_anterior_v120(text,uuid) from public,anon,authenticated;
create or replace function public.origem_vampiro_v106(p public.personagens)
returns jsonb language sql immutable set search_path=public as $$
 select case when p.rpg::text='abismo' then public.origem_abismo_anterior_v120(p) else '{}'::jsonb end
$$;
revoke all on function public.origem_vampiro_v106(public.personagens) from public,anon,authenticated;
create or replace function public.atributos_totais_v117(tipo_ator text,ator uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare p public.personagens;
begin
 if tipo_ator='personagem' then
  select * into p from public.personagens where id=ator;
  if p.rpg::text='marvel' then return jsonb_build_object('forca',coalesce(p.forca,0),'agilidade',coalesce(p.agilidade,0),'resistencia',coalesce(p.resistencia,0),'presenca',coalesce(p.presenca,0),'apt_magica',coalesce(p.apt_magica,0));end if;
 end if;
 return public.atributos_abismo_anterior_v120(tipo_ator,ator);
end $$;
revoke all on function public.atributos_totais_v117(text,uuid) from public,anon,authenticated;

-- Alvos exatos: somente regras do Abismo em fichas da Marvel, com backup acima.
-- Não zera atributos investidos, XP, nível, descrições, fotos nem inventário.
update public.personagens set origem=null,raca=null,etapa_raca=0,estado_racial='{}'::jsonb
 where rpg::text='marvel' and (origem is not null or raca is not null or etapa_raca<>0 or estado_racial<>'{}'::jsonb);
delete from public.habilidades_personagem h using public.personagens p
 where h.personagem_id=p.id and p.rpg::text='marvel' and h.origem_habilidade in('racial','copiada');

notify pgrst,'reload schema';
commit;
