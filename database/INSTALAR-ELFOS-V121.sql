-- Elfos V121 · execute inteiro; transação única, preserva dados comuns.
-- Elfo V121. Fonte do instalador: o exportador insere o catálogo compartilhado.
-- Requer V119. Não apaga fichas, inventários ou habilidades comuns.
begin;
do $$begin
 if to_regprocedure('public.fluxo_fada_v119(uuid)') is null or to_regprocedure('public.pular_turno_v117(text,uuid,text,uuid)') is null then raise exception 'Instale o combate facilitado V119 antes do Elfo V121.';end if;
end $$;
create table if not exists public.elfo_catalogo_v121(chave text primary key,definicao jsonb not null);
create table if not exists public.elfo_estado_v121(
 personagem_id uuid primary key references public.personagens(id) on delete cascade,
 instrumento_id uuid references public.itens_personagem(id) on delete set null,
 controle boolean not null default true,voz boolean not null default false,calma boolean not null default false,transe boolean not null default false,
 mental_descricao text,mental_cd integer check(mental_cd between 0 and 100000),
 contexto uuid,recargas jsonb not null default '{}',ultimas_sessoes jsonb not null default '{}',
 cobranca_turno text not null default 'elfo' check(cobranca_turno in('elfo','afetado')),
 recarga_compartilhada boolean not null default true);
create table if not exists public.elfo_operacoes_v121(
 ator_tipo text not null,ator_id uuid not null,tentativa uuid not null,parametros jsonb not null,resultado jsonb not null,
 primary key(ator_tipo,ator_id,tentativa));
create table if not exists public.elfo_efeitos_v121(
 id uuid primary key default gen_random_uuid(),fonte uuid not null references public.personagens(id) on delete cascade,
 chave text not null,tipo text not null,contexto_tipo text not null,contexto_id uuid not null,
 alvo_tipo text,alvo_id uuid,destino_tipo text,destino_id uuid,
 rodada_inicio integer not null,rodada_fim integer,ultima_marca text,dados jsonb not null default '{}');
create index if not exists elfo_efeitos_contexto_v121 on public.elfo_efeitos_v121(contexto_tipo,contexto_id,tipo);
create table if not exists public.elfo_ataques_v121(
 contexto_tipo text not null,contexto_id uuid not null,fonte uuid not null references public.personagens(id) on delete cascade,
 alvo_tipo text not null,alvo_id uuid not null,chave text not null,marca text not null,tentativa uuid not null,
 flecha integer not null default 0,rolagens jsonb not null,faces integer not null,aptidao integer not null,
 primary key(contexto_tipo,contexto_id));
create table if not exists public.elfo_livres_v121(
 contexto_tipo text not null,contexto_id uuid not null,ator_tipo text not null,ator_id uuid not null,marca text not null,
 magias integer not null default 0,habilidades integer not null default 0,
 primary key(contexto_tipo,contexto_id,ator_tipo,ator_id,marca));
create table if not exists public.elfo_continuacoes_v121(
 contexto_tipo text not null,contexto_id uuid not null,ator_tipo text not null,ator_id uuid not null,
 categoria text not null,tentativa uuid not null,marca text not null,processando_tx text,
 primary key(contexto_tipo,contexto_id));
do $$declare t text;begin
 foreach t in array array['elfo_catalogo_v121','elfo_estado_v121','elfo_operacoes_v121','elfo_efeitos_v121','elfo_ataques_v121','elfo_livres_v121','elfo_continuacoes_v121'] loop
  execute 'alter table public.'||t||' enable row level security';execute 'revoke all on public.'||t||' from public,anon,authenticated';
 end loop;
