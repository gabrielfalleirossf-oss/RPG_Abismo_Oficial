-- ABISMO V107. Requer V106. Instalação transacional e repetível.
begin;
do $$ begin
 if to_regclass('public.vampiro_estado_v106') is null or to_regclass('public.itens_personagem') is null then raise exception 'Instale Vampiro V106 e o inventário antes da V107.';end if;
 if to_regprocedure('public.obter_vampiro_base_v106(uuid)') is null then alter function public.obter_vampiro_v106(uuid) rename to obter_vampiro_base_v106;end if;
 if to_regprocedure('public.usar_vampiro_base_v106(uuid,integer,boolean,uuid)') is null then alter function public.usar_vampiro_v106(uuid,integer,boolean,uuid) rename to usar_vampiro_base_v106;end if;
 if to_regprocedure('public.configurar_vampiro_base_v106(uuid,text,integer)') is null then alter function public.configurar_vampiro_v106(uuid,text,integer) rename to configurar_vampiro_base_v106;end if;
 if to_regprocedure('public.rolar_confronto_grupo_base_v106(uuid,uuid,text,uuid)') is null then alter function public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid) rename to rolar_confronto_grupo_base_v106;end if;
 if to_regprocedure('public.resolver_golpe_grupo_base_v106(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb)') is null then alter function public.resolver_golpe_grupo_v101(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb) rename to resolver_golpe_grupo_base_v106;end if;
 if to_regprocedure('public.acao_confronto_base_v106(uuid,text,uuid,text)') is null then alter function public.acao_confronto(uuid,text,uuid,text) rename to acao_confronto_base_v106;end if;
 if to_regprocedure('public.sincronizar_habilidades_raciais_base_v106(uuid)') is null then alter function public.sincronizar_habilidades_raciais(uuid) rename to sincronizar_habilidades_raciais_base_v106;end if;
end $$;
revoke all on function public.obter_vampiro_base_v106(uuid),public.usar_vampiro_base_v106(uuid,integer,boolean,uuid),public.configurar_vampiro_base_v106(uuid,text,integer),public.rolar_confronto_grupo_base_v106(uuid,uuid,text,uuid),public.acao_confronto_base_v106(uuid,text,uuid,text),public.resolver_golpe_grupo_base_v106(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb) from public,anon,authenticated;
alter table public.confrontos_grupo_v71 add column if not exists ataque_magico_v107 boolean not null default false;
alter table public.confrontos add column if not exists ataque_magico_v107 boolean not null default false;
alter table public.itens_personagem add column if not exists vampiro_sangue_v107 integer;
create table if not exists public.vampiro_golpes_v107(
 tipo text not null,confronto_id uuid not null,personagem_id uuid not null references public.personagens(id) on delete cascade,
 alvo_id uuid,pericia text not null,primary key(tipo,confronto_id,personagem_id)
);
create table if not exists public.vampiro_qualidade_v107(
 personagem_id uuid primary key references public.personagens(id) on delete cascade,
 tipo text,confronto_id uuid,expira integer
);
create table if not exists public.vampiro_coracoes_v107(
 item_id uuid primary key references public.itens_personagem(id) on delete cascade,
 personagem_id uuid not null references public.personagens(id) on delete cascade,
 sangue integer not null check(sangue between 1 and 50)
);
alter table public.vampiro_golpes_v107 enable row level security;
alter table public.vampiro_qualidade_v107 enable row level security;
alter table public.vampiro_coracoes_v107 enable row level security;
revoke all on public.vampiro_golpes_v107,public.vampiro_qualidade_v107,public.vampiro_coracoes_v107 from public,anon,authenticated;
revoke all on function public.sincronizar_habilidades_raciais_base_v106(uuid) from public,anon,authenticated;

