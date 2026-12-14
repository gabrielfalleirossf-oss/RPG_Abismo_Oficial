-- V71 — confrontos com equipes, votos, iniciativas, alvos e turnos individuais.
-- Execute este arquivo inteiro uma vez no SQL Editor do Supabase.
begin;

create table if not exists public.confrontos_grupo_v71(
 id uuid primary key default gen_random_uuid(), rpg text not null, campanha text not null,
 ativo boolean not null default true, modo text check(modo in('facilitado','original')),
 fase text not null default 'votacao' check(fase in('votacao','iniciativa','acao','defesa','encerrado')),
 turno_participante_id uuid, atacante_id uuid, alvo_id uuid, ataque_pericia text, ataque_total integer,
 pausado boolean not null default false, duvida_participante_id uuid, duvida_contexto text,
 ultimo_evento jsonb not null default '{}'::jsonb, versao bigint not null default 0,
 criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now()
);
create table if not exists public.confronto_participantes_v71(
 id uuid primary key default gen_random_uuid(), confronto_id uuid not null references public.confrontos_grupo_v71(id) on delete cascade,
 tipo text not null check(tipo in('personagem','npc')), referencia_id uuid not null,
 equipe text not null check(equipe in('aliados','inimigos')), voto text check(voto in('facilitado','original')),
 iniciativa integer, agilidade integer not null default 0, ordem integer, eliminado boolean not null default false,
 criado_em timestamptz not null default now(), unique(confronto_id,tipo,referencia_id)
);
create table if not exists public.historico_confronto_grupo_v71(
 id uuid primary key default gen_random_uuid(), confronto_id uuid not null references public.confrontos_grupo_v71(id) on delete cascade,
 participante_id uuid, tipo text not null, titulo text not null, detalhes jsonb not null default '{}'::jsonb,
 criado_em timestamptz not null default now()
);
create index if not exists participantes_grupo_v71_idx on public.confronto_participantes_v71(confronto_id,equipe,ordem);
create index if not exists historico_grupo_v71_idx on public.historico_confronto_grupo_v71(confronto_id,criado_em desc);
alter table public.confrontos_grupo_v71 enable row level security;
alter table public.confronto_participantes_v71 enable row level security;
alter table public.historico_confronto_grupo_v71 enable row level security;

create or replace function public.pode_controlar_participante_v71(p public.confronto_participantes_v71)
returns boolean language sql stable security definer set search_path='' as $$
 select case when p.tipo='personagem' then exists(select 1 from public.personagens x where x.id=p.referencia_id and (x.usuario_id=auth.uid() or public.usuario_e_mestre(x.rpg)))
 else exists(select 1 from public.npcs_monstros x where x.id=p.referencia_id and public.usuario_e_mestre(x.rpg)) end
$$;