end $$;
insert into public.elfo_catalogo_v121(chave,definicao) values
('ciclo-elfico','{"chave":"ciclo-elfico","nome":"Ciclo Élfico","min":0,"uso":"passiva","narrativa":true,"descricao":"Ao morrer, a alma élfica permanece por algum tempo ligada ao mundo antes de se dissolver em mana. Emoções, conhecimentos e fragmentos de sua existência permanecem na natureza como ecos espirituais. Não concede ressurreição automática.","pm":0,"arte":{"atlas":1,"coluna":0,"linha":0},"duracao":"Permanente","recarga":"Automática"}'::jsonb),
('longevidade','{"chave":"longevidade","nome":"Longevidade","min":0,"uso":"passiva","narrativa":true,"descricao":"Envelhece lentamente e vive séculos. Imune a doenças comuns, magias de envelhecimento e calamidades de baixo nível. Efeitos excepcionalmente poderosos ainda podem afetá-lo, com penalidade reduzida conduzida pelo Mestre.","pm":0,"arte":{"atlas":1,"coluna":1,"linha":0},"duracao":"Permanente","recarga":"Automática"}'::jsonb),
('equilibrio-perfeito','{"chave":"equilibrio-perfeito","nome":"Equilíbrio Perfeito","min":0,"uso":"passiva","narrativa":true,"descricao":"Move-se sobre galhos, cordas, estruturas estreitas e terrenos instáveis sem as penalidades comuns de equilíbrio. Não concede esquiva automática nem imunidade a ataques.","pm":0,"arte":{"atlas":1,"coluna":0,"linha":1},"duracao":"Permanente","recarga":"Automática"}'::jsonb),
('instrumento-harmonia','{"chave":"instrumento-harmonia","nome":"Instrumento de Harmonia","min":0,"uso":"passiva","narrativa":true,"descricao":"O Mestre escolhe um item presente no inventário deste Elfo e o vincula como seu Instrumento de Harmonia. Um item de outro personagem não pode ser usado. O instrumento libera as funções que dependem dele, mas não é a fonte dos poderes do Elfo.","pm":0,"arte":{"atlas":1,"coluna":1,"linha":1},"duracao":"Permanente","recarga":"Automática"}'::jsonb),
('voz-harmonia','{"chave":"voz-harmonia","nome":"Voz de Harmonia","min":0,"uso":"acao","instrumento":true,"alternavel":true,"narrativa":true,"descricao":"Enquanto toca seu Instrumento de Harmonia, entra em ressonância com a mana do ambiente, acalma fluxos instáveis, transmite sentimentos e aprofunda a concentração. Os efeitos de cena são conduzidos pelo Mestre; não altera números de atributos.","pm":0,"arte":{"atlas":1,"coluna":0,"linha":2},"duracao":"Até encerrar","recarga":"Sem recarga"}'::jsonb),
('transe-harmonico','{"chave":"transe-harmonico","nome":"Transe Harmônico","min":0,"uso":"acao","alternavel":true,"narrativa":true,"descricao":"Meditação profunda substitui o sono e permite restaurar o corpo, recuperar Energia e organizar a mente. Pode ser feita sem instrumento. O Mestre confirma a duração e quanto foi recuperado; ativar o Transe não concede cura nem Energia instantaneamente.","pm":0,"arte":{"atlas":1,"coluna":1,"linha":2},"duracao":"Até encerrar","recarga":"Sem recarga"}'::jsonb),
('sexto-sentido','{"chave":"sexto-sentido","nome":"Sexto Sentido Élfico · Sussurro da Mana","min":0,"uso":"acao","narrativa":true,"descricao":"Quando desconfiar de algo, pergunte ao Mestre se percebe uma alteração na mana. A resposta revela apenas se existe uma alteração perceptível, não sua identidade, localização ou intenção. Fica confuso em locais artificiais ou corrompidos e não funciona onde a mana está anulada.","pm":0,"arte":{"atlas":1,"coluna":0,"linha":3},"duracao":"Instantânea","recarga":"Sem recarga"}'::jsonb),
('idioma-eras','{"chave":"idioma-eras","nome":"Idioma das Eras","min":0,"uso":"passiva","narrativa":true,"descricao":"Idiomas conhecidos por antigos Elfos despertam pressentimentos sobre emoções, intenções e significados. Não concede tradução imediata. Convivência e repetição permitem aprender o idioma mais rapidamente.","pm":0,"arte":{"atlas":1,"coluna":1,"linha":3},"duracao":"Permanente","recarga":"Automática"}'::jsonb),
('eco-aprendizado','{"chave":"eco-aprendizado","nome":"Eco do Aprendizado","min":0,"uso":"passiva","narrativa":true,"descricao":"Ao estudar algo praticado por antigos Elfos, a mana ancestral reage a erros e acertos por intuição. Habilidades compatíveis com a linhagem são aprendidas em aproximadamente metade do tempo normal, conforme a condução do Mestre.","pm":0,"arte":{"atlas":2,"coluna":0,"linha":0},"duracao":"Permanente","recarga":"Automática"}'::jsonb),
('mente-centenaria','{"chave":"mente-centenaria","nome":"Mente Centenária","min":0,"uso":"passiva","dano":"Bônus mental: +2d8","descricao":"Em testes contra medo, ilusões, controle mental, manipulação emocional ou alterações de memória, soma 2d8 ao resultado. O bônus é rolado separadamente e não se aplica a qualquer teste de Vontade: Correntes e drenagem de mana não são resistências mentais.","pm":0,"arte":{"atlas":2,"coluna":1,"linha":0},"duracao":"Permanente","recarga":"Automática"}'::jsonb),
('melodia-identidade','{"chave":"melodia-identidade","nome":"Melodia da Identidade","min":0,"uso":"acao","instrumento":true,"mental":true,"descricao":"Se estiver sob uma interferência mental e ainda puder tocar seu Instrumento, gasta sua ação para repetir o teste de resistência, somando o bônus mental de 2d8. O Mestre registra o efeito e sua dificuldade; com sucesso, rompe a influência. Sem dificuldade definida, o resultado é apresentado para decisão do Mestre.","pm":0,"arte":{"atlas":2,"coluna":0,"linha":1},"duracao":"Instantânea","recarga":"Sem recarga"}'::jsonb),
('estado-harmonia','{"chave":"estado-harmonia","familia":"harmonia","nome":"Estado de Harmonia","min":0,"max":1,"uso":"passiva","aura":1,"descricao":"Aliados da mesma equipe no confronto reduzem em 1 os custos de Energia Mágica e Sanidade. Não inclui o próprio Elfo e não acumula com outras auras: vale a maior redução. Para ao ficar inconsciente ou perder completamente o controle. Reduz custos, não drenagens, dano ou perdas por presença de sangue.","pm":0,"arte":{"atlas":2,"coluna":1,"linha":1},"duracao":"Permanente","recarga":"Automática"}'::jsonb),
('arco-etereo','{"chave":"arco-etereo","familia":"arco","nome":"Arco Etéreo","min":0,"max":1,"uso":"acao","magica":true,"ataque":true,"pm":15,"rodadas":4,"faces":8,"flechas":1,"dano":"1d8 + Aptidão Mágica","descricao":"Dispara uma flecha de energia usando Pontaria com Aptidão Mágica. Por enquanto, o alvo só pode tentar Esquiva. A flecha ignora proteções físicas e, se acertar, causa 1d8 + Aptidão Mágica diretamente na Vida. Custa 15 de Energia e recarrega em quatro rodadas.","arte":{"atlas":2,"coluna":0,"linha":2},"duracao":"Instantânea","recarga":"4 rodadas"}'::jsonb),
('calmaria','{"chave":"calmaria","familia":"calma","nome":"Calmaria","min":0,"max":1,"uso":"acao","instrumento":true,"alternavel":true,"narrativa":true,"descricao":"Enquanto toca uma melodia tranquila, criaturas irracionais deixam de reconhecê-lo como ameaça. Falha se a criatura já tiver sido atacada, estiver sob ordem absoluta ou não puder perceber o instrumento. Uma criatura atacada não pode ser afetada novamente neste confronto. O Mestre confirma quais criaturas atendem às condições.","pm":0,"arte":{"atlas":2,"coluna":1,"linha":2},"duracao":"Até encerrar","recarga":"Sem recarga"}'::jsonb),
('correntes-convergencia','{"chave":"correntes-convergencia","familia":"correntes","nome":"Correntes de Convergência","min":1,"max":1,"uso":"acao","magica":true,"correntes":true,"pm":25,"rodadas":4,"prender":2,"descricao":"Prende um inimigo, impedindo ação, reação e movimento. Alvos de Poder menor são presos automaticamente por até duas rodadas. Contra Poder igual ou maior, usa Aptidão Mágica + bônus de Vontade como resistência. A vítima pode gastar sua ação tentando escapar: soma os resultados dos testes de Força até alcançar a resistência. Custa 25 de Energia; recarga de quatro rodadas.","arte":{"atlas":2,"coluna":0,"linha":3},"duracao":"Instantânea","recarga":"4 rodadas"}'::jsonb),
('interferencia-harmonica','{"chave":"interferencia-harmonica","familia":"interferencia","nome":"Interferência Harmônica","min":1,"max":1,"uso":"acao","instrumento":true,"magica":true,"interferencia":3,"efeito_rodadas":2,"descricao":"Ao tocar seu instrumento, interfere durante duas rodadas no fluxo de mana de todos que o ouvirem, incluindo aliados. Cada custo de Energia afetado aumenta em 3. O Mestre confirma os ouvintes; não soma várias interferências iguais.","pm":0,"arte":{"atlas":2,"coluna":1,"linha":3},"duracao":"2 rodadas","recarga":"Sem recarga"}'::jsonb),
('transferencia-mana','{"chave":"transferencia-mana","familia":"elo","nome":"Transferência de Mana","min":1,"max":1,"uso":"acao","magica":true,"elo":true,"faces":4,"efeito_rodadas":5,"descricao":"Sem instrumento, precisa iniciar com contato e superar 15 em Vontade. Com seu instrumento vinculado, não precisa de contato nem de teste. Drena 1d4 de Energia por rodada do alvo para si durante cinco rodadas, sem consentimento ou resistência adicional. O contato não precisa continuar e o Elfo mantém suas rodadas normais.","pm":0,"arte":{"atlas":3,"coluna":0,"linha":0},"duracao":"5 rodadas","recarga":"Sem recarga"}'::jsonb),
('harmonia-ancestral','{"chave":"harmonia-ancestral","familia":"harmonia","nome":"Harmonia Ancestral","min":2,"uso":"passiva","aura":2,"descricao":"Evolução do Estado de Harmonia: aliados da mesma equipe reduzem em 2 os custos de Energia Mágica e Sanidade. Não inclui o próprio Elfo e não acumula auras; aplica apenas a maior redução. A aura cessa se o Elfo ficar inconsciente ou perder o controle.","pm":0,"arte":{"atlas":3,"coluna":1,"linha":0},"duracao":"Permanente","recarga":"Automática"}'::jsonb),
('arco-legado','{"chave":"arco-legado","familia":"arco","nome":"Arco do Legado","min":2,"uso":"acao","magica":true,"ataque":true,"pm":25,"rodadas":4,"faces":10,"flechas":3,"garantidas":1,"dano":"3 flechas · 1d10 + Aptidão Mágica por flecha","descricao":"Duas silhuetas ancestrais acompanham o Elfo e três flechas são disparadas contra o alvo. Uma tem acerto garantido; as outras duas são resolvidas separadamente por Esquiva. Cada flecha causa 1d10 + Aptidão Mágica diretamente na Vida. Custa 25 de Energia uma vez por disparo; recarga de quatro rodadas. Substitui o Arco Etéreo.","arte":{"atlas":3,"coluna":0,"linha":1},"duracao":"Instantânea","recarga":"4 rodadas"}'::jsonb),
('melodia-concordia','{"chave":"melodia-concordia","familia":"calma","nome":"Melodia da Concórdia","min":2,"uso":"acao","instrumento":true,"alternavel":true,"narrativa":true,"descricao":"Evolução de Calmaria: animais silenciam, criaturas agressivas hesitam e seres racionais de Poder menor sentem dificuldade em interromper a melodia com violência. O Mestre conduz os alvos, as condições de percepção e a persistência das últimas notas, sem inventar duração numérica.","pm":0,"arte":{"atlas":3,"coluna":1,"linha":1},"duracao":"Até encerrar","recarga":"Sem recarga"}'::jsonb),
('correntes-legado','{"chave":"correntes-legado","familia":"correntes","nome":"Correntes do Legado","min":2,"uso":"acao","magica":true,"correntes":true,"pm":20,"rodadas":6,"prender":3,"descricao":"Evolução das Correntes: alvos de Poder menor ficam presos por até três rodadas. Contra Poder igual ou maior, mantém a resistência de Aptidão Mágica + bônus de Vontade. Impede ação, reação e movimento; tentar quebrá-las consome a ação e acumula testes de Força. Custa 20 de Energia e recarrega em seis rodadas.","arte":{"atlas":3,"coluna":0,"linha":2},"duracao":"Instantânea","recarga":"6 rodadas"}'::jsonb),
('dissonancia-ancestral','{"chave":"dissonancia-ancestral","familia":"interferencia","nome":"Dissonância Ancestral","min":2,"uso":"acao","magica":true,"interferencia":5,"efeito_rodadas":3,"descricao":"Durante três rodadas, inimigos escolhidos gastam 5 pontos adicionais de Energia em magias, feitiços e técnicas amaldiçoadas. Substitui Interferência Harmônica, sem atingir aliados. Efeitos sem classificação automática de técnica amaldiçoada são confirmados pelo Mestre.","pm":0,"arte":{"atlas":3,"coluna":1,"linha":2},"duracao":"3 rodadas","recarga":"Sem recarga"}'::jsonb),
('elo-ancestral','{"chave":"elo-ancestral","familia":"elo","nome":"Elo Ancestral","min":2,"uso":"acao","magica":true,"elo":true,"faces":6,"efeito_rodadas":5,"descricao":"Evolução da Transferência de Mana. Drena 1d6 de Energia por rodada durante cinco rodadas e permite escolher si próprio ou um aliado para receber. Sem instrumento, inicia por contato e teste de Vontade superior a 15; com o instrumento, dispensa contato e teste. O alvo não precisa consentir e o Elfo conserva suas ações normais.","pm":0,"arte":{"atlas":3,"coluna":0,"linha":3},"duracao":"5 rodadas","recarga":"Sem recarga"}'::jsonb),
('dissonancia-soberana','{"chave":"dissonancia-soberana","familia":"cantico","nome":"Dissonância Soberana · Que o Mundo se Cale","min":3,"uso":"acao","magica":true,"dominio":true,"pm":0,"efeito_rodadas":2,"sessoes":3,"mana_turno":10,"multiplicador":2,"limite_magias":2,"limite_habilidades":2,"descricao":"Sem custo inicial. Durante duas rodadas, o Elfo pode usar até duas magias/feitiços e duas habilidades sem encerrar a ação; seu dano mágico dobra e os demais não podem usar magia. Transfere 10 de mana de cada criatura ao Elfo por turno. Se a reserva da vítima acabar, cobra Sanidade e depois Vida. Recarga compartilhada de três sessões; transferências no turno do Elfo.","arte":{"atlas":3,"coluna":1,"linha":3},"duracao":"2 rodadas","recarga":"3 sessões"}'::jsonb),
('harmonia-sacrificial','{"chave":"harmonia-sacrificial","familia":"cantico","nome":"Harmonia Sacrificial · Que Todas as Vozes Sejam Ouvidas","min":3,"uso":"acao","magica":true,"dominio":true,"pm":0,"efeito_rodadas":2,"sessoes":3,"mana_turno":10,"multiplicador":2,"limite_magias":2,"limite_habilidades":2,"descricao":"Sem custo inicial. Durante duas rodadas, os participantes podem usar até duas magias/feitiços e duas habilidades sem encerrar a ação, e o dano mágico dobra. O próprio Elfo não pode usar magia e entrega 10 de mana por turno para cada outra criatura do campo, aliada ou inimiga. Sem Energia, paga com Sanidade e depois Vida. Recarga compartilhada de três sessões; transferências no turno do Elfo.","arte":{"atlas":4,"coluna":0,"linha":0},"duracao":"2 rodadas","recarga":"3 sessões"}'::jsonb),
('sinfonia-mundo','{"chave":"sinfonia-mundo","familia":"cantico","nome":"Sinfonia do Mundo · O Regente da Mana","min":3,"uso":"acao","instrumento":true,"magica":true,"dominio":true,"pm":0,"efeito_rodadas":2,"sessoes":3,"mana_turno":15,"multiplicador":2.5,"limite_magias":3,"limite_habilidades":3,"descricao":"Exige seu Instrumento de Harmonia vinculado e não tem custo inicial. Por duas rodadas, o Elfo pode usar até três magias/feitiços e três habilidades sem encerrar a ação; seu dano mágico é multiplicado por 2,5. Inimigos não usam magia/feitiçaria e transferem 15 de mana por turno ao destinatário escolhido pelo Elfo. Recarga compartilhada de três sessões; transferências no turno do Elfo.","arte":{"atlas":4,"coluna":1,"linha":0},"duracao":"2 rodadas","recarga":"3 sessões"}'::jsonb)
on conflict(chave) do update set definicao=excluded.definicao;

-- Preserva as versões anteriores com nome privado, inclusive referências qualificadas a parâmetros.
do $$declare x record;src text;begin
 for x in select * from(values
 ('sincronizar_habilidades_raciais','sincronizar_racial_base_v121','uuid'),
 ('obter_turno_v117','obter_turno_base_v121','text,uuid'),
 ('exigir_acao_v117','exigir_acao_base_v121','text,uuid'),
 ('rolar_confronto_grupo_v71','rolar_grupo_base_v121','uuid,uuid,text,uuid'),
 ('acao_confronto','acao_duelo_base_v121','uuid,text,uuid,text'),
 ('ajustar_dano_fada_v118','ajustar_dano_base_v121','text,uuid,integer,boolean,uuid'),
 ('bonus_ghoul_v96','bonus_racial_base_v121','public.personagens'),
 ('perdas_ghoul_v103','perdas_ghoul_base_v121','public.personagens'),
 ('definir_habilidade_ativa','definir_habilidade_base_v121','uuid,boolean')) t(origem,destino,args) loop
  if to_regprocedure('public.'||x.destino||'('||x.args||')') is null then
   execute 'alter function public.'||x.origem||'('||x.args||') rename to '||x.destino;
   src:=pg_get_functiondef(to_regprocedure('public.'||x.destino||'('||x.args||')'));
   execute replace(src,x.origem||'.',x.destino||'.');
  end if;
 end loop;
end $$;

create or replace function public.autorizar_elfo_v121(pid uuid)
returns public.personagens language plpgsql stable security definer set search_path=public as $$
declare p public.personagens;begin
 perform public.autorizar_ator_turno_v117('personagem',pid);select * into p from public.personagens where id=pid;
 if p.rpg::text is distinct from 'abismo' or p.raca is distinct from 'Elfo' or p.etapa_raca not between 0 and 3 then raise exception 'Exclusivo das fichas de Elfo do Abismo.';end if;return p;
end $$;
create or replace function public.instrumento_elfo_v121(pid uuid)
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.elfo_estado_v121 s join public.itens_personagem i on i.id=s.instrumento_id
 join public.personagens p on p.id=s.personagem_id where p.id=pid and i.personagem_id=p.id and p.rpg::text='abismo' and p.raca='Elfo')
$$;
create or replace function public.elfo_presente_v121(pid uuid)
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.personagens p join public.elfo_estado_v121 s on s.personagem_id=p.id where p.id=pid
 and p.rpg::text='abismo' and p.raca='Elfo' and p.vida_atual>0 and p.sanidade_atual>0 and s.controle)
$$;
create or replace function public.bonus_elfo_v121(p public.personagens)
returns jsonb language sql immutable set search_path=public as $$
 select case when p.rpg::text='abismo' and p.raca='Elfo' then jsonb_build_object(
 'presenca',case when p.etapa_raca>=1 then 6 else 1 end,'apt_magica',case when p.etapa_raca>=2 then 7 when p.etapa_raca>=1 then 3 else 0 end,
 'agilidade',case when p.etapa_raca>=2 then 2 else 0 end,'Percepção',case when p.etapa_raca>=2 then 5 else 2 end,
 'Vontade',case when p.etapa_raca>=2 then 9 when p.etapa_raca>=1 then 5 else 2 end,'Pontaria',case when p.etapa_raca>=2 then 8 else 5 end,
 'Bloqueio',case when p.etapa_raca>=2 then 6 when p.etapa_raca>=1 then 3 else 0 end) else '{}'::jsonb end
