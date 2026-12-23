-- V111: instalador completo corrigido. Execute em NOVA consulta no Supabase.
-- Preserva atributos, nível, XP, inventário e histórico; não concede cura.
begin;
-- V111: não revalida pontos já definidos pelo Mestre ao atualizar apenas recursos/estado.
-- Continua bloqueando criação ou mudanças de atributos/nível acima do limite pelo jogador.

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
notify pgrst,'reload schema';

-- Kitsune: custos e estados definidos no compêndio; resolução narrativa pelo Mestre.

do $$ begin
 if to_regprocedure('public.contexto_salto_ghoul_v104(uuid)') is null then raise exception 'Instale o combate V104 ou posterior.';end if;
 if to_regprocedure('public.sincronizar_habilidades_base_v110(uuid)') is null then alter function public.sincronizar_habilidades_raciais(uuid) rename to sincronizar_habilidades_base_v110;end if;
end $$;
revoke all on function public.sincronizar_habilidades_base_v110(uuid) from public,anon,authenticated;
create table if not exists public.kitsune_estado_v110(personagem_id uuid primary key references public.personagens(id) on delete cascade,caudas integer not null default 2 check(caudas between 0 and 9),feridas integer not null default 0 check(feridas between 0 and 9),forma text not null default 'corporal' check(forma in('corporal','raposa','espirito','jardim')),reserva integer not null default 0 check(reserva between 0 and 100),rodada integer not null default 1,sessao integer not null default 1,jardim_ate integer,jardim_sessao integer,bloqueio_sessao integer,contexto uuid,marcador text,recargas jsonb not null default '{}',usos jsonb not null default '{}');
create table if not exists public.kitsune_tentativas_v110(personagem_id uuid references public.personagens(id) on delete cascade,tentativa uuid,resultado jsonb not null,primary key(personagem_id,tentativa));
create table if not exists public.kitsune_catalogo_v110(chave text primary key,definicao jsonb not null);
alter table public.kitsune_estado_v110 add column if not exists capacidade integer not null default 2;
alter table public.kitsune_estado_v110 enable row level security;
alter table public.kitsune_tentativas_v110 enable row level security;
alter table public.kitsune_catalogo_v110 enable row level security;
revoke all on public.kitsune_estado_v110,public.kitsune_tentativas_v110,public.kitsune_catalogo_v110 from public,anon,authenticated;
insert into public.kitsune_catalogo_v110(chave,definicao) values
('natureza-espiritual','{"chave":"natureza-espiritual","nome":"Natureza Espiritual","min":0,"uso":"passiva","pm":0,"caudas":0,"duracao":"Enquanto Espírito Menor","recarga":"Automática","descricao":"Ao chegar a 0 de Vida, o corpo desaparece e assume Espírito Menor. Não pode atacar, defender nem usar habilidades comuns; imune a ataques físicos e vulnerável a magia, maldições e ataques espirituais. Pequenas barreiras e percepção espiritual são conduzidas pelo Mestre."}'::jsonb),
('remanifestacao','{"chave":"remanifestacao","nome":"Remanifestação","min":0,"uso":"acao","pm":0,"caudas":0,"duracao":"Até acumular 100","recarga":"Reserva de Manifestação","descricao":"Como Espírito Menor, acumule 100 de Energia na Reserva de Manifestação. Aliados escolhem quanto cedem. Contra inimigo, dispute Aptidão Mágica contra Vontade; vencendo, absorve 1d10. O Mestre confirma a disputa. Ao completar a reserva, retorna com uma cauda, 20% da Vida máxima e 0 de Energia Mágica."}'::jsonb),
('raposa-espiritual','{"chave":"raposa-espiritual","nome":"Raposa Espiritual","min":0,"uso":"acao","pm":0,"caudas":0,"duracao":"Até encerrar a forma","recarga":"Uma cauda por rodada","descricao":"Assume uma pequena raposa espiritual semitransparente para recuperar uma cauda por rodada. Não pode mover-se, atacar, defender ou usar outras habilidades nesta forma e recebe dano dobrado. Caudas feridas só se recuperam nesta forma durante um descanso completo."}'::jsonb),
('extincao-caudas','{"chave":"extincao-caudas","nome":"Extinção das Caudas","min":0,"uso":"passiva","pm":0,"caudas":0,"duracao":"Sem caudas","recarga":"Automática","descricao":"Quando fica sem caudas, entra imediatamente em Espírito Menor."}'::jsonb),
('nucleo-espiritual','{"chave":"nucleo-espiritual","nome":"Núcleo Espiritual","min":0,"uso":"passiva","pm":0,"caudas":0,"duracao":"Permanente","recarga":"Condicional","descricao":"As caudas são extensões físicas da alma. Ataques direcionados a elas recebem -5 no resultado, causam o dobro do dano final e são considerados espirituais. O Mestre confirma a direção e aplicação do golpe."}'::jsonb),
('ferimento-espiritual','{"chave":"ferimento-espiritual","nome":"Ferimento Espiritual","min":0,"uso":"passiva","pm":0,"caudas":0,"duracao":"Até descanso completo","recarga":"Condicional","descricao":"Um único ataque dirigido a uma cauda que retire pelo menos 30% da Vida máxima a deixa ferida: ela não pode ser sacrificada nem alimentar habilidades. Recupera-se assumindo Raposa Espiritual durante descanso completo. O Mestre marca a lesão e confirma o descanso."}'::jsonb),
('raposas-flamejantes','{"chave":"raposas-flamejantes","nome":"Raposas Flamejantes","min":0,"uso":"acao","pm":0,"caudas":1,"duracao":"Instantânea","recarga":"Sem recarga","descricao":"Sacrifica uma cauda para manifestar uma raposa de chamas que explode ao tocar o inimigo, causando 2d4 + Aptidão Mágica. Alvo, acerto e aplicação do dano são conduzidos pelo Mestre."}'::jsonb),
('hiraishin','{"chave":"hiraishin","nome":"Hiraishin","min":0,"uso":"acao","pm":10,"caudas":0,"duracao":"Instantânea","recarga":"4 rodadas","descricao":"Com permissão consciente, marca uma criatura de espírito compatível e teleporta-se até ela por 10 de Energia Mágica. Recarga de quatro rodadas. O Mestre confirma o vínculo, o destino e as exceções narrativas.","rodadas":4}'::jsonb),
('raposa-traicoeira','{"chave":"raposa-traicoeira","nome":"Raposa Traiçoeira","min":1,"uso":"acao","pm":0,"caudas":1,"duracao":"Conduzida pelo Mestre","recarga":"Sem recarga","descricao":"Sacrifica uma cauda para criar uma ilusão que afeta visão e audição do inimigo. Alvo, resistência e duração são conduzidos pelo Mestre."}'::jsonb),
('protecao-raposa','{"chave":"protecao-raposa","nome":"Proteção da Raposa","min":1,"uso":"acao","pm":0,"caudas":3,"duracao":"Instantânea","recarga":"1 uso por confronto","descricao":"Sacrifica três caudas para curar 50% da Vida máxima de um aliado ou de si própria, sem ultrapassar o máximo. Uma vez por confronto.","limite":1}'::jsonb),
('tempestade-flamejante','{"chave":"tempestade-flamejante","nome":"Raposa da Tempestade Flamejante","min":2,"uso":"acao","pm":0,"caudas":2,"duracao":"Dano e paralisia de 1 turno","recarga":"4 rodadas","descricao":"Sacrifica duas caudas para manifestar uma grande raposa de chamas azuis e raios. Causa 4d8 + Aptidão Mágica e paralisa por um turno. Uma vez a cada quatro rodadas. O Mestre resolve acerto, dano e paralisia.","rodadas":4}'::jsonb),
('hiraishin-iryo','{"chave":"hiraishin-iryo","nome":"Hiraishin Iryo","min":2,"uso":"acao","pm":15,"caudas":0,"duracao":"Instantânea","recarga":"4 rodadas","descricao":"Com permissão consciente, marca espíritos compatíveis. Por 15 de Energia Mágica, teleporta-se ao marcado. Alternativamente, sacrifica duas caudas e transfere até 30 da própria Vida ao marcado. Recarga de quatro rodadas.","rodadas":4}'::jsonb),
('mundo-mentira','{"chave":"mundo-mentira","nome":"Mundo da Mentira","min":2,"uso":"acao","pm":0,"caudas":3,"duracao":"Conduzida pelo Mestre","recarga":"Sem recarga","descricao":"Sacrifica três caudas para criar até três ilusões que enganam a própria realidade. Pode usar Hiraishin Iryo nas ilusões. O Mestre confirma as ilusões e conduz seus efeitos."}'::jsonb),
('blindagem-nove-caudas','{"chave":"blindagem-nove-caudas","nome":"Blindagem da Raposa de Nove Caudas","min":2,"uso":"acao","pm":0,"caudas":3,"duracao":"Instantânea","recarga":"1 uso por confronto","descricao":"Sacrifica três caudas para curar 75% da Vida máxima de um aliado ou de si própria, sem ultrapassar o máximo. Uma vez por confronto.","limite":1}'::jsonb),
('jardim-almas','{"chave":"jardim-almas","nome":"Jardim das Almas Renascidas","min":3,"uso":"acao","pm":0,"caudas":9,"duracao":"3 rodadas","recarga":"3 sessões","descricao":"Sacrifica nove caudas. Por três rodadas, assume uma enorme raposa imortal, imóvel e sem outras ações. Aliados marcados pelo Hiraishin Iryo retornam à vida ou recuperam toda a Vida e recebem +15% de dano. O Mestre confirma os vínculos e conduz o efeito coletivo. Depois, permanece Espírito Menor no restante da sessão e por toda a seguinte."}'::jsonb)
on conflict(chave) do update set definicao=excluded.definicao;
create or replace function public.espelhar_kitsune_v110(pid uuid)
returns void language plpgsql security definer set search_path=public as $$
declare s public.kitsune_estado_v110;
begin
 select * into s from public.kitsune_estado_v110 where personagem_id=pid;
 update public.personagens set estado_racial=coalesce(estado_racial,'{}')||jsonb_build_object('kitsune',to_jsonb(s)-'personagem_id') where id=pid and raca='Kitsune' and estado_racial->'kitsune' is distinct from to_jsonb(s)-'personagem_id';
 update public.habilidades_personagem set ativa=case when chave_racial in('natureza-espiritual','extincao-caudas') then s.forma='espirito' when chave_racial='raposa-espiritual' then s.forma='raposa' when chave_racial='ferimento-espiritual' then s.feridas>0 when chave_racial='jardim-almas' then s.forma='jardim' when chave_racial='nucleo-espiritual' then true else false end where personagem_id=pid and raca_origem='Kitsune' and origem_habilidade='racial';
