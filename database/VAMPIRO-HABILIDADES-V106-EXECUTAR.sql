-- ABISMO V106 — Vampiro. Requer V104/V105. Não reinicia confrontos nem recursos existentes.
begin;
do $$ begin
 if to_regprocedure('public.contexto_salto_ghoul_v104(uuid)') is null then raise exception 'Instale a V104 antes do Vampiro V106.'; end if;
 if to_regprocedure('public.sincronizar_habilidades_raciais_base_v105(uuid)') is null then
  alter function public.sincronizar_habilidades_raciais(uuid) rename to sincronizar_habilidades_raciais_base_v105;
 end if;
end $$;
revoke all on function public.sincronizar_habilidades_raciais_base_v105(uuid) from public,anon,authenticated;

create table if not exists public.vampiro_estado_v106(
 personagem_id uuid primary key references public.personagens(id) on delete cascade,
 sangue_atual integer not null default 100 check(sangue_atual>=0),
 sangue_max integer not null default 100 check(sangue_max>0 and sangue_atual<=sangue_max),
 sol boolean not null default false,puro integer not null default 0 check(puro>=0),
 contaminado integer not null default 0 check(contaminado>=0),
 nevoa boolean not null default false,enxame boolean not null default false,eclipse boolean not null default false,
 manutencao integer not null default 0 check(manutencao between 0 and 1),
 criacoes integer not null default 0 check(criacoes between 0 and 2),
 anemia boolean not null default false
);
alter table public.vampiro_estado_v106 add column if not exists soberania boolean not null default false;
create table if not exists public.vampiro_usos_v106(
 tipo text not null,confronto_id uuid not null,personagem_id uuid not null references public.personagens(id) on delete cascade,
 chave text not null,usos integer not null default 0 check(usos>=0),
 primary key(tipo,confronto_id,personagem_id,chave)
);
create table if not exists public.vampiro_turnos_v106(
 tipo text not null,confronto_id uuid not null,personagem_id uuid not null references public.personagens(id) on delete cascade,
 marcador text not null,primary key(tipo,confronto_id,personagem_id,marcador)
);
create table if not exists public.vampiro_tentativas_v106(
 personagem_id uuid not null references public.personagens(id) on delete cascade,tentativa uuid not null,
 resultado jsonb not null,primary key(personagem_id,tentativa)
);
create table if not exists public.vampiro_catalogo_v106(chave text primary key,definicao jsonb not null);
alter table public.vampiro_estado_v106 enable row level security;
alter table public.vampiro_usos_v106 enable row level security;
alter table public.vampiro_turnos_v106 enable row level security;
alter table public.vampiro_tentativas_v106 enable row level security;
alter table public.vampiro_catalogo_v106 enable row level security;
revoke all on public.vampiro_estado_v106,public.vampiro_usos_v106,public.vampiro_turnos_v106,public.vampiro_tentativas_v106,public.vampiro_catalogo_v106 from public,anon,authenticated;