$$;
create or replace function public.bonus_ghoul_v96(p public.personagens)
returns jsonb language sql stable security definer set search_path=public as $$
 select case when p.rpg::text='abismo' and p.raca='Elfo' then public.bonus_elfo_v121(p) else public.bonus_racial_base_v121(p) end
$$;
create or replace function public.sincronizar_habilidades_raciais(personagem_alvo uuid)
returns void language plpgsql security definer set search_path=public as $$
declare p public.personagens;d jsonb;chaves text[]:='{}';begin
 select * into p from public.personagens where id=personagem_alvo;
 if p.id is null then raise exception 'Personagem não encontrado.';end if;
 if auth.uid() is not null and p.usuario_id is distinct from auth.uid() and public.usuario_e_mestre(p.rpg) is not true then raise exception 'Sem autorização.';end if;
 if p.rpg::text<>'abismo' or p.raca is distinct from 'Elfo' then
  delete from public.elfo_estado_v121 where personagem_id=p.id;delete from public.elfo_efeitos_v121 where fonte=p.id;delete from public.elfo_ataques_v121 where fonte=p.id;
  delete from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='racial' and raca_origem='Elfo';
  perform public.sincronizar_racial_base_v121(personagem_alvo);return;
 end if;
 insert into public.elfo_estado_v121(personagem_id) values(p.id) on conflict do nothing;
 for d in select definicao from public.elfo_catalogo_v121 where coalesce(p.etapa_raca,0)>=(definicao->>'min')::integer
 and (not definicao ? 'max' or p.etapa_raca<=(definicao->>'max')::integer) loop
  chaves:=array_append(chaves,d->>'chave');
  insert into public.habilidades_personagem(personagem_id,nome,descricao,categoria_magica,tipo_uso,custo_magico,duracao,recarga,dano,criado_por,origem_habilidade,raca_origem,etapa_minima,chave_racial,protegida,passiva,ativa)
  values(p.id,d->>'nome',d->>'descricao','tecnica',d->>'uso',(d->>'pm')::integer,d->>'duracao',d->>'recarga',d->>'dano',p.usuario_id,'racial','Elfo',(d->>'min')::integer,d->>'chave',true,d->>'uso'='passiva',d->>'uso'='passiva')
  on conflict(personagem_id,chave_racial) do update set nome=excluded.nome,descricao=excluded.descricao,categoria_magica=excluded.categoria_magica,tipo_uso=excluded.tipo_uso,
  custo_magico=excluded.custo_magico,duracao=excluded.duracao,recarga=excluded.recarga,dano=excluded.dano,origem_habilidade='racial',raca_origem='Elfo',etapa_minima=excluded.etapa_minima,protegida=true,passiva=excluded.passiva;
 end loop;
 delete from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='racial' and (raca_origem is distinct from 'Elfo' or not chave_racial=any(chaves));
 -- Efeitos de formas que deixaram de existir não continuam após uma regressão de estágio.
 delete from public.elfo_efeitos_v121 where fonte=p.id and not chave=any(chaves);
end $$;

create or replace function public.rodada_elfo_v121(c jsonb)
returns integer language sql stable security definer set search_path=public as $$
 select case when c->>'tipo'='grupo' then (select rodada_racial_v101 from public.confrontos_grupo_v71 where id=(c->>'id')::uuid)
 else (select rodada_racial_v92 from public.confrontos where id=(c->>'id')::uuid) end
$$;
create or replace function public.efeito_elfo_valido_v121(e public.elfo_efeitos_v121)
returns boolean language plpgsql stable security definer set search_path=public as $$
declare c jsonb;begin
 if not public.elfo_presente_v121(e.fonte) then return false;end if;
 c:=public.contexto_turno_v117('personagem',e.fonte);
 if c is null or c->>'rpg'<>'abismo' or c->>'id' is distinct from e.contexto_id::text or c->>'tipo' is distinct from e.contexto_tipo then return false;end if;
 if e.rodada_fim is not null and public.rodada_elfo_v121(c)>=e.rodada_fim then return false;end if;
 if e.chave in('voz-harmonia','calmaria','melodia-concordia','interferencia-harmonica','sinfonia-mundo') and not public.instrumento_elfo_v121(e.fonte) then return false;end if;
 return true;
