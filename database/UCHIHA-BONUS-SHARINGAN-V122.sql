-- V122: bônus oculares dependem do Sharingan realmente ativo.
-- Complemento da V119/V121. Não altera atributos-base, recursos ou regras de outros clãs.
begin;
do $$begin
 if to_regprocedure('public.atributos_totais_v117(text,uuid)') is null
 or to_regprocedure('public.definir_uchiha_habilidade_v98(uuid,boolean)') is null
 or to_regprocedure('public.rolar_confronto_grupo_base_v106(uuid,uuid,text,uuid)') is null
 or to_regprocedure('public.acao_confronto_base_v106(uuid,text,uuid,text)') is null
 or to_regprocedure('public.origem_vampiro_v106(public.personagens)') is null then
  raise exception 'Instale as habilidades Uchiha V98 e o combate facilitado V119 antes da correção V122.';
 end if;
end $$;

create or replace function public.sharingan_ativo_v122(p public.personagens)
returns boolean language sql stable security definer set search_path=public as $$
 select p.rpg::text='abismo' and p.raca='Uchiha' and coalesce(p.etapa_raca,0)>=1 and exists(
 select 1 from public.habilidades_personagem h where h.personagem_id=p.id and h.origem_habilidade='racial'
 and h.raca_origem='Uchiha' and h.chave_racial='sharingan' and h.ativa is true and h.passiva is false and h.protegida is true)
$$;
create or replace function public.bonus_uchiha_v122(p public.personagens)
returns jsonb language sql stable security definer set search_path=public as $$
 select case when public.sharingan_ativo_v122(p) then jsonb_build_object('agilidade',3,'presenca',1,'Percepção',10,'Esquiva',6,'Bloqueio',6) else '{}'::jsonb end
$$;
create or replace function public.pericia_uchiha_v122(p public.personagens,nome text)
returns integer language sql stable security definer set search_path=public as $$
 select coalesce((p.bonus_pericias->>nome)::integer,(public.origem_vampiro_v106(p)->'pericias'->>nome)::integer,0)+coalesce((public.bonus_uchiha_v122(p)->>nome)::integer,0)
$$;
create or replace function public.atributo_pericia_uchiha_v122(nome text)
returns text language sql immutable set search_path=public as $$
 select case when nome in('HtH','Bloqueio','Combate com haste') then 'forca'
 when nome in('Pontaria','Esgrima','Esquiva','Iniciativa','Furtividade') then 'agilidade'
 when nome in('Investigação','Medicina','Sobrevivência') then 'apt_magica' else 'presenca' end
$$;

-- Guarda a implementação anterior inteira; outras raças continuam delegadas a ela.
do $$declare x record;src text;begin
 for x in select * from(values
 ('bonus_ghoul_v96','bonus_racial_base_v122','public.personagens'),
 ('atributos_totais_v117','atributos_totais_base_v122','text,uuid'))v(origem,destino,args) loop
  if to_regprocedure('public.'||x.destino||'('||x.args||')') is null then
   execute 'alter function public.'||x.origem||'('||x.args||') rename to '||x.destino;
   src:=pg_get_functiondef(to_regprocedure('public.'||x.destino||'('||x.args||')'));
   execute replace(src,x.origem||'.',x.destino||'.');
  end if;
 end loop;
end $$;
create or replace function public.bonus_ghoul_v96(p public.personagens)
returns jsonb language sql stable security definer set search_path=public as $$
 select case when p.rpg::text='abismo' and p.raca='Uchiha' then public.bonus_uchiha_v122(p) else public.bonus_racial_base_v122(p) end