end $$;
revoke all on function public.espelhar_kitsune_v110(uuid) from public,anon,authenticated;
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
 for h in select * from public.kitsune_catalogo_v110 where (definicao->>'min')::integer<=coalesce(p.etapa_raca,0) loop
  d:=h.definicao;
  insert into public.habilidades_personagem(personagem_id,nome,descricao,categoria_magica,tipo_uso,custo_magico,duracao,recarga,criado_por,origem_habilidade,raca_origem,etapa_minima,chave_racial,protegida,passiva)
  values(p.id,d->>'nome',d->>'descricao','tecnica',d->>'uso',(d->>'pm')::integer,d->>'duracao',d->>'recarga',p.usuario_id,'racial','Kitsune',(d->>'min')::integer,h.chave,true,d->>'uso'='passiva')
  on conflict(personagem_id,chave_racial) do update set nome=excluded.nome,descricao=excluded.descricao,tipo_uso=excluded.tipo_uso,custo_magico=excluded.custo_magico,duracao=excluded.duracao,recarga=excluded.recarga,origem_habilidade='racial',raca_origem='Kitsune',etapa_minima=excluded.etapa_minima,protegida=true,passiva=excluded.passiva;
 end loop;
 delete from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='racial' and (raca_origem is distinct from 'Kitsune' or etapa_minima>p.etapa_raca);
 delete from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='copiada';
 perform public.espelhar_kitsune_v110(p.id);
