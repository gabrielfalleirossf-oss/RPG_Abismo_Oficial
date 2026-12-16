-- Abismo: Vida máxima = 15 + 5 × Resistência total. Não concede cura em updates.
begin;
create table if not exists public.vida_backup_v110(personagem_id uuid primary key references public.personagens(id) on delete cascade,antes jsonb not null,criado_em timestamptz default now());
alter table public.vida_backup_v110 enable row level security;
revoke all on public.vida_backup_v110 from public,anon,authenticated;
create or replace function public.resistencia_total_v110(p public.personagens)
returns integer language plpgsql stable security definer set search_path=public as $$
declare origem integer:=0;racial integer:=0;e integer:=coalesce(p.etapa_raca,0);
begin
 origem:=coalesce((public.origem_vampiro_v106(p)->'atributos'->>'resistencia')::integer,0);
 if p.raca='Ghoul' and (e>=3 or coalesce((p.estado_racial->>'kagune_ativa')::boolean,false)) then racial:=case when e>=2 then 3 when e>=1 then 1 else 0 end;
 elsif p.raca='Vampiro' then racial:=(case when e>=3 then 10 when e>=2 then 6 else 4 end)*case when e>=3 and coalesce((p.estado_racial->'vampiro'->>'eclipse')::boolean,false) then 2 else 1 end;
 elsif p.raca='Kitsune' then racial:=case when e>=2 then 8 when e>=1 then 4 else 2 end;
 end if;
 return greatest(0,coalesce(p.resistencia,0)+origem+racial);
end $$;
revoke all on function public.resistencia_total_v110(public.personagens) from public,anon,authenticated;
-- Mantém a Aptidão racial da Kitsune utilizável nos próprios custos de PM.
do $$ declare src text;novo text;begin
 src:=pg_get_functiondef('public.sincronizar_valores_ficha()'::regprocedure);
 if position('KITSUNE_PM_V110' in src)=0 then
  novo:=replace(src,'energia_calculada:=greatest(0,new.apt_magica+bonus_apt)*5;',
  'energia_calculada:=greatest(0,new.apt_magica+bonus_apt+case when new.rpg::text=''abismo'' and new.raca=''Kitsune'' then case when new.etapa_raca>=2 then 10 when new.etapa_raca>=1 then 4 else 3 end else 0 end)*5+case when new.rpg::text=''abismo'' and new.raca=''Kitsune'' and new.etapa_raca>=1 then 15 else 0 end; -- KITSUNE_PM_V110');
  if novo=src then raise exception 'A função de atributos mudou: confira a V67 antes de instalar Vida V110.';end if;
  execute novo;
 end if;
end $$;
create or replace function public.vida_resistencia_v110()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.rpg::text='abismo' then
  new.vida_max:=15+5*public.resistencia_total_v110(new);
  if tg_op='INSERT' then new.vida_atual:=new.vida_max;
  else new.vida_atual:=least(greatest(0,coalesce(new.vida_atual,0)),new.vida_max);end if;
 end if;
 return new;
end $$;
revoke all on function public.vida_resistencia_v110() from public,anon,authenticated;
drop trigger if exists zz_vida_resistencia_v110 on public.personagens;
create trigger zz_vida_resistencia_v110 before insert or update on public.personagens for each row execute function public.vida_resistencia_v110();
insert into public.vida_backup_v110(personagem_id,antes) select id,to_jsonb(p) from public.personagens p where rpg::text='abismo' on conflict do nothing;
update public.personagens set vida_max=15+5*public.resistencia_total_v110(personagens) where rpg::text='abismo' and vida_max is distinct from 15+5*public.resistencia_total_v110(personagens);
notify pgrst,'reload schema';
commit;