insert into public.vampiro_catalogo_v106(chave,definicao) values
 ('dieta-sanguinea','{"nome":"Dieta Sanguínea","min":0,"uso":"passiva","custo":0,"duracao":"Permanente","recarga":"Automática","descricao":"Não se alimenta de comida comum. Precisa de sangue de criaturas vivas ou de sangue armazenado adequadamente. Restrição narrativa permanente."}'::jsonb),
 ('sangue-contaminado','{"nome":"Sangue Contaminado","min":0,"uso":"passiva","custo":0,"duracao":"2 rodadas","recarga":"Condicional","descricao":"Ao beber sangue podre, contaminado ou em decomposição, sofre Fraqueza de 30% na Força e no dano por duas rodadas. O Mestre registra a condição.","condicional":true}'::jsonb),
 ('sangue-puro','{"nome":"Sangue Puro","min":0,"uso":"passiva","custo":0,"duracao":"2 rodadas","recarga":"Condicional","descricao":"Ao beber sangue de Elfo, recebe 40% de aumento na Força e no dano por duas rodadas. O Mestre registra a condição.","condicional":true}'::jsonb),
 ('predador-superior','{"nome":"Predador Superior","min":0,"uso":"passiva","custo":0,"duracao":"Permanente","recarga":"Automática","descricao":"Sua presença desperta medo instintivo na maioria das criaturas. Chefes e criaturas poderosas tentam confrontá-lo; criaturas atacadas ainda podem reagir e se defender. Seres inanimados são imunes. Condução narrativa do Mestre."}'::jsonb),
 ('maldicao-solar','{"nome":"Maldição Solar","min":0,"uso":"passiva","custo":0,"duracao":"Enquanto exposto ao Sol","recarga":"Condicional","descricao":"Sofre 10 de dano direto na Vida por turno sob luz solar direta. O Mestre marca e encerra a exposição. Enxame Noturno e Eclipse Eterno protegem do Sol; Corpo de Névoa não protege.","condicional":true}'::jsonb),
 ('anemia-reversa','{"nome":"Anemia Reversa","min":0,"uso":"passiva","custo":0,"duracao":"Ao beber sangue de Ghoul","recarga":"Condicional","descricao":"Ao ingerir sangue de Ghoul, perde 30% da Vida máxima, arredondado para cima. O Mestre confirma cada ingestão e aplica a perda uma vez.","condicional":true}'::jsonb),
 ('regeneracao-sanguinea','{"nome":"Regeneração Sanguínea","min":0,"uso":"acao","custo":null,"duracao":"Instantânea","recarga":"1 uso por confronto","descricao":"Uma vez por confronto, escolha quantos pontos de Sangue deseja converter em Vida. Conversão de 1 para 1, sem ultrapassar a Vida máxima. Sob Eclipse Eterno, recupera o dobro por ponto gasto.","limite":1}'::jsonb),
 ('garras-presas','{"nome":"Garras e Presas","min":0,"uso":"acao","custo":0,"duracao":"Instantânea","recarga":"Sem recarga","descricao":"Ataques naturais: garras causam 1d5 + dano; presas causam 1d7 + dano. O Mestre conduz o ataque e o complemento de dano, que o compêndio não quantifica.","narrativa":true,"dano":"Garras: 1d5 + dano · Presas: 1d7 + dano"}'::jsonb),
 ('arsenal-hematico','{"nome":"Arsenal Hemático","min":0,"uso":"acao","custo":15,"duracao":"Até desfazer a criação","recarga":"Sem recarga","descricao":"Crie uma arma com o próprio sangue por 15 de Sangue. Só pode manter uma criação desta versão. Forma e dano são conduzidos pelo Mestre.","max":1,"alternavel":true}'::jsonb),
 ('armazenamento-sanguineo','{"nome":"Armazenamento Sanguíneo","min":0,"uso":"acao","custo":null,"duracao":"Reserva transportável","recarga":"A definir","descricao":"Condense sangue em pequenos corações transportáveis. Quantidade, capacidade e movimentação das reservas aguardam as regras do Mestre.","pendente":true}'::jsonb),
 ('corpo-nevoa','{"nome":"Corpo de Névoa","min":1,"uso":"acao","custo":15,"duracao":"1 turno","recarga":"3 usos por confronto","descricao":"Transforme-se em névoa escura com partículas vermelhas por um turno. Custa 15 de Sangue, até três vezes por confronto. Continua vulnerável ao Sol, feitiços e técnicas; não concede esquiva automática.","limite":3,"alternavel":true}'::jsonb),
 ('soberania-carmesim','{"nome":"Soberania Carmesim","min":1,"uso":"acao","custo":30,"duracao":"Conduzida pelo Mestre","recarga":"1 uso por confronto","descricao":"Controle o próprio sangue dentro de uma criatura ferida que possua sangue, não seja Ghoul e tenha menos Vida que você. Contra alvo com mais Vida, apenas paralisa por um turno. Custa 30 de Sangue, uma vez por confronto. O Mestre confirma o alvo, conduz e encerra o efeito.","max":1,"limite":1,"narrativa":true,"alternavel":true}'::jsonb),
 ('arsenal-hematico-aprimorado','{"nome":"Arsenal Hemático Aprimorado","min":2,"uso":"acao","custo":20,"duracao":"Até desfazer a criação","recarga":"20 de Sangue por criação","descricao":"Crie até duas armas simultâneas, escudos ou armaduras de sangue. Custa 20 de Sangue por criação. Armas causam 1d10 + Força. O Mestre conduz proteção e formas; encerre uma criação para liberar seu espaço.","alternavel":true,"dano":"1d10 + Força"}'::jsonb),
 ('enxame-noturno','{"nome":"Enxame Noturno","min":2,"uso":"acao_reacao","custo":20,"duracao":"Até encerrar a forma","recarga":"Sem recarga","descricao":"Transforme-se em morcegos, voe e reapareça onde o enxame estiver. Custa 20 de Sangue. Como reação, evita o ataque recebido. Imune ao Sol nesta forma, mas ainda vulnerável a dano mágico. O Mestre conduz a reação e o deslocamento.","alternavel":true,"narrativa":true}'::jsonb),
 ('soberania-carmesim-aprimorada','{"nome":"Soberania Carmesim Aprimorada","min":2,"uso":"acao","custo":null,"duracao":"Até 2 turnos de paralisia","recarga":"A definir","descricao":"Controle até três criaturas feridas: puxe, suspenda, imobilize ou drene sangue à distância. Efeito completo somente em inimigos mais fracos; nos demais, paralisia por dois turnos. Custo, frequência e drenagem aguardam regras do Mestre.","pendente":true}'::jsonb),
 ('sentidos-aprimorados','{"nome":"Sentidos Aprimorados","min":2,"uso":"passiva","custo":0,"duracao":"Permanente","recarga":"Automática","descricao":"Sente a presença de seres que possuem sangue em até 100 metros. O Mestre revela as presenças de acordo com a cena."}'::jsonb),
 ('eclipse-eterno','{"nome":"Eclipse Eterno","min":3,"uso":"acao","custo":50,"duracao":"Até encerrar ou faltar Sangue","recarga":"15 de Sangue a cada 2 turnos","descricao":"Ative por 50 de Sangue. A manutenção custa 15 de Sangue a cada dois dos seus turnos. Ativa Domínio do Eclipse e encerra automaticamente se não puder pagar a manutenção.","alternavel":true}'::jsonb),
 ('dominio-eclipse','{"nome":"Domínio do Eclipse","min":3,"uso":"passiva","custo":0,"duracao":"Enquanto Eclipse Eterno estiver ativo","recarga":"Condicional","descricao":"Sob Eclipse Eterno: imune ao Sol, bônus raciais dobrados, Arsenal em qualquer forma, deslocamento entre sombras, regeneração dobrada e localização de seres com sangue. Criaturas feridas perdem sangue, parte absorvida pelo Vampiro; criaturas fracas paralisam de medo; Soberania pode alcançar todos os inimigos mais fracos e feridos na área. Drenagem e controle coletivo aguardam regras do Mestre.","condicional":true}'::jsonb)