insert into public.vampiro_catalogo_v106(chave,definicao) values
 ('dieta-sanguinea','{"nome":"Dieta Sanguínea","min":0,"uso":"passiva","custo":0,"duracao":"Permanente","recarga":"Automática","descricao":"Não se alimenta de comida comum. Precisa de sangue de criaturas vivas ou de sangue armazenado adequadamente. Restrição narrativa permanente."}'::jsonb),
 ('sangue-contaminado','{"nome":"Sangue Contaminado","min":0,"uso":"passiva","custo":0,"duracao":"2 rodadas","recarga":"Condicional","descricao":"Ao beber sangue podre, contaminado ou em decomposição, sofre Fraqueza de 30% na Força e no dano por duas rodadas. O Mestre registra a condição.","condicional":true}'::jsonb),
 ('sangue-puro','{"nome":"Sangue Puro","min":0,"uso":"passiva","custo":0,"duracao":"2 rodadas","recarga":"Condicional","descricao":"Ao beber sangue de Elfo, recebe 40% de aumento na Força e no dano por duas rodadas. O Mestre registra a condição.","condicional":true}'::jsonb),
 ('predador-superior','{"nome":"Predador Superior","min":0,"uso":"passiva","custo":0,"duracao":"Permanente","recarga":"Automática","descricao":"Sua presença desperta medo instintivo na maioria das criaturas. Chefes e criaturas poderosas tentam confrontá-lo; criaturas atacadas ainda podem reagir e se defender. Seres inanimados são imunes. Condução narrativa do Mestre."}'::jsonb),
 ('maldicao-solar','{"nome":"Maldição Solar","min":0,"uso":"passiva","custo":0,"duracao":"Enquanto exposto ao Sol","recarga":"Condicional","descricao":"Sofre 10 de dano direto na Vida por turno sob luz solar direta. O Mestre marca e encerra a exposição. Enxame Noturno e Eclipse Eterno protegem do Sol; Corpo de Névoa não protege.","condicional":true}'::jsonb),
 ('anemia-reversa','{"nome":"Anemia Reversa","min":0,"uso":"passiva","custo":0,"duracao":"Ao beber sangue de Ghoul","recarga":"Condicional","descricao":"Ao ingerir sangue de Ghoul, perde 30% da Vida máxima, arredondado para cima. O Mestre confirma cada ingestão e aplica a perda uma vez.","condicional":true}'::jsonb),
 ('regeneracao-sanguinea','{"nome":"Regeneração Sanguínea","min":0,"uso":"acao","custo":null,"duracao":"Instantânea","recarga":"1 uso por confronto","descricao":"Uma vez por confronto, escolha quantos pontos de Sangue deseja converter em Vida. Conversão de 1 para 1, sem ultrapassar a Vida máxima. Sob Eclipse Eterno, recupera o dobro por ponto gasto.","limite":1}'::jsonb),
 ('garras-presas','{"nome":"Garras","min":0,"uso":"passiva","custo":0,"duracao":"Permanente","recarga":"Automática","descricao":"As garras são incorporadas ao HtH. Quando o Vampiro acerta esse ataque, o dado normal de dano passa a ser 1d5, em vez de 1d4, mantendo a Força e os modificadores. Não é um dado extra.","dano":"HtH: 1d5 + Força"}'::jsonb),
 ('mordida','{"nome":"Mordida","min":0,"uso":"acao","custo":0,"duracao":"Ataque e defesa do alvo","recarga":"Sem recarga","descricao":"Faça um ataque com 1d20 puro, sem bônus. O alvo pode responder com Esquiva ou Bloqueio. Se acertar, causa 1d7 + Força, com os modificadores de dano. A mordida usa sua ação e o turno segue após a defesa.","dano":"1d7 + Força"}'::jsonb),
 ('arsenal-hematico','{"nome":"Arsenal Hemático","min":0,"uso":"acao","custo":15,"duracao":"Até desfazer a criação","recarga":"Sem recarga","descricao":"Crie uma arma com o próprio sangue por 15 de Sangue. Só pode manter uma criação desta versão. Forma e dano são conduzidos pelo Mestre.","max":1,"alternavel":true}'::jsonb),
 ('armazenamento-sanguineo','{"nome":"Armazenamento Sanguíneo","min":0,"uso":"acao","custo":null,"duracao":"Coração no inventário","recarga":"Sem recarga","descricao":"Escolha de 1 a 50 pontos da sua Reserva para cristalizar em um coração. Cada coração comporta até 50 de Sangue e aparece no inventário. Usá-lo recupera Sangue até o limite da Reserva, preservando o restante no coração."}'::jsonb),
 ('corpo-nevoa','{"nome":"Corpo de Névoa","min":1,"uso":"acao_reacao","custo":15,"duracao":"1 turno","recarga":"3 usos por confronto","descricao":"Transforme-se em névoa por 15 de Sangue, até três vezes por confronto. Como reação, evita automaticamente um golpe físico, sem rolagem de defesa. Não evita golpes mágicos e continua vulnerável ao Sol. Evolui para Enxame Noturno.","max":1,"limite":3,"alternavel":true}'::jsonb),
 ('soberania-carmesim','{"nome":"Soberania Carmesim","min":1,"uso":"acao","custo":30,"duracao":"Conduzida pelo Mestre","recarga":"1 uso por confronto","descricao":"Controle o próprio sangue dentro de uma criatura ferida que possua sangue, não seja Ghoul e tenha menos Vida que você. Contra alvo com mais Vida, apenas paralisa por um turno. Custa 30 de Sangue, uma vez por confronto. O Mestre confirma o alvo, conduz e encerra o efeito.","max":1,"limite":1,"narrativa":true,"alternavel":true}'::jsonb),
 ('arsenal-hematico-aprimorado','{"nome":"Arsenal Hemático Aprimorado","min":2,"uso":"acao","custo":20,"duracao":"Até desfazer a criação","recarga":"20 de Sangue por criação","descricao":"Crie até duas armas simultâneas, escudos ou armaduras de sangue. Custa 20 de Sangue por criação. Armas causam 1d10 + Força. O Mestre conduz proteção e formas; encerre uma criação para liberar seu espaço.","alternavel":true,"dano":"1d10 + Força"}'::jsonb),
 ('enxame-noturno','{"nome":"Enxame Noturno","min":2,"uso":"acao_reacao","custo":20,"duracao":"Até encerrar a forma","recarga":"Sem recarga","descricao":"Evolução do Corpo de Névoa: substitui essa habilidade. Transforme-se em morcegos, voe e reapareça onde o enxame estiver por 20 de Sangue. Como reação, evita um golpe físico automaticamente. Imune ao Sol na forma de enxame, mas vulnerável a dano mágico.","alternavel":true}'::jsonb),
 ('soberania-carmesim-aprimorada','{"nome":"Soberania Carmesim Aprimorada","min":2,"uso":"acao","custo":null,"duracao":"Até 2 turnos de paralisia","recarga":"A definir","descricao":"Controle até três criaturas feridas: puxe, suspenda, imobilize ou drene sangue à distância. Efeito completo somente em inimigos mais fracos; nos demais, paralisia por dois turnos. Custo, frequência e drenagem aguardam regras do Mestre.","pendente":true}'::jsonb),
 ('sentidos-aprimorados','{"nome":"Sentidos Aprimorados","min":2,"uso":"passiva","custo":0,"duracao":"Permanente","recarga":"Automática","descricao":"Sente a presença de seres que possuem sangue em até 100 metros. O Mestre revela as presenças de acordo com a cena."}'::jsonb),
 ('eclipse-eterno','{"nome":"Eclipse Eterno","min":3,"uso":"acao","custo":50,"duracao":"Até encerrar ou faltar Sangue","recarga":"15 de Sangue a cada 2 turnos","descricao":"Ative por 50 de Sangue. A manutenção custa 15 de Sangue a cada dois dos seus turnos. Ativa Domínio do Eclipse e encerra automaticamente se não puder pagar a manutenção.","alternavel":true}'::jsonb),
 ('dominio-eclipse','{"nome":"Domínio do Eclipse","min":3,"uso":"passiva","custo":0,"duracao":"Enquanto Eclipse Eterno estiver ativo","recarga":"Condicional","descricao":"Sob Eclipse Eterno: imune ao Sol, bônus raciais dobrados, Arsenal em qualquer forma, deslocamento entre sombras, regeneração dobrada e localização de seres com sangue. Criaturas feridas perdem sangue, parte absorvida pelo Vampiro; criaturas fracas paralisam de medo; Soberania pode alcançar todos os inimigos mais fracos e feridos na área. Drenagem e controle coletivo aguardam regras do Mestre.","condicional":true}'::jsonb)