end $$;
create or replace function public.alvos_elfo_v121(tipo_ator text,ator uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare c jsonb;r jsonb;begin
 c:=public.contexto_turno_v117(tipo_ator,ator);
 if c->>'tipo'='grupo' then
  select coalesce(jsonb_agg(jsonb_build_object('tipo',a.tipo,'id',a.referencia_id,'participante',a.id,'nome',coalesce(p.nome,n.nome),
   'aliado',a.equipe=c->>'equipe','vivo',coalesce(p.vida_atual,n.vida_atual)>0,'poder',public.poder_combate_v117(a.tipo,a.referencia_id),
   'energia',coalesce(p.energia_atual,n.energia_atual),'energia_max',coalesce(p.energia_max,n.energia_max)) order by a.ordem),'[]') into r
  from public.confronto_participantes_v71 a left join public.personagens p on a.tipo='personagem' and p.id=a.referencia_id
  left join public.npcs_monstros n on a.tipo='npc' and n.id=a.referencia_id where a.confronto_id=(c->>'id')::uuid and not a.eliminado;
 elsif c->>'tipo'='duelo' then
  select coalesce(jsonb_agg(jsonb_build_object('tipo',t.tipo,'id',t.id,'nome',a->>'nome','aliado',t.tipo=tipo_ator and t.id=ator,
   'vivo',(a->>'vida_atual')::integer>0,'poder',public.poder_combate_v117(t.tipo,t.id),'energia',(a->>'energia_atual')::integer,'energia_max',(a->>'energia_max')::integer)),'[]') into r
  from public.confrontos d cross join lateral(values('personagem',d.personagem_a_id),
  (case when d.oponente_tipo='npc' then 'npc' else 'personagem' end,coalesce(d.npc_b_id,d.personagem_b_id)))t(tipo,id)
  cross join lateral(select public.ator_kitsune_v113(t.tipo,t.id) a)x where d.id=(c->>'id')::uuid;
 end if;return coalesce(r,'[]'::jsonb);
end $$;
create or replace function public.reducao_harmonia_v121(tipo_ator text,ator uuid)
returns integer language plpgsql stable security definer set search_path=public as $$
declare c jsonb;bonus integer;begin
 c:=public.contexto_turno_v117(tipo_ator,ator);if c->>'rpg' is distinct from 'abismo' then return 0;end if;
 select coalesce(max(case when p.etapa_raca>=2 then 2 else 1 end),0) into bonus
 from public.personagens p join public.elfo_estado_v121 s on s.personagem_id=p.id
 cross join lateral(select public.contexto_turno_v117('personagem',p.id) ec)x
 where public.elfo_presente_v121(p.id) and not(tipo_ator='personagem' and p.id=ator)
 and ec->>'tipo'=c->>'tipo' and ec->>'id'=c->>'id' and ec->>'equipe'=c->>'equipe';return bonus;
end $$;
create or replace function public.sobrecusto_elfo_v121(tipo_ator text,ator uuid,magica boolean)
returns integer language plpgsql stable security definer set search_path=public as $$
declare c jsonb;n integer;begin
 c:=public.contexto_turno_v117(tipo_ator,ator);
 select coalesce(max((e.dados->>'adicional')::integer),0) into n from public.elfo_efeitos_v121 e
 where e.tipo='interferencia' and e.contexto_tipo=c->>'tipo' and e.contexto_id=(c->>'id')::uuid
 and e.alvo_tipo=tipo_ator and e.alvo_id=ator and public.efeito_elfo_valido_v121(e)
 and (e.chave='interferencia-harmonica' or magica);return n;
end $$;
create or replace function public.custo_energia_elfo_v121(tipo_ator text,ator uuid,base integer,magica boolean default true)
returns integer language sql stable security definer set search_path=public as $$
 select greatest(0,coalesce(base,0)-public.reducao_harmonia_v121(tipo_ator,ator)+public.sobrecusto_elfo_v121(tipo_ator,ator,magica))
$$;
create or replace function public.custo_sanidade_elfo_v121(pid uuid,base integer)
returns integer language sql stable security definer set search_path=public as $$select greatest(0,base-public.reducao_harmonia_v121('personagem',pid))$$;
create or replace function public.perdas_ghoul_v103(p public.personagens)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare r jsonb;k integer;b integer;begin
 r:=public.perdas_ghoul_base_v121(p);
 if p.rpg::text='abismo' and p.raca='Ghoul' and p.etapa_raca<3 and coalesce((p.estado_racial->>'kagune_ativa')::boolean,false) and not public.vontade_humana_ativa_v92(p.id) then
  k:=least(greatest(0,p.sanidade_atual),public.custo_sanidade_elfo_v121(p.id,5));
  b:=case when p.presenciando_sangue_v103 then least(greatest(0,p.sanidade_atual-k),5) else 0 end;
  r:=r||jsonb_build_object('sanidade_atual',greatest(0,p.sanidade_atual-k-b),'perda_kagune',k,'perda_sangue',b,'sanidade_perdida',k+b);
 end if;return r;
end $$;

create or replace function public.teste_elfo_v121(tipo_ator text,ator uuid,atributo text,pericia text default null,mental boolean default false)
returns jsonb language plpgsql security definer set search_path=public as $$
declare a jsonb;p public.personagens;attr jsonb;o jsonb:='{}';b jsonb:='{}';bonus integer:=0;dados integer[]:='{}';extras integer[]:='{}';v integer;best integer:=0;som integer:=0;n integer;rid uuid;
begin
 if atributo not in('agilidade','forca','apt_magica','presenca','resistencia') then raise exception 'Atributo inválido.';end if;
 a:=public.ator_kitsune_v113(tipo_ator,ator);attr:=public.atributos_totais_v117(tipo_ator,ator);
 if tipo_ator='personagem' then select * into p from public.personagens where id=ator;o:=public.origem_vampiro_v106(p);
  if p.raca='Elfo' then b:=public.bonus_elfo_v121(p);else b:=public.bonus_ghoul_v96(p);end if;
 end if;
 if pericia is not null then bonus:=coalesce((a->'bonus_pericias'->>pericia)::integer,(o->'pericias'->>pericia)::integer,0)+coalesce((b->>pericia)::integer,0);end if;
 n:=least(5,greatest(1,coalesce((attr->>atributo)::integer,0)));
 for i in 1..n loop v:=floor(random()*20)::integer+1;dados:=array_append(dados,v);best:=greatest(best,v);end loop;
 if mental and p.rpg::text='abismo' and p.raca='Elfo' then
  for i in 1..2 loop v:=floor(random()*8)::integer+1;extras:=array_append(extras,v);som:=som+v;end loop;
 end if;
 insert into public.rolagens_campanha(personagem_id,npc_id,usuario_id,rpg,campanha,jogador_nome,personagem_nome,faces,resultados,total,origem,critico,modificador)
 values(case when tipo_ator='personagem' then ator end,case when tipo_ator='npc' then ator end,auth.uid(),'abismo',a->>'campanha','Elfo',a->>'nome',20,dados,best+bonus+som,
  'Elfo · '||coalesce(pericia,atributo)||case when mental then ' · resistência mental +2d8' else '' end,20=any(dados),bonus+som) returning id into rid;
 -- O validador legado normaliza o total do histórico; conserva o teste oficial.
 update public.rolagens_campanha set total=best+bonus+som,modificador=bonus+som where id=rid;
 return jsonb_build_object('dados',dados,'maior',best,'bonus',bonus,'dados_mentais',extras,'bonus_mental',som,'total',best+bonus+som,'nome',a->>'nome','pericia',coalesce(pericia,atributo));
end $$;
create or replace function public.registrar_elfo_v121(c jsonb,tipo_ator text,ator uuid,ev jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare id_ev uuid:=coalesce((ev->>'evento_id')::uuid,gen_random_uuid());part uuid;begin
 ev:=ev||jsonb_build_object('evento_id',id_ev,'elfo_v121',true);
 if c->>'tipo'='grupo' then
  select id into part from public.confronto_participantes_v71 where confronto_id=(c->>'id')::uuid and tipo=tipo_ator and referencia_id=ator;
  insert into public.historico_confronto_grupo_v71(id,confronto_id,participante_id,tipo,titulo,detalhes)
  values(id_ev,(c->>'id')::uuid,part,coalesce(ev->>'tipo','elfo'),coalesce(ev->>'mensagem','Ação do Elfo'),ev) on conflict(id) do nothing;
  update public.confrontos_grupo_v71 set ultimo_evento=ev,versao=versao+1 where id=(c->>'id')::uuid;
 elsif c->>'tipo'='duelo' then
  update public.confrontos set ultimo_evento=ev,versao=versao+1 where id=(c->>'id')::uuid;
 end if;return ev;
end $$;

-- Blocos de combate, poderes finais e integração inseridos abaixo.
-- Complemento interno; incluído na transação do instalador.
create or replace function public.dominio_elfo_v121(tipo_ator text,ator uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare c jsonb;e public.elfo_efeitos_v121;a jsonb;proprio boolean;aliado boolean;r jsonb:='{}';begin
 c:=public.contexto_turno_v117(tipo_ator,ator);
 for e in select * from public.elfo_efeitos_v121 where tipo='dominio' and contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid order by id loop
  if not public.efeito_elfo_valido_v121(e) then continue;end if;
  proprio:=tipo_ator='personagem' and ator=e.fonte;
  select x into a from jsonb_array_elements(public.alvos_elfo_v121('personagem',e.fonte)) x where x->>'tipo'=tipo_ator and x->>'id'=ator::text;
  aliado:=coalesce((a->>'aliado')::boolean,false);
  if e.chave='harmonia-sacrificial' then
   r:=r||jsonb_build_object('silencio',proprio,'magias',case when proprio then 0 else 2 end,'habilidades',2,'multiplicador',2,'chave',e.chave);
  elsif e.chave='dissonancia-soberana' then
   r:=r||jsonb_build_object('silencio',not proprio,'magias',case when proprio then 2 else 0 end,'habilidades',case when proprio then 2 else 0 end,'multiplicador',case when proprio then 2 else 1 end,'chave',e.chave);
  else
   r:=r||jsonb_build_object('silencio',not aliado,'magias',case when proprio then 3 else 0 end,'habilidades',case when proprio then 3 else 0 end,'multiplicador',case when proprio then 2.5 else 1 end,'chave',e.chave);
  end if;
 end loop;return r;
end $$;

create or replace function public.corrente_elfo_v121(tipo_ator text,ator uuid)
returns jsonb language sql stable security definer set search_path=public as $$
 select to_jsonb(e) from public.elfo_efeitos_v121 e where e.tipo='correntes' and e.alvo_tipo=tipo_ator and e.alvo_id=ator and public.efeito_elfo_valido_v121(e) order by e.id limit 1
$$;
create or replace function public.exigir_restricoes_elfo_v121(tipo_ator text,ator uuid)
returns void language plpgsql security definer set search_path=public as $$
declare c jsonb;begin
 c:=public.contexto_turno_v117(tipo_ator,ator);
 if public.corrente_elfo_v121(tipo_ator,ator) is not null then raise exception 'Preso pelas Correntes: gaste sua ação em Tentar romper ou passe o turno. Ação, reação e movimento estão bloqueados.';end if;
 if exists(select 1 from public.elfo_ataques_v121 where contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid) then raise exception 'Aguarde a Esquiva das flechas do Elfo.';end if;
end $$;
create or replace function public.exigir_acao_v117(tipo_ator text,ator uuid)
returns void language plpgsql security definer set search_path=public as $$begin
 perform public.exigir_acao_base_v121(tipo_ator,ator);perform public.exigir_restricoes_elfo_v121(tipo_ator,ator);
end $$;
create or replace function public.ajustar_dano_fada_v118(tipo_alvo text,alvo uuid,dano integer,magico boolean,atacante uuid default null)
returns integer language plpgsql security definer set search_path=public as $$
declare d jsonb;begin
 if magico and atacante is not null then d:=public.dominio_elfo_v121(case when exists(select 1 from public.personagens where id=atacante) then 'personagem' else 'npc' end,atacante);dano:=floor(dano*coalesce((d->>'multiplicador')::numeric,1));end if;
 return public.ajustar_dano_base_v121(tipo_alvo,alvo,dano,magico,atacante);
end $$;

-- Recursos explicitamente transferidos não passam pelos redutores de custo de magia.
create or replace function public.mover_mana_elfo_v121(origem_tipo text,origem uuid,destino_tipo text,destino uuid,quantidade integer,consequencias boolean default false)
returns jsonb language plpgsql security definer set search_path=public as $$
declare a jsonb;b jsonb;pm integer;sn integer:=0;hp integer:=0;falta integer;recebe integer;begin
 a:=public.ator_kitsune_v113(origem_tipo,origem);b:=public.ator_kitsune_v113(destino_tipo,destino);
 if origem=destino or quantidade<0 or quantidade>100000 or a is null or b is null or (a->>'vida_atual')::integer<=0 or (b->>'vida_atual')::integer<=0 then return jsonb_build_object('mana',0,'sanidade',0,'vida',0,'recebido',0);end if;
 pm:=least(quantidade,greatest(0,coalesce((a->>'energia_atual')::integer,0)));falta:=quantidade-pm;
 if consequencias then sn:=least(falta,greatest(0,coalesce((a->>'sanidade_atual')::integer,0)));hp:=least(falta-sn,greatest(0,(a->>'vida_atual')::integer));end if;
 recebe:=least(pm+sn+hp,greatest(0,coalesce((b->>'energia_max')::integer,0)-coalesce((b->>'energia_atual')::integer,0)));
 if origem_tipo='personagem' then update public.personagens set energia_atual=greatest(0,energia_atual-pm),sanidade_atual=greatest(0,sanidade_atual-sn),vida_atual=greatest(0,vida_atual-hp) where id=mover_mana_elfo_v121.origem;
 else update public.npcs_monstros set energia_atual=greatest(0,energia_atual-pm),sanidade_atual=greatest(0,sanidade_atual-sn),vida_atual=greatest(0,vida_atual-hp) where id=mover_mana_elfo_v121.origem;end if;
 if destino_tipo='personagem' then update public.personagens set energia_atual=least(energia_max,energia_atual+recebe) where id=destino;
 else update public.npcs_monstros set energia_atual=least(energia_max,energia_atual+recebe) where id=destino;end if;
 return jsonb_build_object('mana',pm,'sanidade',sn,'vida',hp,'recebido',recebe,'excedente',pm+sn+hp-recebe);
end $$;

create or replace function public.pulsar_elfo_v121(tipo_ator text,ator uuid)
returns void language plpgsql security definer set search_path=public as $$
declare c jsonb;e public.elfo_efeitos_v121;s public.elfo_estado_v121;a jsonb;quant integer;mov jsonb;log jsonb:='[]';begin
 c:=public.contexto_turno_v117(tipo_ator,ator);
 if c is null or c->>'rpg'<>'abismo' or not coalesce((c->>'vez')::boolean,false) or coalesce((c->>'pausado')::boolean,false) then return;end if;
 for e in select * from public.elfo_efeitos_v121 where contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid and tipo in('elo','dominio') order by id for update loop
  if not public.efeito_elfo_valido_v121(e) then continue;end if;
  select * into s from public.elfo_estado_v121 where personagem_id=e.fonte;
  if e.tipo='elo' and not (tipo_ator='personagem' and ator=e.fonte) then continue;end if;
  if e.tipo='dominio' and s.cobranca_turno='elfo' and not (tipo_ator='personagem' and ator=e.fonte) then continue;end if;
  if e.tipo='dominio' and s.cobranca_turno='afetado' and tipo_ator='personagem' and ator=e.fonte then continue;end if;
  if coalesce(e.dados->'marcas'->>(tipo_ator||':'||ator::text),'')=c->>'marca' then continue;end if;
  -- Grava antes de modificar recursos: gatilhos de derrota não duplicam o pulso.
  update public.elfo_efeitos_v121 set dados=jsonb_set(dados,'{marcas}',coalesce(dados->'marcas','{}')||jsonb_build_object(tipo_ator||':'||ator::text,c->>'marca')) where id=e.id;
  log:='[]';
  if e.tipo='elo' then
   quant:=1+floor(random()*(e.dados->>'faces')::integer)::integer;
   mov:=public.mover_mana_elfo_v121(e.alvo_tipo,e.alvo_id,e.destino_tipo,e.destino_id,quant,false);log:=jsonb_build_array(mov||jsonb_build_object('quantidade',quant,'alvo',e.alvo_id));
  else
   for a in select x from jsonb_array_elements(public.alvos_elfo_v121('personagem',e.fonte))x where (x->>'vivo')::boolean and x->>'id'<>e.fonte::text order by x->>'id' loop
    if s.cobranca_turno='afetado' and not(a->>'tipo'=tipo_ator and a->>'id'=ator::text) then continue;end if;
    if not public.elfo_presente_v121(e.fonte) then exit;end if;
    if e.chave='sinfonia-mundo' and (a->>'aliado')::boolean then continue;end if;
    if e.chave='harmonia-sacrificial' then mov:=public.mover_mana_elfo_v121('personagem',e.fonte,a->>'tipo',(a->>'id')::uuid,10,true);
    else mov:=public.mover_mana_elfo_v121(a->>'tipo',(a->>'id')::uuid,coalesce(e.destino_tipo,'personagem'),coalesce(e.destino_id,e.fonte),case when e.chave='sinfonia-mundo' then 15 else 10 end,e.chave<>'sinfonia-mundo');end if;
    log:=log||jsonb_build_array(mov||jsonb_build_object('alvo',a->>'id','nome',a->>'nome'));
   end loop;
  end if;
  perform public.registrar_elfo_v121(c,'personagem',e.fonte,jsonb_build_object('tipo','elfo-pulso','mensagem','Transferência de mana · '||e.chave,'chave',e.chave,'transferencias',log));
 end loop;
end $$;

-- Uma ação extra não cria um turno, uma rodada ou uma segunda regeneração.
create or replace function public.concluir_acao_elfo_v121(c jsonb,tipo_ator text,ator uuid,categoria text,ev jsonb)
returns boolean language plpgsql security definer set search_path=public as $$
declare d jsonb;u public.elfo_livres_v121;limite integer;usados integer;atual jsonb;begin
 atual:=public.contexto_turno_v117(tipo_ator,ator);if atual->>'id' is distinct from c->>'id' then return false;end if;
 d:=public.dominio_elfo_v121(tipo_ator,ator);
 insert into public.elfo_livres_v121(contexto_tipo,contexto_id,ator_tipo,ator_id,marca) values(c->>'tipo',(c->>'id')::uuid,tipo_ator,ator,c->>'marca') on conflict do nothing;
 select * into u from public.elfo_livres_v121 where contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid and ator_tipo=tipo_ator and ator_id=ator and marca=c->>'marca' for update;
 limite:=coalesce((d->>case when categoria in('magia','feitico') then 'magias' else 'habilidades' end)::integer,0);
 usados:=case when categoria in('magia','feitico') then u.magias else u.habilidades end;
 if usados<limite then
  update public.elfo_livres_v121 set magias=magias+case when categoria in('magia','feitico') then 1 else 0 end,habilidades=habilidades+case when categoria in('magia','feitico') then 0 else 1 end
   where contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid and ator_tipo=tipo_ator and ator_id=ator and marca=c->>'marca';
  perform public.registrar_elfo_v121(c,tipo_ator,ator,ev||jsonb_build_object('acao_adicional',true));return true;
 end if;
 perform public.avancar_turno_v117(c,ev);return false;
end $$;

create or replace function public.obter_turno_v117(tipo_ator text,ator_id uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare t jsonb;c jsonb;e jsonb;a public.elfo_ataques_v121;d jsonb;u public.elfo_livres_v121;begin
 t:=public.obter_turno_base_v121(tipo_ator,ator_id);c:=t->'confronto';if c is null or c->>'rpg'<>'abismo' then return t;end if;
 e:=public.corrente_elfo_v121(tipo_ator,ator_id);d:=public.dominio_elfo_v121(tipo_ator,ator_id);
 if e is not null then t:=t||jsonb_build_object('pode_agir',false,'paralisia_acao',true,'paralisia_reacao',true,'pode_aceitar',coalesce((c->>'defendendo')::boolean,false),'motivo_acao','Correntes: ação, reação e movimento bloqueados. Tentar romper gasta a ação.');end if;
 select * into a from public.elfo_ataques_v121 where contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid;
 if a.fonte is not null then
  t:=t||jsonb_build_object('pode_agir',false,'pode_pular',false,'motivo','Aguarde a resolução das flechas do Elfo.','elfo_flecha',jsonb_build_object('alvo',a.alvo_tipo=tipo_ator and a.alvo_id=ator_id,'chave',a.chave,'numero',a.flecha+1,'total',jsonb_array_length(a.rolagens),'ataque',a.rolagens->a.flecha,'marca',a.marca));
 end if;
 select * into u from public.elfo_livres_v121 l where l.contexto_tipo=c->>'tipo' and l.contexto_id=(c->>'id')::uuid and l.ator_tipo=tipo_ator and l.ator_id=obter_turno_v117.ator_id and l.marca=c->>'marca';
 return t||jsonb_build_object('elfo_correntes',e,'elfo_dominio',d,'elfo_magias_usadas',coalesce(u.magias,0),'elfo_habilidades_usadas',coalesce(u.habilidades,0),'elfo_reducao',public.reducao_harmonia_v121(tipo_ator,ator_id),'elfo_sobrecusto',public.sobrecusto_elfo_v121(tipo_ator,ator_id,true));
end $$;

create or replace function public.obter_elfo_v121(personagem_alvo uuid)
returns jsonb language plpgsql stable security definer set search_path=public as $$
declare p public.personagens;s public.elfo_estado_v121;c jsonb;it jsonb;motivos jsonb:='{}';d jsonb;motivo text;r integer;cd integer;ses integer;begin
 p:=public.autorizar_elfo_v121(personagem_alvo);select * into s from public.elfo_estado_v121 where personagem_id=p.id;
 c:=public.contexto_turno_v117('personagem',p.id);r:=coalesce(public.rodada_elfo_v121(c),1);ses:=coalesce(p.sessao_racial,0)+1;
 select jsonb_build_object('id',i.id,'nome',i.nome) into it from public.itens_personagem i where i.id=s.instrumento_id and i.personagem_id=p.id;
 for d in select definicao from public.elfo_catalogo_v121 where p.etapa_raca>=(definicao->>'min')::int and (not definicao?'max' or p.etapa_raca<=(definicao->>'max')::int) loop
  motivo:='';cd:=case when s.contexto=(c->>'id')::uuid then coalesce((s.recargas->>(d->>'chave'))::int,0) else 0 end;
  if p.vida_atual<=0 then motivo:='Elfo fora de combate.';
  elsif d->>'uso'='passiva' then motivo:='Passiva permanente; não exige ativação.';
  elsif coalesce((d->>'instrumento')::boolean,false) and it is null then motivo:='O Mestre precisa vincular um item deste inventário como Instrumento de Harmonia.';
  elsif c is not null and (c->>'modo'<>'facilitado' or (c->>'pausado')::boolean or not coalesce((c->>'vez')::boolean,false)) then motivo:='Aguarde sua ação em um confronto facilitado.';
  elsif c is not null and public.corrente_elfo_v121('personagem',p.id) is not null then motivo:='Preso pelas Correntes: tente romper ou passe a ação.';
  elsif c is not null and exists(select 1 from public.elfo_ataques_v121 where contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid) then motivo:='Aguarde a Esquiva das flechas.';
  elsif c is null and not coalesce((d->>'narrativa')::boolean,false) and not coalesce((d->>'mental')::boolean,false) then motivo:='Inicie um confronto facilitado para usar esta habilidade.';
  elsif c is not null and coalesce((public.dominio_elfo_v121('personagem',p.id)->>'silencio')::boolean,false) and coalesce((d->>'magica')::boolean,false) then motivo:='Magia impedida pelo Cântico ativo.';
  elsif c is not null and cd>r then motivo:='Em recarga até a rodada '||cd||'.';
  elsif coalesce((d->>'dominio')::boolean,false) and coalesce((s.ultimas_sessoes->>case when s.recarga_compartilhada then 'cantico' else d->>'chave' end)::int,-100)+3>ses then motivo:='Em recarga até a sessão '||((s.ultimas_sessoes->>case when s.recarga_compartilhada then 'cantico' else d->>'chave' end)::int+3)||'.';
  elsif p.energia_atual<public.custo_energia_elfo_v121('personagem',p.id,(d->>'pm')::int,coalesce((d->>'magica')::boolean,false)) and not coalesce((d->>'dominio')::boolean,false) then motivo:='Energia insuficiente.';end if;
  motivos:=motivos||jsonb_build_object(d->>'chave',motivo);
 end loop;
 return jsonb_build_object('versao',121,'personagem',to_jsonb(p),'estado',to_jsonb(s),'instrumento',it,'confronto',c,'rodada',r,'sessao',ses,'mestre',public.usuario_e_mestre(p.rpg),'alvos',public.alvos_elfo_v121('personagem',p.id),'motivos',motivos,
 'turno',public.obter_turno_v117('personagem',p.id),'efeitos',coalesce((select jsonb_agg(to_jsonb(e)) from public.elfo_efeitos_v121 e where e.fonte=p.id and public.efeito_elfo_valido_v121(e)),'[]'));
end $$;

create or replace function public.configurar_elfo_v121(personagem_alvo uuid,comando text,valor jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;item uuid;begin
 p:=public.autorizar_elfo_v121(personagem_alvo);if public.usuario_e_mestre(p.rpg) is not true then raise exception 'Somente o Mestre pode configurar o Elfo.';end if;
 select id into item from public.personagens where id=p.id for update;
 insert into public.elfo_estado_v121(personagem_id) values(p.id) on conflict do nothing;
 if comando='instrumento' then
  item:=nullif(valor->>'item','')::uuid;
  if item is not null and not exists(select 1 from public.itens_personagem where id=item and personagem_id=p.id) then raise exception 'O instrumento precisa estar no inventário deste Elfo.';end if;
  update public.elfo_estado_v121 set instrumento_id=item,voz=false,calma=false where personagem_id=p.id;
  if item is null then delete from public.elfo_efeitos_v121 where fonte=p.id and chave in('sinfonia-mundo','interferencia-harmonica','voz-harmonia','calmaria','melodia-concordia');end if;
 elsif comando='controle' then update public.elfo_estado_v121 set controle=(valor->>'ativo')::boolean where personagem_id=p.id;
 elsif comando='mental' then
  if length(coalesce(valor->>'descricao',''))>1000 then raise exception 'Descrição muito longa.';end if;
  update public.elfo_estado_v121 set mental_descricao=nullif(valor->>'descricao',''),mental_cd=nullif(valor->>'cd','')::int where personagem_id=p.id;
 elsif comando='cantico' then
  if exists(select 1 from public.elfo_efeitos_v121 e where fonte=p.id and tipo='dominio' and public.efeito_elfo_valido_v121(e)) then raise exception 'Encerre o Cântico antes de alterar esta regra.';end if;
  update public.elfo_estado_v121 set cobranca_turno=valor->>'turno',recarga_compartilhada=(valor->>'compartilhada')::boolean where personagem_id=p.id;
 elsif comando='repouso' then
  if not exists(select 1 from public.elfo_estado_v121 where personagem_id=p.id and transe) then raise exception 'Inicie o Transe antes de confirmar o repouso.';end if;
  if exists(select 1 from jsonb_each_text(valor) x where x.key in('vida','energia','sanidade') and (x.value::integer<0 or x.value::integer>100000)) then raise exception 'Quantidade de recuperação inválida.';end if;
  update public.personagens set vida_atual=least(vida_max,vida_atual+coalesce((valor->>'vida')::int,0)),energia_atual=least(energia_max,energia_atual+coalesce((valor->>'energia')::int,0)),sanidade_atual=least(sanidade_max,sanidade_atual+coalesce((valor->>'sanidade')::int,0)) where id=p.id;
 else raise exception 'Comando desconhecido.';end if;
 return public.obter_elfo_v121(p.id);
end $$;

create or replace function public.dano_flecha_elfo_v121(c jsonb,fonte uuid,alvo_tipo text,alvo uuid,faces integer,apt integer,ev jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare dado integer;dano integer;real integer;a jsonb;forma text;begin
 dado:=1+floor(random()*faces)::integer;dano:=dado+apt;
 -- Dano mágico, sem redução por Defesa física; mantém proteções mágicas existentes.
 real:=public.ajustar_dano_fada_v118(alvo_tipo,alvo,dano,true,fonte);
 if alvo_tipo='personagem' then
  select s.forma into forma from public.kitsune_estado_v110 s join public.personagens p on p.id=s.personagem_id where p.id=alvo and p.raca='Kitsune';
  if forma='jardim' then real:=0;elsif forma='raposa' then real:=real*2;end if;
  update public.personagens set vida_atual=greatest(0,vida_atual-real) where id=alvo;
 else update public.npcs_monstros set vida_atual=greatest(0,vida_atual-real) where id=alvo;end if;
 ev:=ev||jsonb_build_object('dado_dano',dado,'dano_base',dano,'dano_aplicado',real,'alvo_id',alvo,'alvo_tipo',alvo_tipo,'vencedor','atacante');
 return public.registrar_elfo_v121(c,'personagem',fonte,ev);
end $$;

create or replace function public.usar_elfo_v121(personagem_alvo uuid,chave text,opcoes jsonb,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;s public.elfo_estado_v121;d jsonb;c jsonb;a jsonb;dest jsonb;ev jsonb;teste jsonb;res jsonb;prev public.elfo_operacoes_v121;params jsonb;motivo text;
 r integer;custo integer;ses integer;qt integer;rols jsonb:='[]';t_tipo text;t_id uuid;fim integer;resistencia integer;livre boolean:=false;
begin
 p:=public.autorizar_elfo_v121(personagem_alvo);c:=public.contexto_turno_v117('personagem',p.id);if c is not null then perform public.travar_contexto_kitsune_v113(c);end if;
 select * into p from public.personagens where id=p.id for update;select * into s from public.elfo_estado_v121 where personagem_id=p.id for update;
 if tentativa is null then raise exception 'Identificador da tentativa obrigatório.';end if;
 params:=jsonb_build_object('chave',chave,'opcoes',opcoes,'marca',marca);
 select * into prev from public.elfo_operacoes_v121 where ator_tipo='personagem' and ator_id=p.id and elfo_operacoes_v121.tentativa=usar_elfo_v121.tentativa;
 if found then if prev.parametros<>params then raise exception 'Tentativa já utilizada com outros parâmetros.';end if;return prev.resultado;end if;
 select definicao into d from public.elfo_catalogo_v121 where elfo_catalogo_v121.chave=usar_elfo_v121.chave;
 if d is null or p.etapa_raca<(d->>'min')::int or (d?'max' and p.etapa_raca>(d->>'max')::int) or d->>'uso'='passiva' then raise exception 'Habilidade não disponível nesta etapa.';end if;
 motivo:=public.obter_elfo_v121(p.id)->'motivos'->>chave;if coalesce(motivo,'')<>'' then raise exception '%',motivo;end if;
 if c is not null then
  if marca is distinct from c->>'marca' then raise exception 'O turno mudou. Escolha a ação novamente.';end if;
  perform public.exigir_acao_v117('personagem',p.id);
 end if;
 r:=coalesce(public.rodada_elfo_v121(c),1);ses:=coalesce(p.sessao_racial,0)+1;
 custo:=case when coalesce((d->>'dominio')::boolean,false) then 0 else public.custo_energia_elfo_v121('personagem',p.id,(d->>'pm')::int,coalesce((d->>'magica')::boolean,false)) end;
 t_tipo:=opcoes->>'alvo_tipo';t_id:=nullif(opcoes->>'alvo_id','')::uuid;
 if coalesce((d->>'ataque')::boolean,false) or coalesce((d->>'correntes')::boolean,false) or coalesce((d->>'elo')::boolean,false) then
  select x into a from jsonb_array_elements(public.alvos_elfo_v121('personagem',p.id))x where x->>'tipo'=t_tipo and x->>'id'=t_id::text and (x->>'vivo')::boolean and x->>'id'<>p.id::text;
  if a is null or (not coalesce((d->>'elo')::boolean,false) and (a->>'aliado')::boolean) then raise exception 'Selecione um alvo válido deste confronto.';end if;
 end if;
 ev:=jsonb_build_object('tipo','elfo-habilidade','chave',chave,'mensagem',d->>'nome','ator_id',p.id,'ator_tipo','personagem','custo_energia',custo);
 if coalesce((d->>'elo')::boolean,false) or chave='sinfonia-mundo' then
  select x into dest from jsonb_array_elements(public.alvos_elfo_v121('personagem',p.id))x where x->>'tipo'=coalesce(opcoes->>'destino_tipo','personagem') and x->>'id'=coalesce(opcoes->>'destino_id',p.id::text) and (x->>'vivo')::boolean and (x->>'aliado')::boolean;
  if dest is null or (chave='transferencia-mana' and dest->>'id'<>p.id::text) then raise exception 'Destinatário precisa ser o Elfo ou um aliado vivo.';end if;
 end if;
 if custo>p.energia_atual then raise exception 'Energia insuficiente.';end if;
 if coalesce((d->>'ataque')::boolean,false) then
  for qt in 1..(d->>'flechas')::int loop
   if qt<=coalesce((d->>'garantidas')::int,0) then rols:=rols||jsonb_build_array(jsonb_build_object('garantido',true,'dados','[]'::jsonb));
   else rols:=rols||jsonb_build_array(public.teste_elfo_v121('personagem',p.id,'apt_magica','Pontaria',false));end if;
  end loop;
  insert into public.elfo_ataques_v121(contexto_tipo,contexto_id,fonte,alvo_tipo,alvo_id,chave,marca,tentativa,flecha,rolagens,faces,aptidao)
  values(c->>'tipo',(c->>'id')::uuid,p.id,t_tipo,t_id,chave,marca,tentativa,coalesce((d->>'garantidas')::int,0),rols,(d->>'faces')::int,(public.atributos_totais_v117('personagem',p.id)->>'apt_magica')::int);
  if coalesce((d->>'garantidas')::int,0)>0 then
   ev:=public.dano_flecha_elfo_v121(c,p.id,t_tipo,t_id,(d->>'faces')::int,(public.atributos_totais_v117('personagem',p.id)->>'apt_magica')::int,ev||jsonb_build_object('garantido',true,'flecha',1));
   if not exists(select 1 from jsonb_array_elements(public.alvos_elfo_v121('personagem',p.id))x where x->>'id'=t_id::text and (x->>'vivo')::boolean) then delete from public.elfo_ataques_v121 where fonte=p.id and contexto_id=(c->>'id')::uuid;end if;
  end if;
  ev:=ev||jsonb_build_object('mensagem',(d->>'nome')||' · aguardando Esquiva','ataques',rols,'pendente',true);
 elsif coalesce((d->>'correntes')::boolean,false) then
  teste:=public.teste_elfo_v121('personagem',p.id,'apt_magica','Vontade',false);resistencia:=(teste->>'total')::int;
  fim:=case when (a->>'poder')::int<public.poder_combate_v117('personagem',p.id) then r+(d->>'prender')::int else null end;
  delete from public.elfo_efeitos_v121 where tipo='correntes' and alvo_tipo=t_tipo and alvo_id=t_id;
  insert into public.elfo_efeitos_v121(fonte,chave,tipo,contexto_tipo,contexto_id,alvo_tipo,alvo_id,rodada_inicio,rodada_fim,dados)
  values(p.id,chave,'correntes',c->>'tipo',(c->>'id')::uuid,t_tipo,t_id,r,fim,jsonb_build_object('resistencia',resistencia,'acumulado',0,'teste',teste));
  ev:=ev||jsonb_build_object('teste',teste,'resistencia',resistencia,'rodada_fim',fim,'alvo',a->>'nome','mensagem','Correntes aplicadas. Resistência '||resistencia||'; tentar romper consome a ação.');
 elsif coalesce((d->>'elo')::boolean,false) then
  if not public.instrumento_elfo_v121(p.id) then
   if not coalesce((opcoes->>'contato')::boolean,false) then raise exception 'Sem instrumento, confirme o contato inicial com o alvo.';end if;
   teste:=public.teste_elfo_v121('personagem',p.id,'presenca','Vontade',false);ev:=ev||jsonb_build_object('teste',teste);
  end if;
  if teste is null or (teste->>'total')::int>15 then
   delete from public.elfo_efeitos_v121 where fonte=p.id and tipo='elo';
   insert into public.elfo_efeitos_v121(fonte,chave,tipo,contexto_tipo,contexto_id,alvo_tipo,alvo_id,destino_tipo,destino_id,rodada_inicio,rodada_fim,dados)
   values(p.id,chave,'elo',c->>'tipo',(c->>'id')::uuid,t_tipo,t_id,dest->>'tipo',(dest->>'id')::uuid,r,r+5,jsonb_build_object('faces',(d->>'faces')::int));
   ev:=ev||jsonb_build_object('mensagem','Elo iniciado por cinco rodadas. O Elfo mantém seus turnos normais.');
  else ev:=ev||jsonb_build_object('mensagem','Drenagem falhou: era necessário superar 15 em Vontade.');end if;
 elsif coalesce((d->>'interferencia')::int,0)>0 then
  if not jsonb_typeof(opcoes->'alvos')='array' then raise exception 'Selecione os ouvintes/alvos.';end if;
  delete from public.elfo_efeitos_v121 where fonte=p.id and tipo='interferencia';
  for a in select x from jsonb_array_elements(public.alvos_elfo_v121('personagem',p.id))x where (x->>'vivo')::boolean and (opcoes->'alvos') ? ((x->>'tipo')||':'||(x->>'id')) loop
   if chave='dissonancia-ancestral' and (a->>'aliado')::boolean then raise exception 'Dissonância Ancestral só afeta inimigos.';end if;
   insert into public.elfo_efeitos_v121(fonte,chave,tipo,contexto_tipo,contexto_id,alvo_tipo,alvo_id,rodada_inicio,rodada_fim,dados)
    values(p.id,chave,'interferencia',c->>'tipo',(c->>'id')::uuid,a->>'tipo',(a->>'id')::uuid,r,r+(d->>'efeito_rodadas')::int,jsonb_build_object('adicional',(d->>'interferencia')::int));
  end loop;
 elsif coalesce((d->>'dominio')::boolean,false) then
  if exists(select 1 from public.elfo_efeitos_v121 e where tipo='dominio' and contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid and public.efeito_elfo_valido_v121(e)) then raise exception 'Já existe um Cântico ativo neste confronto.';end if;
  delete from public.elfo_efeitos_v121 where fonte=p.id and tipo='dominio';
  insert into public.elfo_efeitos_v121(fonte,chave,tipo,contexto_tipo,contexto_id,destino_tipo,destino_id,rodada_inicio,rodada_fim,dados)
  values(p.id,chave,'dominio',c->>'tipo',(c->>'id')::uuid,coalesce(dest->>'tipo','personagem'),coalesce((dest->>'id')::uuid,p.id),r,r+2,'{}');
  update public.elfo_estado_v121 set ultimas_sessoes=ultimas_sessoes||jsonb_build_object(case when s.recarga_compartilhada then 'cantico' else chave end,ses) where personagem_id=p.id;
 elsif coalesce((d->>'mental')::boolean,false) then
  teste:=public.teste_elfo_v121('personagem',p.id,'presenca','Vontade',true);ev:=ev||jsonb_build_object('teste',teste,'dificuldade',s.mental_cd,'sucesso',case when s.mental_cd is null then null else (teste->>'total')::int>=s.mental_cd end);
  if s.mental_cd is not null and (teste->>'total')::int>=s.mental_cd then update public.elfo_estado_v121 set mental_descricao=null,mental_cd=null where personagem_id=p.id;end if;
 elsif chave='voz-harmonia' then update public.elfo_estado_v121 set voz=not voz where personagem_id=p.id;
 elsif chave='transe-harmonico' then update public.elfo_estado_v121 set transe=not transe where personagem_id=p.id;
 elsif chave in('calmaria','melodia-concordia') then update public.elfo_estado_v121 set calma=not calma where personagem_id=p.id;
 else ev:=ev||jsonb_build_object('narrativo',true,'mensagem',(d->>'nome')||' · solicitação registrada para o Mestre.');end if;
 update public.personagens set energia_atual=greatest(0,energia_atual-custo) where id=p.id;
 update public.elfo_estado_v121 set contexto=(c->>'id')::uuid,recargas=(case when contexto is distinct from (c->>'id')::uuid then '{}'::jsonb else recargas end)||case when d?'rodadas' then jsonb_build_object(chave,r+(d->>'rodadas')::int) else '{}' end where personagem_id=p.id;
 ev:=public.registrar_elfo_v121(c,'personagem',p.id,ev);
 if c is not null then
  perform public.pulsar_elfo_v121('personagem',p.id);
  if (not coalesce((d->>'ataque')::boolean,false) or not exists(select 1 from public.elfo_ataques_v121 where fonte=p.id and contexto_id=(c->>'id')::uuid)) and not coalesce((d->>'dominio')::boolean,false) then livre:=public.concluir_acao_elfo_v121(c,'personagem',p.id,'tecnica',ev);end if;
 end if;
 res:=public.obter_elfo_v121(p.id)||jsonb_build_object('mensagem',ev->>'mensagem','evento',ev,'acao_adicional',livre);
 insert into public.elfo_operacoes_v121 values('personagem',p.id,tentativa,params,res);return res;
end $$;

create or replace function public.responder_elfo_v121(tipo_ator text,ator uuid,comando text,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c jsonb;prev public.elfo_operacoes_v121;params jsonb;a public.elfo_ataques_v121;e public.elfo_efeitos_v121;t jsonb;atk jsonb;ev jsonb;res jsonb;ac integer;livre boolean;begin
 perform public.autorizar_ator_turno_v117(tipo_ator,ator);c:=public.contexto_turno_v117(tipo_ator,ator);if c is not null then perform public.travar_contexto_kitsune_v113(c);end if;
 if tentativa is null then raise exception 'Tentativa obrigatória.';end if;params:=jsonb_build_object('comando',comando,'marca',marca);
 select * into prev from public.elfo_operacoes_v121 where ator_tipo=tipo_ator and ator_id=ator and elfo_operacoes_v121.tentativa=responder_elfo_v121.tentativa;
 if found then if prev.parametros<>params then raise exception 'Tentativa reaproveitada.';end if;return prev.resultado;end if;
 if c is null or c->>'rpg'<>'abismo' or c->>'modo'<>'facilitado' or (c->>'pausado')::boolean or c->>'marca' is distinct from marca then raise exception 'Confronto/turno mudou ou está indisponível.';end if;
 ev:=jsonb_build_object('tipo','elfo-resposta','ator_tipo',tipo_ator,'ator_id',ator);
 if comando='romper' then
  if not coalesce((c->>'vez')::boolean,false) then raise exception 'Aguarde sua ação para tentar romper.';end if;
  if exists(select 1 from public.elfo_ataques_v121 where contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid) then raise exception 'Resolva primeiro as flechas pendentes.';end if;
  select * into e from public.elfo_efeitos_v121 where id=(public.corrente_elfo_v121(tipo_ator,ator)->>'id')::uuid for update;
  if e.id is null then raise exception 'Nenhuma Corrente ativa.';end if;
  t:=public.teste_elfo_v121(tipo_ator,ator,'forca',null,false);ac:=coalesce((e.dados->>'acumulado')::int,0)+(t->>'total')::int;
  if ac>=(e.dados->>'resistencia')::int then delete from public.elfo_efeitos_v121 where id=e.id;
  else update public.elfo_efeitos_v121 set dados=dados||jsonb_build_object('acumulado',ac) where id=e.id;end if;
  ev:=ev||jsonb_build_object('teste',t,'acumulado',ac,'resistencia',(e.dados->>'resistencia')::int,'rompeu',ac>=(e.dados->>'resistencia')::int,'mensagem',case when ac>=(e.dados->>'resistencia')::int then 'Correntes rompidas. A tentativa consumiu a ação.' else 'Correntes resistiram. A tentativa consumiu a ação.' end);
  ev:=public.registrar_elfo_v121(c,tipo_ator,ator,ev);perform public.avancar_turno_v117(c,ev);
 elsif comando in('esquiva','receber') then
  select * into a from public.elfo_ataques_v121 where contexto_tipo=c->>'tipo' and contexto_id=(c->>'id')::uuid for update;
  if a.fonte is null or a.alvo_tipo<>tipo_ator or a.alvo_id<>ator or a.marca<>marca then raise exception 'Não há flecha direcionada a esta ficha.';end if;
  if comando='esquiva' and (public.corrente_elfo_v121(tipo_ator,ator) is not null or coalesce((public.obter_turno_base_v121(tipo_ator,ator)->>'paralisia_reacao')::boolean,false)) then raise exception 'Reação impedida. Receba a flecha sem Esquiva.';end if;
  if comando='esquiva' then t:=public.teste_elfo_v121(tipo_ator,ator,'agilidade','Esquiva',false);else t:=jsonb_build_object('total',0,'dados','[]'::jsonb);end if;
  atk:=a.rolagens->a.flecha;ev:=ev||jsonb_build_object('chave',a.chave,'ataque',atk,'defesa',t,'flecha',a.flecha+1,'margem',(atk->>'total')::int-(t->>'total')::int);
  if comando='receber' or (atk->>'total')::int>(t->>'total')::int then
   ev:=public.dano_flecha_elfo_v121(c,a.fonte,tipo_ator,ator,a.faces,a.aptidao,ev||jsonb_build_object('mensagem','Flecha acertou por '||((atk->>'total')::int-(t->>'total')::int)||'.'));
  else ev:=public.registrar_elfo_v121(c,tipo_ator,ator,ev||jsonb_build_object('mensagem','Esquiva venceu por '||((t->>'total')::int-(atk->>'total')::int)||'.','vencedor','defensor','dano_aplicado',0));end if;
  if a.flecha+1>=jsonb_array_length(a.rolagens) or not exists(select 1 from jsonb_array_elements(public.alvos_elfo_v121('personagem',a.fonte))x where x->>'id'=ator::text and (x->>'vivo')::boolean) then
   delete from public.elfo_ataques_v121 where contexto_tipo=a.contexto_tipo and contexto_id=a.contexto_id;
   livre:=public.concluir_acao_elfo_v121(public.contexto_turno_v117('personagem',a.fonte),'personagem',a.fonte,'tecnica',ev);
  else update public.elfo_ataques_v121 set flecha=flecha+1 where contexto_tipo=a.contexto_tipo and contexto_id=a.contexto_id;end if;
 else raise exception 'Resposta desconhecida.';end if;
 res:=public.obter_turno_v117(tipo_ator,ator)||jsonb_build_object('evento',ev,'mensagem',ev->>'mensagem');
 insert into public.elfo_operacoes_v121 values(tipo_ator,ator,tentativa,params,res);return res;
end $$;

-- Integração explícita, sem desabilitar RLS, gatilhos de segurança ou validações.
create or replace function public.mudar_rpg_elfo_v121()
returns trigger language plpgsql security definer set search_path=public as $$begin
 if old.rpg is distinct from new.rpg and (old.raca='Elfo' or new.raca='Elfo') then perform public.sincronizar_habilidades_raciais(new.id);end if;return new;
end $$;
drop trigger if exists sincronizar_rpg_elfo_v121 on public.personagens;
create trigger sincronizar_rpg_elfo_v121 after update of rpg on public.personagens for each row execute function public.mudar_rpg_elfo_v121();
create or replace function public.validar_magia_elfo_v121(tipo_ator text,ator uuid)
returns void language plpgsql stable security definer set search_path=public as $$begin
 if coalesce((public.dominio_elfo_v121(tipo_ator,ator)->>'silencio')::boolean,false) then raise exception 'Magias impedidas pelo Cântico ativo.';end if;
end $$;
create or replace function public.definir_habilidade_ativa(habilidade_alvo uuid,nova_ativa boolean)
returns boolean language plpgsql security definer set search_path=public as $$
declare h public.habilidades_personagem;begin
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 if h.raca_origem='Elfo' and h.origem_habilidade='racial' then raise exception 'Use o controle próprio do Elfo para esta habilidade.';end if;
 if nova_ativa then perform public.exigir_acao_v117('personagem',h.personagem_id);if h.categoria_magica in('magia','feitico') then perform public.validar_magia_elfo_v121('personagem',h.personagem_id);end if;end if;
 return public.definir_habilidade_base_v121(habilidade_alvo,nova_ativa);
end $$;
create or replace function public.rolar_confronto_grupo_v71(confronto_alvo uuid,participante_alvo uuid,pericia text,alvo_participante uuid default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare a public.confronto_participantes_v71;g public.confrontos_grupo_v71;c jsonb;begin
 select * into g from public.confrontos_grupo_v71 where id=confronto_alvo and ativo for update;
 select * into a from public.confronto_participantes_v71 where id=participante_alvo and confronto_id=confronto_alvo;
 if a.id is null or not public.pode_controlar_participante_v71(a) then raise exception 'Sem autorização.';end if;
 c:=public.contexto_turno_v117(a.tipo,a.referencia_id);
 if exists(select 1 from public.elfo_ataques_v121 where contexto_tipo='grupo' and contexto_id=g.id) then raise exception 'Responda às flechas no painel do Elfo. Apenas Esquiva é permitida.';end if;
 if public.corrente_elfo_v121(a.tipo,a.referencia_id) is not null then
  if g.fase='defesa' and g.alvo_id=a.id and not g.pausado then return public.resolver_golpe_grupo_v101(g,a,'Sem defesa',0,'{}',false,null);end if;
  raise exception 'Correntes: tente romper ou passe sua ação.';
 end if;
 if g.fase='acao' and g.ataque_magico_v107 then perform public.validar_magia_elfo_v121(a.tipo,a.referencia_id);end if;
 return public.rolar_grupo_base_v121(confronto_alvo,participante_alvo,pericia,alvo_participante);
end $$;
create or replace function public.acao_confronto(confronto_alvo uuid,ator_tipo text,ator_id uuid,pericia text)
returns jsonb language plpgsql security definer set search_path=public as $$
declare c public.confrontos;begin
 perform public.autorizar_ator_turno_v117(ator_tipo,ator_id);select * into c from public.confrontos where id=confronto_alvo and ativo for update;
 if exists(select 1 from public.elfo_ataques_v121 where contexto_tipo='duelo' and contexto_id=c.id) then raise exception 'Responda às flechas no painel do Elfo.';end if;
 if c.fase_turno='ataque' then perform public.exigir_acao_v117(ator_tipo,ator_id);if c.ataque_magico_v107 then perform public.validar_magia_elfo_v121(ator_tipo,ator_id);end if;
 elsif public.corrente_elfo_v121(ator_tipo,ator_id) is not null then pericia:='Sem defesa';end if;
 return public.acao_duelo_base_v121(confronto_alvo,ator_tipo,ator_id,pericia);
end $$;

-- Gatilho anterior à contagem de rodadas, usado exclusivamente nas ações extras
-- de ataques raciais reconhecidos. Não modifica ataques comuns ou subturnos do Guardião.
create or replace function public.continuacao_elfo_v121(tabela text,contexto uuid)
returns boolean language sql stable security definer set search_path=public as $$
 select exists(select 1 from public.elfo_continuacoes_v121 where contexto_id=contexto and contexto_tipo=case when tabela='confrontos' then 'duelo' else 'grupo' end and processando_tx=pg_current_xact_id()::text)
$$;
create or replace function public.continuar_ataque_elfo_v121()
returns trigger language plpgsql security definer set search_path=public as $$
declare tipo text;ator uuid;actor_tipo text;c jsonb;d jsonb;u public.elfo_livres_v121;meta jsonb;v_marca text;lim integer;begin
 if new.rpg::text<>'abismo' or not new.ativo then return new;end if;
 if tg_table_name='confrontos_grupo_v71' then
  if old.fase<>'defesa' or new.fase<>'acao' then return new;end if;tipo:='grupo';
  select a.tipo,a.referencia_id into actor_tipo,ator from public.confronto_participantes_v71 a where a.id=old.atacante_id;
 else
  if old.fase_turno<>'defesa' or new.fase_turno<>'ataque' then return new;end if;tipo:='duelo';actor_tipo:='personagem';
  if old.turno_lado='a' then ator:=old.personagem_a_id;else actor_tipo:=case when old.oponente_tipo='npc' then 'npc' else 'personagem' end;ator:=coalesce(old.personagem_b_id,old.npc_b_id);end if;
 end if;
 meta:=old.ultimo_evento->'kitsune_v117';
 if (meta is null and old.ataque_pericia not in('Mordida','Ataque de Kagune')) or coalesce((meta->>'guardiao')::boolean,false) then return new;end if;
 d:=public.dominio_elfo_v121(actor_tipo,ator);lim:=coalesce((d->>'habilidades')::int,0);if lim=0 then return new;end if;
 c:=public.contexto_turno_v117(actor_tipo,ator);v_marca:=c->>'marca';
 insert into public.elfo_livres_v121(contexto_tipo,contexto_id,ator_tipo,ator_id,marca) values(tipo,new.id,actor_tipo,ator,v_marca) on conflict do nothing;
 select * into u from public.elfo_livres_v121 where contexto_tipo=tipo and contexto_id=new.id and ator_tipo=actor_tipo and ator_id=ator and marca=v_marca for update;
 if u.habilidades>=lim then return new;end if;
 update public.elfo_livres_v121 set habilidades=habilidades+1 where contexto_tipo=tipo and contexto_id=new.id and ator_tipo=actor_tipo and ator_id=ator and marca=v_marca;
 insert into public.elfo_continuacoes_v121(contexto_tipo,contexto_id,ator_tipo,ator_id,categoria,tentativa,marca,processando_tx)
 values(tipo,new.id,actor_tipo,ator,'tecnica',gen_random_uuid(),v_marca,pg_current_xact_id()::text)
 on conflict(contexto_tipo,contexto_id) do update set ator_tipo=excluded.ator_tipo,ator_id=excluded.ator_id,marca=excluded.marca,processando_tx=excluded.processando_tx;
 if tipo='grupo' then new.turno_participante_id:=old.atacante_id;new.rodada_racial_v101:=old.rodada_racial_v101;
 else new.turno_lado:=old.turno_lado;new.rodada_racial_v92:=old.rodada_racial_v92;new.bonus_restantes:=old.bonus_restantes;end if;
 new.turno_seq_v113:=old.turno_seq_v113;new.ultimo_evento:=new.ultimo_evento||jsonb_build_object('acao_adicional',true);
 return new;
end $$;
drop trigger if exists a00_continuar_elfo_v121 on public.confrontos;
create trigger a00_continuar_elfo_v121 before update on public.confrontos for each row execute function public.continuar_ataque_elfo_v121();
drop trigger if exists a00_continuar_elfo_v121 on public.confrontos_grupo_v71;
create trigger a00_continuar_elfo_v121 before update on public.confrontos_grupo_v71 for each row execute function public.continuar_ataque_elfo_v121();

-- Ações extras não repetem efeitos de começo de turno. Guarda privada por transação.
do $$declare nome text;src text;begin
 foreach nome in array array['subturno_guardiao_v118','contar_rodada_racial_v92','contar_rodada_grupo_v101','efeito_turno_grupo_v101','turno_ghoul_automatico_v96','turno_duelo_vampiro_v106','turno_grupo_vampiro_v106','rodada_kitsune_trigger_v110','rodada_sangue_v107','sequencia_turno_kitsune_v113','rodada_fada_trigger_v118'] loop
  if to_regprocedure('public.'||nome||'()') is null then continue;end if;
  src:=replace(pg_get_functiondef(to_regprocedure('public.'||nome||'()')),chr(13)||chr(10),chr(10));
  if position('--CONTINUACAO_ELFO_V121' in src)=0 then
   src:=regexp_replace(src,'\m[Bb][Ee][Gg][Ii][Nn]\M',E'begin --CONTINUACAO_ELFO_V121\n if tg_op=\'UPDATE\' and public.continuacao_elfo_v121(tg_table_name,old.id) then return new;end if;');execute src;
  end if;
 end loop;
end $$;
create or replace function public.turno_elfo_v121()
returns trigger language plpgsql security definer set search_path=public as $$
declare tipo text;ator uuid;atipo text;mudou boolean;begin
 if new.rpg::text<>'abismo' or not new.ativo then return new;end if;
 if tg_op='UPDATE' then
  if public.continuacao_elfo_v121(tg_table_name,new.id) then
   delete from public.elfo_continuacoes_v121 where contexto_id=new.id and processando_tx=pg_current_xact_id()::text;return new;
  end if;
  if new.turno_seq_v113=old.turno_seq_v113 then return new;end if;
 end if;
 if tg_table_name='confrontos_grupo_v71' then
  if new.fase<>'acao' then return new;end if;
  select a.tipo,a.referencia_id into atipo,ator from public.confronto_participantes_v71 a where a.id=new.turno_participante_id;
 else
  if new.fase_turno<>'ataque' or new.fase_v60='votacao' then return new;end if;
  if new.turno_lado='a' then atipo:='personagem';ator:=new.personagem_a_id;else atipo:=case when new.oponente_tipo='npc' then 'npc' else 'personagem' end;ator:=coalesce(new.personagem_b_id,new.npc_b_id);end if;
 end if;
 if ator is not null then perform public.pulsar_elfo_v121(atipo,ator);end if;return new;
end $$;
drop trigger if exists zzzz_turno_elfo_v121 on public.confrontos;
create trigger zzzz_turno_elfo_v121 after insert or update on public.confrontos for each row execute function public.turno_elfo_v121();
drop trigger if exists zzzz_turno_elfo_v121 on public.confrontos_grupo_v71;
create trigger zzzz_turno_elfo_v121 after insert or update on public.confrontos_grupo_v71 for each row execute function public.turno_elfo_v121();

-- Patches de custo limitados a funções conhecidas, com validação do ponto exato.
do $$declare x record;src text;begin
 for x in select * from(values
 ('selecionar_fada_base_v119(uuid,text,boolean,text,uuid)','  if p.energia_atual<custo then','  perform public.validar_magia_elfo_v121(''personagem'',p.id);custo:=public.custo_energia_elfo_v121(''personagem'',p.id,custo,true);'),
 ('atacar_fada_base_v119(uuid,boolean,text,uuid,text,uuid,text,integer)','   if custo>p.energia_atual then','   custo:=public.custo_energia_elfo_v121(''personagem'',p.id,custo,true);'),
 ('usar_kitsune_base_v113(uuid,uuid,integer,boolean,uuid)','  if p.energia_atual<custo then','  perform public.validar_magia_elfo_v121(''personagem'',p.id);custo:=public.custo_energia_elfo_v121(''personagem'',p.id,custo,true);')
 )v(assinatura,antes,trecho) loop
  src:=replace(pg_get_functiondef(to_regprocedure('public.'||x.assinatura)),chr(13)||chr(10),chr(10));
  if position('--CUSTO_ELFO_V121' in src)=0 then
   if position(x.antes in src)=0 then raise exception 'Função % mudou: ponto de custo não reconhecido. Nenhuma proteção será removida.',x.assinatura;end if;
   src:=replace(src,x.antes,x.trecho||E' --CUSTO_ELFO_V121\n'||x.antes);execute src;
  end if;
 end loop;
 -- Fada usa um guardião independente: preserva essa exceção, bloqueia magia da própria Fada.
 src:=replace(pg_get_functiondef('public.atacar_fada_base_v119(uuid,boolean,text,uuid,text,uuid,text,integer)'::regprocedure),chr(13)||chr(10),chr(10));
 if position('--SILENCIO_ELFO_V121' in src)=0 then
  src:=replace(src,' tc:=public.contexto_turno_v117(alvo_tipo,alvo_id);',E' if not com_guardiao then perform public.validar_magia_elfo_v121(\'personagem\',p.id);end if; --SILENCIO_ELFO_V121\n tc:=public.contexto_turno_v117(alvo_tipo,alvo_id);');execute src;
 end if;
end $$;

-- O motor da Fada preserva seu subturno do Guardião e, por isso, chama um
-- validador anterior. Acrescenta apenas as restrições élficas, sem tirar a exceção.
do $$declare sig text;src text;begin
 foreach sig in array array['selecionar_fada_base_v119(uuid,text,boolean,text,uuid)','atacar_fada_base_v119(uuid,boolean,text,uuid,text,uuid,text,integer)','interceptar_guardiao_v118(uuid,text,uuid)','usar_fada_especial_v118(uuid,text,text,uuid)'] loop
  src:=replace(pg_get_functiondef(to_regprocedure('public.'||sig)),chr(13)||chr(10),chr(10));
  if position('--RESTRICAO_ELFO_V121' in src)=0 and position('perform public.exigir_acao_anterior_v118(''personagem'',p.id);' in src)>0 then
   src:=replace(src,'perform public.exigir_acao_anterior_v118(''personagem'',p.id);',E'perform public.exigir_acao_anterior_v118(\'personagem\',p.id);perform public.exigir_restricoes_elfo_v121(\'personagem\',p.id); --RESTRICAO_ELFO_V121\n');execute src;
  end if;
 end loop;
end $$;

-- Habilidades comuns sob um campo élfico: custo e ação reais, sem inventar dano,
-- alcance ou dificuldade que não constam no cadastro do Mestre.
create or replace function public.usar_comum_elfo_v121(habilidade_alvo uuid,marca text,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare h public.habilidades_personagem;p public.personagens;c jsonb;ev jsonb;prev public.elfo_operacoes_v121;params jsonb;cust integer;r jsonb;begin
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 perform public.autorizar_ator_turno_v117('personagem',h.personagem_id);select * into p from public.personagens where id=h.personagem_id;
 c:=public.contexto_turno_v117('personagem',p.id);if c is not null then perform public.travar_contexto_kitsune_v113(c);end if;
 select * into p from public.personagens where id=h.personagem_id for update;
 params:=jsonb_build_object('habilidade',h.id,'marca',marca);
 select * into prev from public.elfo_operacoes_v121 where ator_tipo='personagem' and ator_id=p.id and elfo_operacoes_v121.tentativa=usar_comum_elfo_v121.tentativa;
 if found then if prev.parametros<>params then raise exception 'Tentativa reutilizada.';end if;return prev.resultado;end if;
 if tentativa is null or p.rpg::text<>'abismo' or coalesce(h.origem_habilidade,'comum')='racial' or h.passiva or h.tipo_uso not in('acao','acao_reacao') or c is null or c->>'modo'<>'facilitado' or not (c->>'vez')::boolean or (c->>'pausado')::boolean or c->>'marca' is distinct from marca then raise exception 'Habilidade comum exige sua ação em confronto facilitado.';end if;
 perform public.exigir_acao_v117('personagem',p.id);
 if h.categoria_magica in('magia','feitico') then perform public.validar_magia_elfo_v121('personagem',p.id);end if;
 if p.raca='Kitsune' and exists(select 1 from public.kitsune_estado_v110 where personagem_id=p.id and forma<>'corporal') then raise exception 'Forma espiritual impede habilidades comuns.';end if;
 if p.raca='Ghoul' then
  if c->>'tipo'='grupo' then r:=public.autorizar_acao_grupo_v101(p.id,'habilidade',h.id);else r:=public.autorizar_acao_ghoul_v96(p.id,'habilidade',h.id);end if;
  if not coalesce((r->>'permitida')::boolean,false) then raise exception 'Instinto Ghoul impede esta habilidade.';end if;
 end if;
 cust:=public.custo_energia_elfo_v121('personagem',p.id,coalesce(h.custo_magico,0),h.categoria_magica in('magia','feitico'));
 if cust>p.energia_atual then raise exception 'Energia insuficiente: custo efetivo %.',cust;end if;
 update public.personagens set energia_atual=energia_atual-cust where id=p.id;
 if coalesce(h.duracao,'') !~* '^instant[âa]nea$' then update public.habilidades_personagem set ativa=true where id=h.id;end if;
 ev:=public.registrar_elfo_v121(c,'personagem',p.id,jsonb_build_object('tipo','habilidade-comum','mensagem',h.nome||' usada. O Mestre resolve seu efeito cadastrado.','habilidade_id',h.id,'custo_energia',cust));
 perform public.concluir_acao_elfo_v121(c,'personagem',p.id,h.categoria_magica,ev);
 r:=jsonb_build_object('versao',121,'mensagem',ev->>'mensagem','evento',ev);insert into public.elfo_operacoes_v121 values('personagem',p.id,tentativa,params,r);return r;
end $$;

create or replace function public.resistencia_mental_elfo_v121(personagem_alvo uuid,tentativa uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare p public.personagens;prev public.elfo_operacoes_v121;c jsonb;ev jsonb;r jsonb;begin
 p:=public.autorizar_elfo_v121(personagem_alvo);if tentativa is null then raise exception 'Tentativa obrigatória.';end if;
 c:=public.contexto_turno_v117('personagem',p.id);if c is not null then perform public.travar_contexto_kitsune_v113(c);end if;
 select * into p from public.personagens where id=p.id for update;
 select * into prev from public.elfo_operacoes_v121 where ator_tipo='personagem' and ator_id=p.id and elfo_operacoes_v121.tentativa=resistencia_mental_elfo_v121.tentativa;
 if found then if prev.parametros<>'{"comando":"mental"}'::jsonb then raise exception 'Tentativa reutilizada.';end if;return prev.resultado;end if;
 if p.vida_atual<=0 then raise exception 'Elfo fora de combate.';end if;
 ev:=public.registrar_elfo_v121(c,'personagem',p.id,jsonb_build_object('tipo','resistencia-mental','mensagem','Resistência mental · Vontade + 2d8. O Mestre confirma o efeito resistido.','teste',public.teste_elfo_v121('personagem',p.id,'presenca','Vontade',true)));
 r:=jsonb_build_object('versao',121,'evento',ev,'mensagem',ev->>'mensagem');insert into public.elfo_operacoes_v121 values('personagem',p.id,tentativa,'{"comando":"mental"}',r);return r;
end $$;


do $$declare ficha record;f record;begin
 for ficha in select id from public.personagens where rpg::text='abismo' and raca='Elfo' loop perform public.sincronizar_habilidades_raciais(ficha.id);end loop;
 for f in select proc.oid::regprocedure assinatura from pg_proc proc join pg_namespace n on n.oid=proc.pronamespace
  where n.nspname='public' and (proc.proname like '%v121' or proc.proname in('sincronizar_habilidades_raciais','bonus_ghoul_v96','perdas_ghoul_v103','obter_turno_v117','exigir_acao_v117','acao_confronto','rolar_confronto_grupo_v71','ajustar_dano_fada_v118','definir_habilidade_ativa')) loop
  execute 'revoke all on function '||f.assinatura||' from public,anon,authenticated';
 end loop;
end $$;
grant execute on function public.sincronizar_habilidades_raciais(uuid),public.obter_turno_v117(text,uuid),public.rolar_confronto_grupo_v71(uuid,uuid,text,uuid),public.acao_confronto(uuid,text,uuid,text),public.definir_habilidade_ativa(uuid,boolean),public.obter_elfo_v121(uuid),public.configurar_elfo_v121(uuid,text,jsonb),public.usar_elfo_v121(uuid,text,jsonb,text,uuid),public.responder_elfo_v121(text,uuid,text,text,uuid),public.usar_comum_elfo_v121(uuid,text,uuid),public.resistencia_mental_elfo_v121(uuid,uuid) to authenticated;
notify pgrst,'reload schema';
commit;