on conflict(chave) do update set definicao=excluded.definicao;

create or replace function public.espelhar_vampiro_v106(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
declare s public.vampiro_estado_v106;
begin
 select * into s from public.vampiro_estado_v106 where personagem_id=personagem_alvo;
 if s.personagem_id is null then return; end if;
 update public.personagens set estado_racial=coalesce(estado_racial,'{}'::jsonb)||jsonb_build_object('vampiro',to_jsonb(s)-'personagem_id')
 where id=personagem_alvo and rpg='abismo' and raca='Vampiro'
 and estado_racial->'vampiro' is distinct from to_jsonb(s)-'personagem_id';
 update public.habilidades_personagem set ativa=case chave_racial
 when 'eclipse-eterno' then s.eclipse when 'corpo-nevoa' then s.nevoa when 'enxame-noturno' then s.enxame
 when 'soberania-carmesim' then s.soberania
 when 'arsenal-hematico' then s.criacoes>0 when 'arsenal-hematico-aprimorado' then s.criacoes>0 else false end
 where personagem_id=personagem_alvo and origem_habilidade='racial' and raca_origem='Vampiro';
end $$;
revoke all on function public.espelhar_vampiro_v106(uuid) from public,anon,authenticated;

create or replace function public.sincronizar_habilidades_raciais(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
declare p public.personagens;h record;d jsonb;etapa integer;
begin
 select * into p from public.personagens where id=personagem_alvo;
 if p.id is null then raise exception 'Personagem não encontrado.'; end if;
 if auth.uid() is not null and p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg) then raise exception 'Sem autorização.'; end if;
 if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Vampiro' then
  update public.vampiro_estado_v106 set eclipse=false,nevoa=false,enxame=false,soberania=false,criacoes=0,manutencao=0,sol=false,puro=0,contaminado=0 where personagem_id=p.id;
  perform public.sincronizar_habilidades_raciais_base_v105(p.id);return;
 end if;
 etapa:=least(3,greatest(0,coalesce(p.etapa_raca,0)));
 insert into public.vampiro_estado_v106(personagem_id) values(p.id) on conflict do nothing;
 for h in select * from public.vampiro_catalogo_v106 where etapa>=(definicao->>'min')::integer
 and (not definicao ? 'max' or etapa<=(definicao->>'max')::integer) loop
  d:=h.definicao;
  insert into public.habilidades_personagem as atual
  (personagem_id,nome,descricao,categoria_magica,tipo_uso,custo_magico,duracao,recarga,dano,criado_por,origem_habilidade,raca_origem,etapa_minima,chave_racial,protegida,passiva,ativa)
  values(p.id,d->>'nome',d->>'descricao','tecnica',d->>'uso',null,d->>'duracao',d->>'recarga',d->>'dano',p.usuario_id,'racial','Vampiro',(d->>'min')::integer,h.chave,true,d->>'uso'='passiva',false)
  on conflict(personagem_id,chave_racial) do update set nome=excluded.nome,descricao=excluded.descricao,categoria_magica='tecnica',tipo_uso=excluded.tipo_uso,custo_magico=null,
  duracao=excluded.duracao,recarga=excluded.recarga,dano=excluded.dano,origem_habilidade='racial',raca_origem='Vampiro',etapa_minima=excluded.etapa_minima,protegida=true,passiva=excluded.passiva;
 end loop;
 delete from public.habilidades_personagem hp where hp.personagem_id=p.id and hp.origem_habilidade='racial'
 and not exists(select 1 from public.vampiro_catalogo_v106 cat where cat.chave=hp.chave_racial and etapa>=(cat.definicao->>'min')::integer and (not cat.definicao?'max' or etapa<=(cat.definicao->>'max')::integer));
 update public.vampiro_estado_v106 set eclipse=case when etapa<3 then false else eclipse end,manutencao=case when etapa<3 then 0 else manutencao end,
 nevoa=case when etapa<1 then false else nevoa end,enxame=case when etapa<2 then false else enxame end,soberania=case when etapa<>1 then false else soberania end,criacoes=least(criacoes,case when etapa<2 then 1 else 2 end) where personagem_id=p.id;
 perform public.espelhar_vampiro_v106(p.id);
end $$;
revoke all on function public.sincronizar_habilidades_raciais(uuid) from public,anon;
grant execute on function public.sincronizar_habilidades_raciais(uuid) to authenticated;

create or replace function public.obter_vampiro_v106(personagem_alvo uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare p public.personagens;s public.vampiro_estado_v106;ctx jsonb;usos jsonb;
begin
 select * into p from public.personagens where id=personagem_alvo;
 if p.id is null or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.'; end if;
 if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Vampiro' then return jsonb_build_object('versao',106,'aplica',false); end if;
 select * into s from public.vampiro_estado_v106 where personagem_id=p.id;
 ctx:=public.contexto_salto_ghoul_v104(p.id);
 select coalesce(jsonb_object_agg(u.chave,u.usos),'{}'::jsonb) into usos from public.vampiro_usos_v106 u where u.personagem_id=p.id and u.tipo=ctx->>'tipo' and u.confronto_id=(ctx->>'id')::uuid;
 return jsonb_build_object('versao',106,'aplica',true,'mestre',public.usuario_e_mestre(p.rpg),'pronto',s.personagem_id is not null,
 'personagem',to_jsonb(p),'estado',to_jsonb(s)-'personagem_id','confronto',ctx,'usos',usos);
end $$;
revoke all on function public.obter_vampiro_v106(uuid) from public,anon;
grant execute on function public.obter_vampiro_v106(uuid) to authenticated;

create or replace function public.eliminar_vampiro_v106(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
declare g public.confrontos_grupo_v71;a public.confronto_participantes_v71;p public.personagens;vencedor text;prox uuid;ev jsonb;eid uuid:=gen_random_uuid();
begin
 select * into p from public.personagens where id=personagem_alvo;
 if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Vampiro' or p.vida_atual>0 then return;end if;
 select x.* into g from public.confrontos_grupo_v71 x join public.confronto_participantes_v71 z on z.confronto_id=x.id
 where x.ativo and x.rpg='abismo' and z.tipo='personagem' and z.referencia_id=p.id and not z.eliminado order by x.criado_em desc limit 1 for update of x;
 if g.id is null then return;end if;
 select * into a from public.confronto_participantes_v71 where confronto_id=g.id and tipo='personagem' and referencia_id=p.id;
 update public.confronto_participantes_v71 set eliminado=true where id=a.id;
 if not exists(select 1 from public.confronto_participantes_v71 where confronto_id=g.id and equipe='aliados' and not eliminado) then vencedor:='inimigos';
 elsif not exists(select 1 from public.confronto_participantes_v71 where confronto_id=g.id and equipe='inimigos' and not eliminado) then vencedor:='aliados';end if;
 prox:=case when g.turno_participante_id=a.id then public.proximo_turno_v71(g.id,a.id) else g.turno_participante_id end;
 ev:=jsonb_build_object('tipo','condicao','evento_id',eid,'ator_nome',p.nome,'mensagem','Vampiro fora de combate: Vida zerada.','vencedor_equipe',vencedor);
 update public.confrontos_grupo_v71 set ativo=vencedor is null,fase=case when vencedor is not null then 'encerrado' when g.turno_participante_id=a.id then 'acao' else fase end,
 turno_participante_id=case when vencedor is null then prox else null end,ultimo_evento=ev,versao=versao+1 where id=g.id;
 insert into public.historico_confronto_grupo_v71(id,confronto_id,participante_id,tipo,titulo,detalhes) values(eid,g.id,a.id,'condicao','Vampiro fora de combate',ev);
end $$;
revoke all on function public.eliminar_vampiro_v106(uuid) from public,anon,authenticated;

create or replace function public.configurar_vampiro_v106(personagem_alvo uuid,comando text,valor integer default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;s public.vampiro_estado_v106;
begin
 select * into p from public.personagens where id=personagem_alvo for update;
 if p.id is null or auth.uid() is null or not public.usuario_e_mestre(p.rpg) or p.rpg<>'abismo' or p.raca<>'Vampiro' then raise exception 'Somente o Mestre pode configurar o Vampiro.'; end if;
 insert into public.vampiro_estado_v106(personagem_id) values(p.id) on conflict do nothing;
 select * into s from public.vampiro_estado_v106 where personagem_id=p.id for update;
 if comando='sangue-atual' and valor between 0 and s.sangue_max then update public.vampiro_estado_v106 set sangue_atual=valor where personagem_id=p.id;
 elsif comando='sangue-max' and valor between 1 and 100000 then update public.vampiro_estado_v106 set sangue_max=valor,sangue_atual=least(sangue_atual,valor) where personagem_id=p.id;
 elsif comando='sol' and valor in(0,1) then update public.vampiro_estado_v106 set sol=valor=1 where personagem_id=p.id;
 elsif comando='sangue-puro' then update public.vampiro_estado_v106 set puro=2,contaminado=0 where personagem_id=p.id;
 elsif comando='sangue-contaminado' then update public.vampiro_estado_v106 set contaminado=2,puro=0 where personagem_id=p.id;
 elsif comando='limpar-qualidade' then update public.vampiro_estado_v106 set puro=0,contaminado=0 where personagem_id=p.id;
 elsif comando='anemia' then
  update public.personagens set vida_atual=greatest(0,vida_atual-ceil(vida_max*0.30)::integer) where id=p.id;
  update public.vampiro_estado_v106 set anemia=true where personagem_id=p.id;
  perform public.eliminar_vampiro_v106(p.id);
 else raise exception 'Comando ou valor inválido.'; end if;
 perform public.espelhar_vampiro_v106(p.id);return public.obter_vampiro_v106(p.id);
end $$;
revoke all on function public.configurar_vampiro_v106(uuid,text,integer) from public,anon;
grant execute on function public.configurar_vampiro_v106(uuid,text,integer) to authenticated;

create or replace function public.usar_vampiro_v106(habilidade_alvo uuid,quantidade integer default 0,encerrar boolean default false,tentativa uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;h public.habilidades_personagem;s public.vampiro_estado_v106;d jsonb;ctx jsonb;r jsonb;g public.confrontos_grupo_v71;c public.confrontos;
 custo integer:=0;usados integer:=0;limite integer;cura integer:=0;token uuid:=coalesce(tentativa,gen_random_uuid());
begin
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 select * into p from public.personagens where id=h.personagem_id;
 if h.id is null or p.rpg is distinct from 'abismo' or p.raca is distinct from 'Vampiro' or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.'; end if;
 ctx:=public.contexto_salto_ghoul_v104(p.id);
 if ctx->>'tipo'='grupo' then select * into g from public.confrontos_grupo_v71 where id=(ctx->>'id')::uuid for update;
 elsif ctx->>'tipo'='duelo' then select * into c from public.confrontos where id=(ctx->>'id')::uuid for update; end if;
 select * into p from public.personagens where id=p.id for update;
 if ctx is distinct from public.contexto_salto_ghoul_v104(p.id) then raise exception 'O confronto mudou. Confira a ficha.'; end if;
 select resultado into r from public.vampiro_tentativas_v106 where personagem_id=p.id and vampiro_tentativas_v106.tentativa=token;
 if found then return r||public.obter_vampiro_v106(p.id); end if;
 select definicao into d from public.vampiro_catalogo_v106 where chave=h.chave_racial;
 if d is null or h.origem_habilidade<>'racial' or h.raca_origem<>'Vampiro' or p.etapa_raca<(d->>'min')::integer or (d?'max' and p.etapa_raca>(d->>'max')::integer) then raise exception 'Habilidade indisponível nesta etapa.'; end if;
 if d->>'uso'='passiva' then raise exception 'Esta habilidade é passiva.'; end if;
 if coalesce((d->>'pendente')::boolean,false) then raise exception 'Aguardando regras do Mestre para automatizar esta habilidade.'; end if;
 select * into s from public.vampiro_estado_v106 where personagem_id=p.id for update;
 if s.personagem_id is null then raise exception 'Sincronize as habilidades V106.'; end if;
 if encerrar then
  if not coalesce((d->>'alternavel')::boolean,false) then raise exception 'Esta habilidade não tem forma para encerrar.'; end if;
  update public.vampiro_estado_v106 set
   nevoa=case when h.chave_racial='corpo-nevoa' then false else nevoa end,
   enxame=case when h.chave_racial='enxame-noturno' then false else enxame end,
   eclipse=case when h.chave_racial='eclipse-eterno' then false else eclipse end,
   soberania=case when h.chave_racial='soberania-carmesim' then false else soberania end,
   manutencao=case when h.chave_racial='eclipse-eterno' then 0 else manutencao end,
   criacoes=case when h.chave_racial like 'arsenal-hematico%' then greatest(0,criacoes-1) else criacoes end where personagem_id=p.id;
 else
  if p.vida_atual<=0 then raise exception 'Personagem fora de combate.'; end if;
  if ctx is not null and (coalesce((ctx->>'pausado')::boolean,false) or coalesce((ctx->>'votacao')::boolean,false) or ctx->>'fase' in('votacao','iniciativa','encerrado')) then raise exception 'Aguarde o início ou retorno do confronto.'; end if;
  limite:=(d->>'limite')::integer;
  if limite is not null and ctx is null then raise exception 'Esta habilidade exige um confronto ativo para controlar os usos.'; end if;
  select u.usos into usados from public.vampiro_usos_v106 u where u.personagem_id=p.id and u.tipo=ctx->>'tipo' and u.confronto_id=(ctx->>'id')::uuid and u.chave=h.chave_racial;
  if limite is not null and coalesce(usados,0)>=limite then raise exception 'Limite de % usos por confronto atingido.',limite; end if;
  custo:=coalesce((d->>'custo')::integer,0);
  if h.chave_racial='regeneracao-sanguinea' then
   if quantidade is null or quantidade<=0 then raise exception 'Escolha uma quantidade positiva de Sangue.'; end if;
   custo:=quantidade;cura:=least(greatest(0,p.vida_max-p.vida_atual),quantidade*case when s.eclipse then 2 else 1 end);
   if cura<=0 then raise exception 'A Vida já está no máximo.'; end if;
   if quantidade>ceil((p.vida_max-p.vida_atual)::numeric/case when s.eclipse then 2 else 1 end) then raise exception 'Essa quantidade desperdiçaria Sangue. Escolha um valor menor.'; end if;
  end if;
  if h.chave_racial in('corpo-nevoa','enxame-noturno') and (s.nevoa or s.enxame) then raise exception 'Encerre sua transformação atual primeiro.'; end if;
  if h.chave_racial='eclipse-eterno' and s.eclipse then raise exception 'Eclipse Eterno já está ativo.'; end if;
  if h.chave_racial like 'arsenal-hematico%' and s.criacoes>=(case when p.etapa_raca>=2 then 2 else 1 end) then raise exception 'Desfaça uma criação do Arsenal antes de criar outra.'; end if;
  if custo>s.sangue_atual then raise exception 'Sangue insuficiente: exige %, disponível %.',custo,s.sangue_atual; end if;
  update public.vampiro_estado_v106 set sangue_atual=sangue_atual-custo,
   nevoa=nevoa or h.chave_racial='corpo-nevoa',enxame=enxame or h.chave_racial='enxame-noturno',
   soberania=soberania or h.chave_racial='soberania-carmesim',
   eclipse=eclipse or h.chave_racial='eclipse-eterno',manutencao=case when h.chave_racial='eclipse-eterno' then 0 else manutencao end,
   criacoes=criacoes+case when h.chave_racial like 'arsenal-hematico%' then 1 else 0 end where personagem_id=p.id;
  if cura>0 then update public.personagens set vida_atual=vida_atual+cura where id=p.id; end if;
  if limite is not null then insert into public.vampiro_usos_v106(tipo,confronto_id,personagem_id,chave,usos) values(ctx->>'tipo',(ctx->>'id')::uuid,p.id,h.chave_racial,1)
   on conflict(tipo,confronto_id,personagem_id,chave) do update set usos=vampiro_usos_v106.usos+1; end if;
 end if;
 perform public.espelhar_vampiro_v106(p.id);
 r:=public.obter_vampiro_v106(p.id)||jsonb_build_object('custo',case when encerrar then 0 else custo end,'cura',cura,'mensagem',case when encerrar then h.nome||' encerrada.' else h.nome||' registrada.' end);
 insert into public.vampiro_tentativas_v106 values(p.id,token,r);return r;
end $$;
revoke all on function public.usar_vampiro_v106(uuid,integer,boolean,uuid) from public,anon;
grant execute on function public.usar_vampiro_v106(uuid,integer,boolean,uuid) to authenticated;

create or replace function public.turno_vampiro_v106(personagem_alvo uuid,tipo_ctx text,confronto_alvo uuid,marcador_turno text)
returns void language plpgsql security definer set search_path=public as $$
declare s public.vampiro_estado_v106;p public.personagens;
begin
 select * into p from public.personagens where id=personagem_alvo for update;
 if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Vampiro' or p.vida_atual<=0 then return; end if;
 insert into public.vampiro_turnos_v106 values(tipo_ctx,confronto_alvo,p.id,marcador_turno) on conflict do nothing;
 if not found then return; end if;
 select * into s from public.vampiro_estado_v106 where personagem_id=p.id for update;
 if s.personagem_id is null then return; end if;
 if s.eclipse then
  if s.manutencao=1 then
   if s.sangue_atual>=15 then s.sangue_atual:=s.sangue_atual-15; else s.eclipse:=false; end if;
   s.manutencao:=0;
  else s.manutencao:=1; end if;
 end if;
 if s.sol and not s.eclipse and not s.enxame then update public.personagens set vida_atual=greatest(0,vida_atual-10) where id=p.id; end if;
 update public.vampiro_estado_v106 set sangue_atual=s.sangue_atual,eclipse=s.eclipse,manutencao=s.manutencao,
 nevoa=false,puro=greatest(0,puro-1),contaminado=greatest(0,contaminado-1),anemia=false where personagem_id=p.id;
 perform public.espelhar_vampiro_v106(p.id);
 perform public.eliminar_vampiro_v106(p.id);
end $$;
revoke all on function public.turno_vampiro_v106(uuid,text,uuid,text) from public,anon,authenticated;

create or replace function public.turno_grupo_vampiro_v106()
returns trigger language plpgsql security definer set search_path=public as $$
declare pid uuid;
begin
 if new.rpg='abismo' and new.modo='facilitado' and new.ativo and not new.pausado and new.fase='acao'
 and (old.fase='iniciativa' or new.turno_participante_id is distinct from old.turno_participante_id) then
  select referencia_id into pid from public.confronto_participantes_v71 where id=new.turno_participante_id and tipo='personagem' and not eliminado;
  if pid is not null then perform public.turno_vampiro_v106(pid,'grupo',new.id,new.rodada_racial_v101::text); end if;
 end if;
 return new;
end $$;
drop trigger if exists turno_vampiro_v106 on public.confrontos_grupo_v71;
create trigger turno_vampiro_v106 after update on public.confrontos_grupo_v71 for each row execute function public.turno_grupo_vampiro_v106();

create or replace function public.turno_duelo_vampiro_v106()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 if new.rpg='abismo' and new.modo_combate='facilitado' and new.ativo and not coalesce(new.pausado,false) and new.fase_turno='ataque' and new.fase_v60<>'votacao'
 and (old.fase_turno is distinct from new.fase_turno or old.turno_lado is distinct from new.turno_lado or old.rodada_racial_v92 is distinct from new.rodada_racial_v92 or old.fase_v60='votacao') then
  perform public.turno_vampiro_v106(case new.turno_lado when 'a' then new.personagem_a_id else new.personagem_b_id end,'duelo',new.id,new.rodada_racial_v92::text);
 end if;
 return new;
end $$;
drop trigger if exists turno_vampiro_v106 on public.confrontos;
create trigger turno_vampiro_v106 after update on public.confrontos for each row execute function public.turno_duelo_vampiro_v106();

-- Bônus computados: não modifica os atributos-base nem a Sanidade.
create or replace function public.origem_vampiro_v106(p public.personagens)
returns jsonb language sql immutable set search_path=public as $$
 select coalesce(('{"Nerd":{"atributos":{"presenca":3,"apt_magica":2,"forca":-2,"agilidade":-2,"resistencia":-2},"pericias":{"Medicina":2,"Sobrevivência":1,"Percepção":3,"Investigação":1}},"Lutador":{"atributos":{"agilidade":2,"forca":1,"apt_magica":-4},"pericias":{"Esquiva":2,"HtH":3,"Bloqueio":2}},"Bodybuilder":{"atributos":{"forca":3,"resistencia":2,"agilidade":-2,"apt_magica":-3},"pericias":{"Bloqueio":3,"Vontade":3,"Iniciativa":1}},"Atleta":{"atributos":{"agilidade":2,"resistencia":2,"apt_magica":-2,"presenca":-1},"pericias":{"Esquiva":3,"Iniciativa":2,"Sobrevivência":2}},"Socorrista":{"atributos":{"presenca":2,"apt_magica":1,"resistencia":1,"forca":-2,"agilidade":-2},"pericias":{"Medicina":3,"Vontade":2,"Percepção":2}},"Delinquente":{"atributos":{"forca":2,"agilidade":2,"presenca":-2,"apt_magica":-2},"pericias":{"HtH":3,"Furtividade":2,"Esquiva":2}},"Professor":{"atributos":{"presenca":3,"apt_magica":2,"forca":-2,"agilidade":-2,"resistencia":-1},"pericias":{"Investigação":3,"Vontade":2,"Percepção":2}},"Funcionário da escola":{"atributos":{"resistencia":2,"forca":2,"presenca":1,"agilidade":-2,"apt_magica":-3},"pericias":{"Percepção":3,"Sobrevivência":2,"Bloqueio":2}},"Ex-militar":{"atributos":{"resistencia":2,"forca":2,"agilidade":1,"apt_magica":-3,"presenca":-2},"pericias":{"Pontaria":3,"Bloqueio":2,"Iniciativa":2}},"Angatubense":{"atributos":{"apt_magica":3,"resistencia":2,"forca":-1,"presenca":-2},"pericias":{"Sobrevivência":3,"Percepção":3,"Pontaria":3}}}'::jsonb)->p.origem,'{}'::jsonb)
$$;
revoke all on function public.origem_vampiro_v106(public.personagens) from public,anon,authenticated;
create or replace function public.bonus_vampiro_v106(p public.personagens)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare e integer:=coalesce(p.etapa_raca,0);s public.vampiro_estado_v106;m integer:=1;f integer;total integer;fator numeric:=1;
begin
 if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Vampiro' then return '{}'::jsonb;end if;
 select * into s from public.vampiro_estado_v106 where personagem_id=p.id;
 if s.eclipse and e>=3 then m:=2;end if;
 fator:=case when s.puro>0 then 1.4 when s.contaminado>0 then 0.7 else 1 end;
 f:=(case when e>=3 then 6 when e>=2 then 2 else 0 end)*m;
 total:=coalesce(p.forca,0)+coalesce((public.origem_vampiro_v106(p)->'atributos'->>'forca')::integer,0)+f;
 if fator<>1 then f:=f+floor(greatest(0,total)*fator)::integer-total;end if;
 return jsonb_build_object('forca',f,'agilidade',(case when e>=3 then 7 when e>=1 then 3 else 0 end)*m,
 'apt_magica',2*m,'resistencia',(case when e>=3 then 10 when e>=2 then 6 else 4 end)*m,
 'presenca',(case when e>=3 then 15 when e>=2 then 5 else 0 end)*m,'Furtividade',4*m,'Percepção',(case when e>=2 then 10 when e>=1 then 4 else 0 end)*m);
end $$;
revoke all on function public.bonus_vampiro_v106(public.personagens) from public,anon,authenticated;
create or replace function public.fator_dano_vampiro_v106(personagem_alvo uuid)
returns numeric language sql stable security definer set search_path=public as $$
 select coalesce((select case when s.puro>0 then 1.4 when s.contaminado>0 then 0.7 else 1 end
 from public.vampiro_estado_v106 s join public.personagens p on p.id=s.personagem_id where p.id=personagem_alvo and p.rpg='abismo' and p.raca='Vampiro'),1)
$$;
revoke all on function public.fator_dano_vampiro_v106(uuid) from public,anon,authenticated;
do $$ begin
 if to_regprocedure('public.bonus_ghoul_base_v105(public.personagens)') is null then alter function public.bonus_ghoul_v96(public.personagens) rename to bonus_ghoul_base_v105;end if;
end $$;
revoke all on function public.bonus_ghoul_base_v105(public.personagens) from public,anon,authenticated;
create or replace function public.bonus_ghoul_v96(p public.personagens)
returns jsonb language sql stable security definer set search_path=public as $$
 select case when p.rpg='abismo' and p.raca='Vampiro' then public.bonus_vampiro_v106(p) else public.bonus_ghoul_base_v105(p) end
$$;
revoke all on function public.bonus_ghoul_v96(public.personagens) from public,anon,authenticated;

-- Pontos precisos do motor V101/V96. A instalação aborta se o motor foi alterado
-- de forma incompatível; nunca substitui silenciosamente a rotina por outra versão.
do $$ declare src text;novo text;begin
 src:=pg_get_functiondef('public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid)'::regprocedure);
 if position('VAMPIRO_V106' in src)=0 then
  novo:=replace(src,'if x.raca=''Ghoul'' then','if x.raca=''Vampiro'' then attr:=attr+coalesce((public.origem_vampiro_v106(x)->''atributos''->>case when pericia in(''HtH'',''Bloqueio'',''Combate com haste'') then ''forca'' when pericia in(''Pontaria'',''Esgrima'',''Esquiva'',''Iniciativa'',''Furtividade'') then ''agilidade'' when pericia in(''Investigação'',''Medicina'',''Sobrevivência'') then ''apt_magica'' else ''presenca'' end)::integer,0);end if;
  if x.raca in(''Ghoul'',''Vampiro'') then -- VAMPIRO_V106');
  novo:=replace(novo,'if g.fase=''defesa'' then perm:=public.instinto_grupo_v101(x,''defesa'');','if x.raca=''Vampiro'' then bonus:=coalesce((x.bonus_pericias->>pericia)::integer,(public.origem_vampiro_v106(x)->''pericias''->>pericia)::integer,0)+coalesce((rb->>pericia)::integer,0);end if;
   if g.fase=''defesa'' then perm:=public.instinto_grupo_v101(x,''defesa'');');
  if novo=src then raise exception 'Motor de rolagem incompatível com V106.';end if;execute novo;
 end if;
 src:=pg_get_functiondef('public.resolver_golpe_grupo_v101(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb)'::regprocedure);
 if position('VAMPIRO_V106' in src)=0 then
  novo:=replace(src,'dano:=dado+coalesce(forca,0);','dano:=floor((dado+coalesce(forca,0))*case when atacante.tipo=''personagem'' then public.fator_dano_vampiro_v106(atacante.referencia_id) else 1 end)::integer; -- VAMPIRO_V106');
  novo:=replace(novo,'x.raca is distinct from ''Ghoul''','(x.raca is distinct from ''Ghoul'' and x.raca is distinct from ''Vampiro'')');
  novo:=replace(novo,'forca:=greatest(0,rp.forca+coalesce((public.bonus_ghoul_v96(rp)->>''forca'')::integer,0));',
   'forca:=greatest(0,rp.forca+coalesce((public.bonus_ghoul_v96(rp)->>''forca'')::integer,0)+case when rp.raca=''Vampiro'' then coalesce((public.origem_vampiro_v106(rp)->''atributos''->>''forca'')::integer,0) else 0 end);');
  if novo=src then raise exception 'Motor de dano incompatível com V106.';end if;execute novo;
 end if;
 src:=pg_get_functiondef('public.finalizar_confronto_personagem_derrotado()'::regprocedure);
 novo:=replace(src,'new.raca is distinct from ''Ghoul''','(new.raca is distinct from ''Ghoul'' and new.raca is distinct from ''Vampiro'')');if position('Vampiro' in src)=0 and novo<>src then execute novo;end if;
 src:=pg_get_functiondef('public.rolar_confronto_grupo_base_v100(uuid,uuid,text,uuid)'::regprocedure);
 novo:=replace(src,'x.vida_atual<=0 or x.sanidade_atual<=0','x.vida_atual<=0 or ((x.rpg is distinct from ''abismo'' or x.raca is distinct from ''Vampiro'') and x.sanidade_atual<=0)');if novo<>src then execute novo;end if;
 src:=pg_get_functiondef('public.acao_confronto(uuid,text,uuid,text)'::regprocedure);
 if position('VAMPIRO_V106' in src)=0 then
  novo:=replace(src,'dano:=greatest(0,dano_dado+forca_atacante*case when (c.ultimo_evento->>''critico'')::boolean then 2 else 1 end);',
   'dano:=floor(greatest(0,dano_dado+forca_atacante*case when (c.ultimo_evento->>''critico'')::boolean then 2 else 1 end)*public.fator_dano_vampiro_v106(case c.turno_lado when ''a'' then c.personagem_a_id else c.personagem_b_id end))::integer; -- VAMPIRO_V106');
  if novo=src then raise exception 'Motor de duelo incompatível com V106.';end if;
  novo:=replace(novo,'and x.raca=''Ghoul'') then','and x.raca in(''Ghoul'',''Vampiro'')) then');
  novo:=replace(novo,'case origem when ''Nerd'' then -2 when ''Lutador'' then 1 when ''Bodybuilder'' then 3 else 0 end',
   'case when raca=''Vampiro'' then coalesce((public.origem_vampiro_v106(personagens)->''atributos''->>''forca'')::integer,0) else case origem when ''Nerd'' then -2 when ''Lutador'' then 1 when ''Bodybuilder'' then 3 else 0 end end');execute novo;
 end if;
end $$;
revoke all on function public.turno_grupo_vampiro_v106(),public.turno_duelo_vampiro_v106() from public,anon,authenticated;
-- O espelho na ficha nunca concede Sangue, bônus ou formas livres por UPDATE direto.
create or replace function public.proteger_espelho_vampiro_v106()
returns trigger language plpgsql security definer set search_path=public as $$
declare espelho jsonb;
begin
 if new.rpg='abismo' and new.raca='Vampiro' then
  select to_jsonb(s)-'personagem_id' into espelho from public.vampiro_estado_v106 s where s.personagem_id=new.id;
  new.estado_racial:=(coalesce(new.estado_racial,'{}'::jsonb)-'vampiro')||case when espelho is null then '{}'::jsonb else jsonb_build_object('vampiro',espelho) end;
 end if;return new;
end $$;
revoke all on function public.proteger_espelho_vampiro_v106() from public,anon,authenticated;
drop trigger if exists proteger_espelho_vampiro_v106 on public.personagens;
create trigger proteger_espelho_vampiro_v106 before insert or update of estado_racial,raca on public.personagens for each row execute function public.proteger_espelho_vampiro_v106();

-- Não permite que clientes antigos liguem formas gratuitamente pela RPC genérica.
do $$ begin
 if to_regprocedure('public.definir_habilidade_ativa_base_v105(uuid,boolean)') is null then alter function public.definir_habilidade_ativa(uuid,boolean) rename to definir_habilidade_ativa_base_v105;end if;
end $$;
revoke all on function public.definir_habilidade_ativa_base_v105(uuid,boolean) from public,anon,authenticated;
create or replace function public.definir_habilidade_ativa(habilidade_alvo uuid,nova_ativa boolean)
returns boolean language plpgsql security definer set search_path=public as $$
begin
 if exists(select 1 from public.habilidades_personagem where id=habilidade_alvo and origem_habilidade='racial' and raca_origem='Vampiro') then raise exception 'Use o controle Vampiro V106 para custos e limites.';end if;
 return public.definir_habilidade_ativa_base_v105(habilidade_alvo,nova_ativa);
end $$;
revoke all on function public.definir_habilidade_ativa(uuid,boolean) from public,anon;
grant execute on function public.definir_habilidade_ativa(uuid,boolean) to authenticated;

do $$ declare p record;begin
 for p in select id from public.personagens where rpg='abismo' and raca='Vampiro' loop perform public.sincronizar_habilidades_raciais(p.id); end loop;
end $$;
commit;
