-- V108. Instalar não reseta nenhuma ficha. A operação só ocorre pela RPC confirmada do Mestre.
begin;
do $$ begin
 if to_regclass('public.historico_eventos') is null then raise exception 'O histórico da jornada precisa estar instalado antes da V108.';end if;
end $$;
alter table public.personagens add column if not exists historico_reset_em_v108 timestamptz;
create table if not exists public.resets_ficha_v108(
 id uuid primary key default gen_random_uuid(),personagem_id uuid not null references public.personagens(id) on delete cascade,
 solicitado_por uuid not null,rpg text not null,tentativa uuid not null,
 criado_em timestamptz not null default clock_timestamp(),ficha_antes jsonb not null,
 dados_antes jsonb not null default '{}'::jsonb,resultado jsonb,
 unique(solicitado_por,tentativa)
);
alter table public.resets_ficha_v108 enable row level security;
revoke all on public.resets_ficha_v108 from public,anon,authenticated;
create or replace function public.proteger_reset_ficha_v108()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 if ((tg_op='INSERT' and new.historico_reset_em_v108 is not null) or (tg_op='UPDATE' and new.historico_reset_em_v108 is distinct from old.historico_reset_em_v108))
 and (auth.uid() is null or public.usuario_e_mestre(new.rpg) is not true) then raise exception 'Somente o Mestre pode marcar um reset de ficha.';end if;
 return new;
end $$;
revoke all on function public.proteger_reset_ficha_v108() from public,anon,authenticated;
drop trigger if exists proteger_reset_ficha_v108 on public.personagens;
create trigger proteger_reset_ficha_v108 before insert or update on public.personagens for each row execute function public.proteger_reset_ficha_v108();

create or replace function public.resetar_ficha_mestre_v108(personagem_alvo uuid,confirmacao text,tentativa uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;b public.resets_ficha_v108;token uuid:=coalesce(tentativa,gen_random_uuid());
 tabela text;dados jsonb:='{}'::jsonb;linhas jsonb;hist integer:=0;rolagens integer:=0;reset_em timestamptz;
begin
 if auth.uid() is null then raise exception 'Sem autorização de Mestre.';end if;
 select * into p from public.personagens where id=personagem_alvo for update;
 if p.id is null or public.usuario_e_mestre(p.rpg) is not true then raise exception 'Somente o Mestre deste RPG pode resetar a ficha.';end if;
 if confirmacao is distinct from 'RESETAR' then raise exception 'Digite RESETAR para confirmar.';end if;
 select * into b from public.resets_ficha_v108 where solicitado_por=auth.uid() and resets_ficha_v108.tentativa=token;
 if found then
  if b.personagem_id<>p.id then raise exception 'Esta tentativa pertence a outra ficha.';end if;
  return b.resultado||jsonb_build_object('personagem',to_jsonb(p));
 end if;
 if exists(select 1 from public.confrontos where ativo and (personagem_a_id=p.id or personagem_b_id=p.id))
 or exists(select 1 from public.confrontos_grupo_v71 g join public.confronto_participantes_v71 a on a.confronto_id=g.id where g.ativo and a.tipo='personagem' and a.referencia_id=p.id) then
  raise exception 'Encerre o confronto desta ficha antes de resetá-la.';
 end if;
 -- Cópias privadas para recuperação administrativa. Não limpa históricos compartilhados dos confrontos.
 foreach tabela in array array['historico_eventos','rolagens_campanha','habilidades_personagem','ghoul_vontade_v92','ghoul_turno_v92','ghoul_grupo_turno_v101','ghoul_saltos_v104','vampiro_estado_v106','vampiro_usos_v106','vampiro_turnos_v106','vampiro_tentativas_v106','vampiro_golpes_v107','vampiro_qualidade_v107'] loop
  if to_regclass('public.'||tabela) is not null then
   execute format('select coalesce(jsonb_agg(to_jsonb(x)),''[]''::jsonb) from public.%I x where personagem_id=$1',tabela) into linhas using p.id;
   dados:=dados||jsonb_build_object(tabela,linhas);
  end if;
 end loop;
 insert into public.resets_ficha_v108(personagem_id,solicitado_por,rpg,tentativa,ficha_antes,dados_antes)
 values(p.id,auth.uid(),p.rpg::text,token,to_jsonb(p),dados) returning * into b;
 foreach tabela in array array['ghoul_vontade_v92','ghoul_turno_v92','ghoul_grupo_turno_v101','ghoul_saltos_v104','vampiro_estado_v106','vampiro_usos_v106','vampiro_turnos_v106','vampiro_tentativas_v106','vampiro_golpes_v107','vampiro_qualidade_v107'] loop
  if to_regclass('public.'||tabela) is not null then execute format('delete from public.%I where personagem_id=$1',tabela) using p.id;end if;
 end loop;
 -- Primeiro encerra a raça para respeitar as proteções de recuperação de Sanidade Uchiha/Ghoul.
 update public.personagens set origem=null,raca=null,etapa_raca=0,estado_racial='{}'::jsonb,sessao_racial=0 where id=p.id;
 delete from public.habilidades_personagem where personagem_id=p.id and origem_habilidade in('racial','copiada');
 update public.habilidades_personagem set ativa=false where personagem_id=p.id and ativa;
 reset_em:=clock_timestamp();
 update public.personagens set nivel=0,experiencia=0,agilidade=0,forca=0,apt_magica=0,presenca=0,resistencia=0,pontos_atributo=5,
 bonus_pericias='{}'::jsonb,vida_atual=15,vida_max=15,energia_atual=0,energia_max=0,sanidade_atual=100,sanidade_max=100,defesa=10,
 estado_racial='{}'::jsonb,historico_reset_em_v108=reset_em where id=p.id returning * into p;
 -- Limpa por último: inclui os eventos gerados pelos gatilhos do próprio reset.
 delete from public.historico_eventos where personagem_id=p.id;get diagnostics hist=row_count;
 if to_regclass('public.rolagens_campanha') is not null then delete from public.rolagens_campanha where personagem_id=p.id;get diagnostics rolagens=row_count;end if;
 b.resultado:=jsonb_build_object('versao',108,'personagem',to_jsonb(p),'backup_id',b.id,'historico_apagado',hist,'rolagens_apagadas',rolagens,
 'mensagem','Ficha resetada: 5 pontos iniciais, sem origem ou raça e com histórico limpo. Identidade, textos, inventário e habilidades comuns preservados.');
 update public.resets_ficha_v108 set resultado=b.resultado where id=b.id;
 return b.resultado;
end $$;
revoke all on function public.resetar_ficha_mestre_v108(uuid,text,uuid) from public,anon;
grant execute on function public.resetar_ficha_mestre_v108(uuid,text,uuid) to authenticated;
create or replace function public.obter_backup_reset_v108(reset_alvo uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare b public.resets_ficha_v108;p public.personagens;
begin
 select * into b from public.resets_ficha_v108 where id=reset_alvo;
 select * into p from public.personagens where id=b.personagem_id;
 if b.id is null or p.id is null or auth.uid() is null or public.usuario_e_mestre(p.rpg) is not true then raise exception 'Sem autorização para esta cópia de segurança.';end if;
 return to_jsonb(b);
end $$;
revoke all on function public.obter_backup_reset_v108(uuid) from public,anon;
grant execute on function public.obter_backup_reset_v108(uuid) to authenticated;
notify pgrst,'reload schema';
commit;
