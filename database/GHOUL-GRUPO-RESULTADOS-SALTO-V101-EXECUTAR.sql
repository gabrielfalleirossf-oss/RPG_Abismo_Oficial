-- Abismo V101: resultados oficiais, turno Ghoul nos grupos e Salto como reação.
-- Requer grupos V71 e Ghoul V96. Não execute o SQL de referência por cima do site.
begin;
do $$ begin
 if to_regprocedure('public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid)') is null
 or to_regprocedure('public.obter_ghoul_combate_v96(uuid)') is null then
  raise exception 'Instale os grupos V71 e o combate Ghoul V96 antes da V101.';
 end if;
 if to_regprocedure('public.rolar_confronto_grupo_base_v100(uuid,uuid,text,uuid)') is null then alter function public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid) rename to rolar_confronto_grupo_base_v100; end if;
 if to_regprocedure('public.estado_confronto_grupo_base_v100(uuid,text,uuid)') is null then alter function public.estado_confronto_grupo_v71(uuid,text,uuid) rename to estado_confronto_grupo_base_v100; end if;
 if to_regprocedure('public.obter_vontade_humana_base_v100(uuid)') is null then alter function public.obter_vontade_humana_v92(uuid) rename to obter_vontade_humana_base_v100; end if;
 if to_regprocedure('public.ativar_vontade_humana_base_v100(uuid)') is null then alter function public.ativar_vontade_humana_v92(uuid) rename to ativar_vontade_humana_base_v100; end if;
 if to_regprocedure('public.vontade_humana_ativa_base_v100(uuid)') is null then alter function public.vontade_humana_ativa_v92(uuid) rename to vontade_humana_ativa_base_v100; end if;
 if to_regprocedure('public.avancar_rodada_racial_base_v100(uuid)') is null then alter function public.avancar_rodada_racial_v92(uuid) rename to avancar_rodada_racial_base_v100; end if;
 if to_regprocedure('public.alternar_kagune_base_v100(uuid,boolean)') is null then alter function public.alternar_kagune(uuid,boolean) rename to alternar_kagune_base_v100; end if;
 if to_regprocedure('public.sincronizar_habilidades_raciais_base_v100(uuid)') is null then alter function public.sincronizar_habilidades_raciais(uuid) rename to sincronizar_habilidades_raciais_base_v100; end if;