end $$;
revoke all on function public.sincronizar_habilidades_raciais(uuid) from public,anon;
grant execute on function public.sincronizar_habilidades_raciais(uuid) to authenticated;
create or replace function public.obter_kitsune_v110(personagem_alvo uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare p public.personagens;s public.kitsune_estado_v110;
begin
 select * into p from public.personagens where id=personagem_alvo;
 if p.id is null or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and public.usuario_e_mestre(p.rpg) is not true) then raise exception 'Sem autorização.';end if;
 select * into s from public.kitsune_estado_v110 where personagem_id=p.id;
 return jsonb_build_object('versao',110,'aplica',p.rpg::text='abismo' and p.raca='Kitsune','pronto',s.personagem_id is not null,'mestre',public.usuario_e_mestre(p.rpg),'personagem',to_jsonb(p),'estado',to_jsonb(s)-'personagem_id','max_caudas',case when p.etapa_raca>=3 then 9 when p.etapa_raca>=2 then 6 when p.etapa_raca>=1 then 4 else 2 end,'confronto',public.contexto_salto_ghoul_v104(p.id));
end $$;
revoke all on function public.obter_kitsune_v110(uuid) from public,anon;
grant execute on function public.obter_kitsune_v110(uuid) to authenticated;

create or replace function public.rodada_kitsune_v110(pid uuid,marcador_novo text)
returns void language plpgsql security definer set search_path=public as $$
declare s public.kitsune_estado_v110;p public.personagens;limite integer;
begin
 select * into p from public.personagens where id=pid for update;
 select * into s from public.kitsune_estado_v110 where personagem_id=pid for update;
 if p.raca is distinct from 'Kitsune' or s.personagem_id is null or s.marcador is not distinct from marcador_novo then return;end if;
 limite:=case when p.etapa_raca>=3 then 9 when p.etapa_raca>=2 then 6 when p.etapa_raca>=1 then 4 else 2 end;
 update public.kitsune_estado_v110 set rodada=rodada+1,marcador=marcador_novo,caudas=case when forma='raposa' then least(limite,caudas+1) else caudas end,forma=case when forma='jardim' and rodada+1>=jardim_ate then 'espirito' else forma end where personagem_id=pid;
 perform public.espelhar_kitsune_v110(pid);
