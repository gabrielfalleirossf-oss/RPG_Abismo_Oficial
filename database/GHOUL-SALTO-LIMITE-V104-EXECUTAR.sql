-- ABISMO V104: dois Saltos de Kagune por personagem e confronto.
-- Requer V103. Reaplicar não reinicia os usos. Nenhum confronto é criado/encerrado.
begin;
do $$ begin
 if to_regprocedure('public.definir_presenca_sangue_v103(uuid,boolean)') is null
 or to_regprocedure('public.usar_salto_kagune_v101(uuid)') is null then
   raise exception 'Instale a V103 (sobre a V101) antes da V104.';
 end if;
 if to_regprocedure('public.usar_salto_kagune_base_v103(uuid)') is null then
   alter function public.usar_salto_kagune_v101(uuid) rename to usar_salto_kagune_base_v103;
 end if;
 if to_regprocedure('public.sincronizar_habilidades_raciais_base_v103(uuid)') is null then
   alter function public.sincronizar_habilidades_raciais(uuid) rename to sincronizar_habilidades_raciais_base_v103;
 end if;
end $$;
revoke all on function public.usar_salto_kagune_base_v103(uuid),public.sincronizar_habilidades_raciais_base_v103(uuid) from public,anon,authenticated;

create table if not exists public.ghoul_saltos_v104 (
 tipo_confronto text not null check(tipo_confronto in('grupo','duelo')),
 confronto_id uuid not null,
 personagem_id uuid not null references public.personagens(id) on delete cascade,
 usos integer not null default 0 check(usos between 0 and 2),
 tentativas jsonb not null default '{}'::jsonb,
 primary key(tipo_confronto,confronto_id,personagem_id)
);
alter table public.ghoul_saltos_v104 enable row level security;
revoke all on public.ghoul_saltos_v104 from public,anon,authenticated;

