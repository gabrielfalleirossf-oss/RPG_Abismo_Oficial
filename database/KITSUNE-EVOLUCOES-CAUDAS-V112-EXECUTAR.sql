-- V112 — Kitsune: evoluções substituem versões antigas; painel de caudas esclarecido.
-- Requer Kitsune V110 instalada. Não redefine caudas, feridas, reserva, inventário ou histórico.
-- Execute todo este arquivo. Em erro, a transação inteira é revertida.
begin;
do $$
begin
 if to_regclass('public.kitsune_catalogo_v110') is null then raise exception 'Instale a Kitsune V110/V111 antes desta correção V112.';end if;
end $$;
do $$
declare src text;novo text;
begin
 if to_regprocedure('public.sincronizar_valores_ficha()') is null then raise exception 'A função de atributos da ficha não foi encontrada. Confira a instalação V67.';end if;
 src:=pg_get_functiondef('public.sincronizar_valores_ficha()'::regprocedure);
 if position('ATRIBUTOS_V111' in src)=0 then
  novo:=regexp_replace(src,
   'if\s+total_atributos\s*>\s*limite_atributos\s+and\s+not\s+eh_mestre\s+then',
   'if total_atributos>limite_atributos and not eh_mestre and ('||chr(10)||
   '    new.rpg::text is distinct from ''abismo'' or tg_op=''INSERT'' or'||chr(10)||
   '    (new.agilidade,new.forca,new.apt_magica,new.presenca,new.resistencia,new.nivel,new.rpg)'||chr(10)||
   '    is distinct from (old.agilidade,old.forca,old.apt_magica,old.presenca,old.resistencia,old.nivel,old.rpg)'||chr(10)||
   '  ) then -- ATRIBUTOS_V111','i');
  if novo=src then raise exception 'Validação de atributos diferente da V67. A correção parou sem desativar proteções.';end if;
  execute novo;
 end if;
end $$;

-- Desde Seis Caudas (etapa 2), apenas a versão evoluída fica disponível.
update public.kitsune_catalogo_v110 set definicao=definicao||'{"max":1}'::jsonb
where chave in('hiraishin','raposas-flamejantes','raposa-traicoeira','protecao-raposa');