end $$;
revoke all on function public.rolar_confronto_grupo_base_v100(uuid,uuid,text,uuid),public.estado_confronto_grupo_base_v100(uuid,text,uuid),public.obter_vontade_humana_base_v100(uuid),public.ativar_vontade_humana_base_v100(uuid),public.vontade_humana_ativa_base_v100(uuid),public.avancar_rodada_racial_base_v100(uuid),public.alternar_kagune_base_v100(uuid,boolean) from public,anon,authenticated;
alter table public.confrontos_grupo_v71 add column if not exists rodada_racial_v101 bigint not null default 1;
revoke all on function public.sincronizar_habilidades_raciais_base_v100(uuid) from public,anon,authenticated;
create or replace function public.sincronizar_habilidades_raciais(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 perform public.sincronizar_habilidades_raciais_base_v100(personagem_alvo);
 update public.habilidades_personagem set tipo_uso='acao_reacao',descricao='Utiliza as Kagunes expostas para saltar. Como reação, evita o golpe recebido sem rolagem de defesa. Respeita as restrições de Sanidade e Vontade Humana; alcance de deslocamento definido pelo Mestre.'
 where personagem_id=personagem_alvo and origem_habilidade='racial' and raca_origem='Ghoul' and chave_racial='salto-kagune'
 and (tipo_uso is distinct from 'acao_reacao' or descricao is distinct from 'Utiliza as Kagunes expostas para saltar. Como reação, evita o golpe recebido sem rolagem de defesa. Respeita as restrições de Sanidade e Vontade Humana; alcance de deslocamento definido pelo Mestre.');
end $$;
revoke all on function public.sincronizar_habilidades_raciais(uuid) from public,anon;
grant execute on function public.sincronizar_habilidades_raciais(uuid) to authenticated;
alter table public.ghoul_vontade_v92 add column if not exists grupo_ativo_v101 uuid references public.confrontos_grupo_v71(id) on delete set null;
create table if not exists public.ghoul_grupo_turno_v101(
 confronto_id uuid not null references public.confrontos_grupo_v71(id) on delete cascade,
 rodada bigint not null,personagem_id uuid not null references public.personagens(id) on delete cascade,
 perda_sanidade integer not null default 0,reembolsado boolean not null default false,
 primary key(confronto_id,rodada,personagem_id)
);
alter table public.ghoul_grupo_turno_v101 enable row level security;
revoke all on public.ghoul_grupo_turno_v101 from public,anon,authenticated;

create or replace function public.grupo_do_personagem_v101(pid uuid)
returns uuid language sql stable security definer set search_path=public as $$
 select c.id from public.confrontos_grupo_v71 c join public.confronto_participantes_v71 p on p.confronto_id=c.id
 where c.ativo and c.rpg='abismo' and c.modo='facilitado' and p.tipo='personagem' and p.referencia_id=pid
 order by c.criado_em desc,c.id limit 1
$$;
create or replace function public.vontade_humana_ativa_v92(personagem_alvo uuid)
returns boolean language plpgsql stable security definer set search_path=public as $$
declare gid uuid:=public.grupo_do_personagem_v101(personagem_alvo);
begin
 if gid is null then return public.vontade_humana_ativa_base_v100(personagem_alvo); end if;
 return exists(select 1 from public.ghoul_vontade_v92 s join public.personagens p on p.id=s.personagem_id
 where p.id=personagem_alvo and p.raca='Ghoul' and p.etapa_raca>=2 and s.grupo_ativo_v101=gid
 and s.rodada_ativa=s.rodada and s.dado>=17);
end $$;

create or replace function public.contar_rodada_grupo_v101()
returns trigger language plpgsql security definer set search_path=public as $$
declare ordem_antiga integer;ordem_nova integer;
begin
 if new.rpg<>'abismo' or new.modo is distinct from 'facilitado' or not new.ativo then return new; end if;
 if new.fase='acao' and new.turno_participante_id is not null and
 (old.fase='iniciativa' or new.turno_participante_id is distinct from old.turno_participante_id) then
  if old.fase<>'iniciativa' then
   select ordem into ordem_antiga from public.confronto_participantes_v71 where id=old.turno_participante_id;
   select ordem into ordem_nova from public.confronto_participantes_v71 where id=new.turno_participante_id;
   if ordem_nova<=ordem_antiga then
    new.rodada_racial_v101:=old.rodada_racial_v101+1;
    update public.ghoul_vontade_v92 s set rodada=s.rodada+1,rodada_ativa=null
    where exists(select 1 from public.confronto_participantes_v71 p where p.confronto_id=new.id and p.tipo='personagem' and p.referencia_id=s.personagem_id);
   end if;
  end if;
 end if;
 return new;
end $$;
drop trigger if exists contar_rodada_grupo_v101 on public.confrontos_grupo_v71;
create trigger contar_rodada_grupo_v101 before update on public.confrontos_grupo_v71 for each row execute function public.contar_rodada_grupo_v101();

create or replace function public.efeito_turno_grupo_v101()
returns trigger language plpgsql security definer set search_path=public as $$
declare p public.personagens;novo integer;san integer;vida integer;ev jsonb;
begin
 if new.rpg<>'abismo' or new.modo is distinct from 'facilitado' or not new.ativo or new.pausado or new.fase<>'acao' then return new; end if;
 select x.* into p from public.confronto_participantes_v71 a join public.personagens x on a.tipo='personagem' and a.referencia_id=x.id
 where a.id=new.turno_participante_id and not a.eliminado for update of x;
 if not found or p.raca is distinct from 'Ghoul' or p.vida_atual<=0 then return new; end if;
 insert into public.ghoul_grupo_turno_v101(confronto_id,rodada,personagem_id) values(new.id,new.rodada_racial_v101,p.id) on conflict do nothing;
 get diagnostics novo=row_count;if novo=0 then return new; end if;
 insert into public.ghoul_vontade_v92(personagem_id) values(p.id) on conflict do nothing;
 update public.ghoul_vontade_v92 set grupo_ativo_v101=new.id,confronto_ativo=null,contexto_livre=false,
 rodada_ativa=case when grupo_ativo_v101 is distinct from new.id then null else rodada_ativa end where personagem_id=p.id;
 vida:=least(p.vida_max,p.vida_atual+2);san:=p.sanidade_atual;
 if coalesce((p.estado_racial->>'kagune_ativa')::boolean,false) then
  if p.etapa_raca>=3 then san:=0;
  elsif not public.vontade_humana_ativa_v92(p.id) then san:=greatest(0,san-5); end if;
 end if;
 update public.personagens set vida_atual=vida,sanidade_atual=san where id=p.id;
 update public.ghoul_grupo_turno_v101 set perda_sanidade=greatest(0,p.sanidade_atual-san) where confronto_id=new.id and rodada=new.rodada_racial_v101 and personagem_id=p.id;
 ev:=jsonb_build_object('personagem_id',p.id,'ator_nome',p.nome,'rodada',new.rodada_racial_v101,'vida_recuperada',vida-p.vida_atual,'sanidade_perdida',greatest(0,p.sanidade_atual-san));
 insert into public.historico_confronto_grupo_v71(confronto_id,participante_id,tipo,titulo,detalhes) values(new.id,new.turno_participante_id,'turno-ghoul','Início de turno Ghoul',ev);
 return new;
end $$;
drop trigger if exists efeito_turno_grupo_v101 on public.confrontos_grupo_v71;
create trigger efeito_turno_grupo_v101 after update on public.confrontos_grupo_v71 for each row execute function public.efeito_turno_grupo_v101();

create or replace function public.obter_vontade_humana_v92(personagem_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare gid uuid:=public.grupo_do_personagem_v101(personagem_alvo);p public.personagens;s public.ghoul_vontade_v92;restante bigint;
begin
 if gid is null then return public.obter_vontade_humana_base_v100(personagem_alvo); end if;
 select * into p from public.personagens where id=personagem_alvo;
 if auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.'; end if;
 if p.raca is distinct from 'Ghoul' or coalesce(p.etapa_raca,0)<2 then return jsonb_build_object('possui',false,'ativa',false); end if;
 insert into public.ghoul_vontade_v92(personagem_id) values(p.id) on conflict do nothing;
 select * into s from public.ghoul_vontade_v92 where personagem_id=p.id;
 restante:=greatest(0,coalesce(s.ultima_tentativa+3-s.rodada,0));
 return jsonb_build_object('possui',true,'ativa',public.vontade_humana_ativa_v92(p.id),'rodada',s.rodada,'rodada_combate',(select rodada_racial_v101 from public.confrontos_grupo_v71 where id=gid),
 'recarga_restante',restante,'disponivel',restante=0,'dado',s.dado,'grupo_id',gid,'confronto_id',null,'pode_avancar',false);
end $$;
create or replace function public.ativar_vontade_humana_v92(personagem_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare gid uuid:=public.grupo_do_personagem_v101(personagem_alvo);g public.confrontos_grupo_v71;p public.personagens;s public.ghoul_vontade_v92;
 v_dado integer;devolvido integer:=0;perdido integer:=0;registro uuid;
begin
 if gid is null then return public.ativar_vontade_humana_base_v100(personagem_alvo); end if;
 select * into g from public.confrontos_grupo_v71 where id=gid for update;
 select * into p from public.personagens where id=personagem_alvo for update;
 if auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.'; end if;
 if p.raca is distinct from 'Ghoul' or coalesce(p.etapa_raca,0)<2 then raise exception 'Vontade Humana exige Três Kagunes ou superior.'; end if;
 if g.pausado or g.fase<>'acao' or not exists(select 1 from public.confronto_participantes_v71 a where a.id=g.turno_participante_id and a.tipo='personagem' and a.referencia_id=p.id) then raise exception 'Vontade Humana é uma ação: aguarde seu turno.'; end if;
 insert into public.ghoul_vontade_v92(personagem_id) values(p.id) on conflict do nothing;
 select * into s from public.ghoul_vontade_v92 where personagem_id=p.id for update;
 if s.ultima_tentativa+3>s.rodada then raise exception 'Vontade Humana em recarga.'; end if;
 v_dado:=floor(random()*20)::integer+1;
 update public.ghoul_vontade_v92 set ultima_tentativa=s.rodada,dado=v_dado,rodada_ativa=case when v_dado>=17 then s.rodada else null end,grupo_ativo_v101=gid,confronto_ativo=null,contexto_livre=false where personagem_id=p.id;
 if v_dado>=17 and p.etapa_raca<3 then
  select perda_sanidade into perdido from public.ghoul_grupo_turno_v101 where confronto_id=gid and rodada=g.rodada_racial_v101 and personagem_id=p.id and not reembolsado for update;
  devolvido:=least(coalesce(perdido,0),greatest(0,p.sanidade_max-p.sanidade_atual));
  if devolvido>0 then update public.personagens set sanidade_atual=sanidade_atual+devolvido where id=p.id; end if;
  update public.ghoul_grupo_turno_v101 set reembolsado=true where confronto_id=gid and rodada=g.rodada_racial_v101 and personagem_id=p.id;
 end if;
 insert into public.rolagens_campanha(personagem_id,usuario_id,rpg,campanha,jogador_nome,personagem_nome,faces,resultados,total,origem,critico,modificador)
 values(p.id,auth.uid(),p.rpg,p.campanha,'Vontade Humana',p.nome,20,array[v_dado],v_dado,'Vontade Humana · 1d20 puro · CD 17',v_dado=20,0) returning id into registro;
 update public.rolagens_campanha set total=v_dado,modificador=0 where id=registro;
 return public.obter_vontade_humana_v92(p.id)||jsonb_build_object('sucesso',v_dado>=17,'restaurado',devolvido,'dado',v_dado);
end $$;
create or replace function public.avancar_rodada_racial_v92(personagem_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
 if public.grupo_do_personagem_v101(personagem_alvo) is not null then raise exception 'O confronto em grupo controla as rodadas automaticamente.'; end if;
 return public.avancar_rodada_racial_base_v100(personagem_alvo);
end $$;

-- Autorização racial compartilhada. Só o servidor sorteia o teste de instinto.
create or replace function public.instinto_grupo_v101(p public.personagens,tipo text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare teste jsonb;
begin
 if p.raca is distinct from 'Ghoul' or p.rpg<>'abismo' or public.vontade_humana_ativa_v92(p.id) then return jsonb_build_object('permitida',true); end if;
 if p.sanidade_atual<=0 then return jsonb_build_object('permitida',false,'motivo','Sanidade zerada: o instinto impede esta ação.'); end if;
 if tipo in('habilidade','item') and p.etapa_raca=2 and coalesce((p.estado_racial->>'kagune_ativa')::boolean,false) then return jsonb_build_object('permitida',false,'motivo','Três Kagunes expostas: use Vontade Humana nesta rodada.'); end if;
 if tipo='kagune' and p.etapa_raca=2 and coalesce((p.estado_racial->>'kagune_ativa')::boolean,false) then teste:=public.testar_instinto_ghoul_v96(p,17,'recolher três Kagunes');
 elsif p.sanidade_atual<30 then teste:=public.testar_instinto_ghoul_v96(p,15,tipo); end if;
 return jsonb_build_object('permitida',coalesce((teste->>'sucesso')::boolean,true),'teste',teste,'motivo',case when not (teste->>'sucesso')::boolean then 'O instinto venceu o teste de Vontade.' else null end);
end $$;
create or replace function public.autorizar_acao_grupo_v101(personagem_alvo uuid,tipo text,habilidade_alvo uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare g public.confrontos_grupo_v71;p public.personagens;a public.confronto_participantes_v71;h public.habilidades_personagem;uso text:='acao';
begin
 select * into g from public.confrontos_grupo_v71 where id=public.grupo_do_personagem_v101(personagem_alvo) for update;
 select * into p from public.personagens where id=personagem_alvo for update;
 if p.id is null or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.'; end if;
 if g.id is null then raise exception 'Este personagem não está em grupo facilitado.'; end if;
 if tipo is null or tipo not in('habilidade','item','kagune') then raise exception 'Ação inválida.'; end if;
 select a0.* into a from public.confronto_participantes_v71 a0 where a0.confronto_id=g.id and a0.tipo='personagem' and a0.referencia_id=p.id and not a0.eliminado;
 if a.id is null then raise exception 'Combatente indisponível.'; end if;
 if tipo='habilidade' then
  select * into h from public.habilidades_personagem where id=habilidade_alvo and personagem_id=p.id;
  if not found or h.passiva or h.tipo_uso='passiva' then raise exception 'Habilidade não disponível.'; end if;uso:=h.tipo_uso;
 elsif tipo='kagune' then uso:='acao_reacao'; end if;
 if g.pausado or not ((g.fase='acao' and g.turno_participante_id=a.id and uso in('acao','acao_reacao')) or (g.fase='defesa' and g.alvo_id=a.id and uso in('reacao','acao_reacao'))) then raise exception 'Esta ação/reação não está disponível nesta fase.'; end if;
 if h.chave_racial='salto-kagune' and (p.raca is distinct from 'Ghoul' or p.etapa_raca<1 or not coalesce((p.estado_racial->>'kagune_ativa')::boolean,false)) then raise exception 'Salto de Kagune exige Duas Kagunes ou superior e Kagunes expostas.'; end if;
 return public.instinto_grupo_v101(p,tipo)||jsonb_build_object('aplica',true);
end $$;
create or replace function public.alternar_kagune(personagem_alvo uuid,teste_aprovado boolean default false)
returns jsonb language plpgsql security definer set search_path=public as $$
begin
 if public.grupo_do_personagem_v101(personagem_alvo) is not null then raise exception 'No grupo facilitado, use o controle de Kagune V101.'; end if;
 return public.alternar_kagune_base_v100(personagem_alvo,teste_aprovado);
end $$;
create or replace function public.controlar_kagune_grupo_v101(personagem_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare permissao jsonb;
begin
 permissao:=public.autorizar_acao_grupo_v101(personagem_alvo,'kagune');
 if not (permissao->>'permitida')::boolean then return permissao; end if;
 return public.alternar_kagune_base_v94(personagem_alvo,true)||permissao;
end $$;

-- Uma resolução única fecha o golpe pendente, inclusive na reação Salto de Kagune.
create or replace function public.registrar_rolagem_grupo_v101(p public.confronto_participantes_v71,pericia text,dados integer[],total integer,bonus integer)
returns uuid language plpgsql security definer set search_path=public as $$
declare g public.confrontos_grupo_v71;rid uuid;nome_ator text;
begin
 select * into g from public.confrontos_grupo_v71 where id=p.confronto_id;
 if p.tipo='personagem' then select nome into nome_ator from public.personagens where id=p.referencia_id;
 else select nome into nome_ator from public.npcs_monstros where id=p.referencia_id;end if;
 insert into public.rolagens_campanha(personagem_id,npc_id,usuario_id,rpg,campanha,jogador_nome,personagem_nome,faces,resultados,total,origem,critico,modificador)
 values(case when p.tipo='personagem' then p.referencia_id end,case when p.tipo='npc' then p.referencia_id end,auth.uid(),g.rpg::public.rpg_nome,g.campanha,'Combatente',nome_ator,20,dados,total,pericia,20=any(dados),bonus) returning id into rid;
 update public.rolagens_campanha r set total=registrar_rolagem_grupo_v101.total,modificador=bonus where id=rid;
 return rid;
end $$;
create or replace function public.resolver_golpe_grupo_v101(g public.confrontos_grupo_v71,p public.confronto_participantes_v71,pericia text,defesa_total integer,defesa_dados integer[],automatico boolean default false,teste jsonb default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare atacante public.confronto_participantes_v71;forca integer;dado integer:=0;dano integer:=0;antes integer;vida_antes integer;depois integer;vida integer;acertou boolean;prox uuid;ev jsonb;eid uuid:=gen_random_uuid();vencedor text;rp public.personagens;
begin
 select * into atacante from public.confronto_participantes_v71 where id=g.atacante_id;
 acertou:=not automatico and (pericia not in('Esquiva','Bloqueio') or defesa_total<g.ataque_total);
 if p.tipo='personagem' then select defesa,vida_atual into antes,vida_antes from public.personagens where id=p.referencia_id for update;
 else select defesa,vida_atual into antes,vida_antes from public.npcs_monstros where id=p.referencia_id for update; end if;
 if acertou then
  if atacante.tipo='personagem' then select * into rp from public.personagens where id=atacante.referencia_id;forca:=greatest(0,rp.forca+coalesce((public.bonus_ghoul_v96(rp)->>'forca')::integer,0));
  else select greatest(0,n.forca) into forca from public.npcs_monstros n where n.id=atacante.referencia_id; end if;
  dado:=floor(random()*case g.ataque_pericia when 'HtH' then 4 when 'Combate com haste' then 10 else 6 end)::integer+1;dano:=dado+coalesce(forca,0);
 end if;
 depois:=greatest(0,antes-dano);vida:=greatest(0,vida_antes-greatest(0,dano-antes));
 if p.tipo='personagem' then update public.personagens set defesa=depois,vida_atual=vida where id=p.referencia_id;
 else update public.npcs_monstros set defesa=depois,vida_atual=vida where id=p.referencia_id; end if;
 update public.confronto_participantes_v71 q set eliminado=true where q.confronto_id=g.id and ((q.tipo='personagem' and exists(select 1 from public.personagens x where x.id=q.referencia_id and (x.vida_atual<=0 or (x.sanidade_atual<=0 and x.raca is distinct from 'Ghoul')))) or (q.tipo='npc' and exists(select 1 from public.npcs_monstros x where x.id=q.referencia_id and (x.vida_atual<=0 or x.sanidade_atual<=0))));
 prox:=public.proximo_turno_v71(g.id,g.atacante_id);
 ev:=jsonb_build_object('evento_id',eid,'tipo','resolucao','atacante_id',atacante.id,'defensor_id',p.id,
 'atacante_nome',coalesce((select nome from public.personagens where id=atacante.referencia_id),(select nome from public.npcs_monstros where id=atacante.referencia_id)),
 'defensor_nome',coalesce((select nome from public.personagens where id=p.referencia_id),(select nome from public.npcs_monstros where id=p.referencia_id)),
 'ataque_pericia',g.ataque_pericia,'ataque_total',g.ataque_total,'ataque_dados',g.ultimo_evento->'dados','ataque_bonus',g.ultimo_evento->'bonus','defesa',pericia,'defesa_total',defesa_total,'dados',defesa_dados,'defesa_bonus',defesa_total-(select max(d) from unnest(defesa_dados)d),
 'acertou',acertou,'esquiva_automatica',automatico,'diferenca',case when automatico or pericia not in('Esquiva','Bloqueio') then null else abs(g.ataque_total-defesa_total) end,
 'dano',dano,'dano_dado',dado,'dano_defesa',antes-depois,'dano_vida',vida_antes-vida,'teste_instinto',teste,'rodada',g.rodada_racial_v101);
 if not exists(select 1 from public.confronto_participantes_v71 where confronto_id=g.id and equipe='aliados' and not eliminado) then vencedor:='inimigos';
 elsif not exists(select 1 from public.confronto_participantes_v71 where confronto_id=g.id and equipe='inimigos' and not eliminado) then vencedor:='aliados'; end if;
 ev:=ev||jsonb_build_object('vencedor_equipe',vencedor);
 update public.confrontos_grupo_v71 set fase=case when vencedor is null then 'acao' else 'encerrado' end,ativo=vencedor is null,
 turno_participante_id=case when vencedor is null then prox else null end,atacante_id=null,alvo_id=null,ataque_pericia=null,ataque_total=null,ultimo_evento=ev,versao=versao+1,atualizado_em=now() where id=g.id;
 insert into public.historico_confronto_grupo_v71(id,confronto_id,participante_id,tipo,titulo,detalhes) values(eid,g.id,p.id,'resolucao',pericia,ev);
 return ev;
end $$;

create or replace function public.rolar_confronto_grupo_v71(confronto_alvo uuid,participante_alvo uuid,pericia text,alvo_participante uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare g public.confrontos_grupo_v71;p public.confronto_participantes_v71;alvo public.confronto_participantes_v71;x public.personagens;attr integer;bonus integer:=0;dados integer[]:='{}';d integer;melhor integer:=0;total integer;ev jsonb;eid uuid:=gen_random_uuid();prox uuid;teste jsonb;perm jsonb;rb jsonb;vencedor record;
begin
 select * into g from public.confrontos_grupo_v71 where id=confronto_alvo and ativo for update;
 if not found or g.pausado then raise exception 'Confronto indisponível ou pausado.'; end if;
 if g.rpg<>'abismo' or g.modo is distinct from 'facilitado' then return public.rolar_confronto_grupo_base_v100(confronto_alvo,participante_alvo,pericia,alvo_participante); end if;
 select * into p from public.confronto_participantes_v71 where id=participante_alvo and confronto_id=g.id and not eliminado;
 if not found or auth.uid() is null or not public.pode_controlar_participante_v71(p) then raise exception 'Sem autorização.'; end if;
 if pericia is null or pericia not in('Furtividade','Iniciativa','Investigação','Medicina','Percepção','Pontaria','Esquiva','Bloqueio','HtH','Esgrima','Combate com haste','Sobrevivência','Vontade','Sem defesa') then raise exception 'Perícia inválida.'; end if;
 if not ((g.fase='iniciativa' and pericia='Iniciativa' and p.iniciativa is null) or (g.fase='acao' and g.turno_participante_id=p.id) or (g.fase='defesa' and g.alvo_id=p.id)) then raise exception 'Esta ação não está disponível para você agora.'; end if;
 if p.tipo='personagem' then
  select * into x from public.personagens where id=p.referencia_id for update;
  attr:=case when pericia in('HtH','Bloqueio','Combate com haste') then x.forca when pericia in('Pontaria','Esgrima','Esquiva','Iniciativa','Furtividade') then x.agilidade when pericia in('Investigação','Medicina','Sobrevivência') then x.apt_magica else x.presenca end;
  if x.raca='Ghoul' then
   rb:=public.bonus_ghoul_v96(x);
   attr:=attr+coalesce((rb->>case when pericia in('HtH','Bloqueio','Combate com haste') then 'forca' when pericia in('Pontaria','Esgrima','Esquiva','Iniciativa','Furtividade') then 'agilidade' when pericia in('Investigação','Medicina','Sobrevivência') then 'apt_magica' else 'presenca' end)::integer,0);
   bonus:=coalesce((x.bonus_pericias->>pericia)::integer,0)+coalesce((rb->>pericia)::integer,0);
   if g.fase='defesa' then perm:=public.instinto_grupo_v101(x,'defesa');teste:=perm->'teste';if not (perm->>'permitida')::boolean then return public.resolver_golpe_grupo_v101(g,p,'Sem defesa',0,'{}',false,teste); end if; end if;
  end if;
 else select case when pericia in('HtH','Bloqueio','Combate com haste') then forca when pericia in('Pontaria','Esgrima','Esquiva','Iniciativa') then agilidade when pericia in('Investigação','Medicina','Sobrevivência') then apt_magica else presenca end into attr from public.npcs_monstros where id=p.referencia_id; end if;
 if g.fase='defesa' and pericia='Sem defesa' then return public.resolver_golpe_grupo_v101(g,p,'Sem defesa',0,'{}',false,teste); end if;
 for i in 1..least(5,greatest(1,coalesce(attr,1))) loop d:=floor(random()*20)::integer+1;dados:=array_append(dados,d);melhor:=greatest(melhor,d); end loop;total:=melhor+bonus;
 perform public.registrar_rolagem_grupo_v101(p,pericia,dados,total,bonus);
 ev:=jsonb_build_object('evento_id',eid,'tipo',case when g.fase='iniciativa' then 'iniciativa' when pericia in('HtH','Pontaria','Esgrima','Combate com haste') then 'ataque' else 'pericia' end,'ator_id',p.id,'ator_nome',coalesce(x.nome,(select nome from public.npcs_monstros where id=p.referencia_id)),'pericia',pericia,'total',total,'dados',dados,'bonus',bonus,'melhor',melhor,'rodada',g.rodada_racial_v101);
 if g.fase='defesa' then return public.resolver_golpe_grupo_v101(g,p,pericia,total,dados,false,teste); end if;
 if g.fase='iniciativa' then
  update public.confronto_participantes_v71 set iniciativa=total where id=p.id;
  if not exists(select 1 from public.confronto_participantes_v71 where confronto_id=g.id and iniciativa is null) then
   update public.confronto_participantes_v71 a set ordem=b.ord from(select id,row_number() over(order by iniciativa desc,agilidade desc,criado_em,id)::integer ord from public.confronto_participantes_v71 where confronto_id=g.id)b where a.id=b.id;
   select a.*,coalesce(px.nome,n.nome) nome into vencedor from public.confronto_participantes_v71 a left join public.personagens px on a.tipo='personagem' and a.referencia_id=px.id left join public.npcs_monstros n on a.tipo='npc' and a.referencia_id=n.id where a.confronto_id=g.id order by a.ordem limit 1;
   ev:=ev||jsonb_build_object('vencedor_nome',vencedor.nome,'vencedor_total',vencedor.iniciativa,'diferenca',vencedor.iniciativa-(select iniciativa from public.confronto_participantes_v71 where confronto_id=g.id and ordem=2));
   update public.confrontos_grupo_v71 set fase='acao',turno_participante_id=vencedor.id where id=g.id;
  end if;
 elsif pericia in('HtH','Pontaria','Esgrima','Combate com haste') then
  select * into alvo from public.confronto_participantes_v71 where id=alvo_participante and confronto_id=g.id and equipe<>p.equipe and not eliminado;
  if not found then raise exception 'Escolha um inimigo válido.'; end if;
  update public.confrontos_grupo_v71 set fase='defesa',atacante_id=p.id,alvo_id=alvo.id,ataque_pericia=pericia,ataque_total=total where id=g.id;
 else prox:=public.proximo_turno_v71(g.id,p.id);update public.confrontos_grupo_v71 set turno_participante_id=prox where id=g.id; end if;
 insert into public.historico_confronto_grupo_v71(id,confronto_id,participante_id,tipo,titulo,detalhes) values(eid,g.id,p.id,ev->>'tipo',pericia,ev);
 update public.confrontos_grupo_v71 set ultimo_evento=ev,versao=versao+1,atualizado_em=now() where id=g.id;return ev;
end $$;

create or replace function public.usar_salto_kagune_v101(habilidade_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare h public.habilidades_personagem;p public.personagens;gid uuid;g public.confrontos_grupo_v71;a public.confronto_participantes_v71;perm jsonb;c public.confrontos;lado text;prox text;bonus integer;retorno text;ev jsonb;
begin
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 select * into p from public.personagens where id=h.personagem_id;
 if h.id is null or h.chave_racial is distinct from 'salto-kagune' or h.origem_habilidade is distinct from 'racial' or p.raca is distinct from 'Ghoul' or p.etapa_raca<1 or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Salto de Kagune não disponível nesta ficha.'; end if;
 gid:=public.grupo_do_personagem_v101(p.id);
 if gid is not null then
  select * into g from public.confrontos_grupo_v71 where id=gid for update;
  select * into a from public.confronto_participantes_v71 where confronto_id=gid and tipo='personagem' and referencia_id=p.id;
  perm:=public.autorizar_acao_grupo_v101(p.id,'habilidade',h.id);
  if not (perm->>'permitida')::boolean then return perm; end if;
  if g.fase='defesa' then return public.resolver_golpe_grupo_v101(g,a,'Salto de Kagune',null,'{}',true,perm->'teste')||jsonb_build_object('permitida',true); end if;
  return jsonb_build_object('permitida',true,'tipo','salto','ator_nome',p.nome,'mensagem','Salto preparado como ação de deslocamento; alcance narrado pelo Mestre.');
 end if;
 select * into c from public.confrontos where ativo and (personagem_a_id=p.id or personagem_b_id=p.id) order by criado_em desc limit 1 for update;
 if c.id is null or c.modo_combate is distinct from 'facilitado' then raise exception 'Use a reação Salto em um confronto facilitado ativo.'; end if;
 perm:=public.autorizar_acao_ghoul_v96(p.id,'habilidade',h.id);if not (perm->>'permitida')::boolean then return perm; end if;
 if c.fase_turno<>'defesa' then return jsonb_build_object('permitida',true,'tipo','salto','ator_nome',p.nome,'mensagem','Salto preparado como ação de deslocamento.'); end if;
 lado:=case when c.personagem_a_id=p.id then 'a' else 'b' end;
 if c.bonus_restantes>1 then prox:=c.turno_lado;bonus:=c.bonus_restantes-1;retorno:=c.bonus_retorno_lado;
 elsif c.bonus_restantes=1 then prox:=c.bonus_retorno_lado;bonus:=0;
 else prox:=lado;bonus:=0;end if;
 ev:=jsonb_build_object('tipo','resolucao','defensor_nome',p.nome,'defesa_pericia','Salto de Kagune','ataque_total',c.ataque_resultado,'esquiva_automatica',true,'acertou',false,'dano',0,'dano_defesa',0,'dano_vida',0,'motivo','Salto de Kagune evitou o golpe sem rolagem de defesa.');
 update public.confrontos set fase_turno='ataque',turno_lado=prox,bonus_restantes=bonus,bonus_retorno_lado=retorno,ataque_pericia=null,ataque_resultado=null,ultimo_evento=ev,versao=versao+1 where id=c.id;return ev||jsonb_build_object('permitida',true);
end $$;
create or replace function public.estado_confronto_grupo_v71(confronto_alvo uuid default null,ator_tipo text default null,ator_id uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare resultado jsonb;
begin
 resultado:=public.estado_confronto_grupo_base_v100(confronto_alvo,ator_tipo,ator_id);
 if resultado is null then return null; end if;
 return resultado||jsonb_build_object('versao_regras',101,'participantes',(select jsonb_agg(j||jsonb_build_object('raca',p.raca,'etapa_raca',p.etapa_raca,'kagune_ativa',coalesce((p.estado_racial->>'kagune_ativa')::boolean,false))) from jsonb_array_elements(resultado->'participantes') j left join public.personagens p on j->>'tipo'='personagem' and p.id=(j->>'id')::uuid));
end $$;

-- Funções auxiliares não são RPCs públicas. RLS existente permanece habilitada.
revoke all on function public.grupo_do_personagem_v101(uuid),public.contar_rodada_grupo_v101(),public.efeito_turno_grupo_v101(),public.instinto_grupo_v101(public.personagens,text),public.resolver_golpe_grupo_v101(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb),public.vontade_humana_ativa_v92(uuid) from public,anon,authenticated;
revoke all on function public.registrar_rolagem_grupo_v101(public.confronto_participantes_v71,text,integer[],integer,integer) from public,anon,authenticated;
revoke all on function public.autorizar_acao_grupo_v101(uuid,text,uuid),public.controlar_kagune_grupo_v101(uuid),public.usar_salto_kagune_v101(uuid),public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid),public.estado_confronto_grupo_v71(uuid,text,uuid),public.obter_vontade_humana_v92(uuid),public.ativar_vontade_humana_v92(uuid),public.avancar_rodada_racial_v92(uuid),public.alternar_kagune(uuid,boolean) from public,anon;
grant execute on function public.autorizar_acao_grupo_v101(uuid,text,uuid),public.controlar_kagune_grupo_v101(uuid),public.usar_salto_kagune_v101(uuid),public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid),public.estado_confronto_grupo_v71(uuid,text,uuid),public.obter_vontade_humana_v92(uuid),public.ativar_vontade_humana_v92(uuid),public.avancar_rodada_racial_v92(uuid),public.alternar_kagune(uuid,boolean) to authenticated;
update public.habilidades_personagem set tipo_uso='acao_reacao',descricao='Utiliza as Kagunes expostas para saltar. Como reação, evita o golpe recebido sem rolagem de defesa. Respeita as restrições de Sanidade e Vontade Humana; alcance de deslocamento definido pelo Mestre.' where origem_habilidade='racial' and raca_origem='Ghoul' and chave_racial='salto-kagune';
notify pgrst,'reload schema';
commit;
select 101 as versao_instalada;