end $$;
revoke all on function public.rodada_kitsune_v110(uuid,text) from public,anon,authenticated;
create or replace function public.rodada_kitsune_trigger_v110()
returns trigger language plpgsql security definer set search_path=public as $$
declare a record;ctx text;marcador_rodada text;
begin
 if not new.ativo or new.rpg::text<>'abismo' then return new;end if;
 if tg_table_name='confrontos_grupo_v71' then
  if new.rodada_racial_v101 is not distinct from old.rodada_racial_v101 then return new;end if;
  marcador_rodada:='grupo:'||new.id||':'||new.rodada_racial_v101;
  for a in select referencia_id id from public.confronto_participantes_v71 where confronto_id=new.id and tipo='personagem' loop perform public.rodada_kitsune_v110(a.id,marcador_rodada);end loop;
 else
  if new.rodada_racial_v92 is not distinct from old.rodada_racial_v92 then return new;end if;
  marcador_rodada:='duelo:'||new.id||':'||new.rodada_racial_v92;
  perform public.rodada_kitsune_v110(new.personagem_a_id,marcador_rodada);perform public.rodada_kitsune_v110(new.personagem_b_id,marcador_rodada);
 end if;
 return new;
end $$;
revoke all on function public.rodada_kitsune_trigger_v110() from public,anon,authenticated;
drop trigger if exists zz_rodada_kitsune_v110 on public.confrontos_grupo_v71;
create trigger zz_rodada_kitsune_v110 after update on public.confrontos_grupo_v71 for each row execute function public.rodada_kitsune_trigger_v110();
drop trigger if exists zz_rodada_kitsune_v110 on public.confrontos;
create trigger zz_rodada_kitsune_v110 after update on public.confrontos for each row execute function public.rodada_kitsune_trigger_v110();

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
 if h.origem_habilidade is distinct from 'racial' or h.raca_origem is distinct from 'Kitsune' or d is null or p.etapa_raca<(d->>'min')::integer or d->>'uso'='passiva' then raise exception 'Habilidade indisponível nesta etapa.';end if;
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

