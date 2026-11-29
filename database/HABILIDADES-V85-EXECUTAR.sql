-- REFORMULAÇÃO DO SISTEMA DE HABILIDADES — V85
-- Execute uma única vez no SQL Editor do Supabase.
-- Preserva todas as habilidades existentes e acrescenta os novos campos.

alter table public.habilidades_personagem
  add column if not exists categoria_magica text not null default 'tecnica',
  add column if not exists tipo_uso text not null default 'acao',
  add column if not exists duracao text not null default 'Instantânea',
  add column if not exists recarga text not null default 'Sem recarga';

alter table public.habilidades_npc
  add column if not exists categoria_magica text not null default 'tecnica',
  add column if not exists tipo_uso text not null default 'acao',
  add column if not exists duracao text not null default 'Instantânea',
  add column if not exists recarga text not null default 'Sem recarga';

alter table public.habilidades_personagem
  drop constraint if exists habilidades_personagem_categoria_magica_check,
  add constraint habilidades_personagem_categoria_magica_check check (categoria_magica in ('magia','feitico','tecnica')),
  drop constraint if exists habilidades_personagem_tipo_uso_check,
  add constraint habilidades_personagem_tipo_uso_check check (tipo_uso in ('acao','reacao','acao_reacao')),
  drop constraint if exists habilidades_personagem_duracao_check,
  add constraint habilidades_personagem_duracao_check check (char_length(duracao) between 1 and 120),
  drop constraint if exists habilidades_personagem_recarga_check,
  add constraint habilidades_personagem_recarga_check check (char_length(recarga) between 1 and 120);

alter table public.habilidades_npc
  drop constraint if exists habilidades_npc_categoria_magica_check,
  add constraint habilidades_npc_categoria_magica_check check (categoria_magica in ('magia','feitico','tecnica')),
  drop constraint if exists habilidades_npc_tipo_uso_check,
  add constraint habilidades_npc_tipo_uso_check check (tipo_uso in ('acao','reacao','acao_reacao')),
  drop constraint if exists habilidades_npc_duracao_check,
  add constraint habilidades_npc_duracao_check check (char_length(duracao) between 1 and 120),
  drop constraint if exists habilidades_npc_recarga_check,
  add constraint habilidades_npc_recarga_check check (char_length(recarga) between 1 and 120);

comment on column public.habilidades_personagem.categoria_magica is 'magia, feitico ou tecnica';
comment on column public.habilidades_personagem.tipo_uso is 'acao, reacao ou acao_reacao';
comment on column public.habilidades_npc.categoria_magica is 'magia, feitico ou tecnica';
comment on column public.habilidades_npc.tipo_uso is 'acao, reacao ou acao_reacao';