create or replace function public.sincronizar_habilidades_raciais(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
declare p public.personagens;d jsonb;h record;limite integer;
begin
 select * into p from public.personagens where id=personagem_alvo;
 if auth.uid() is not null and p.usuario_id is distinct from auth.uid() and public.usuario_e_mestre(p.rpg) is not true then raise exception 'Sem autorização.';end if;
 if p.rpg::text is distinct from 'abismo' or p.raca is distinct from 'Kitsune' then
  delete from public.kitsune_estado_v110 where personagem_id=p.id;delete from public.kitsune_tentativas_v110 where personagem_id=p.id;
  perform public.sincronizar_habilidades_base_v110(personagem_alvo);return;
 end if;
 limite:=case when p.etapa_raca>=3 then 9 when p.etapa_raca>=2 then 6 when p.etapa_raca>=1 then 4 else 2 end;
 insert into public.kitsune_estado_v110(personagem_id,caudas,capacidade) values(p.id,limite,limite) on conflict do nothing;
 update public.kitsune_estado_v110 set caudas=least(limite,caudas+greatest(0,limite-capacidade)),feridas=least(feridas,limite),capacidade=limite,forma=case when p.vida_atual<=0 and forma<>'jardim' then 'espirito' else forma end where personagem_id=p.id;
 for h in select * from public.kitsune_catalogo_v110 where (definicao->>'min')::integer<=coalesce(p.etapa_raca,0) and coalesce((definicao->>'max')::integer,2147483647)>=coalesce(p.etapa_raca,0) loop
  d:=h.definicao;
  insert into public.habilidades_personagem(personagem_id,nome,descricao,categoria_magica,tipo_uso,custo_magico,duracao,recarga,criado_por,origem_habilidade,raca_origem,etapa_minima,chave_racial,protegida,passiva)
  values(p.id,d->>'nome',d->>'descricao','tecnica',d->>'uso',(d->>'pm')::integer,d->>'duracao',d->>'recarga',p.usuario_id,'racial','Kitsune',(d->>'min')::integer,h.chave,true,d->>'uso'='passiva')
  on conflict(personagem_id,chave_racial) do update set nome=excluded.nome,descricao=excluded.descricao,tipo_uso=excluded.tipo_uso,custo_magico=excluded.custo_magico,duracao=excluded.duracao,recarga=excluded.recarga,origem_habilidade='racial',raca_origem='Kitsune',etapa_minima=excluded.etapa_minima,protegida=true,passiva=excluded.passiva;
 end loop;
 delete from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='racial' and (raca_origem is distinct from 'Kitsune' or not exists(select 1 from public.kitsune_catalogo_v110 c where c.chave=habilidades_personagem.chave_racial and (c.definicao->>'min')::integer<=coalesce(p.etapa_raca,0) and coalesce((c.definicao->>'max')::integer,2147483647)>=coalesce(p.etapa_raca,0)));
 delete from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='copiada';
 perform public.espelhar_kitsune_v110(p.id);
end $$;
revoke all on function public.sincronizar_habilidades_raciais(uuid) from public,anon;
grant execute on function public.sincronizar_habilidades_raciais(uuid) to authenticated;

create or replace function public.usar_kitsune_v110(habilidade_alvo uuid,alvo uuid default null,quantidade integer default 0,encerrar boolean default false,tentativa uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
#variable_conflict use_column
<<usar_kitsune_v110>>
declare h public.habilidades_personagem;p public.personagens;s public.kitsune_estado_v110;d jsonb;r jsonb;t public.personagens;ctx jsonb;token uuid:=coalesce(tentativa,gen_random_uuid());custo integer;caudas integer;cura integer:=0;transferir integer:=0;chave text;
begin
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 select * into p from public.personagens where id=h.personagem_id for update;
 if p.id is null or p.rpg::text<>'abismo' or p.raca is distinct from 'Kitsune' or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and public.usuario_e_mestre(p.rpg) is not true) then raise exception 'Sem autorização.';end if;
 select resultado into r from public.kitsune_tentativas_v110 where personagem_id=p.id and kitsune_tentativas_v110.tentativa=token;if found then return r||public.obter_kitsune_v110(p.id);end if;
 chave:=h.chave_racial;select definicao into d from public.kitsune_catalogo_v110 where kitsune_catalogo_v110.chave=usar_kitsune_v110.chave;
 if h.origem_habilidade is distinct from 'racial' or h.raca_origem is distinct from 'Kitsune' or d is null or p.etapa_raca<(d->>'min')::integer or p.etapa_raca>coalesce((d->>'max')::integer,2147483647) or d->>'uso'='passiva' then raise exception 'Habilidade indisponível nesta etapa.';end if;
 select * into s from public.kitsune_estado_v110 where personagem_id=p.id for update;if s.personagem_id is null then raise exception 'Sincronize a Kitsune V110.';end if;
 ctx:=public.contexto_salto_ghoul_v104(p.id);
 if ctx is not null and (coalesce((ctx->>'pausado')::boolean,false) or coalesce((ctx->>'votacao')::boolean,false) or ctx->>'fase' in('votacao','iniciativa','encerrado')) then raise exception 'Aguarde o início ou retorno do confronto.';end if;
 if coalesce(encerrar,false) then
  if chave<>'raposa-espiritual' or s.forma<>'raposa' then raise exception 'Não há forma de Raposa Espiritual para encerrar.';end if;
  update public.kitsune_estado_v110 set forma='corporal' where personagem_id=p.id;
 else
  if s.forma in('espirito','jardim') then raise exception 'Nesta forma, use o controle de Remanifestação ou aguarde o Jardim.';end if;
  if s.forma='raposa' then raise exception 'Encerre Raposa Espiritual antes de usar outras habilidades.';end if;
  if p.vida_atual<=0 then raise exception 'Personagem sem corpo: solicite ao Mestre o controle de Espírito Menor.';end if;
  if chave='remanifestacao' then raise exception 'A Reserva de Manifestação é alimentada pelo controle do Mestre, após confirmar a doação ou disputa.';end if;
  if (s.recargas->>chave)::integer>s.rodada then raise exception 'Habilidade em recarga por % rodada(s).',(s.recargas->>chave)::integer-s.rodada;end if;
  if d?'limite' and ctx is null then raise exception 'Inicie um confronto para controlar este limite.';end if;
  if d?'limite' and s.contexto=(ctx->>'id')::uuid and coalesce((s.usos->>chave)::integer,0)>=(d->>'limite')::integer then raise exception 'Limite de uso neste confronto atingido.';end if;
  if chave='jardim-almas' and s.jardim_sessao is not null and s.sessao<s.jardim_sessao+3 then raise exception 'Jardim em recarga até a sessão %.',s.jardim_sessao+3;end if;
  custo:=(d->>'pm')::integer;caudas:=(d->>'caudas')::integer;
  if chave='hiraishin-iryo' and quantidade>0 then
   caudas:=2;transferir:=quantidade;
   if quantidade>30 or quantidade>p.vida_atual then raise exception 'Transfira de 1 a 30 de Vida, sem ultrapassar a própria Vida atual.';end if;
  end if;
  if quantidade<0 then raise exception 'Quantidade inválida.';end if;
  if s.caudas-s.feridas<caudas then raise exception 'Caudas saudáveis insuficientes: exige %, disponíveis %.',caudas,greatest(0,s.caudas-s.feridas);end if;
  if p.energia_atual<custo then raise exception 'Energia Mágica insuficiente: exige %.',custo;end if;
  if chave in('protecao-raposa','blindagem-nove-caudas') or transferir>0 then
   -- A cura e o custo são confirmados na mesma transação.
   select * into t from public.personagens where id=coalesce(alvo,p.id) for update;
   if t.id is null or t.rpg is distinct from p.rpg or t.campanha is distinct from p.campanha then raise exception 'Alvo fora desta campanha.';end if;
   if t.vida_atual<=0 then raise exception 'Esta cura não ressuscita o alvo.';end if;
   if transferir>0 and t.id=p.id then raise exception 'Escolha outro personagem para transferir Vida.';end if;
   cura:=least(t.vida_max-t.vida_atual,case when transferir>0 then transferir else ceil(t.vida_max*case when chave='protecao-raposa' then 0.5 else 0.75 end)::integer end);
   if cura<=0 then raise exception 'A Vida do alvo já está no máximo.';end if;
   if transferir>0 and cura<transferir then raise exception 'Escolha no máximo % de Vida para não desperdiçar.',cura;end if;
   update public.personagens set vida_atual=vida_atual+cura where id=t.id;
  end if;
  update public.personagens set energia_atual=energia_atual-custo,vida_atual=vida_atual-transferir where id=p.id;
  update public.kitsune_estado_v110 set caudas=caudas-usar_kitsune_v110.caudas,
   forma=case when chave='raposa-espiritual' then 'raposa' when chave='jardim-almas' then 'jardim' when caudas-usar_kitsune_v110.caudas=0 then 'espirito' else forma end,
   recargas=case when d?'rodadas' then recargas||jsonb_build_object(chave,rodada+(d->>'rodadas')::integer) else recargas end,
   usos=(case when contexto is distinct from (ctx->>'id')::uuid then '{}'::jsonb else usos end)||case when d?'limite' then jsonb_build_object(chave,coalesce((case when contexto=(ctx->>'id')::uuid then usos else '{}'::jsonb end->>chave)::integer,0)+1) else '{}'::jsonb end,
   contexto=(ctx->>'id')::uuid,jardim_sessao=case when chave='jardim-almas' then sessao else jardim_sessao end,jardim_ate=case when chave='jardim-almas' then rodada+3 else jardim_ate end,bloqueio_sessao=case when chave='jardim-almas' then sessao+1 else bloqueio_sessao end
   where personagem_id=p.id;
 end if;
 perform public.espelhar_kitsune_v110(p.id);
 r:=public.obter_kitsune_v110(p.id)||jsonb_build_object('cura',cura,'mensagem',h.nome||' registrada. Custos e recargas atualizados; o Mestre conduz os efeitos narrativos.');
 insert into public.kitsune_tentativas_v110 values(p.id,token,r);return r;
end $$;
revoke all on function public.usar_kitsune_v110(uuid,uuid,integer,boolean,uuid) from public,anon;
grant execute on function public.usar_kitsune_v110(uuid,uuid,integer,boolean,uuid) to authenticated;


-- Atualiza somente o repertório racial das Kitsunes já existentes.
do $$
declare p record;
begin
 for p in select id from public.personagens where rpg::text='abismo' and raca='Kitsune' loop
  perform public.sincronizar_habilidades_raciais(p.id);
 end loop;
end $$;
notify pgrst,'reload schema';
commit;