$$;
create or replace function public.atributos_totais_v117(tipo_ator text,ator uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare p public.personagens;o jsonb;b jsonb;r jsonb:='{}';campo text;begin
 if tipo_ator='personagem' then select * into p from public.personagens where id=ator;end if;
 if p.rpg::text is distinct from 'abismo' or p.raca is distinct from 'Uchiha' then return public.atributos_totais_base_v122(tipo_ator,ator);end if;
 o:=public.origem_vampiro_v106(p)->'atributos';b:=public.bonus_uchiha_v122(p);
 foreach campo in array array['forca','agilidade','resistencia','presenca','apt_magica'] loop
  r:=r||jsonb_build_object(campo,coalesce((to_jsonb(p)->>campo)::int,0)+coalesce((o->>campo)::int,0)+coalesce((b->>campo)::int,0));
 end loop;return r;
end $$;
create or replace function public.obter_bonus_sharingan_v122(personagem_alvo uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare p public.personagens;b jsonb;begin
 select * into p from public.personagens where id=personagem_alvo;
 if p.id is null or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and public.usuario_e_mestre(p.rpg) is not true) then raise exception 'Sem autorização para consultar esta ficha.';end if;
 b:=public.bonus_uchiha_v122(p);
 return jsonb_build_object('versao',122,'personagem_id',p.id,'rpg',p.rpg,'raca',p.raca,'etapa',p.etapa_raca,
 'ativo',coalesce(public.sharingan_ativo_v122(p),false),'atributos',jsonb_build_object('agilidade',coalesce((b->>'agilidade')::int,0),'presenca',coalesce((b->>'presenca')::int,0)),
 'pericias',jsonb_build_object('Percepção',coalesce((b->>'Percepção')::int,0),'Esquiva',coalesce((b->>'Esquiva')::int,0),'Bloqueio',coalesce((b->>'Bloqueio')::int,0)));
end $$;

-- Amplia somente o ramo Uchiha do motor existente. Valida o ponto exato antes de
-- substituir; normaliza CRLF para aceitar o SQL Editor sem remover proteções.
do $$declare src text;alvo text;trecho text;begin
 src:=replace(pg_get_functiondef('public.rolar_confronto_grupo_base_v106(uuid,uuid,text,uuid)'::regprocedure),chr(13)||chr(10),chr(10));
 if position('--UCHIHA_GRUPO_V122' in src)=0 then
  alvo:=' else select case when pericia in(';
  if array_length(string_to_array(src,alvo),1)<>2 then raise exception 'Motor de grupo mudou: ponto Uchiha não reconhecido. Nenhuma alteração foi aplicada.';end if;
  trecho:=E' if x.rpg::text=\'abismo\' and x.raca=\'Uchiha\' then --UCHIHA_GRUPO_V122\n'
   ||E' attr:=(public.atributos_totais_v117(\'personagem\',x.id)->>public.atributo_pericia_uchiha_v122(pericia))::integer;\n'
   ||E' bonus:=public.pericia_uchiha_v122(x,pericia);\n'
   ||E' if g.fase=\'iniciativa\' then update public.confronto_participantes_v71 set agilidade=(public.atributos_totais_v117(\'personagem\',x.id)->>\'agilidade\')::integer where id=p.id;end if;\n end if;\n';
  -- O ponto está no ELSE do ramo personagem, imediatamente depois do END IF racial.
  src:=replace(src,alvo,trecho||alvo);execute src;
 end if;
 src:=replace(pg_get_functiondef('public.acao_confronto_base_v106(uuid,text,uuid,text)'::regprocedure),chr(13)||chr(10),chr(10));
 if position('--UCHIHA_DUELO_V122' in src)=0 then
  alvo:='rb:=public.bonus_ghoul_v96(p);bonus:=bonus+coalesce((rb->>pericia)::integer,0);';
  if array_length(string_to_array(src,alvo),1)<>2 then raise exception 'Motor de duelo mudou: ponto de bônus não reconhecido. Nenhuma alteração foi aplicada.';end if;
  src:=replace(src,alvo,alvo||E'\n if p.rpg::text=\'abismo\' and p.raca=\'Uchiha\' then --UCHIHA_DUELO_V122\n bonus:=public.pericia_uchiha_v122(p,pericia);agi_ator:=(public.atributos_totais_v117(\'personagem\',p.id)->>\'agilidade\')::integer;end if;\n');
  alvo:='agi_defensor:=agi_ator;';
  if array_length(string_to_array(src,alvo),1)<>2 then raise exception 'Motor de duelo mudou: ponto de atributos não reconhecido.';end if;
  trecho:=E'if exists(select 1 from public.personagens pu where pu.id=case c.turno_lado when \'a\' then c.personagem_a_id else c.personagem_b_id end and pu.rpg::text=\'abismo\' and pu.raca=\'Uchiha\') then\n'
   ||E' agi_atacante:=(public.atributos_totais_v117(\'personagem\',case c.turno_lado when \'a\' then c.personagem_a_id else c.personagem_b_id end)->>\'agilidade\')::integer;\n'
   ||E' forca_atacante:=(public.atributos_totais_v117(\'personagem\',case c.turno_lado when \'a\' then c.personagem_a_id else c.personagem_b_id end)->>\'forca\')::integer;end if;\n';
  src:=replace(src,alvo,trecho||alvo);execute src;
 end if;
end $$;

-- Mantém o validador de autorização existente. Ajusta só as novas rolagens Uchiha
-- de perícia (D20), depois dele; não reescreve o histórico nem aceita bônus do cliente.
create or replace function public.rolagem_uchiha_v122()
returns trigger language plpgsql security definer set search_path=public as $$
declare p public.personagens;n integer;campo text;begin
 if new.personagem_id is null or new.faces<>20 or new.origem is null or new.origem not in('Furtividade','Iniciativa','Investigação','Medicina','Percepção','Pontaria','Esquiva','Bloqueio','HtH','Esgrima','Combate com haste','Sobrevivência','Vontade') then return new;end if;
 select * into p from public.personagens where id=new.personagem_id;
 if p.rpg::text is distinct from 'abismo' or p.raca is distinct from 'Uchiha' then return new;end if;
 if auth.uid() is null or (p.usuario_id is distinct from auth.uid() and public.usuario_e_mestre(p.rpg) is not true) then raise exception 'Rolagem Uchiha sem autorização.';end if;
 campo:=public.atributo_pericia_uchiha_v122(new.origem);n:=least(5,greatest(1,(public.atributos_totais_v117('personagem',p.id)->>campo)::int));
 if cardinality(new.resultados) not between 1 and n then raise exception 'Quantidade de D20 incompatível com o atributo atual.';end if;
 new.modificador:=public.pericia_uchiha_v122(p,new.origem);new.total:=(select max(d) from unnest(new.resultados)d)+new.modificador;return new;
end $$;
drop trigger if exists zzzzzz_rolagem_uchiha_v122 on public.rolagens_campanha;
create trigger zzzzzz_rolagem_uchiha_v122 before insert on public.rolagens_campanha for each row execute function public.rolagem_uchiha_v122();

revoke all on function public.sharingan_ativo_v122(public.personagens),public.bonus_uchiha_v122(public.personagens),public.pericia_uchiha_v122(public.personagens,text),public.atributo_pericia_uchiha_v122(text),public.bonus_racial_base_v122(public.personagens),public.atributos_totais_base_v122(text,uuid),public.bonus_ghoul_v96(public.personagens),public.atributos_totais_v117(text,uuid),public.rolagem_uchiha_v122(),public.obter_bonus_sharingan_v122(uuid) from public,anon,authenticated;
grant execute on function public.obter_bonus_sharingan_v122(uuid) to authenticated;
notify pgrst,'reload schema';
commit;