create or replace function public.criar_confronto_grupo_v71(alvo_rpg text, alvo_campanha text, membros jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare c uuid; m jsonb; t text; rid uuid; eq text; ag integer;
begin
 if not public.usuario_e_mestre(alvo_rpg::public.rpg_nome) then raise exception 'Somente o Mestre pode criar confrontos.'; end if;
 if jsonb_array_length(coalesce(membros,'[]'))<2 then raise exception 'Escolha pelo menos dois combatentes.'; end if;
 if not exists(select 1 from jsonb_array_elements(membros) x where x->>'equipe'='aliados') or not exists(select 1 from jsonb_array_elements(membros) x where x->>'equipe'='inimigos') then raise exception 'Cada equipe precisa de pelo menos um combatente.'; end if;
 insert into public.confrontos_grupo_v71(rpg,campanha) values(alvo_rpg,alvo_campanha) returning id into c;
 for m in select * from jsonb_array_elements(membros) loop
  t:=m->>'tipo'; rid:=(m->>'id')::uuid; eq:=m->>'equipe';
  if t='personagem' then select coalesce(agilidade,0) into ag from public.personagens where id=rid and rpg::text=alvo_rpg and campanha=alvo_campanha;
  elsif t='npc' then select coalesce(agilidade,0) into ag from public.npcs_monstros where id=rid and rpg::text=alvo_rpg and campanha=alvo_campanha;
  else raise exception 'Tipo de combatente inválido.'; end if;
  if not found then raise exception 'Combatente não encontrado nesta campanha.'; end if;
  insert into public.confronto_participantes_v71(confronto_id,tipo,referencia_id,equipe,agilidade) values(c,t,rid,eq,ag);
 end loop;
 insert into public.historico_confronto_grupo_v71(confronto_id,tipo,titulo) values(c,'inicio','Confronto em grupo iniciado'); return c;
end $$;

create or replace function public.estado_confronto_grupo_v71(confronto_alvo uuid default null, ator_tipo text default null, ator_id uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.confrontos_grupo_v71; ps jsonb; hs jsonb;
begin
 if confronto_alvo is null then
  select g.* into c from public.confrontos_grupo_v71 g join public.confronto_participantes_v71 p on p.confronto_id=g.id
   where g.ativo and p.tipo=ator_tipo and p.referencia_id=ator_id order by g.criado_em desc limit 1;
 else select * into c from public.confrontos_grupo_v71 where id=confronto_alvo; end if;
 if not found then return null; end if;
 if not public.usuario_e_mestre(c.rpg::public.rpg_nome) and not exists(select 1 from public.confronto_participantes_v71 p join public.personagens x on p.tipo='personagem' and x.id=p.referencia_id where p.confronto_id=c.id and x.usuario_id=auth.uid()) then raise exception 'Sem acesso a este confronto.'; end if;
 select jsonb_agg(jsonb_build_object('participante_id',p.id,'tipo',p.tipo,'id',p.referencia_id,'equipe',p.equipe,'voto',p.voto,'iniciativa',p.iniciativa,'ordem',p.ordem,'eliminado',p.eliminado,
  'nome',coalesce(x.nome,n.nome),'foto_path',coalesce(x.foto_path,n.foto_path),'vida_atual',coalesce(x.vida_atual,n.vida_atual),'vida_max',coalesce(x.vida_max,n.vida_max),'sanidade_atual',coalesce(x.sanidade_atual,n.sanidade_atual),'sanidade_max',coalesce(x.sanidade_max,n.sanidade_max),'defesa',coalesce(x.defesa,n.defesa),'agilidade',coalesce(x.agilidade,n.agilidade),'forca',coalesce(x.forca,n.forca),'controlavel',public.pode_controlar_participante_v71(p)) order by p.equipe,p.ordem nulls last,p.criado_em)
 into ps from public.confronto_participantes_v71 p left join public.personagens x on p.tipo='personagem' and x.id=p.referencia_id left join public.npcs_monstros n on p.tipo='npc' and n.id=p.referencia_id where p.confronto_id=c.id;
 select coalesce(jsonb_agg(to_jsonb(h) order by h.criado_em desc),'[]') into hs from (select * from public.historico_confronto_grupo_v71 where confronto_id=c.id order by criado_em desc limit 30) h;
 return jsonb_build_object('confronto',to_jsonb(c),'participantes',coalesce(ps,'[]'),'historico',hs,'mestre',public.usuario_e_mestre(c.rpg::public.rpg_nome));
end $$;

create or replace function public.votar_confronto_grupo_v71(confronto_alvo uuid, participante_alvo uuid, escolha text)
returns void language plpgsql security definer set search_path='' as $$
declare p public.confronto_participantes_v71; c public.confrontos_grupo_v71; total int; f int; o int;
begin
 if escolha not in('facilitado','original') then raise exception 'Voto inválido.'; end if;
 select * into p from public.confronto_participantes_v71 where id=participante_alvo and confronto_id=confronto_alvo;
 if not found or not public.pode_controlar_participante_v71(p) then raise exception 'Você não controla este combatente.'; end if;
 update public.confronto_participantes_v71 set voto=escolha where id=p.id;
 select count(*),count(*) filter(where voto='facilitado'),count(*) filter(where voto='original') into total,f,o from public.confronto_participantes_v71 where confronto_id=confronto_alvo;
 if f+o=total and f<>o then update public.confrontos_grupo_v71 set modo=case when f>o then 'facilitado' else 'original' end,fase='iniciativa',versao=versao+1,atualizado_em=now() where id=confronto_alvo; end if;
end $$;

create or replace function public.desempatar_confronto_grupo_v71(confronto_alvo uuid, escolha text)
returns void language plpgsql security definer set search_path='' as $$
declare c public.confrontos_grupo_v71;
begin select * into c from public.confrontos_grupo_v71 where id=confronto_alvo; if not found or not public.usuario_e_mestre(c.rpg::public.rpg_nome) then raise exception 'Somente o Mestre desempata.'; end if;
 update public.confrontos_grupo_v71 set modo=escolha,fase='iniciativa',versao=versao+1 where id=c.id; end $$;

create or replace function public.proximo_turno_v71(cid uuid, atual uuid)
returns uuid language sql stable security definer set search_path='' as $$
 with a as(select ordem from public.confronto_participantes_v71 where id=atual), vivos as(select id,ordem from public.confronto_participantes_v71 where confronto_id=cid and not eliminado)
 select id from vivos order by case when ordem>(select ordem from a) then 0 else 1 end,ordem limit 1
$$;

create or replace function public.rolar_confronto_grupo_v71(confronto_alvo uuid, participante_alvo uuid, pericia text, alvo_participante uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.confrontos_grupo_v71; p public.confronto_participantes_v71; alvo public.confronto_participantes_v71; attr int:=1; qtd int:=1; dados int[]:='{}'; d int; total int:=0; ofensiva bool; dano int:=0; def int; vida int; prox uuid; ev jsonb; todos int; iniciados int;
begin
 select * into c from public.confrontos_grupo_v71 where id=confronto_alvo and ativo for update; if not found or c.pausado then raise exception 'Confronto indisponível ou pausado.'; end if;
 select * into p from public.confronto_participantes_v71 where id=participante_alvo and confronto_id=c.id; if not found or not public.pode_controlar_participante_v71(p) then raise exception 'Sem autorização.'; end if;
 if p.tipo='personagem' then select case when pericia in('HtH','Bloqueio','Combate com haste') then forca when pericia in('Pontaria','Esgrima','Esquiva','Iniciativa') then agilidade when pericia in('Investigação','Medicina','Sobrevivência') then apt_magica else presenca end into attr from public.personagens where id=p.referencia_id;
 else select case when pericia in('HtH','Bloqueio','Combate com haste') then forca when pericia in('Pontaria','Esgrima','Esquiva','Iniciativa') then agilidade when pericia in('Investigação','Medicina','Sobrevivência') then apt_magica else presenca end into attr from public.npcs_monstros where id=p.referencia_id; end if;
 qtd:=least(5,greatest(1,coalesce(attr,1))); for i in 1..qtd loop d:=floor(random()*20)::int+1; dados:=array_append(dados,d); total:=greatest(total,d); end loop;
 if c.fase='iniciativa' then
  if pericia<>'Iniciativa' or p.iniciativa is not null then raise exception 'Agora role Iniciativa uma única vez.'; end if;
  update public.confronto_participantes_v71 set iniciativa=total where id=p.id;
  select count(*),count(iniciativa) into todos,iniciados from public.confronto_participantes_v71 where confronto_id=c.id;
  if todos=iniciados then update public.confronto_participantes_v71 q set ordem=z.ord from(select id,row_number() over(order by iniciativa desc,agilidade desc,criado_em)::int ord from public.confronto_participantes_v71 where confronto_id=c.id)z where q.id=z.id;
   select id into prox from public.confronto_participantes_v71 where confronto_id=c.id order by ordem limit 1; update public.confrontos_grupo_v71 set fase='acao',turno_participante_id=prox,versao=versao+1 where id=c.id;
  else update public.confrontos_grupo_v71 set versao=versao+1 where id=c.id; end if;
  ev:=jsonb_build_object('tipo','iniciativa','nome',pericia,'total',total,'dados',dados);
 elsif c.fase='acao' then
  if c.turno_participante_id<>p.id then raise exception 'Ainda não é o turno deste combatente.'; end if; ofensiva:=pericia in('HtH','Pontaria','Esgrima','Combate com haste');
  if ofensiva then select * into alvo from public.confronto_participantes_v71 where id=alvo_participante and confronto_id=c.id and equipe<>p.equipe and not eliminado; if not found then raise exception 'Escolha um inimigo válido.'; end if;
   update public.confrontos_grupo_v71 set fase='defesa',atacante_id=p.id,alvo_id=alvo.id,ataque_pericia=pericia,ataque_total=total,versao=versao+1 where id=c.id;
  else prox:=public.proximo_turno_v71(c.id,p.id); update public.confrontos_grupo_v71 set turno_participante_id=prox,versao=versao+1 where id=c.id; end if;
  ev:=jsonb_build_object('tipo',case when ofensiva then 'ataque' else 'pericia' end,'pericia',pericia,'total',total,'dados',dados);
 elsif c.fase='defesa' then
  if c.alvo_id<>p.id then raise exception 'Somente o alvo pode responder agora.'; end if;
  if pericia not in('Esquiva','Bloqueio') or total<c.ataque_total then
   select * into alvo from public.confronto_participantes_v71 where id=c.atacante_id;
   if alvo.tipo='personagem' then select greatest(0,forca) into attr from public.personagens where id=alvo.referencia_id; else select greatest(0,forca) into attr from public.npcs_monstros where id=alvo.referencia_id; end if;
   dano:=floor(random()*(case c.ataque_pericia when 'HtH' then 4 when 'Combate com haste' then 10 else 6 end))::int+1+attr;
   if p.tipo='personagem' then update public.personagens set defesa=greatest(0,defesa-dano),vida_atual=greatest(0,vida_atual-greatest(0,dano-defesa)) where id=p.referencia_id returning defesa,vida_atual into def,vida;
   else update public.npcs_monstros set defesa=greatest(0,defesa-dano),vida_atual=greatest(0,vida_atual-greatest(0,dano-defesa)) where id=p.referencia_id returning defesa,vida_atual into def,vida; end if;
   if vida<=0 then update public.confronto_participantes_v71 set eliminado=true where id=p.id; end if;
  end if;
  update public.confronto_participantes_v71 q set eliminado=true where q.confronto_id=c.id and ((q.tipo='personagem' and exists(select 1 from public.personagens x where x.id=q.referencia_id and (x.vida_atual<=0 or x.sanidade_atual<=0))) or (q.tipo='npc' and exists(select 1 from public.npcs_monstros x where x.id=q.referencia_id and (x.vida_atual<=0 or x.sanidade_atual<=0))));
  prox:=public.proximo_turno_v71(c.id,c.atacante_id); update public.confrontos_grupo_v71 set fase='acao',turno_participante_id=prox,atacante_id=null,alvo_id=null,ataque_pericia=null,ataque_total=null,versao=versao+1 where id=c.id;
  if not exists(select 1 from public.confronto_participantes_v71 where confronto_id=c.id and equipe='aliados' and not eliminado) or not exists(select 1 from public.confronto_participantes_v71 where confronto_id=c.id and equipe='inimigos' and not eliminado) then update public.confrontos_grupo_v71 set ativo=false,fase='encerrado',turno_participante_id=null,versao=versao+1 where id=c.id; end if;
  ev:=jsonb_build_object('tipo','resolucao','defesa',pericia,'defesa_total',total,'ataque_total',c.ataque_total,'dano',dano);
 else raise exception 'Ação indisponível nesta fase.'; end if;
 insert into public.historico_confronto_grupo_v71(confronto_id,participante_id,tipo,titulo,detalhes) values(c.id,p.id,ev->>'tipo',coalesce(pericia,'Ação'),ev);
 update public.confrontos_grupo_v71 set ultimo_evento=ev,atualizado_em=now() where id=c.id; return ev;
end $$;

create or replace function public.pausar_confronto_grupo_v71(confronto_alvo uuid, participante_alvo uuid, contexto text)
returns void language plpgsql security definer set search_path='' as $$ declare p public.confronto_participantes_v71; begin select * into p from public.confronto_participantes_v71 where id=participante_alvo and confronto_id=confronto_alvo; if not public.pode_controlar_participante_v71(p) then raise exception 'Sem autorização.'; end if; update public.confrontos_grupo_v71 set pausado=true,duvida_participante_id=p.id,duvida_contexto=left(contexto,300),versao=versao+1 where id=confronto_alvo; end $$;
create or replace function public.retomar_confronto_grupo_v71(confronto_alvo uuid)
returns void language plpgsql security definer set search_path='' as $$ declare c public.confrontos_grupo_v71; begin select * into c from public.confrontos_grupo_v71 where id=confronto_alvo; if not public.usuario_e_mestre(c.rpg::public.rpg_nome) then raise exception 'Somente o Mestre pode retomar.'; end if; update public.confrontos_grupo_v71 set pausado=false,duvida_participante_id=null,duvida_contexto=null,versao=versao+1 where id=c.id; end $$;
create or replace function public.encerrar_confronto_grupo_v71(confronto_alvo uuid)
returns void language plpgsql security definer set search_path='' as $$ declare c public.confrontos_grupo_v71; begin select * into c from public.confrontos_grupo_v71 where id=confronto_alvo; if not public.usuario_e_mestre(c.rpg::public.rpg_nome) then raise exception 'Somente o Mestre pode encerrar.'; end if; update public.confrontos_grupo_v71 set ativo=false,fase='encerrado',versao=versao+1 where id=c.id; end $$;

revoke all on public.confrontos_grupo_v71,public.confronto_participantes_v71,public.historico_confronto_grupo_v71 from anon,authenticated;
grant execute on function public.criar_confronto_grupo_v71(text,text,jsonb),public.estado_confronto_grupo_v71(uuid,text,uuid),public.votar_confronto_grupo_v71(uuid,uuid,text),public.desempatar_confronto_grupo_v71(uuid,text),public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid),public.pausar_confronto_grupo_v71(uuid,uuid,text),public.retomar_confronto_grupo_v71(uuid),public.encerrar_confronto_grupo_v71(uuid) to authenticated;
commit;
