-- Instalador consolidado Fadas V119. Execute inteiro, até o COMMIT final.
-- Fadas V118. Fonte do instalador consolidado; catálogo inserido pelo exportador.
-- Requer V117 instalada. Não altera pontos-base, RLS ou regras de outras raças.
begin;
do $$begin
 if to_regprocedure('public.atacar_kitsune_v117(uuid,text,uuid,uuid,text)') is null then raise exception 'Instale a V117 antes das Fadas V118.';end if;
end $$;
create table if not exists public.fada_catalogo_v118(chave text primary key,definicao jsonb not null);
create table if not exists public.fada_estado_v118(
 personagem_id uuid primary key references public.personagens(id) on delete cascade,
 configuracoes text[] not null default '{}',contexto uuid,usos_guardiao integer not null default 0,
 usos_fossilizacao integer not null default 0,guardiao_vida integer not null default 0,
 guardiao_max integer not null default 0,guardiao_morto_etapa integer,guardiao_morto_sessao integer,
 sessao integer not null default 1,trava_ate integer not null default 0,primordiais_ate integer,
 guardiao_marca text,interceptando boolean not null default false,processando_golpe boolean not null default false,
 ultimo_interceptado integer not null default 0,ultimo_excesso integer not null default 0);
create table if not exists public.fada_operacoes_v118(
 personagem_id uuid not null references public.personagens(id) on delete cascade,tentativa uuid not null,
 parametros jsonb not null,resultado jsonb not null,primary key(personagem_id,tentativa));
create table if not exists public.fada_lancas_v118(
 fada_id uuid primary key references public.personagens(id) on delete cascade,
 alvo_tipo text not null check(alvo_tipo in('personagem','npc')),alvo_id uuid not null,
 contexto_tipo text not null,contexto_id uuid not null,rodada_inicial integer not null);
alter table public.fada_estado_v118 add column if not exists primordiais_sessao integer,
 add column if not exists girassol_usos integer not null default 0,
 add column if not exists armadura_vida integer not null default 0,
 add column if not exists armadura_recarga integer not null default 0,
 add column if not exists voo_recarga integer not null default 0,
 add column if not exists guardiao_aguarda_retorno boolean not null default false,
 add column if not exists polen boolean not null default false;
alter table public.fada_catalogo_v118 enable row level security;
alter table public.fada_estado_v118 enable row level security;
alter table public.fada_operacoes_v118 enable row level security;
alter table public.fada_lancas_v118 enable row level security;
revoke all on public.fada_catalogo_v118,public.fada_estado_v118,public.fada_operacoes_v118,public.fada_lancas_v118 from public,anon,authenticated;
insert into public.fada_catalogo_v118(chave,definicao) values
('tesouro-espiritual', '{"chave":"tesouro-espiritual","nome":"Tesouro Espiritual","min":0,"uso":"passiva","pm":0,"duracao":"Permanente","recarga":"Automática","descricao":"Um objeto favorito ligado à alma da Fada torna-se seu Tesouro Espiritual. Pode movê-lo por telepatia em distâncias curtas e médias e transformá-lo nas configurações disponíveis. O Mestre conduz alcance e vínculos narrativos."}'::jsonb),
('corpo-fragil', '{"chave":"corpo-fragil","nome":"Corpo Frágil","min":0,"uso":"passiva","pm":0,"duracao":"Permanente","recarga":"Automática","descricao":"Danos físicos sofridos pela Fada são dobrados. Seus ataques físicos causam metade do dano. Ataques mágicos e espirituais do Tesouro não sofrem essa redução."}'::jsonb),
('repouso-feerico', '{"chave":"repouso-feerico","nome":"Repouso Feérico","min":0,"uso":"passiva","pm":0,"duracao":"Permanente","recarga":"Durante sono ou descanso","descricao":"A Energia Espiritual só se recupera durante sono ou descanso. Fontes externas só funcionam quando afetam diretamente a alma. O Mestre confirma o descanso ou a fonte espiritual e a quantidade recuperada."}'::jsonb),
('chastiefol', '{"chave":"chastiefol","familia":"chastiefol","nome":"1ª Configuração · Chastiefol","min":0,"max":1,"uso":"acao","pm":10,"config":true,"ataque_separado":true,"atributo_ataque":"aptidao_magica","dados":1,"faces":8,"apt":true,"dano":"1d8 + Aptidão Mágica","duracao":"Até trocar ou encerrar a configuração","recarga":"Sem recarga","descricao":"Selecionar esta configuração transforma o Tesouro em uma lança controlada à distância; não realiza um ataque. Enquanto estiver selecionada, o botão separado da perícia Chastiefol permite atacar usando Aptidão Mágica em vez de Força ou Agilidade. Dano mágico e espiritual: 1d8 + Aptidão Mágica, sem a redução de Corpo Frágil. Selecionar a forma custa 10 de Energia; atacar com a perícia não cobra novamente."}'::jsonb),
('chastiefol-aprimorado', '{"chave":"chastiefol-aprimorado","familia":"chastiefol","nome":"Chastiefol Aprimorado","min":2,"uso":"acao","pm":10,"config":true,"ataque_separado":true,"atributo_ataque":"aptidao_magica","dados":1,"faces":10,"apt":true,"dano":"1d10 + Aptidão Mágica","duracao":"Até trocar ou encerrar a configuração","recarga":"Sem recarga","descricao":"Evolução de Chastiefol. Selecionar a forma não ataca: a perícia Chastiefol permanece em um botão separado e usa Aptidão Mágica em vez de Força ou Agilidade. Dano mágico e espiritual: 1d10 + Aptidão Mágica. Selecionar a forma custa 10 de Energia; atacar com a perícia não cobra novamente. Substitui a versão anterior."}'::jsonb),
('guardiao', '{"chave":"guardiao","familia":"guardiao","nome":"2ª Configuração · Guardião","min":0,"max":1,"uso":"acao_reacao","pm":15,"config":true,"ficha_propria":true,"pericias":["bloqueio","desvio","hth"],"turno_proprio":true,"limite":2,"dano":"1d10","duracao":"Configuração travada por 2 rodadas","recarga":"2 invocações por confronto","descricao":"O Tesouro vira uma criatura de musgos e plantas. Vida igual à Vida máxima da Fada + Aptidão Mágica; dano 1d10. Como reação, intercepta o golpe e garante a defesa da Fada. Enquanto a configuração estiver ativa, a Fada pode abrir a ficha própria do Guardião, com Bloqueio, Desvio e HTH, e usar o turno dele além do seu. Invocar custa 15 de Energia e impede mudar a configuração por duas rodadas. Se destruído, só retorna após a próxima evolução das asas. Possui 5 em cada atributo e age antes da Fada. Recebe o dano do golpe interceptado; o excesso atinge a Fada. Recuperação em repouso próximo à vegetação, confirmada pelo Mestre."}'::jsonb),
('guardiao-aprimorado', '{"chave":"guardiao-aprimorado","familia":"guardiao","nome":"Guardião Aprimorado","min":2,"uso":"acao_reacao","pm":15,"config":true,"ficha_propria":true,"pericias":["bloqueio","desvio","hth"],"turno_proprio":true,"limite":2,"dano":"1d10","duracao":"Configuração travada por 2 rodadas","recarga":"2 invocações por confronto","descricao":"Evolução do Guardião: Vida máxima da Fada + Aptidão Mágica + 20. Mantém dano 1d10, custo 15 e limite de duas invocações por confronto. Pode interceptar um golpe como reação e garante a defesa da Fada. Enquanto ativo, permite abrir sua ficha própria, com Bloqueio, Desvio e HTH, e usar seu turno além do turno da Fada. Possui 5 em cada atributo e age antes da Fada. Recebe o dano do golpe interceptado; o excesso atinge a Fada. Se destruído, fica indisponível até a próxima sessão. Substitui a versão anterior."}'::jsonb),
('fossilizacao', '{"chave":"fossilizacao","familia":"fossilizacao","nome":"3ª Configuração · Fossilização","min":0,"uso":"acao","pm":30,"config":true,"limite":1,"rodadas_fixacao":2,"duracao":"Lança fixada no alvo por 2 rodadas","recarga":"1 uso por confronto","descricao":"O Tesouro assume uma lança bifurcada. Para fossilizar, ela precisa permanecer no corpo do adversário por duas rodadas. A vítima pode usar sua ação para retirar a lança de si mesma e interromper a tentativa. Custa 30 de Energia, com um uso por confronto. Retirar a lança consome a ação da vítima, automaticamente e sem teste. Se permanecer por duas rodadas, a vítima morre."}'::jsonb),
('voo-feerico', '{"chave":"voo-feerico","nome":"Voo","min":0,"uso":"acao_reacao","pm":0,"rodadas":4,"duracao":"Voo livre fora de confronto","recarga":"Esquiva: 4 rodadas","descricao":"Mesmo sem asas, voa livremente fora de confronto. Em combate, pode usar Voo como reação para esquivar-se de um golpe, uma vez a cada quatro rodadas."}'::jsonb),
('girassol', '{"chave":"girassol","familia":"girassol","nome":"4ª Configuração · Girassol","min":1,"max":1,"uso":"acao","pm":40,"config":true,"sessao":2,"fixo":20,"apt":true,"dano":"20 + Aptidão Mágica","duracao":"Ataque de energia solar","recarga":"2 usos por sessão","descricao":"Um broto colossal emerge do solo e dispara uma rajada solar. Acerto sempre garantido: causa 20 + Aptidão Mágica. Selecionar a forma custa 40 de Energia; até dois ataques por sessão."}'::jsonb),
('girassol-aprimorado', '{"chave":"girassol-aprimorado","familia":"girassol","nome":"Girassol Aprimorado","min":2,"uso":"acao","pm":50,"config":true,"sessao":3,"fixo":25,"apt":true,"dano":"25 + Aptidão Mágica","duracao":"Ataque de energia solar","recarga":"3 usos por sessão","descricao":"Evolução de Girassol: acerto sempre garantido, causa 25 + Aptidão Mágica. Selecionar a forma custa 50 de Energia; até três ataques por sessão. Substitui a versão anterior sem recriar o contador da sessão."}'::jsonb),
('aumentar', '{"chave":"aumentar","familia":"aumentar","nome":"5ª Configuração · Aumentar","min":1,"max":1,"uso":"acao","pm":0,"por_lamina":3,"dano_lamina":1,"config":true,"dano":"1 por lâmina","duracao":"Ataque com lâminas espirituais","recarga":"Sem recarga","descricao":"Cria lâminas pequenas e extremamente afiadas. Escolha a quantidade antes de confirmar: cada lâmina custa 3 de Energia e causa 1 de dano. Sem Asas Primordiais, o limite depende da Energia disponível; durante as Asas, até 40 lâminas gratuitas. Acerto garantido contra Poder igual ou menor; contra Poder maior, Aptidão Mágica contra Bloqueio ou Esquiva."}'::jsonb),
('aumentar-aprimorado', '{"chave":"aumentar-aprimorado","familia":"aumentar","nome":"Aumentar Aprimorado","min":2,"uso":"acao","pm":0,"por_lamina":4,"dano_lamina":2,"config":true,"dano":"2 por lâmina","duracao":"Ataque com lâminas espirituais","recarga":"Sem recarga","descricao":"Evolução de Aumentar: cada lâmina custa 4 de Energia e causa 2 de dano. Escolha a quantidade antes de confirmar. Sem Asas Primordiais, o limite depende da Energia disponível; durante as Asas, até 40 lâminas gratuitas. Acerto garantido contra Poder igual ou menor; contra Poder maior, Aptidão Mágica contra Bloqueio ou Esquiva. Substitui a versão anterior."}'::jsonb),
('vestimenta-yggdra', '{"chave":"vestimenta-yggdra","familia":"vestimenta-yggdra","nome":"6ª Configuração · Vestimenta de Yggdra","min":1,"uso":"acao","pm":20,"config":true,"rodadas":4,"duracao":"Até suportar um golpe","recarga":"4 rodadas","descricao":"O Tesouro vira uma armadura completa com garras. A armadura possui Vida igual à Vida máxima da Fada e se desfaz após suportar um golpe; o dano excedente atinge a Fada. Custa 20 de Energia e recarrega em quatro rodadas. Durante Asas Primordiais, permanece ativa passivamente."}'::jsonb),
('luminosidade', '{"chave":"luminosidade","familia":"luminosidade","nome":"7ª Configuração · Luminosidade","min":1,"uso":"acao","pm":0,"config":true,"duracao":"Até encerrar a configuração","recarga":"Sem recarga","descricao":"O Tesouro assume uma esfera luminosa flutuante, capaz de iluminar ambientes completamente escuros. O compêndio não estabelece custo numérico para essa configuração."}'::jsonb),
('asas-primordiais', '{"chave":"asas-primordiais","nome":"Asas Primordiais","min":3,"uso":"acao","pm":0,"duracao":"2 rodadas","recarga":"1 uso a cada 4 sessões","descricao":"Uma vez a cada quatro sessões, concentra a Energia Espiritual e zera sua reserva. Por duas rodadas: configurações sem custo, Vestimenta de Yggdra passiva, até três configurações coexistentes, todo dano causado dobrado e controle do Tesouro em um raio de 20 quilômetros."}'::jsonb),
('jardim-polen', '{"chave":"jardim-polen","nome":"Jardim de Pólen","min":3,"uso":"acao","pm":0,"duracao":"Barreira conduzida pelo Mestre","recarga":"Conforme a cena","descricao":"Uma barreira esférica de pólen da Árvore Sagrada protege aliados, bloqueia ataques externos, alivia dores, estabiliza inconscientes e cicatriza ferimentos graves lentamente. O Mestre define alvos, o que está fora da barreira e os efeitos narrativos, sem cura numérica inventada."}'::jsonb)
on conflict(chave) do update set definicao=excluded.definicao;