create or replace function public.configurar_kitsune_v110(personagem_alvo uuid,comando text,valor integer default 0)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;s public.kitsune_estado_v110;maximo integer;
begin
 select * into p from public.personagens where id=personagem_alvo for update;
 if p.id is null or p.rpg::text<>'abismo' or p.raca is distinct from 'Kitsune' or auth.uid() is null or public.usuario_e_mestre(p.rpg) is not true then raise exception 'Somente o Mestre configura a Kitsune.';end if;
 select * into s from public.kitsune_estado_v110 where personagem_id=p.id for update;
 maximo:=case when p.etapa_raca>=3 then 9 when p.etapa_raca>=2 then 6 when p.etapa_raca>=1 then 4 else 2 end;
 if comando='caudas' and valor between 0 and maximo then update public.kitsune_estado_v110 set caudas=valor,feridas=least(feridas,valor),forma=case when valor=0 then 'espirito' else forma end where personagem_id=p.id;
 elsif comando='feridas' and valor between 0 and s.caudas then update public.kitsune_estado_v110 set feridas=valor where personagem_id=p.id;
 elsif comando='espirito' then update public.kitsune_estado_v110 set forma='espirito',reserva=0 where personagem_id=p.id;
 elsif comando='reserva' and valor between 1 and 100 then
  if s.forma<>'espirito' then raise exception 'A Reserva só recebe Energia como Espírito Menor.';end if;
  if s.bloqueio_sessao is not null and s.sessao<=s.bloqueio_sessao then raise exception 'O Jardim impede remanifestar nesta sessão e na seguinte.';end if;
  update public.kitsune_estado_v110 set reserva=least(100,reserva+valor) where personagem_id=p.id returning * into s;
  if s.reserva=100 then
   update public.kitsune_estado_v110 set forma='corporal',caudas=1,feridas=0,reserva=0 where personagem_id=p.id;
   update public.personagens set vida_atual=greatest(1,ceil(vida_max*0.2)::integer),energia_atual=0 where id=p.id;
  end if;
 elsif comando='descanso' then
  if s.forma<>'raposa' then raise exception 'Assuma Raposa Espiritual antes do descanso completo.';end if;
  update public.kitsune_estado_v110 set feridas=0 where personagem_id=p.id;
 elsif comando='rodada' then
  if public.contexto_salto_ghoul_v104(p.id) is not null then raise exception 'As rodadas avançam automaticamente no confronto.';end if;
  perform public.rodada_kitsune_v110(p.id,'manual:'||gen_random_uuid());
 elsif comando='sessao' then update public.kitsune_estado_v110 set sessao=sessao+1 where personagem_id=p.id;
 else raise exception 'Comando ou valor inválido.';end if;
 perform public.espelhar_kitsune_v110(p.id);return public.obter_kitsune_v110(p.id);
end $$;
revoke all on function public.configurar_kitsune_v110(uuid,text,integer) from public,anon;
grant execute on function public.configurar_kitsune_v110(uuid,text,integer) to authenticated;

-- A entrada em Espírito Menor não depende de o jogador abrir a ficha.
create or replace function public.forma_kitsune_v110()
returns trigger language plpgsql security definer set search_path=public as $$
declare s public.kitsune_estado_v110;
begin
 if new.rpg::text='abismo' and new.raca='Kitsune' then
  select * into s from public.kitsune_estado_v110 where personagem_id=new.id;
  if s.forma='jardim' and new.vida_atual<old.vida_atual then new.vida_atual:=old.vida_atual;end if;
  if new.vida_atual<=0 and s.forma not in('espirito','jardim') then
   update public.kitsune_estado_v110 set forma='espirito',reserva=0 where personagem_id=new.id returning * into s;
   new.estado_racial:=coalesce(new.estado_racial,'{}')||jsonb_build_object('kitsune',to_jsonb(s)-'personagem_id');
  end if;
 end if;return new;