on conflict(chave) do update set definicao=excluded.definicao;

create or replace function public.sincronizar_habilidades_raciais(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
begin
 perform public.sincronizar_habilidades_raciais_base_v106(personagem_alvo);
 if exists(select 1 from public.personagens where id=personagem_alvo and rpg='abismo' and raca='Vampiro' and etapa_raca>=2) then
  update public.vampiro_estado_v106 set nevoa=false where personagem_id=personagem_alvo and nevoa;
  perform public.espelhar_vampiro_v106(personagem_alvo);
 end if;
end $$;
revoke all on function public.sincronizar_habilidades_raciais(uuid) from public,anon;
grant execute on function public.sincronizar_habilidades_raciais(uuid) to authenticated;

create or replace function public.obter_vampiro_v106(personagem_alvo uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare r jsonb;ctx jsonb;g public.confrontos_grupo_v71;c public.confrontos;a uuid;acao boolean:=false;reacao boolean:=false;magico boolean:=false;
begin
 r:=public.obter_vampiro_base_v106(personagem_alvo);if not coalesce((r->>'aplica')::boolean,false) then return r;end if;
 ctx:=r->'confronto';
 if ctx->>'tipo'='grupo' then
  select * into g from public.confrontos_grupo_v71 where id=(ctx->>'id')::uuid;
  select id into a from public.confronto_participantes_v71 where confronto_id=g.id and tipo='personagem' and referencia_id=personagem_alvo and not eliminado;
  acao:=g.ativo and not g.pausado and g.fase='acao' and a=g.turno_participante_id;
  reacao:=g.ativo and not g.pausado and g.fase='defesa' and a=g.alvo_id;magico:=g.ataque_magico_v107;
 elsif ctx->>'tipo'='duelo' then
  select * into c from public.confrontos where id=(ctx->>'id')::uuid;
  acao:=c.ativo and not coalesce(c.pausado,false) and c.fase_turno='ataque' and personagem_alvo=(case c.turno_lado when 'a' then c.personagem_a_id else c.personagem_b_id end);
  reacao:=c.ativo and not coalesce(c.pausado,false) and c.fase_turno='defesa' and personagem_alvo=(case c.turno_lado when 'a' then c.personagem_b_id else c.personagem_a_id end);magico:=c.ataque_magico_v107;
 end if;
 return r||jsonb_build_object('regras',107,'pode_atacar',coalesce(acao,false),'pode_reagir',coalesce(reacao,false),'ataque_magico',magico,
 'golpe_confirmado',exists(select 1 from public.vampiro_golpes_v107 where personagem_id=personagem_alvo and tipo=ctx->>'tipo' and confronto_id=(ctx->>'id')::uuid));
end $$;
revoke all on function public.obter_vampiro_v106(uuid) from public,anon;
grant execute on function public.obter_vampiro_v106(uuid) to authenticated;

-- Efeitos de sangue usam rodadas do confronto, não relógio de parede nem abertura de ficha.
do $$ declare s text;n text;begin
 s:=pg_get_functiondef('public.turno_vampiro_v106(uuid,text,uuid,text)'::regprocedure);
 n:=replace(s,'puro=greatest(0,puro-1),contaminado=greatest(0,contaminado-1),','');
 if n<>s then execute n;end if;
end $$;
create or replace function public.expirar_sangue_v107(pid uuid,tipo_ctx text,cid uuid,rodada integer)
returns void language plpgsql security definer set search_path=public as $$
declare s public.vampiro_estado_v106;q public.vampiro_qualidade_v107;restantes integer;
begin
 select * into s from public.vampiro_estado_v106 where personagem_id=pid for update;
 if s.personagem_id is null or (s.puro=0 and s.contaminado=0) then return;end if;
 insert into public.vampiro_qualidade_v107(personagem_id) values(pid) on conflict do nothing;
 select * into q from public.vampiro_qualidade_v107 where personagem_id=pid for update;
 if q.confronto_id is distinct from cid or q.tipo is distinct from tipo_ctx or q.expira is null then
  update public.vampiro_qualidade_v107 set tipo=tipo_ctx,confronto_id=cid,expira=rodada+greatest(s.puro,s.contaminado) where personagem_id=pid;
  return;
 end if;
 restantes:=greatest(0,q.expira-rodada);
 update public.vampiro_estado_v106 set puro=case when puro>0 then restantes else 0 end,contaminado=case when contaminado>0 then restantes else 0 end where personagem_id=pid;
 perform public.espelhar_vampiro_v106(pid);
end $$;
revoke all on function public.expirar_sangue_v107(uuid,text,uuid,integer) from public,anon,authenticated;
create or replace function public.rodada_sangue_v107()
returns trigger language plpgsql security definer set search_path=public as $$
declare a record;
begin
 if tg_table_name='confrontos_grupo_v71' then
  if new.rpg='abismo' and new.ativo and new.fase in('acao','defesa') then
   for a in select referencia_id id from public.confronto_participantes_v71 where confronto_id=new.id and tipo='personagem' loop perform public.expirar_sangue_v107(a.id,'grupo',new.id,new.rodada_racial_v101::integer);end loop;
  end if;
 elsif new.rpg='abismo' and new.ativo and new.fase_v60<>'votacao' then
  perform public.expirar_sangue_v107(new.personagem_a_id,'duelo',new.id,new.rodada_racial_v92::integer);
  perform public.expirar_sangue_v107(new.personagem_b_id,'duelo',new.id,new.rodada_racial_v92::integer);
 end if;return new;
end $$;
revoke all on function public.rodada_sangue_v107() from public,anon,authenticated;
drop trigger if exists zz_rodada_sangue_v107 on public.confrontos_grupo_v71;
create trigger zz_rodada_sangue_v107 after update on public.confrontos_grupo_v71 for each row execute function public.rodada_sangue_v107();
drop trigger if exists zz_rodada_sangue_v107 on public.confrontos;
create trigger zz_rodada_sangue_v107 after update on public.confrontos for each row execute function public.rodada_sangue_v107();
create or replace function public.configurar_vampiro_v106(personagem_alvo uuid,comando text,valor integer default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare r jsonb;ctx jsonb;rodada integer;
begin
 if comando='limpar-qualidade' then raise exception 'O efeito do sangue termina automaticamente após 2 rodadas.';end if;
 r:=public.configurar_vampiro_base_v106(personagem_alvo,comando,valor);
 if comando in('sangue-puro','sangue-contaminado') then
  ctx:=r->'confronto';
  if ctx->>'tipo'='grupo' then select rodada_racial_v101 into rodada from public.confrontos_grupo_v71 where id=(ctx->>'id')::uuid;
  elsif ctx->>'tipo'='duelo' then select rodada_racial_v92 into rodada from public.confrontos where id=(ctx->>'id')::uuid;end if;
  insert into public.vampiro_qualidade_v107(personagem_id,tipo,confronto_id,expira) values(personagem_alvo,ctx->>'tipo',(ctx->>'id')::uuid,rodada+2)
  on conflict(personagem_id) do update set tipo=excluded.tipo,confronto_id=excluded.confronto_id,expira=excluded.expira;
 end if;return public.obter_vampiro_v106(personagem_alvo);
end $$;
revoke all on function public.configurar_vampiro_v106(uuid,text,integer) from public,anon;
grant execute on function public.configurar_vampiro_v106(uuid,text,integer) to authenticated;

-- Inventário: a quantidade autêntica é privada. Editar ou duplicar a ficha do item não cria Sangue.
create or replace function public.proteger_coracao_v107()
returns trigger language plpgsql security definer set search_path=public as $$
declare c public.vampiro_coracoes_v107;
begin
 select * into c from public.vampiro_coracoes_v107 where item_id=new.id;
 if c.item_id is null then new.vampiro_sangue_v107:=null;
 else new.vampiro_sangue_v107:=c.sangue;new.personagem_id:=c.personagem_id;new.bonus:=c.sangue||' / 50 de Sangue';end if;return new;
end $$;
revoke all on function public.proteger_coracao_v107() from public,anon,authenticated;
drop trigger if exists proteger_coracao_v107 on public.itens_personagem;
create trigger proteger_coracao_v107 before insert or update on public.itens_personagem for each row execute function public.proteger_coracao_v107();
create or replace function public.cristalizar_sangue_v107(personagem_alvo uuid,quantidade integer,tentativa uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;s public.vampiro_estado_v106;r jsonb;iid uuid;token uuid:=coalesce(tentativa,gen_random_uuid());
begin
 select * into p from public.personagens where id=personagem_alvo for update;
 if p.id is null or p.rpg is distinct from 'abismo' or p.raca is distinct from 'Vampiro' or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.';end if;
 select resultado into r from public.vampiro_tentativas_v106 where personagem_id=p.id and vampiro_tentativas_v106.tentativa=token;
 if found then return r||public.obter_vampiro_v106(p.id);end if;
 if quantidade is null or quantidade not between 1 and 50 then raise exception 'Escolha de 1 a 50 de Sangue por coração.';end if;
 select * into s from public.vampiro_estado_v106 where personagem_id=p.id for update;
 if s.sangue_atual<quantidade then raise exception 'Sangue insuficiente.';end if;
 update public.vampiro_estado_v106 set sangue_atual=sangue_atual-quantidade where personagem_id=p.id;
 insert into public.itens_personagem(personagem_id,nome,descricao,bonus,criado_por) values(p.id,'Coração de Sangue','Sangue cristalizado. Capacidade: 50. O restante é preservado quando a Reserva não comporta todo o conteúdo.',quantidade||' / 50 de Sangue',auth.uid()) returning id into iid;
 insert into public.vampiro_coracoes_v107 values(iid,p.id,quantidade);
 update public.itens_personagem set vampiro_sangue_v107=quantidade where id=iid;
 perform public.espelhar_vampiro_v106(p.id);
 r:=public.obter_vampiro_v106(p.id)||jsonb_build_object('item_id',iid,'mensagem','Coração criado no inventário com '||quantidade||' de Sangue.');
 insert into public.vampiro_tentativas_v106 values(p.id,token,r);return r;
end $$;
revoke all on function public.cristalizar_sangue_v107(uuid,integer,uuid) from public,anon;
grant execute on function public.cristalizar_sangue_v107(uuid,integer,uuid) to authenticated;
create or replace function public.usar_coracao_v107(item_alvo uuid,tentativa uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c public.vampiro_coracoes_v107;p public.personagens;s public.vampiro_estado_v106;n integer;r jsonb;token uuid:=coalesce(tentativa,gen_random_uuid());
begin
 select t.resultado into r from public.vampiro_tentativas_v106 t join public.personagens dono on dono.id=t.personagem_id
 where t.tentativa=token and t.resultado->>'item_id'=item_alvo::text and dono.rpg='abismo' and dono.raca='Vampiro' and auth.uid() is not null
 and (dono.usuario_id=auth.uid() or public.usuario_e_mestre(dono.rpg));
 if found then return r||public.obter_vampiro_v106((r->'personagem'->>'id')::uuid);end if;
 select * into c from public.vampiro_coracoes_v107 where item_id=item_alvo;
 select * into p from public.personagens where id=c.personagem_id for update;
 if p.id is null or p.rpg is distinct from 'abismo' or p.raca is distinct from 'Vampiro' or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Coração indisponível ou sem autorização.';end if;
 select resultado into r from public.vampiro_tentativas_v106 where personagem_id=p.id and vampiro_tentativas_v106.tentativa=token;
 if found then return r||public.obter_vampiro_v106(p.id);end if;
 select * into c from public.vampiro_coracoes_v107 where item_id=item_alvo for update;
 if not found then raise exception 'Este coração já foi consumido.';end if;
 select * into s from public.vampiro_estado_v106 where personagem_id=p.id for update;
 n:=least(c.sangue,s.sangue_max-s.sangue_atual);if n<=0 then raise exception 'Reserva de Sangue cheia. O coração foi preservado.';end if;
 update public.vampiro_estado_v106 set sangue_atual=sangue_atual+n where personagem_id=p.id;
 if n=c.sangue then delete from public.itens_personagem where id=c.item_id;
 else
  update public.vampiro_coracoes_v107 set sangue=sangue-n where item_id=c.item_id;
  update public.itens_personagem set bonus=(c.sangue-n)||' / 50 de Sangue',vampiro_sangue_v107=c.sangue-n where id=c.item_id;
 end if;
 perform public.espelhar_vampiro_v106(p.id);
 r:=public.obter_vampiro_v106(p.id)||jsonb_build_object('item_id',item_alvo,'mensagem',n||' de Sangue recuperado.','sangue_recuperado',n);
 insert into public.vampiro_tentativas_v106 values(p.id,token,r);return r;
end $$;
revoke all on function public.usar_coracao_v107(uuid,uuid) from public,anon;
grant execute on function public.usar_coracao_v107(uuid,uuid) to authenticated;

-- Acrescenta Mordida às ações ofensivas, com exatamente 1d20 puro.
do $$ declare s text;n text;begin
 s:=pg_get_functiondef('public.rolar_confronto_grupo_base_v106(uuid,uuid,text,uuid)'::regprocedure);
 if position('MORDIDA_V107' in s)=0 then
  n:=replace(s,'''Vontade'',''Sem defesa'')','''Vontade'',''Sem defesa'',''Mordida'')');
  n:=replace(n,'(''HtH'',''Pontaria'',''Esgrima'',''Combate com haste'')','(''HtH'',''Pontaria'',''Esgrima'',''Combate com haste'',''Mordida'')');
  n:=replace(n,'for i in 1..least(5,greatest(1,coalesce(attr,1))) loop',
   'if pericia=''Mordida'' then -- MORDIDA_V107
    if p.tipo<>''personagem'' or x.raca is distinct from ''Vampiro'' or g.fase<>''acao'' then raise exception ''Mordida exige um Vampiro no próprio turno.'';end if;attr:=1;bonus:=0;end if;
   for i in 1..least(5,greatest(1,coalesce(attr,1))) loop');
  if n=s then raise exception 'Motor incompatível com Mordida V107.';end if;execute n;
 end if;
 s:=pg_get_functiondef('public.resolver_golpe_grupo_base_v106(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb)'::regprocedure);
 if position('GARRAS_V107' in s)=0 then
  n:=replace(s,'case g.ataque_pericia when ''HtH'' then 4 when ''Combate com haste'' then 10 else 6 end',
   'case when g.ataque_pericia=''Mordida'' then 7 when g.ataque_pericia=''HtH'' and atacante.tipo=''personagem'' and rp.raca=''Vampiro'' then 5 else case g.ataque_pericia when ''HtH'' then 4 when ''Combate com haste'' then 10 else 6 end end');
  n:=replace(n,'''dano'',dano,''dano_dado'',dado,','''dano'',dano,''dano_dado'',dado,''garras_v107'',g.ataque_pericia=''HtH'' and rp.raca=''Vampiro'',');
  if n=s then raise exception 'Motor incompatível com Garras V107.';end if;execute replace(n,'begin','begin -- GARRAS_V107');
 end if;
 s:=pg_get_functiondef('public.acao_confronto_base_v106(uuid,text,uuid,text)'::regprocedure);
 if position('GARRAS_V107' in s)=0 then
  n:=replace(s,'(''HtH'',''Pontaria'',''Esgrima'',''Combate com haste'')','(''HtH'',''Pontaria'',''Esgrima'',''Combate com haste'',''Mordida'')');
  n:=replace(n,'(''Pontaria'',''HtH'',''Combate com haste'',''Esgrima'')','(''Pontaria'',''HtH'',''Combate com haste'',''Esgrima'',''Mordida'')');
  n:=replace(n,'faces_dano:=case c.ataque_pericia when ''HtH'' then 4 when ''Combate com haste'' then 10 else 6 end;',
   'faces_dano:=case when c.ataque_pericia=''Mordida'' then 7 when c.ataque_pericia=''HtH'' and exists(select 1 from public.personagens v where v.raca=''Vampiro'' and v.id=case c.turno_lado when ''a'' then c.personagem_a_id else c.personagem_b_id end) then 5 else case c.ataque_pericia when ''HtH'' then 4 when ''Combate com haste'' then 10 else 6 end end; -- GARRAS_V107');
  n:=replace(n,'dado:=floor(random()*20)::integer+1;total:=dado+bonus;',
   'if pericia=''Mordida'' then if ator_tipo<>''personagem'' or p.raca is distinct from ''Vampiro'' or c.fase_turno<>''ataque'' then raise exception ''Mordida exige um Vampiro no próprio turno.'';end if;bonus:=0;end if;
   dado:=floor(random()*20)::integer+1;total:=dado+bonus;');
  if n=s then raise exception 'Motor de duelo incompatível com V107.';end if;execute n;
 end if;
end $$;
create or replace function public.marcar_golpe_v107(tipo_ctx text,cid uuid,pid uuid,alvo uuid,pericia text)
returns void language plpgsql security definer set search_path=public as $$
begin
 if pericia not in('HtH','Pontaria','Esgrima','Combate com haste') or not exists(select 1 from public.personagens where id=pid and rpg='abismo' and raca='Vampiro') then return;end if;
 insert into public.vampiro_golpes_v107 values(tipo_ctx,cid,pid,alvo,pericia) on conflict(tipo,confronto_id,personagem_id) do update set alvo_id=excluded.alvo_id,pericia=excluded.pericia;
end $$;
revoke all on function public.marcar_golpe_v107(text,uuid,uuid,uuid,text) from public,anon,authenticated;
create or replace function public.resolver_golpe_grupo_v101(g public.confrontos_grupo_v71,p public.confronto_participantes_v71,pericia text,defesa_total integer,defesa_dados integer[],automatico boolean default false,teste jsonb default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare r jsonb;pid uuid;
begin
 r:=public.resolver_golpe_grupo_base_v106(g,p,pericia,defesa_total,defesa_dados,automatico,teste);
 if coalesce((r->>'acertou')::boolean,false) then
  select referencia_id into pid from public.confronto_participantes_v71 where id=g.atacante_id and tipo='personagem';
  perform public.marcar_golpe_v107('grupo',g.id,pid,p.referencia_id,g.ataque_pericia);
 end if;return r;
end $$;
revoke all on function public.resolver_golpe_grupo_v101(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb) from public,anon,authenticated;
create or replace function public.rolar_confronto_grupo_v71(confronto_alvo uuid,participante_alvo uuid,pericia text,alvo_participante uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare r jsonb;
begin
 r:=public.rolar_confronto_grupo_base_v106(confronto_alvo,participante_alvo,pericia,alvo_participante);
 if r->>'tipo'='ataque' then update public.confrontos_grupo_v71 set ataque_magico_v107=false where id=confronto_alvo;end if;return r;
end $$;
revoke all on function public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid) from public,anon;
grant execute on function public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid) to authenticated;
create or replace function public.ataque_grupo_v107(confronto_alvo uuid,participante_alvo uuid,pericia text,alvo_participante uuid,magico boolean default false)
returns jsonb language plpgsql security definer set search_path=public as $$
declare r jsonb;
begin
 r:=public.rolar_confronto_grupo_v71(confronto_alvo,participante_alvo,pericia,alvo_participante);
 if r->>'tipo'='ataque' then update public.confrontos_grupo_v71 set ataque_magico_v107=coalesce(magico,false) where id=confronto_alvo;end if;return r;
end $$;
revoke all on function public.ataque_grupo_v107(uuid,uuid,text,uuid,boolean) from public,anon;
grant execute on function public.ataque_grupo_v107(uuid,uuid,text,uuid,boolean) to authenticated;
create or replace function public.acao_confronto(confronto_alvo uuid,ator_tipo text,ator_id uuid,pericia text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c public.confrontos;r jsonb;pid uuid;alvo uuid;
begin
 select * into c from public.confrontos where id=confronto_alvo for update;
 r:=public.acao_confronto_base_v106(confronto_alvo,ator_tipo,ator_id,pericia);
 if r->>'tipo'='ataque' then update public.confrontos set ataque_magico_v107=false where id=c.id;end if;
 if c.fase_turno='defesa' and coalesce((r->>'acertou')::boolean,false) then
  pid:=case c.turno_lado when 'a' then c.personagem_a_id else c.personagem_b_id end;alvo:=ator_id;
  perform public.marcar_golpe_v107('duelo',c.id,pid,alvo,c.ataque_pericia);
 end if;return r;
end $$;
revoke all on function public.acao_confronto(uuid,text,uuid,text) from public,anon;
grant execute on function public.acao_confronto(uuid,text,uuid,text) to authenticated;
create or replace function public.ataque_duelo_v107(confronto_alvo uuid,ator_tipo text,ator_id uuid,pericia text,magico boolean default false)
returns jsonb language plpgsql security definer set search_path=public as $$
declare r jsonb;
begin
 r:=public.acao_confronto(confronto_alvo,ator_tipo,ator_id,pericia);
 if r->>'tipo'='ataque' then update public.confrontos set ataque_magico_v107=coalesce(magico,false) where id=confronto_alvo;end if;return r;
end $$;
revoke all on function public.ataque_duelo_v107(uuid,text,uuid,text,boolean) from public,anon;
grant execute on function public.ataque_duelo_v107(uuid,text,uuid,text,boolean) to authenticated;

create or replace function public.morder_vampiro_v107(habilidade_alvo uuid,alvo_participante uuid default null,tentativa uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare h public.habilidades_personagem;p public.personagens;ctx jsonb;g public.confrontos_grupo_v71;c public.confrontos;a public.confronto_participantes_v71;alvo uuid;ev jsonb;r jsonb;token uuid:=coalesce(tentativa,gen_random_uuid());
begin
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 select * into p from public.personagens where id=h.personagem_id;
 if h.id is null or h.chave_racial<>'mordida' or h.origem_habilidade<>'racial' or h.raca_origem is distinct from 'Vampiro' or p.raca is distinct from 'Vampiro' or p.rpg is distinct from 'abismo' or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Mordida não disponível.';end if;
 select resultado into r from public.vampiro_tentativas_v106 where personagem_id=p.id and vampiro_tentativas_v106.tentativa=token;
 if found then return r||public.obter_vampiro_v106(p.id);end if;
 ctx:=public.contexto_salto_ghoul_v104(p.id);
 if ctx->>'tipo'='grupo' then select * into g from public.confrontos_grupo_v71 where id=(ctx->>'id')::uuid for update;
 elsif ctx->>'tipo'='duelo' then select * into c from public.confrontos where id=(ctx->>'id')::uuid for update;else raise exception 'Inicie um confronto para usar Mordida.';end if;
 select * into p from public.personagens where id=p.id for update;
 select resultado into r from public.vampiro_tentativas_v106 where personagem_id=p.id and vampiro_tentativas_v106.tentativa=token;
 if found then return r||public.obter_vampiro_v106(p.id);end if;
 if p.vida_atual<=0 or (ctx->>'modo') is distinct from 'facilitado' then raise exception 'Mordida exige combate facilitado e personagem vivo.';end if;
 if g.id is not null then
  select * into a from public.confronto_participantes_v71 where confronto_id=g.id and tipo='personagem' and referencia_id=p.id and not eliminado;
  alvo:=alvo_participante;
  if alvo is null then select id into alvo from public.confronto_participantes_v71 where confronto_id=g.id and equipe<>a.equipe and not eliminado;
   if (select count(*) from public.confronto_participantes_v71 where confronto_id=g.id and equipe<>a.equipe and not eliminado)<>1 then raise exception 'Escolha o alvo da Mordida.';end if;end if;
  ev:=public.rolar_confronto_grupo_v71(g.id,a.id,'Mordida',alvo);
 else ev:=public.acao_confronto(c.id,'personagem',p.id,'Mordida');ev:=ev||jsonb_build_object('dados',jsonb_build_array(ev->'dado'),'melhor',ev->'dado');end if;
 r:=public.obter_vampiro_v106(p.id)||jsonb_build_object('combate_evento',ev,'mensagem','Mordida: o alvo deve responder com Esquiva ou Bloqueio.');
 insert into public.vampiro_tentativas_v106 values(p.id,token,r);return r;
end $$;
revoke all on function public.morder_vampiro_v107(uuid,uuid,uuid) from public,anon;
grant execute on function public.morder_vampiro_v107(uuid,uuid,uuid) to authenticated;
create or replace function public.usar_vampiro_v106(habilidade_alvo uuid,quantidade integer default 0,encerrar boolean default false,tentativa uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare h public.habilidades_personagem;p public.personagens;ctx jsonb;g public.confrontos_grupo_v71;c public.confrontos;a public.confronto_participantes_v71;r jsonb;ev jsonb;reacao boolean:=false;lado text;prox text;bonus integer;retorno text;token uuid:=coalesce(tentativa,gen_random_uuid());
begin
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 select * into p from public.personagens where id=h.personagem_id;
 if p.id is null or p.raca is distinct from 'Vampiro' or p.rpg is distinct from 'abismo' or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.';end if;
 if h.chave_racial='armazenamento-sanguineo' then return public.cristalizar_sangue_v107(p.id,quantidade,token);end if;
 if h.chave_racial='mordida' then return public.morder_vampiro_v107(h.id,null,token);end if;
 ctx:=public.contexto_salto_ghoul_v104(p.id);
 if ctx->>'tipo'='grupo' then select * into g from public.confrontos_grupo_v71 where id=(ctx->>'id')::uuid for update;
 elsif ctx->>'tipo'='duelo' then select * into c from public.confrontos where id=(ctx->>'id')::uuid for update;end if;
 select * into p from public.personagens where id=p.id for update;
 select resultado into r from public.vampiro_tentativas_v106 where personagem_id=p.id and vampiro_tentativas_v106.tentativa=token;
 if found then return r||public.obter_vampiro_v106(p.id);end if;
 if not encerrar and h.chave_racial in('soberania-carmesim','soberania-carmesim-aprimorada') and not exists(select 1 from public.vampiro_golpes_v107 where personagem_id=p.id and tipo=ctx->>'tipo' and confronto_id=(ctx->>'id')::uuid) then raise exception 'Acerte um golpe com HtH, Pontaria, Esgrima ou Combate com haste neste confronto primeiro.';end if;
 if not encerrar and h.chave_racial in('corpo-nevoa','enxame-noturno') and ctx->>'modo'='facilitado' then
  r:=public.obter_vampiro_v106(p.id);reacao:=coalesce((r->>'pode_reagir')::boolean,false);
  if not reacao and not coalesce((r->>'pode_atacar')::boolean,false) then raise exception 'Aguarde seu turno ou um ataque contra você.';end if;
  if reacao and coalesce((r->>'ataque_magico')::boolean,false) then raise exception 'Esta transformação não evita golpes mágicos.';end if;
 end if;
 r:=public.usar_vampiro_base_v106(h.id,quantidade,encerrar,token);
 if reacao then
  if g.id is not null then
   select * into a from public.confronto_participantes_v71 where confronto_id=g.id and tipo='personagem' and referencia_id=p.id;
   ev:=public.resolver_golpe_grupo_v101(g,a,h.nome,null,'{}',true,null);
  else
   lado:=case when c.personagem_a_id=p.id then 'a' else 'b' end;
   if c.bonus_restantes>1 then prox:=c.turno_lado;bonus:=c.bonus_restantes-1;retorno:=c.bonus_retorno_lado;
   elsif c.bonus_restantes=1 then prox:=c.bonus_retorno_lado;bonus:=0;else prox:=lado;bonus:=0;end if;
   ev:=jsonb_build_object('tipo','resolucao','defensor_nome',p.nome,'defesa_pericia',h.nome,'esquiva_automatica',true,'acertou',false,'dano',0,'dano_vida',0,'dano_defesa',0,'ataque_total',c.ataque_resultado);
   update public.confrontos set fase_turno='ataque',turno_lado=prox,bonus_restantes=bonus,bonus_retorno_lado=retorno,ataque_pericia=null,ataque_resultado=null,ultimo_evento=ev,versao=versao+1 where id=c.id;
  end if;
 end if;
 r:=r||public.obter_vampiro_v106(p.id)||jsonb_build_object('combate_evento',ev);
 update public.vampiro_tentativas_v106 set resultado=r where personagem_id=p.id and vampiro_tentativas_v106.tentativa=token;return r;
end $$;
revoke all on function public.usar_vampiro_v106(uuid,integer,boolean,uuid) from public,anon;
grant execute on function public.usar_vampiro_v106(uuid,integer,boolean,uuid) to authenticated;
do $$ declare p record;begin
 for p in select id from public.personagens where rpg='abismo' and raca='Vampiro' loop perform public.sincronizar_habilidades_raciais(p.id);end loop;
end $$;
notify pgrst,'reload schema';
commit;