create or replace function public.autorizar_fada_v118(pid uuid)
returns public.personagens language plpgsql stable security definer set search_path=public as $$
declare p public.personagens;begin
 perform public.autorizar_ator_turno_v117('personagem',pid);
 select * into p from public.personagens where id=pid;
 if p.rpg::text<>'abismo' or p.raca is distinct from 'Fada' then raise exception 'Exclusivo das Fadas.';end if;
 if p.etapa_raca is null or p.etapa_raca not between 0 and 3 then raise exception 'Etapa racial inválida.';end if;return p;
end $$;
create or replace function public.rodada_fada_v118(c jsonb)
returns integer language plpgsql stable security definer set search_path=public as $$
declare n integer;begin
 if c->>'tipo'='grupo' then select rodada_racial_v101 into n from public.confrontos_grupo_v71 where id=(c->>'id')::uuid;
 else select rodada_racial_v92 into n from public.confrontos where id=(c->>'id')::uuid;end if;return coalesce(n,1);
end $$;
create or replace function public.guardiao_pendente_v118(pid uuid)
returns boolean language sql stable security definer set search_path=public as $$
 select coalesce(s.guardiao_vida>0 and exists(select 1 from unnest(s.configuracoes) k where k like 'guardiao%')
 and (c->>'vez')::boolean and s.guardiao_marca is distinct from c->>'marca',false)
 from public.fada_estado_v118 s cross join lateral(select public.contexto_turno_v117('personagem',pid) c)x where s.personagem_id=pid
$$;
do $$begin
 if to_regprocedure('public.sincronizar_habilidades_anterior_v118(uuid)') is null then alter function public.sincronizar_habilidades_raciais(uuid) rename to sincronizar_habilidades_anterior_v118;end if;
 if to_regprocedure('public.exigir_acao_anterior_v118(text,uuid)') is null then alter function public.exigir_acao_v117(text,uuid) rename to exigir_acao_anterior_v118;end if;
 if to_regprocedure('public.dano_kitsune_anterior_v118(jsonb)') is null then alter function public.dano_kitsune_v117(jsonb) rename to dano_kitsune_anterior_v118;end if;
 if to_regprocedure('public.resolver_grupo_anterior_v118(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb)') is null then alter function public.resolver_golpe_grupo_v101(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb) rename to resolver_grupo_anterior_v118;end if;
 if to_regprocedure('public.acao_duelo_anterior_v118(uuid,text,uuid,text)') is null then alter function public.acao_confronto(uuid,text,uuid,text) rename to acao_duelo_anterior_v118;end if;
 if to_regprocedure('public.pular_turno_anterior_v118(text,uuid,text,uuid)') is null then alter function public.pular_turno_v117(text,uuid,text,uuid) rename to pular_turno_anterior_v118;end if;
end $$;
do $$declare src text;begin
 src:=pg_get_functiondef('public.pular_turno_anterior_v118(text,uuid,text,uuid)'::regprocedure);
 execute replace(src,'pular_turno_v117.','pular_turno_anterior_v118.');