end $$;
revoke all on function public.forma_kitsune_v110() from public,anon,authenticated;
drop trigger if exists zz_forma_kitsune_v110 on public.personagens;
create trigger zz_forma_kitsune_v110 before update of vida_atual on public.personagens for each row execute function public.forma_kitsune_v110();
do $$ declare p record;begin for p in select id from public.personagens where rpg::text='abismo' and raca='Kitsune' loop perform public.sincronizar_habilidades_raciais(p.id);end loop;end $$;
-- Integração de formas no confronto em grupo: usa o mesmo resolvedor e histórico existentes.
do $$ begin
 if to_regprocedure('public.rolar_grupo_base_kitsune_v110(uuid,uuid,text,uuid)') is null then alter function public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid) rename to rolar_grupo_base_kitsune_v110;end if;
 if to_regprocedure('public.resolver_grupo_base_kitsune_v110(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb)') is null then alter function public.resolver_golpe_grupo_v101(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb) rename to resolver_grupo_base_kitsune_v110;end if;
end $$;
revoke all on function public.rolar_grupo_base_kitsune_v110(uuid,uuid,text,uuid),public.resolver_grupo_base_kitsune_v110(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb) from public,anon,authenticated;
create or replace function public.rolar_confronto_grupo_v71(confronto_alvo uuid,participante_alvo uuid,pericia text,alvo_participante uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare a public.confronto_participantes_v71;s public.kitsune_estado_v110;
begin
 select * into a from public.confronto_participantes_v71 where id=participante_alvo and confronto_id=confronto_alvo;
 if a.tipo='personagem' then
  select * into s from public.kitsune_estado_v110 where personagem_id=a.referencia_id;
  if s.forma in('raposa','espirito','jardim') and pericia<>'Sem defesa' then raise exception 'Nesta forma Kitsune não pode atacar, defender ou realizar outras ações.';end if;
 end if;
 return public.rolar_grupo_base_kitsune_v110(confronto_alvo,participante_alvo,pericia,alvo_participante);
end $$;
revoke all on function public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid) from public,anon;
grant execute on function public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid) to authenticated;
create or replace function public.resolver_golpe_grupo_v101(g public.confrontos_grupo_v71,p public.confronto_participantes_v71,pericia text,defesa_total integer,defesa_dados integer[],automatico boolean default false,teste jsonb default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare s public.kitsune_estado_v110;
begin
 if p.tipo='personagem' then select * into s from public.kitsune_estado_v110 where personagem_id=p.referencia_id;end if;
 if s.forma='jardim' or (s.forma='espirito' and not g.ataque_magico_v107) then automatico:=true;end if;
 return public.resolver_grupo_base_kitsune_v110(g,p,pericia,defesa_total,defesa_dados,automatico,teste);
end $$;
revoke all on function public.resolver_golpe_grupo_v101(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb) from public,anon,authenticated;
do $$ declare src text;novo text;begin
 src:=pg_get_functiondef('public.resolver_golpe_grupo_base_v106(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb)'::regprocedure);
 if position('KITSUNE_DANO_V110' in src)=0 then
  novo:=replace(src,'depois:=greatest(0,antes-dano);','if p.tipo=''personagem'' and exists(select 1 from public.kitsune_estado_v110 where personagem_id=p.referencia_id and forma=''raposa'') then dano:=dano*2;end if; -- KITSUNE_DANO_V110'||chr(10)||' depois:=greatest(0,antes-dano);');
  if novo=src then raise exception 'Resolvedor do grupo incompatível com Kitsune V110.';end if;execute novo;
 end if;
end $$;
create or replace function public.proteger_ativa_kitsune_v110()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.ativa and not new.passiva and new.origem_habilidade='comum' and exists(select 1 from public.kitsune_estado_v110 where personagem_id=new.personagem_id and forma<>'corporal') then raise exception 'Nesta forma espiritual não pode ativar habilidades comuns.';end if;return new;
end $$;
revoke all on function public.proteger_ativa_kitsune_v110() from public,anon,authenticated;
drop trigger if exists proteger_ativa_kitsune_v110 on public.habilidades_personagem;
create trigger proteger_ativa_kitsune_v110 before insert or update of ativa on public.habilidades_personagem for each row execute function public.proteger_ativa_kitsune_v110();
notify pgrst,'reload schema';

-- Abismo: Vida máxima = 15 + 5 × Resistência total. Não concede cura em updates.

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

notify pgrst,'reload schema';
commit;