create or replace function public.contexto_salto_ghoul_v104(personagem_alvo uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare g public.confrontos_grupo_v71;c public.confrontos;
begin
 select x.* into g from public.confrontos_grupo_v71 x join public.confronto_participantes_v71 a on a.confronto_id=x.id
 where x.ativo and x.rpg='abismo' and a.tipo='personagem' and a.referencia_id=personagem_alvo and not a.eliminado
 order by x.criado_em desc,x.id limit 1;
 if g.id is not null then return jsonb_build_object('tipo','grupo','id',g.id,'modo',g.modo,'fase',g.fase,'pausado',g.pausado);end if;
 select * into c from public.confrontos where ativo and rpg='abismo'
 and (personagem_a_id=personagem_alvo or personagem_b_id=personagem_alvo) order by criado_em desc,id limit 1;
 if c.id is not null then return jsonb_build_object('tipo','duelo','id',c.id,'modo',c.modo_combate,'fase',c.fase_turno,'pausado',coalesce(c.pausado,false),'votacao',c.fase_v60='votacao');end if;
 return null;
end $$;
revoke all on function public.contexto_salto_ghoul_v104(uuid) from public,anon,authenticated;

create or replace function public.obter_estado_ghoul_v104(personagem_alvo uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare p public.personagens;ctx jsonb;usados integer:=0;
begin
 select * into p from public.personagens where id=personagem_alvo;
 if p.id is null or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização para esta ficha.';end if;
 if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Ghoul' then return jsonb_build_object('versao',104,'aplica',false,'mestre',false);end if;
 ctx:=public.contexto_salto_ghoul_v104(p.id);
 if ctx is not null then select usos into usados from public.ghoul_saltos_v104 where tipo_confronto=ctx->>'tipo' and confronto_id=(ctx->>'id')::uuid and personagem_id=p.id;end if;
 usados:=coalesce(usados,0);
 return jsonb_build_object('versao',104,'aplica',true,'mestre',public.usuario_e_mestre(p.rpg),
 'personagem_id',p.id,'presenciando_sangue',p.presenciando_sangue_v103,'confronto',ctx,'limite',2,'usados',usados,'restantes',2-usados,'esgotado',ctx is not null and usados>=2);
end $$;
revoke all on function public.obter_estado_ghoul_v104(uuid) from public,anon;
grant execute on function public.obter_estado_ghoul_v104(uuid) to authenticated;

create or replace function public.usar_salto_kagune_v104(habilidade_alvo uuid,tentativa uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare h public.habilidades_personagem;p public.personagens;ctx jsonb;g public.confrontos_grupo_v71;c public.confrontos;
 ledger public.ghoul_saltos_v104;resultado jsonb;perm jsonb;chave text:=coalesce(tentativa,gen_random_uuid())::text;
begin
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 select * into p from public.personagens where id=h.personagem_id;
 if h.id is null or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg))
 or p.rpg is distinct from 'abismo' or p.raca is distinct from 'Ghoul' or coalesce(p.etapa_raca,0)<1
 or h.chave_racial is distinct from 'salto-kagune' or h.origem_habilidade is distinct from 'racial' then raise exception 'Salto de Kagune não disponível nesta ficha.';end if;
 ctx:=public.contexto_salto_ghoul_v104(p.id);
 -- Mesma ordem dos motores: confronto, personagem, contador.
 if ctx->>'tipo'='grupo' then
   select * into g from public.confrontos_grupo_v71 where id=(ctx->>'id')::uuid for update;
 elsif ctx->>'tipo'='duelo' then
   select * into c from public.confrontos where id=(ctx->>'id')::uuid for update;
 end if;
 select * into p from public.personagens where id=p.id for update;
 if ctx is distinct from public.contexto_salto_ghoul_v104(p.id) then raise exception 'O confronto mudou. Confira a ficha antes de tentar novamente.';end if;
 if ctx is not null then
   insert into public.ghoul_saltos_v104(tipo_confronto,confronto_id,personagem_id) values(ctx->>'tipo',(ctx->>'id')::uuid,p.id) on conflict do nothing;
   select * into ledger from public.ghoul_saltos_v104 where tipo_confronto=ctx->>'tipo' and confronto_id=(ctx->>'id')::uuid and personagem_id=p.id for update;
   if ledger.tentativas ? chave then return ledger.tentativas->chave;end if;
   if ledger.usos>=2 then raise exception 'Salto de Kagune esgotado: 2 de 2 usos neste confronto.';end if;
 end if;
 if not coalesce((p.estado_racial->>'kagune_ativa')::boolean,false) then raise exception 'Salto de Kagune exige Kagunes expostas.';end if;
 if p.vida_atual<=0 then raise exception 'Personagem fora de combate.';end if;
 if coalesce((ctx->>'pausado')::boolean,false) or coalesce((ctx->>'votacao')::boolean,false) or ctx->>'fase' in('votacao','iniciativa','encerrado') then raise exception 'Aguarde o início/retorno do confronto para usar o Salto.';end if;
 if ctx is not null and ctx->>'modo'='facilitado' then
   resultado:=public.usar_salto_kagune_base_v103(h.id);
 else
   perm:=public.instinto_grupo_v101(p,'habilidade');
   if not coalesce((perm->>'permitida')::boolean,false) then return perm;end if;
   resultado:=jsonb_build_object('permitida',true,'tipo','salto','ator_nome',p.nome,'mensagem',
     case when ctx is null then 'Salto preparado fora de confronto. Nenhum uso de combate foi consumido.' else 'Salto preparado como ação/reação no modo original; o Mestre conduz o efeito narrativo.' end);
 end if;
 if not coalesce((resultado->>'permitida')::boolean,false) then return resultado;end if;
 if ctx is null then return resultado||jsonb_build_object('usados',0,'restantes',2,'limite',2,'confronto',null);end if;
 resultado:=resultado||jsonb_build_object('usados',ledger.usos+1,'restantes',1-ledger.usos,'limite',2,'confronto',ctx);
 update public.ghoul_saltos_v104 set usos=usos+1,tentativas=tentativas||jsonb_build_object(chave,resultado)
 where tipo_confronto=ctx->>'tipo' and confronto_id=(ctx->>'id')::uuid and personagem_id=p.id;
 return resultado;
end $$;
revoke all on function public.usar_salto_kagune_v104(uuid,uuid) from public,anon;
grant execute on function public.usar_salto_kagune_v104(uuid,uuid) to authenticated;

-- Clientes antigos também respeitam o limite, sem acesso à implementação privada.
create or replace function public.usar_salto_kagune_v101(habilidade_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
begin return public.usar_salto_kagune_v104(habilidade_alvo,null);end $$;
revoke all on function public.usar_salto_kagune_v101(uuid) from public,anon;
grant execute on function public.usar_salto_kagune_v101(uuid) to authenticated;

create or replace function public.corrigir_salto_ghoul_v104(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 update public.habilidades_personagem set recarga='2 usos por confronto',descricao='Utiliza as Kagunes expostas para saltar como ação ou reação. Como reação no combate facilitado, evita o golpe recebido sem rolagem de defesa. Pode usar somente duas vezes por confronto, somando ações e reações; depois fica bloqueado até outro confronto. Respeita as restrições de Sanidade e Vontade Humana; o Mestre define o alcance do deslocamento.'
 where personagem_id=personagem_alvo and origem_habilidade='racial' and raca_origem='Ghoul' and chave_racial='salto-kagune'
 and (recarga is distinct from '2 usos por confronto' or descricao not like '%duas vezes por confronto%');
end $$;
revoke all on function public.corrigir_salto_ghoul_v104(uuid) from public,anon,authenticated;
create or replace function public.sincronizar_habilidades_raciais(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 perform public.sincronizar_habilidades_raciais_base_v103(personagem_alvo);
 perform public.corrigir_salto_ghoul_v104(personagem_alvo);
end $$;
revoke all on function public.sincronizar_habilidades_raciais(uuid) from public,anon;
grant execute on function public.sincronizar_habilidades_raciais(uuid) to authenticated;
do $$ declare p record;begin
 for p in select id from public.personagens where rpg='abismo' and raca='Ghoul' loop perform public.corrigir_salto_ghoul_v104(p.id);end loop;
end $$;
commit;