end $$;
create or replace function public.sincronizar_habilidades_raciais(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
declare p public.personagens;d jsonb;keys text[]:='{}';begin
 select * into p from public.personagens where id=personagem_alvo;
 if auth.uid() is not null and p.usuario_id is distinct from auth.uid() and public.usuario_e_mestre(p.rpg) is not true then raise exception 'Sem autorização.';end if;
 if p.rpg::text<>'abismo' or p.raca is distinct from 'Fada' then
  delete from public.fada_estado_v118 where personagem_id=personagem_alvo;
  delete from public.fada_operacoes_v118 where personagem_id=personagem_alvo;
  delete from public.fada_lancas_v118 where fada_id=personagem_alvo;
  perform public.sincronizar_habilidades_anterior_v118(personagem_alvo);return;
 end if;
 insert into public.fada_estado_v118(personagem_id,sessao) values(p.id,coalesce(p.sessao_racial,0)+1) on conflict do nothing;
 for d in select definicao from public.fada_catalogo_v118 where coalesce(p.etapa_raca,0)>=(definicao->>'min')::integer and (not definicao ? 'max' or p.etapa_raca<=(definicao->>'max')::integer) loop
  keys:=array_append(keys,d->>'chave');
  insert into public.habilidades_personagem(personagem_id,nome,descricao,categoria_magica,tipo_uso,custo_magico,duracao,recarga,dano,criado_por,origem_habilidade,raca_origem,etapa_minima,chave_racial,protegida,passiva)
  values(p.id,d->>'nome',d->>'descricao','tecnica',d->>'uso',(d->>'pm')::integer,d->>'duracao',d->>'recarga',d->>'dano',p.usuario_id,'racial','Fada',(d->>'min')::integer,d->>'chave',true,d->>'uso'='passiva')
  on conflict(personagem_id,chave_racial) do update set nome=excluded.nome,descricao=excluded.descricao,tipo_uso=excluded.tipo_uso,custo_magico=excluded.custo_magico,duracao=excluded.duracao,recarga=excluded.recarga,dano=excluded.dano,origem_habilidade='racial',raca_origem='Fada',etapa_minima=excluded.etapa_minima,protegida=true,passiva=excluded.passiva;
 end loop;
 delete from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='racial' and (raca_origem is distinct from 'Fada' or not chave_racial=any(keys));
 -- Trocar de estágio preserva a forma correspondente, sem invocar/curar/recriar usos.
 update public.fada_estado_v118 s set configuracoes=array(select distinct case when p.etapa_raca>=2 and k in('chastiefol','guardiao','girassol','aumentar') then k||'-aprimorado' when p.etapa_raca<2 then replace(k,'-aprimorado','') else k end from unnest(s.configuracoes) k where exists(select 1 from public.fada_catalogo_v118 c where c.chave=case when p.etapa_raca>=2 and k in('chastiefol','guardiao','girassol','aumentar') then k||'-aprimorado' when p.etapa_raca<2 then replace(k,'-aprimorado','') else k end and (c.definicao->>'min')::integer<=p.etapa_raca)) where personagem_id=p.id;
end $$;
create or replace function public.exigir_acao_v117(tipo_ator text,ator uuid)
returns void language plpgsql stable security definer set search_path=public as $$begin
 perform public.exigir_acao_anterior_v118(tipo_ator,ator);
 if tipo_ator='personagem' and public.guardiao_pendente_v118(ator) then raise exception 'O Guardião age primeiro. Abra a ficha dele e ataque ou passe seu turno.';end if;
end $$;
create or replace function public.preparar_contexto_fada_v118(pid uuid,c jsonb)
returns void language plpgsql security definer set search_path=public as $$begin
 if c is not null then update public.fada_estado_v118 set contexto=(c->>'id')::uuid,usos_guardiao=0,usos_fossilizacao=0,voo_recarga=0,trava_ate=0,guardiao_marca=null,guardiao_aguarda_retorno=false,primordiais_ate=null,configuracoes=case when cardinality(configuracoes)>1 then array[configuracoes[1]] else configuracoes end where personagem_id=pid and contexto is distinct from (c->>'id')::uuid;end if;
end $$;
create or replace function public.obter_fada_v118(personagem_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;s public.fada_estado_v118;c jsonb;r integer;begin
 p:=public.autorizar_fada_v118(personagem_alvo);c:=public.contexto_turno_v117('personagem',p.id);perform public.preparar_contexto_fada_v118(p.id,c);select * into s from public.fada_estado_v118 where personagem_id=p.id;r:=public.rodada_fada_v118(c);
 return jsonb_build_object('versao',118,'personagem',to_jsonb(p),'estado',to_jsonb(s),'confronto',c,'rodada',r,
 'primordiais',s.primordiais_ate>r,'capacidade',case when s.primordiais_ate>r then 3 else 1 end,
 'guardiao_pendente',public.guardiao_pendente_v118(p.id),'turno',public.obter_turno_v117('personagem',p.id),
 'alvos',public.alvos_kitsune_v117(p.id),'aptidao',public.aptidao_combate_v117('personagem',p.id),'poder',public.poder_combate_v117('personagem',p.id),
 'mestre',public.usuario_e_mestre(p.rpg));
end $$;
create or replace function public.selecionar_configuracao_fada_v118(personagem_alvo uuid,chave text,encerrar boolean,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;s public.fada_estado_v118;d jsonb;c jsonb;r integer;args jsonb;op public.fada_operacoes_v118;res jsonb;novo text[];custo integer;hp integer;prim boolean;begin
 p:=public.autorizar_fada_v118(personagem_alvo);c:=public.contexto_turno_v117('personagem',p.id);perform public.travar_contexto_kitsune_v113(c);
 select * into p from public.personagens where id=p.id for update;select * into s from public.fada_estado_v118 where personagem_id=p.id for update;
 args:=jsonb_build_object('comando','configurar','chave',chave,'encerrar',encerrar,'marca',marca);
 if tentativa is null then raise exception 'Identifique a tentativa.';end if;
 select * into op from public.fada_operacoes_v118 x where x.personagem_id=p.id and x.tentativa=selecionar_configuracao_fada_v118.tentativa;
 if found then if op.parametros is distinct from args then raise exception 'Tentativa já utilizada.';end if;return op.resultado||public.obter_fada_v118(p.id);end if;
 if p.vida_atual<=0 then raise exception 'Fada fora de combate.';end if;
 select definicao into d from public.fada_catalogo_v118 x where x.chave=selecionar_configuracao_fada_v118.chave;
 if d is null or not coalesce((d->>'config')::boolean,false) or p.etapa_raca<(d->>'min')::integer or (d ? 'max' and p.etapa_raca>(d->>'max')::integer) then raise exception 'Configuração indisponível nesta etapa.';end if;
 r:=public.rodada_fada_v118(c);prim:=coalesce(s.primordiais_ate>r,false);
 if c is not null then
  if c->>'modo'<>'facilitado' or coalesce((c->>'pausado')::boolean,false) or c->>'fase' in('votacao','iniciativa') then raise exception 'Conclua o início do confronto facilitado.';end if;
  if marca is distinct from c->>'marca' then raise exception 'O turno mudou.';end if;
  if not coalesce((c->>'vez')::boolean,false) and not (chave like 'guardiao%' and (c->>'defendendo')::boolean and not encerrar) then raise exception 'Aguarde seu turno; somente o Guardião pode ser invocado como reação.';end if;
  perform public.exigir_acao_anterior_v118('personagem',p.id);
 end if;
 if chave like 'guardiao%' and c is null then raise exception 'Inicie um confronto para controlar as invocações do Guardião.';end if;
 if s.contexto is distinct from (c->>'id')::uuid then update public.fada_estado_v118 set contexto=(c->>'id')::uuid,usos_guardiao=0,usos_fossilizacao=0,guardiao_marca=null,trava_ate=0 where personagem_id=p.id;select * into s from public.fada_estado_v118 where personagem_id=p.id;end if;
 if s.trava_ate>r and ((encerrar and chave like 'guardiao%') or (not prim and (encerrar or not chave=any(s.configuracoes)))) then raise exception 'O Guardião impede trocar a configuração até a rodada %.',s.trava_ate;end if;
 if encerrar then novo:=array_remove(s.configuracoes,chave);custo:=0;
 else
  if chave=any(s.configuracoes) then raise exception 'Esta configuração já está selecionada.';end if;
  novo:=case when prim then array_append(s.configuracoes,chave) else array[chave] end;
  if cardinality(novo)>(case when prim then 3 else 1 end) then raise exception 'Encerre uma configuração: o limite atual é três.';end if;
  custo:=case when prim then 0 else (d->>'pm')::integer end;
  if p.energia_atual<custo then raise exception 'Energia insuficiente: precisa de %.',custo;end if;
  if chave='vestimenta-yggdra' then
   if s.armadura_recarga>r then raise exception 'Vestimenta em recarga até a rodada %.',s.armadura_recarga;end if;
   update public.fada_estado_v118 set armadura_vida=p.vida_max,armadura_recarga=r+4 where personagem_id=p.id;
  end if;
  if chave like 'guardiao%' then
   if s.usos_guardiao>=2 then raise exception 'Guardião: duas invocações já usadas neste confronto.';end if;
   if (p.etapa_raca<2 and s.guardiao_morto_etapa>=p.etapa_raca) or (p.etapa_raca>=2 and s.guardiao_morto_sessao=s.sessao) then raise exception 'Guardião destruído: aguarde a próxima evolução ou sessão, conforme seu estágio.';end if;
   hp:=p.vida_max+public.aptidao_combate_v117('personagem',p.id)+case when p.etapa_raca>=2 then 20 else 0 end;
   update public.fada_estado_v118 set guardiao_max=hp,guardiao_vida=case when guardiao_max=0 or (guardiao_vida=0 and guardiao_morto_etapa<p.etapa_raca) then hp else least(guardiao_vida,hp) end,usos_guardiao=usos_guardiao+1,trava_ate=r+2,guardiao_marca=null where personagem_id=p.id;
  end if;
 end if;
 update public.fada_estado_v118 set configuracoes=novo where personagem_id=p.id;
 if not 'fossilizacao'=any(novo) then delete from public.fada_lancas_v118 where fada_id=p.id;end if;
 if custo>0 then update public.personagens set energia_atual=energia_atual-custo where id=p.id;end if;
 if chave like 'guardiao%' and not encerrar and coalesce((c->>'defendendo')::boolean,false) then
  res:=public.interceptar_guardiao_v118(p.id,marca,md5(tentativa::text||':reacao')::uuid);
 else res:=public.obter_fada_v118(p.id)||jsonb_build_object('mensagem',case when encerrar then 'Configuração encerrada.' else 'Configuração selecionada. Nenhum ataque foi realizado.' end);end if;
 insert into public.fada_operacoes_v118 values(p.id,tentativa,args,res);return res;
end $$;

-- Os ataques da Fada usam o canal mágico já testado da V117, com dano próprio.
create or replace function public.dano_kitsune_v117(meta jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare dado integer:=0;dano integer:=0;faces integer;apt integer;mult integer:=1;begin
 if not coalesce((meta->>'fada_v118')::boolean,false) then return public.dano_kitsune_anterior_v118(meta);end if;
 faces:=(meta->>'faces')::integer;apt:=coalesce((meta->>'aptidao')::integer,0);mult:=coalesce((meta->>'multiplicador')::integer,1);
 if meta ? 'fixo' then return jsonb_build_object('dados','[]'::jsonb,'soma_dados',0,'dano',((meta->>'fixo')::integer+apt)*mult,'formula',(meta->>'fixo')||case when apt<>0 then ' + '||apt else '' end||case when mult=2 then ' · ×2' else '' end);end if;
 if faces>0 then dado:=floor(random()*faces)::integer+1;end if;dano:=(dado+apt)*mult;
 return jsonb_build_object('dados',case when faces>0 then jsonb_build_array(dado) else '[]'::jsonb end,'soma_dados',dado,'dano',dano,'formula',case when faces>0 then '1d'||faces||case when apt<>0 then ' + '||apt else '' end else 'Sem dano imediato' end||case when mult=2 then ' · ×2' else '' end);
end $$;
create or replace function public.atacar_fada_v118(personagem_alvo uuid,com_guardiao boolean,alvo_tipo text,alvo_id uuid,marca text,tentativa uuid,configuracao text default null,quantidade integer default 1)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;s public.fada_estado_v118;c jsonb;tc jsonb;rol jsonb;meta jsonb;ev jsonb;args jsonb;op public.fada_operacoes_v118;g public.confrontos_grupo_v71;v public.confrontos;a public.confronto_participantes_v71;k text;faces integer;apt integer;d integer;dados integer[]:='{}';melhor integer:=0;garantido boolean:=false;prim boolean;custo integer:=0;fixo integer;begin
 p:=public.autorizar_fada_v118(personagem_alvo);c:=public.contexto_turno_v117('personagem',p.id);perform public.travar_contexto_kitsune_v113(c);
 select * into p from public.personagens where id=p.id for update;select * into s from public.fada_estado_v118 where personagem_id=p.id for update;
 args:=jsonb_build_object('comando','atacar','guardiao',com_guardiao,'alvo_tipo',alvo_tipo,'alvo_id',alvo_id,'marca',marca,'configuracao',configuracao,'quantidade',quantidade);
 if tentativa is null then raise exception 'Identifique a tentativa.';end if;
 select * into op from public.fada_operacoes_v118 x where x.personagem_id=p.id and x.tentativa=atacar_fada_v118.tentativa;
 if found then if op.parametros is distinct from args then raise exception 'Tentativa já utilizada.';end if;return op.resultado||public.obter_fada_v118(p.id);end if;
 if p.vida_atual<=0 or c is null or c->>'modo'<>'facilitado' or not coalesce((c->>'vez')::boolean,false) or coalesce((c->>'pausado')::boolean,false) or marca is distinct from c->>'marca' then raise exception 'Ataque exige sua vez no confronto facilitado e marca atual.';end if;
 perform public.exigir_acao_anterior_v118('personagem',p.id);
 tc:=public.contexto_turno_v117(alvo_tipo,alvo_id);
 if tc->>'id' is distinct from c->>'id' or tc->>'equipe'=c->>'equipe' or not exists(select 1 from jsonb_array_elements(public.alvos_kitsune_v117(p.id)) x where x->>'tipo'=alvo_tipo and x->>'id'=alvo_id::text and (x->>'vivo')::boolean and not (x->>'aliado')::boolean) then raise exception 'Escolha um inimigo vivo deste confronto.';end if;
 prim:=coalesce(s.primordiais_ate>public.rodada_fada_v118(c),false);
 if com_guardiao then
  if not public.guardiao_pendente_v118(p.id) then raise exception 'O Guardião não tem uma ação disponível agora.';end if;
  k:='guardiao';faces:=10;apt:=0;
  for i in 1..5 loop d:=floor(random()*20)::integer+1;dados:=array_append(dados,d);melhor:=greatest(melhor,d);end loop;
  rol:=jsonb_build_object('dados',dados,'total',melhor);
 else
  if public.guardiao_pendente_v118(p.id) then raise exception 'O Guardião deve agir primeiro.';end if;
  select x into k from unnest(s.configuracoes)x where x in('chastiefol','chastiefol-aprimorado','fossilizacao','girassol','girassol-aprimorado','aumentar','aumentar-aprimorado') and (configuracao is null or x=configuracao) order by x limit 1;
  if k is null then raise exception 'Selecione Chastiefol ou Fossilização antes de atacar.';end if;
  if k='fossilizacao' and (s.usos_fossilizacao>=1 or exists(select 1 from public.fada_lancas_v118 where fada_id=p.id)) then raise exception 'Fossilização já usada neste confronto.';end if;
  faces:=case k when 'chastiefol' then 8 when 'chastiefol-aprimorado' then 10 else 0 end;
  apt:=case when faces>0 or k like 'girassol%' then public.aptidao_combate_v117('personagem',p.id) else 0 end;
  if k like 'girassol%' then
   if s.girassol_usos>=(case when p.etapa_raca>=2 then 3 else 2 end) then raise exception 'Girassol: limite desta sessão atingido.';end if;
   garantido:=true;fixo:=case when p.etapa_raca>=2 then 25 else 20 end;
   update public.fada_estado_v118 set girassol_usos=girassol_usos+1 where personagem_id=p.id;
  elsif k like 'aumentar%' then
   if quantidade is null or quantidade<1 or (prim and quantidade>40) then raise exception 'Escolha pelo menos uma lâmina; nas Asas Primordiais, no máximo 40.';end if;
   custo:=case when prim then 0 else quantidade*(case when p.etapa_raca>=2 then 4 else 3 end) end;
   if custo>p.energia_atual then raise exception 'Energia insuficiente para essas lâminas.';end if;
   update public.personagens set energia_atual=energia_atual-custo where id=p.id;
   fixo:=quantidade*(case when p.etapa_raca>=2 then 2 else 1 end);
   garantido:=public.poder_combate_v117('personagem',p.id)>=public.poder_combate_v117(alvo_tipo,alvo_id);
  end if;
  if not garantido then rol:=public.teste_manifestacao_v113('personagem',p.id,'Aptidão Mágica');end if;
 end if;
 if k='fossilizacao' then update public.fada_estado_v118 set usos_fossilizacao=usos_fossilizacao+1 where personagem_id=p.id;end if;
 meta:=jsonb_build_object('fada_v118',true,'chave',k,'guardiao',com_guardiao,'fada_id',p.id,'nome',case when com_guardiao then 'Guardião de '||p.nome else p.nome end,'nome_habilidade',case when com_guardiao then 'HtH · Guardião' when k='fossilizacao' then 'Fossilização' when k like 'girassol%' then 'Girassol' when k like 'aumentar%' then 'Aumentar' else 'Chastiefol' end,'faces',faces,'aptidao',apt,'multiplicador',case when prim then 2 else 1 end,'alvo_tipo',alvo_tipo,'alvo_id',alvo_id,'tentativa',tentativa);
 meta:=meta||jsonb_build_object('poder_atacante',public.poder_combate_v117('personagem',p.id),'poder_alvo',public.poder_combate_v117(alvo_tipo,alvo_id));
 if fixo is not null then meta:=meta||jsonb_build_object('fixo',fixo,'laminas',case when k like 'aumentar%' then quantidade else null end);end if;
 ev:=jsonb_build_object('tipo','ataque','evento_id',tentativa,'ator_nome',meta->>'nome','atacante_nome',meta->>'nome','pericia',meta->>'nome_habilidade','dados',coalesce(rol->'dados','[]'::jsonb),'total',rol->'total','bonus',0,'kitsune_v117',meta,'fada_v118',meta,'acerto_garantido',garantido,'mensagem',case when garantido then 'Acerto garantido, sem rolagem de defesa.' else 'O alvo escolhe Esquiva ou Bloqueio.' end);
 if c->>'tipo'='grupo' then
  select * into a from public.confronto_participantes_v71 where confronto_id=(c->>'id')::uuid and tipo=alvo_tipo and referencia_id=alvo_id;
  update public.confrontos_grupo_v71 set fase='defesa',atacante_id=(c->>'participante')::uuid,alvo_id=a.id,ataque_pericia=meta->>'nome_habilidade',ataque_total=(rol->>'total')::integer,ataque_magico_v107=not com_guardiao,ultimo_evento=ev,versao=versao+1 where id=(c->>'id')::uuid;
  insert into public.historico_confronto_grupo_v71(id,confronto_id,participante_id,tipo,titulo,detalhes) values(tentativa,(c->>'id')::uuid,(c->>'participante')::uuid,'ataque',meta->>'nome_habilidade',ev);
  if garantido then select * into g from public.confrontos_grupo_v71 where id=(c->>'id')::uuid;ev:=public.resolver_golpe_grupo_v101(g,a,'Sem defesa',0,'{}',false,null);end if;
 else
  if garantido then select * into v from public.confrontos where id=(c->>'id')::uuid;ev:=public.resolver_magia_garantida_duelo_v117(v,meta,ev);
  else update public.confrontos set fase_turno='defesa',ataque_pericia=meta->>'nome_habilidade',ataque_resultado=(rol->>'total')::integer,ataque_magico_v107=not com_guardiao,ultimo_evento=ev,versao=versao+1 where id=(c->>'id')::uuid;end if;
 end if;
 ev:=public.obter_fada_v118(p.id)||jsonb_build_object('combate_evento',ev,'mensagem','Ataque lançado. Aguarde a defesa do alvo.');
 insert into public.fada_operacoes_v118 values(p.id,tentativa,args,ev);return ev;
end $$;

-- O subturno do Guardião termina sem consumir a ação da Fada ou disparar outra rodada.
create or replace function public.subturno_guardiao_v118()
returns trigger language plpgsql security definer set search_path=public as $$declare pid uuid;begin
 if coalesce((old.ultimo_evento->'kitsune_v117'->>'guardiao')::boolean,false) and old.ultimo_evento->'kitsune_v117'->>'fada_v118'='true' and new.ativo then
  if tg_table_name='confrontos_grupo_v71' then
   if old.fase='defesa' and new.fase='acao' then new.turno_participante_id:=old.atacante_id;end if;
  elsif old.fase_turno='defesa' and new.fase_turno='ataque' then
   if new.bonus_restantes>old.bonus_restantes then
    update public.fada_estado_v118 set guardiao_aguarda_retorno=true where personagem_id=(old.ultimo_evento->'kitsune_v117'->>'fada_id')::uuid;
   else new.turno_lado:=old.turno_lado;new.bonus_restantes:=old.bonus_restantes;new.bonus_retorno_lado:=old.bonus_retorno_lado;end if;
  end if;
 end if;
 if tg_table_name='confrontos' then
  if new.ativo and new.fase_turno='ataque' and (old.fase_turno<>'ataque' or new.turno_lado is distinct from old.turno_lado or new.bonus_restantes is distinct from old.bonus_restantes) then
   pid:=case new.turno_lado when 'a' then new.personagem_a_id else new.personagem_b_id end;
   update public.fada_estado_v118 set guardiao_aguarda_retorno=false,guardiao_marca=new.id||':'||(old.turno_seq_v113+1) where personagem_id=pid and guardiao_aguarda_retorno;
  end if;
 end if;return new;
end $$;
drop trigger if exists a_subturno_guardiao_v118 on public.confrontos_grupo_v71;
create trigger a_subturno_guardiao_v118 before update on public.confrontos_grupo_v71 for each row execute function public.subturno_guardiao_v118();
drop trigger if exists a_subturno_guardiao_v118 on public.confrontos;
create trigger a_subturno_guardiao_v118 before update on public.confrontos for each row execute function public.subturno_guardiao_v118();
create or replace function public.pos_ataque_fada_v118(meta jsonb,c jsonb,ev jsonb)
returns void language plpgsql security definer set search_path=public as $$begin
 if meta->>'fada_v118' is distinct from 'true' then return;end if;
 if coalesce((meta->>'guardiao')::boolean,false) then
  update public.fada_estado_v118 set guardiao_marca=public.contexto_turno_v117('personagem',(meta->>'fada_id')::uuid)->>'marca' where personagem_id=(meta->>'fada_id')::uuid;
 elsif meta->>'chave'='fossilizacao' and coalesce((ev->>'acertou')::boolean,false) then
  insert into public.fada_lancas_v118 values((meta->>'fada_id')::uuid,meta->>'alvo_tipo',(meta->>'alvo_id')::uuid,c->>'tipo',(c->>'id')::uuid,public.rodada_fada_v118(c)) on conflict(fada_id) do nothing;
 end if;
end $$;
-- Recebe dano bruto, antes de limitar pela Vida: golpes enormes não são truncados.
create or replace function public.ajustar_dano_fada_v118(tipo_alvo text,alvo uuid,dano integer,magico boolean,atacante uuid default null)
returns integer language plpgsql security definer set search_path=public as $$
declare p public.personagens;s public.fada_estado_v118;excesso integer;r integer;begin
 if not magico and exists(select 1 from public.personagens where id=atacante and rpg::text='abismo' and raca='Fada') then
  dano:=floor(dano/2.0)::integer;
  if exists(select 1 from public.fada_estado_v118 where personagem_id=atacante and primordiais_ate>public.rodada_fada_v118(public.contexto_turno_v117('personagem',atacante))) then dano:=dano*2;end if;
 end if;
 if tipo_alvo<>'personagem' then return dano;end if;
 select * into p from public.personagens where id=alvo;
 if p.rpg::text<>'abismo' or p.raca is distinct from 'Fada' then return dano;end if;
 select * into s from public.fada_estado_v118 where personagem_id=alvo for update;
 if dano<=0 then return dano;end if;
 if s.interceptando then
  excesso:=greatest(0,dano-s.guardiao_vida);
  update public.fada_estado_v118 set guardiao_vida=greatest(0,guardiao_vida-dano),ultimo_interceptado=least(dano,guardiao_vida),ultimo_excesso=excesso,
   guardiao_morto_etapa=case when guardiao_vida<=dano then p.etapa_raca else guardiao_morto_etapa end,
   guardiao_morto_sessao=case when guardiao_vida<=dano then sessao else guardiao_morto_sessao end,
   configuracoes=case when guardiao_vida<=dano then array(select k from unnest(configuracoes)k where k not like 'guardiao%') else configuracoes end where personagem_id=alvo;
  dano:=excesso;
 end if;
 if not magico then dano:=dano*2;end if;
 if s.armadura_vida>0 and ('vestimenta-yggdra'=any(s.configuracoes) or s.primordiais_ate>public.rodada_fada_v118(public.contexto_turno_v117('personagem',alvo))) then
  dano:=greatest(0,dano-s.armadura_vida);
  update public.fada_estado_v118 set armadura_vida=0,configuracoes=array_remove(configuracoes,'vestimenta-yggdra') where personagem_id=alvo;
 end if;return dano;
end $$;
create or replace function public.resolver_golpe_grupo_v101(g public.confrontos_grupo_v71,p public.confronto_participantes_v71,pericia text,defesa_total integer,defesa_dados integer[],automatico boolean default false,teste jsonb default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare ev jsonb;s public.fada_estado_v118;begin
 ev:=public.resolver_grupo_anterior_v118(g,p,pericia,defesa_total,defesa_dados,automatico,teste);
 perform public.pos_ataque_fada_v118(g.ultimo_evento->'kitsune_v117',jsonb_build_object('tipo','grupo','id',g.id),ev);
 if p.tipo='personagem' then select * into s from public.fada_estado_v118 where personagem_id=p.referencia_id;
  if s.interceptando then
   ev:=ev||jsonb_build_object('guardiao_interceptou',true,'guardiao_dano',s.ultimo_interceptado,'guardiao_excesso',s.ultimo_excesso,'mensagem','O Guardião interceptou o golpe; somente o excesso atingiu a Fada.');
   update public.confrontos_grupo_v71 set ultimo_evento=ev where id=g.id;
   update public.historico_confronto_grupo_v71 set detalhes=ev where id=(ev->>'evento_id')::uuid;
  end if;
 end if;
 return ev;
end $$;
create or replace function public.acao_confronto(confronto_alvo uuid,ator_tipo text,ator_id uuid,pericia text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c public.confrontos;ev jsonb;begin
 select * into c from public.confrontos where id=confronto_alvo and ativo for update;
 ev:=public.acao_duelo_anterior_v118(confronto_alvo,ator_tipo,ator_id,pericia);
 if c.fase_turno='defesa' then perform public.pos_ataque_fada_v118(c.ultimo_evento->'kitsune_v117',jsonb_build_object('tipo','duelo','id',c.id),ev);end if;return ev;
end $$;
create or replace function public.interceptar_guardiao_v118(personagem_alvo uuid,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;s public.fada_estado_v118;c jsonb;g public.confrontos_grupo_v71;a public.confronto_participantes_v71;ev jsonb;args jsonb;op public.fada_operacoes_v118;begin
 p:=public.autorizar_fada_v118(personagem_alvo);c:=public.contexto_turno_v117('personagem',p.id);perform public.travar_contexto_kitsune_v113(c);
 select * into s from public.fada_estado_v118 where personagem_id=p.id for update;
 args:=jsonb_build_object('comando','interceptar','marca',marca);
 if tentativa is null then raise exception 'Identifique a tentativa.';end if;
 select * into op from public.fada_operacoes_v118 x where x.personagem_id=p.id and x.tentativa=interceptar_guardiao_v118.tentativa;
 if found then if op.parametros is distinct from args then raise exception 'Tentativa já utilizada.';end if;return op.resultado||public.obter_fada_v118(p.id);end if;
 if p.vida_atual<=0 or not coalesce((c->>'defendendo')::boolean,false) or c->>'modo'<>'facilitado' or coalesce((c->>'pausado')::boolean,false) or marca is distinct from c->>'marca' or s.guardiao_vida<=0 or not exists(select 1 from unnest(s.configuracoes)k where k like 'guardiao%') then raise exception 'Selecione o Guardião para interceptar um golpe pendente.';end if;
 perform public.exigir_acao_anterior_v118('personagem',p.id);
 update public.fada_estado_v118 set interceptando=true,ultimo_interceptado=0,ultimo_excesso=0 where personagem_id=p.id;
 if c->>'tipo'='grupo' then
  select * into g from public.confrontos_grupo_v71 where id=(c->>'id')::uuid;select * into a from public.confronto_participantes_v71 where id=(c->>'participante')::uuid;
  ev:=public.resolver_golpe_grupo_v101(g,a,'Guardião',0,'{}',false,null);
 else ev:=public.acao_confronto((c->>'id')::uuid,'personagem',p.id,'Sem defesa');end if;
 select * into s from public.fada_estado_v118 where personagem_id=p.id;
 ev:=ev||jsonb_build_object('guardiao_interceptou',true,'guardiao_dano',s.ultimo_interceptado,'guardiao_excesso',s.ultimo_excesso,'mensagem','O Guardião interceptou o golpe. Excesso na Fada: '||s.ultimo_excesso||'.');
 if c->>'tipo'='duelo' then update public.confrontos set ultimo_evento=ev where id=(c->>'id')::uuid;end if;
 update public.fada_estado_v118 set interceptando=false where personagem_id=p.id;
 ev:=public.obter_fada_v118(p.id)||jsonb_build_object('combate_evento',ev,'mensagem',ev->>'mensagem');
 insert into public.fada_operacoes_v118 values(p.id,tentativa,args,ev);return ev;
end $$;
create or replace function public.pular_turno_v117(tipo_ator text,ator_id uuid,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c jsonb;args jsonb;op public.fada_operacoes_v118;r jsonb;begin
 perform public.autorizar_ator_turno_v117(tipo_ator,ator_id);
 if tipo_ator='personagem' and exists(select 1 from public.fada_estado_v118 where personagem_id=ator_id) then
  c:=public.contexto_turno_v117(tipo_ator,ator_id);perform public.travar_contexto_kitsune_v113(c);
  args:=jsonb_build_object('comando','pular-guardiao','marca',marca);
  select * into op from public.fada_operacoes_v118 x where x.personagem_id=ator_id and x.tentativa=pular_turno_v117.tentativa;
  if found then if op.parametros is distinct from args then raise exception 'Tentativa já utilizada.';end if;return op.resultado;end if;
  if public.guardiao_pendente_v118(ator_id) then
   if tentativa is null or marca is distinct from c->>'marca' or coalesce((c->>'pausado')::boolean,false) then raise exception 'Confira a vez do Guardião.';end if;
   update public.fada_estado_v118 set guardiao_marca=marca where personagem_id=ator_id;
   r:=public.obter_turno_v117(tipo_ator,ator_id)||jsonb_build_object('mensagem','Guardião passou. Agora é a ação da Fada.');insert into public.fada_operacoes_v118 values(ator_id,tentativa,args,r);return r;
  end if;
 end if;return public.pular_turno_anterior_v118(tipo_ator,ator_id,marca,tentativa);
end $$;
create or replace function public.obter_lancas_fada_v118(tipo_ator text,ator_id uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$begin
 perform public.autorizar_ator_turno_v117(tipo_ator,ator_id);
 return coalesce((select jsonb_agg(to_jsonb(l)) from public.fada_lancas_v118 l where l.alvo_tipo=tipo_ator and l.alvo_id=ator_id and l.contexto_id=(public.contexto_turno_v117(tipo_ator,ator_id)->>'id')::uuid),'[]'::jsonb);
end $$;
create or replace function public.retirar_lanca_fada_v118(tipo_ator text,ator_id uuid,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c jsonb;r jsonb;args jsonb;op public.turno_operacoes_v117;begin
 perform public.autorizar_ator_turno_v117(tipo_ator,ator_id);c:=public.contexto_turno_v117(tipo_ator,ator_id);perform public.travar_contexto_kitsune_v113(c);
 args:=jsonb_build_object('comando','retirar-lanca','marca',marca);
 if tentativa is null then raise exception 'Identifique a tentativa.';end if;
 select * into op from public.turno_operacoes_v117 x where x.ator_tipo=tipo_ator and x.ator_id=retirar_lanca_fada_v118.ator_id and x.tentativa=retirar_lanca_fada_v118.tentativa;
 if found then if op.parametros is distinct from args then raise exception 'Tentativa já utilizada.';end if;return op.resultado;end if;
 if not coalesce((c->>'vez')::boolean,false) or marca is distinct from c->>'marca' or coalesce((c->>'pausado')::boolean,false) then raise exception 'Retire a lança em sua ação.';end if;
 perform public.exigir_acao_v117(tipo_ator,ator_id);
 delete from public.fada_lancas_v118 l where l.fada_id=(select x.fada_id from public.fada_lancas_v118 x where x.alvo_tipo=tipo_ator and x.alvo_id=ator_id and x.contexto_id=(c->>'id')::uuid order by x.rodada_inicial,x.fada_id limit 1);
 if not found then raise exception 'Nenhuma lança fixada neste confronto.';end if;
 r:=jsonb_build_object('tipo','lanca-retirada','mensagem','A lança foi retirada sem teste. A ação foi consumida.');perform public.avancar_turno_v117(c,r);
 r:=r||public.obter_turno_v117(tipo_ator,ator_id);insert into public.turno_operacoes_v117(ator_tipo,ator_id,tentativa,parametros,resultado) values(tipo_ator,ator_id,tentativa,args,r);return r;
end $$;
create or replace function public.rodada_fada_trigger_v118()
returns trigger language plpgsql security definer set search_path=public as $$
declare tipo text;n integer;l record;ev jsonb;begin
 tipo:=case when tg_table_name='confrontos_grupo_v71' then 'grupo' else 'duelo' end;
 if not new.ativo then
  delete from public.fada_lancas_v118 where contexto_id=new.id;
  update public.fada_estado_v118 set primordiais_ate=null,trava_ate=0,guardiao_marca=null,configuracoes=case when cardinality(configuracoes)>1 then array[configuracoes[1]] else configuracoes end where contexto=new.id;
  return new;
 end if;
 if tipo='grupo' then if new.rodada_racial_v101 is not distinct from old.rodada_racial_v101 then return new;end if;n:=new.rodada_racial_v101;
 else if new.rodada_racial_v92 is not distinct from old.rodada_racial_v92 then return new;end if;n:=new.rodada_racial_v92;end if;
 for l in select * from public.fada_lancas_v118 where contexto_tipo=tipo and contexto_id=new.id and n>=rodada_inicial+2 for update loop
  delete from public.fada_lancas_v118 where fada_id=l.fada_id;
  if l.alvo_tipo='personagem' then update public.personagens set vida_atual=0 where id=l.alvo_id;else update public.npcs_monstros set vida_atual=0 where id=l.alvo_id;end if;
  ev:=jsonb_build_object('tipo','fossilizacao','evento_id',gen_random_uuid(),'mensagem','Fossilização concluída: morte. A lança permaneceu por duas rodadas.','alvo_id',l.alvo_id,'fada_id',l.fada_id);
   if tipo='grupo' then
   update public.confronto_participantes_v71 a set eliminado=true where a.confronto_id=new.id and a.tipo=l.alvo_tipo and a.referencia_id=l.alvo_id;
   insert into public.historico_confronto_grupo_v71(confronto_id,tipo,titulo,detalhes) values(new.id,'fossilizacao','Fossilização concluída: morte',jsonb_build_object('alvo_id',l.alvo_id,'fada_id',l.fada_id,'rodada',n));
   if not exists(select 1 from public.confronto_participantes_v71 where confronto_id=new.id and equipe='aliados' and not eliminado) or not exists(select 1 from public.confronto_participantes_v71 where confronto_id=new.id and equipe='inimigos' and not eliminado) then update public.confrontos_grupo_v71 set ativo=false,fase='encerrado' where id=new.id;end if;
   update public.confrontos_grupo_v71 set ultimo_evento=ev where id=new.id;
  else
   update public.confrontos set ativo=false,encerrado_em=now(),resultado='Fossilização concluída: morte',vencedor_personagem_id=case when personagem_a_id=l.alvo_id then personagem_b_id else personagem_a_id end where id=new.id and ativo;
   update public.confrontos set ultimo_evento=ev where id=new.id;
  end if;
 end loop;
 update public.fada_estado_v118 set primordiais_ate=null,configuracoes=case when cardinality(configuracoes)>1 then array[configuracoes[1]] else configuracoes end where contexto=new.id and primordiais_ate<=n;
 delete from public.fada_lancas_v118 lanc where lanc.contexto_id=new.id and not exists(select 1 from public.fada_estado_v118 s where s.personagem_id=lanc.fada_id and 'fossilizacao'=any(s.configuracoes));
 return new;
end $$;
drop trigger if exists zzz_rodada_fada_v118 on public.confrontos_grupo_v71;
create trigger zzz_rodada_fada_v118 after update on public.confrontos_grupo_v71 for each row execute function public.rodada_fada_trigger_v118();
drop trigger if exists zzz_rodada_fada_v118 on public.confrontos;
create trigger zzz_rodada_fada_v118 after update on public.confrontos for each row execute function public.rodada_fada_trigger_v118();

-- Somente o Mestre confirma sessão/repouso. Não cura o Guardião ao trocar forma.
create or replace function public.configurar_fada_mestre_v118(personagem_alvo uuid,comando text,quantidade integer default 0)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;begin
 p:=public.autorizar_fada_v118(personagem_alvo);if public.usuario_e_mestre(p.rpg) is not true then raise exception 'Somente o Mestre.';end if;
 if comando='sessao' then update public.personagens set sessao_racial=sessao_racial+1 where id=p.id;
 elsif comando='repouso' and quantidade between 1 and 99999 then update public.fada_estado_v118 set guardiao_vida=least(guardiao_max,guardiao_vida+quantidade) where personagem_id=p.id and guardiao_vida>0;
 else raise exception 'Comando inválido.';end if;return public.obter_fada_v118(p.id);
end $$;
create or replace function public.sessao_fada_v118()
returns trigger language plpgsql security definer set search_path=public as $$begin
 if new.rpg::text='abismo' and new.raca='Fada' and new.sessao_racial>old.sessao_racial then
  update public.fada_estado_v118 set sessao=greatest(sessao,coalesce(new.sessao_racial,0)+1),girassol_usos=0,
   guardiao_vida=case when new.etapa_raca>=2 and guardiao_morto_sessao=sessao then guardiao_max else guardiao_vida end where personagem_id=new.id;
 end if;return new;
end $$;
drop trigger if exists sessao_fada_v118 on public.personagens;
create trigger sessao_fada_v118 after update on public.personagens for each row execute function public.sessao_fada_v118();

create or replace function public.usar_fada_especial_v118(personagem_alvo uuid,chave text,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;s public.fada_estado_v118;c jsonb;r integer;ev jsonb;g public.confrontos_grupo_v71;a public.confronto_participantes_v71;op public.fada_operacoes_v118;args jsonb;begin
 p:=public.autorizar_fada_v118(personagem_alvo);c:=public.contexto_turno_v117('personagem',p.id);perform public.travar_contexto_kitsune_v113(c);
 select * into s from public.fada_estado_v118 where personagem_id=p.id for update;
 args:=jsonb_build_object('comando','especial','chave',chave,'marca',marca);
 if tentativa is null then raise exception 'Identifique a tentativa.';end if;
 select * into op from public.fada_operacoes_v118 x where x.personagem_id=p.id and x.tentativa=usar_fada_especial_v118.tentativa;
 if found then if op.parametros is distinct from args then raise exception 'Tentativa já utilizada.';end if;return op.resultado||public.obter_fada_v118(p.id);end if;
 if p.vida_atual<=0 then raise exception 'Fada fora de combate.';end if;
 if c is not null and (marca is distinct from c->>'marca' or coalesce((c->>'pausado')::boolean,false) or c->>'fase' in('votacao','iniciativa')) then raise exception 'Aguarde seu turno no confronto.';end if;
 r:=public.rodada_fada_v118(c);
 if chave='voo-feerico' then
  if c is not null then
   if c->>'modo'<>'facilitado' or not coalesce((c->>'defendendo')::boolean,false) or (s.contexto=(c->>'id')::uuid and s.voo_recarga>r) then raise exception 'Voo defensivo indisponível; exige golpe pendente e recarga de quatro rodadas.';end if;
   perform public.exigir_acao_anterior_v118('personagem',p.id);
   update public.fada_estado_v118 set contexto=(c->>'id')::uuid,voo_recarga=r+4 where personagem_id=p.id;
   if c->>'tipo'='grupo' then select * into g from public.confrontos_grupo_v71 where id=(c->>'id')::uuid;select * into a from public.confronto_participantes_v71 where id=(c->>'participante')::uuid;ev:=public.resolver_golpe_grupo_v101(g,a,'Voo',0,'{}',true,null);
   else ev:=jsonb_build_object('tipo','resolucao','esquiva_automatica',true,'acertou',false,'dano',0,'mensagem','Voo evitou o golpe.');perform public.avancar_turno_v117(c,ev);end if;
  else ev:=jsonb_build_object('mensagem','Voo livre fora de confronto.');end if;
 elsif chave='asas-primordiais' then
  if p.etapa_raca<3 or c is null or c->>'modo'<>'facilitado' or not coalesce((c->>'vez')::boolean,false) then raise exception 'Asas Primordiais exige a etapa final e seu turno em confronto facilitado.';end if;
  perform public.exigir_acao_v117('personagem',p.id);
  if s.primordiais_sessao is not null and s.sessao<s.primordiais_sessao+4 then raise exception 'Asas Primordiais em recarga até a sessão %.',s.primordiais_sessao+4;end if;
  update public.fada_estado_v118 set primordiais_sessao=sessao,primordiais_ate=r+2,contexto=(c->>'id')::uuid,armadura_vida=p.vida_max where personagem_id=p.id;
  update public.personagens set energia_atual=0 where id=p.id;ev:=jsonb_build_object('mensagem','Asas Primordiais: duas rodadas, três configurações, custos zerados e dano dobrado.');
 elsif chave='jardim-polen' then
  if p.etapa_raca<3 then raise exception 'Exige Asas Primordiais.';end if;
  if c is not null then if not coalesce((c->>'vez')::boolean,false) then raise exception 'Aguarde seu turno.';end if;perform public.exigir_acao_v117('personagem',p.id);end if;
  update public.fada_estado_v118 set polen=not polen where personagem_id=p.id;ev:=jsonb_build_object('mensagem','Jardim de Pólen registrado. O Mestre conduz alvos, proteção externa e cura narrativa.');
 else raise exception 'Habilidade especial inválida.';end if;
 ev:=public.obter_fada_v118(p.id)||jsonb_build_object('combate_evento',case when chave='voo-feerico' and c is not null then ev else null end,'mensagem',coalesce(ev->>'mensagem','Habilidade confirmada.'));
 insert into public.fada_operacoes_v118 values(p.id,tentativa,args,ev);return ev;
end $$;

-- Bônus da Fada no mesmo motor de dados das outras raças, sem gravar bônus nos atributos-base.
do $$begin if to_regprocedure('public.bonus_ghoul_anterior_v118(public.personagens)') is null then alter function public.bonus_ghoul_v96(public.personagens) rename to bonus_ghoul_anterior_v118;end if;end $$;
create or replace function public.bonus_ghoul_v96(p public.personagens)
returns jsonb language sql stable security definer set search_path=public as $$
 select case when p.rpg::text='abismo' and p.raca='Fada' then jsonb_build_object(
 'apt_magica',case when p.etapa_raca>=2 then 18 when p.etapa_raca>=1 then 11 else 8 end,
 'agilidade',case when p.etapa_raca>=2 then 7 when p.etapa_raca>=1 then 5 else 3 end,
 'presenca',case when p.etapa_raca>=2 then 2 else 0 end,
 'Percepção',4,'Vontade',case when p.etapa_raca>=1 then 5 else 3 end,'Esquiva',case when p.etapa_raca>=2 then 10 when p.etapa_raca>=1 then 6 else 3 end)
 else public.bonus_ghoul_anterior_v118(p) end
$$;
-- Substituições verificadas: formato desconhecido aborta tudo, sem desativar validações.
create or replace function pg_temp.patch_fada_v118(src text,trecho text,novo text,etapa text)
returns text language plpgsql as $$begin if (length(src)-length(replace(src,trecho,'')))/greatest(1,length(trecho))<>1 then raise exception 'V118: motor incompatível em %. Nenhuma proteção foi removida.',etapa;end if;return replace(src,trecho,novo);end $$;
do $patch$declare src text;begin
 src:=pg_get_functiondef('public.resolver_golpe_grupo_base_v106(public.confrontos_grupo_v71,public.confronto_participantes_v71,text,integer,integer[],boolean,jsonb)'::regprocedure);
 if position('FADA_DANO_V118' in src)=0 then
  src:=pg_temp.patch_fada_v118(src,'depois:=greatest(0,antes-dano);',$repl$dano:=public.ajustar_dano_fada_v118(p.tipo,p.referencia_id,dano,coalesce(g.ataque_magico_v107,false),case when atacante.tipo='personagem' and not coalesce((g.ultimo_evento->'kitsune_v117'->>'guardiao')::boolean,false) then atacante.referencia_id else null end); -- FADA_DANO_V118
 depois:=greatest(0,antes-dano);$repl$,'dano grupo');
  src:=replace(src,$$rp.raca in('Vampiro','Kitsune')$$,$$rp.raca in('Vampiro','Kitsune','Fada')$$);execute src;
 end if;
 src:=pg_get_functiondef('public.acao_confronto_base_v106(uuid,text,uuid,text)'::regprocedure);
 if position('FADA_DANO_V118' in src)=0 then
  src:=pg_temp.patch_fada_v118(src,$$defesa_antes:=greatest(0,coalesce(p.defesa,0));$$,$repl$dano:=public.ajustar_dano_fada_v118(ator_tipo,ator_id,dano,coalesce(c.ataque_magico_v107,false),case when not coalesce((c.ultimo_evento->'kitsune_v117'->>'guardiao')::boolean,false) then case c.turno_lado when 'a' then c.personagem_a_id else c.personagem_b_id end else null end); -- FADA_DANO_V118
 defesa_antes:=greatest(0,coalesce(p.defesa,0));$repl$,'dano duelo');
  src:=replace(src,$$x.raca in('Ghoul','Vampiro','Kitsune')$$,$$x.raca in('Ghoul','Vampiro','Kitsune','Fada')$$);
  src:=replace(src,$$pk.raca='Kitsune'$$,$$pk.raca in('Kitsune','Fada')$$);
  src:=replace(src,$$if p.raca='Kitsune' then bonus:=$$,$$if p.raca in('Kitsune','Fada') then bonus:=$$);
  src:=replace(src,'public.bonus_kitsune_v117(p)','public.bonus_ghoul_v96(p)');execute src;
  -- O mesmo ajuste vale quando o defensor do duelo é um NPC.
  src:=pg_temp.patch_fada_v118(src,$$defesa_antes:=greatest(0,coalesce(n.defesa,0));$$,$repl$dano:=public.ajustar_dano_fada_v118(ator_tipo,ator_id,dano,coalesce(c.ataque_magico_v107,false),case when not coalesce((c.ultimo_evento->'kitsune_v117'->>'guardiao')::boolean,false) then case c.turno_lado when 'a' then c.personagem_a_id else c.personagem_b_id end else null end);
 defesa_antes:=greatest(0,coalesce(n.defesa,0));$repl$,'dano duelo NPC');execute src;
 end if;
 src:=pg_get_functiondef('public.rolar_confronto_grupo_base_v106(uuid,uuid,text,uuid)'::regprocedure);
 if position('FADA_ATRIBUTOS_V118' in src)=0 then
  src:=pg_temp.patch_fada_v118(src,$$x.raca in('Ghoul','Vampiro','Kitsune')$$,$$x.raca in('Ghoul','Vampiro','Kitsune','Fada') /* FADA_ATRIBUTOS_V118 */$$,'atributos grupo');
  src:=replace(src,$$x.raca in('Vampiro','Kitsune')$$,$$x.raca in('Vampiro','Kitsune','Fada')$$);execute src;
 end if;
 src:=pg_get_functiondef('public.resolver_magia_garantida_duelo_v117(public.confrontos,jsonb,jsonb)'::regprocedure);
 if position('FADA_DANO_V118' in src)=0 then
  src:=pg_temp.patch_fada_v118(src,'defesa_antes_v117:=greatest',$repl$dano:=public.ajustar_dano_fada_v118(meta->>'alvo_tipo',(meta->>'alvo_id')::uuid,dano,true,null); -- FADA_DANO_V118
 defesa_antes_v117:=greatest$repl$,'magia garantida');execute src;
 end if;
end $patch$;

-- Funções auxiliares e renomeadas nunca ficam acessíveis ao cliente.
do $$declare f record;begin
 for f in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and (p.proname like '%v118' or p.proname in('sincronizar_habilidades_raciais','exigir_acao_v117','dano_kitsune_v117','resolver_golpe_grupo_v101','acao_confronto','pular_turno_v117','bonus_ghoul_v96')) loop execute 'revoke all on function '||f.sig||' from public,anon,authenticated';end loop;
end $$;
grant execute on function public.sincronizar_habilidades_raciais(uuid),public.acao_confronto(uuid,text,uuid,text),public.pular_turno_v117(text,uuid,text,uuid),public.obter_fada_v118(uuid),public.selecionar_configuracao_fada_v118(uuid,text,boolean,text,uuid),public.atacar_fada_v118(uuid,boolean,text,uuid,text,uuid,text,integer),public.interceptar_guardiao_v118(uuid,text,uuid),public.obter_lancas_fada_v118(text,uuid),public.retirar_lanca_fada_v118(text,uuid,text,uuid),public.configurar_fada_mestre_v118(uuid,text,integer),public.usar_fada_especial_v118(uuid,text,text,uuid) to authenticated;
notify pgrst,'reload schema';
-- Complemento V119. Requer Fadas V118. Não altera custos, atributos ou dano.

do $$declare x record;src text;begin
 if to_regprocedure('public.obter_fada_v118(uuid)') is null then raise exception 'Instale Fadas V118 primeiro.';end if;
 for x in select * from (values
  ('obter_turno_v117','obter_turno_base_v119','text,uuid'),
  ('obter_fada_v118','obter_fada_base_v119','uuid'),
  ('selecionar_configuracao_fada_v118','selecionar_fada_base_v119','uuid,text,boolean,text,uuid'),
  ('atacar_fada_v118','atacar_fada_base_v119','uuid,boolean,text,uuid,text,uuid,text,integer'),
  ('interceptar_guardiao_v118','interceptar_guardiao_base_v119','uuid,text,uuid'),
  ('usar_fada_especial_v118','usar_fada_especial_base_v119','uuid,text,text,uuid')) t(origem,destino,args)
 loop
  if to_regprocedure('public.'||x.destino||'('||x.args||')') is null then
   execute 'alter function public.'||x.origem||'('||x.args||') rename to '||x.destino;
   src:=pg_get_functiondef(to_regprocedure('public.'||x.destino||'('||x.args||')'));
   execute replace(src,x.origem||'.',x.destino||'.');
  end if;
 end loop;
end $$;

create or replace function public.fluxo_fada_v119(pid uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare c jsonb;t jsonb;pedido boolean:=false;guardiao boolean;acao text:='';reacao text:='';begin
 perform public.autorizar_fada_v118(pid);t:=public.obter_turno_base_v119('personagem',pid);c:=t->'confronto';
 guardiao:=coalesce(public.guardiao_pendente_v118(pid),false);
 if c is not null then select exists(select 1 from public.kitsune_pedidos_v113 x where x.contexto->>'id'=c->>'id' and public.pedido_valido_kitsune_v113(x)) into pedido;end if;
 acao:=coalesce(t->>'motivo','');
 if acao='' and coalesce((t->>'paralisia_acao')::boolean,false) then acao:='Ação paralisada: use Pular turno.';
 elsif acao='' and guardiao then acao:='O Guardião age primeiro. Ataque com ele ou passe sua ação antes de agir com a Fada.';end if;
 if c is null then reacao:='Nenhum confronto ativo.';
 elsif c->>'modo'<>'facilitado' then reacao:='Reações automáticas exigem combate facilitado.';
 elsif coalesce((c->>'pausado')::boolean,false) then reacao:='Confronto pausado pelo Mestre.';
 elsif pedido then reacao:='Aguarde a resposta da Manifestação.';
 elsif coalesce((t->>'paralisia_reacao')::boolean,false) then reacao:='Sua reação está paralisada.';
 elsif not coalesce((c->>'defendendo')::boolean,false) then reacao:='Aguarde um golpe contra você para reagir.';end if;
 return jsonb_build_object('versao',119,'pedido_pendente',pedido,'guardiao_pendente',guardiao,
 'pode_agir',coalesce((t->>'pode_agir')::boolean,false) and not guardiao,
 'pode_guardiao',coalesce((t->>'pode_agir')::boolean,false) and guardiao,
 'pode_reagir',reacao='','motivo_acao',acao,'motivo_reacao',reacao);
end $$;
create or replace function public.obter_turno_v117(tipo_ator text,ator_id uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare t jsonb;a jsonb;f jsonb;begin
 t:=public.obter_turno_base_v119(tipo_ator,ator_id);
 if tipo_ator='personagem' then select to_jsonb(p) into a from public.personagens p where id=ator_id;
  if a->>'rpg'='abismo' and a->>'raca'='Fada' then
   f:=public.fluxo_fada_v119(ator_id);
   -- Pular continua permitido no subturno: só a ação da Fada fica bloqueada.
   t:=t||jsonb_build_object('pode_agir',(f->>'pode_agir')::boolean,'guardiao_pendente',(f->>'guardiao_pendente')::boolean,'motivo_acao',f->>'motivo_acao','versao_fada',119);
  end if;
 end if;return t;
end $$;
create or replace function public.obter_fada_v118(personagem_alvo uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare r jsonb;begin
 r:=public.obter_fada_base_v119(personagem_alvo);
 return r||jsonb_build_object('versao_combate',119,'fluxo',public.fluxo_fada_v119(personagem_alvo));
end $$;
-- Mantém o bloqueio de Manifestação também nos RPCs, não apenas nos botões.
create or replace function public.validar_operacao_fada_v119(pid uuid,token uuid)
returns void language plpgsql security definer set search_path=public as $$
declare c jsonb;begin
 perform public.autorizar_fada_v118(pid);c:=public.contexto_turno_v117('personagem',pid);perform public.travar_contexto_kitsune_v113(c);
 if token is null then raise exception 'Identifique a tentativa.';end if;
 if exists(select 1 from public.fada_operacoes_v118 where personagem_id=pid and tentativa=token) then return;end if;
 if exists(select 1 from public.kitsune_pedidos_v113 x where x.contexto->>'id'=c->>'id' and public.pedido_valido_kitsune_v113(x)) then raise exception 'Aguarde a resposta da Manifestação antes de continuar o confronto.';end if;
end $$;
create or replace function public.selecionar_configuracao_fada_v118(personagem_alvo uuid,chave text,encerrar boolean,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$begin
 perform public.validar_operacao_fada_v119(personagem_alvo,tentativa);
 return public.selecionar_fada_base_v119(personagem_alvo,chave,encerrar,marca,tentativa);
end $$;
create or replace function public.atacar_fada_v118(personagem_alvo uuid,com_guardiao boolean,alvo_tipo text,alvo_id uuid,marca text,tentativa uuid,configuracao text default null,quantidade integer default 1)
returns jsonb language plpgsql security definer set search_path=public as $$begin
 perform public.validar_operacao_fada_v119(personagem_alvo,tentativa);
 return public.atacar_fada_base_v119(personagem_alvo,com_guardiao,alvo_tipo,alvo_id,marca,tentativa,configuracao,quantidade);
end $$;
create or replace function public.interceptar_guardiao_v118(personagem_alvo uuid,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$begin
 perform public.validar_operacao_fada_v119(personagem_alvo,tentativa);
 return public.interceptar_guardiao_base_v119(personagem_alvo,marca,tentativa);
end $$;
create or replace function public.usar_fada_especial_v118(personagem_alvo uuid,chave text,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$begin
 perform public.validar_operacao_fada_v119(personagem_alvo,tentativa);
 return public.usar_fada_especial_base_v119(personagem_alvo,chave,marca,tentativa);
end $$;
do $$declare f record;begin
 for f in select p.oid::regprocedure sig from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and (p.proname like '%v119' or p.proname in('obter_turno_v117','obter_fada_v118','selecionar_configuracao_fada_v118','atacar_fada_v118','interceptar_guardiao_v118','usar_fada_especial_v118')) loop execute 'revoke all on function '||f.sig||' from public,anon,authenticated';end loop;
end $$;
grant execute on function public.obter_turno_v117(text,uuid),public.obter_fada_v118(uuid),public.selecionar_configuracao_fada_v118(uuid,text,boolean,text,uuid),public.atacar_fada_v118(uuid,boolean,text,uuid,text,uuid,text,integer),public.interceptar_guardiao_v118(uuid,text,uuid),public.usar_fada_especial_v118(uuid,text,text,uuid) to authenticated;
notify pgrst,'reload schema';
commit;
