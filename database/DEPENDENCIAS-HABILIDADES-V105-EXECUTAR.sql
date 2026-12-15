-- ABISMO V105: poderes raciais Uchiha exigem Sharingan ativo.
-- Requer Uchiha V98. Não muda custos, atributos, imagens, limites ou recargas.
begin;
do $$ begin
 if to_regprocedure('public.definir_uchiha_habilidade_v98(uuid,boolean)') is null then
   raise exception 'Instale UCHIHA-CORRECAO-INTERFACE-V98 antes da V105.';
 end if;
 if to_regprocedure('public.copiar_habilidade_carmesim_base_v104(uuid,uuid)') is null then
   alter function public.copiar_habilidade_carmesim(uuid,uuid) rename to copiar_habilidade_carmesim_base_v104;
 end if;
end $$;
revoke all on function public.copiar_habilidade_carmesim_base_v104(uuid,uuid) from public,anon,authenticated;

create or replace function public.validar_dependencia_uchiha_v105()
returns trigger language plpgsql security definer set search_path=public as $$
declare p public.personagens;
begin
 if not coalesce(new.ativa,false) or new.origem_habilidade is distinct from 'racial'
 or new.raca_origem is distinct from 'Uchiha' or new.chave_racial='sharingan' then return new;end if;
 if tg_op='UPDATE' and old.ativa and
   (old.personagem_id,old.origem_habilidade,old.raca_origem,old.chave_racial)
   is not distinct from (new.personagem_id,new.origem_habilidade,new.raca_origem,new.chave_racial) then return new;end if;
 select * into p from public.personagens where id=new.personagem_id for update;
 if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Uchiha' then return new;end if;
 if not exists(select 1 from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='racial'
   and raca_origem='Uchiha' and chave_racial='sharingan' and ativa) then raise exception 'Ative o Sharingan primeiro.';end if;
 if new.chave_racial in('susanoo','kamui','amaterasu') and not exists(
   select 1 from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='racial'
   and raca_origem='Uchiha' and chave_racial='olhos-choram-sangue' and ativa) then
   raise exception 'Ative Olhos que choram sangue primeiro.';
 end if;
 return new;
end $$;
revoke all on function public.validar_dependencia_uchiha_v105() from public,anon,authenticated;
drop trigger if exists validar_dependencia_uchiha_v105 on public.habilidades_personagem;
create trigger validar_dependencia_uchiha_v105 before insert or update of ativa,personagem_id,origem_habilidade,raca_origem,chave_racial
on public.habilidades_personagem for each row execute function public.validar_dependencia_uchiha_v105();

create or replace function public.encerrar_poderes_uchiha_v105()
returns trigger language plpgsql security definer set search_path=public as $$
begin
 if old.ativa and not new.ativa and new.origem_habilidade='racial' and new.raca_origem='Uchiha'
 and new.chave_racial in('sharingan','olhos-choram-sangue') and exists(
   select 1 from public.personagens where id=new.personagem_id and rpg='abismo' and raca='Uchiha') then
   update public.habilidades_personagem set ativa=false
   where personagem_id=new.personagem_id and origem_habilidade='racial' and raca_origem='Uchiha' and ativa
   and ((new.chave_racial='sharingan' and chave_racial<>'sharingan')
     or (new.chave_racial='olhos-choram-sangue' and chave_racial in('susanoo','kamui','amaterasu')));
 end if;
 return new;
end $$;
revoke all on function public.encerrar_poderes_uchiha_v105() from public,anon,authenticated;
drop trigger if exists encerrar_poderes_uchiha_v105 on public.habilidades_personagem;
create trigger encerrar_poderes_uchiha_v105 after update of ativa on public.habilidades_personagem
for each row execute function public.encerrar_poderes_uchiha_v105();

-- Mantém autorização, etapas e RPCs atuais; o trigger protege todas as rotas de escrita.
create or replace function public.definir_uchiha_habilidade_v98(habilidade_alvo uuid,nova_ativa boolean)
returns boolean language plpgsql security definer set search_path=public as $$
declare h public.habilidades_personagem;p public.personagens;minima integer;
begin
 select * into h from public.habilidades_personagem where id=habilidade_alvo;
 if not found then raise exception 'Habilidade não encontrada.';end if;
 select * into p from public.personagens where id=h.personagem_id for update;
 if not found or auth.uid() is null or (p.usuario_id is distinct from auth.uid() and not public.usuario_e_mestre(p.rpg)) then raise exception 'Sem autorização.';end if;
 if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Uchiha' or h.origem_habilidade is distinct from 'racial'
 or h.raca_origem is distinct from 'Uchiha' then raise exception 'Esta habilidade não pertence à progressão Uchiha.';end if;
 select * into h from public.habilidades_personagem where id=habilidade_alvo and personagem_id=p.id for update;
 if not found then raise exception 'A habilidade mudou; atualize o arsenal.';end if;
 minima:=case h.chave_racial when 'sharingan' then 1 when 'olho-ilusao' then 2 when 'copia-carmesim' then 2
 when 'copia-carmesim-aprimorada' then 3 when 'previsao-futuro' then 3 when 'olhos-choram-sangue' then 4
 when 'susanoo' then 4 when 'kamui' then 4 when 'amaterasu' then 4 else null end;
 if minima is null then raise exception 'Habilidade racial Uchiha desconhecida.';end if;
 if coalesce(p.etapa_raca,0)<minima or (h.chave_racial='copia-carmesim' and p.etapa_raca<>2) then raise exception 'Esta etapa ainda não libera a habilidade.';end if;
 if nova_ativa is null then raise exception 'Informe ativar ou desativar.';end if;
 -- Compartilha os mesmos bloqueios com updates diretos, sem ativar pré-requisitos sozinho.
 update public.habilidades_personagem set ativa=nova_ativa where id=h.id;
 return nova_ativa;
end $$;
revoke all on function public.definir_uchiha_habilidade_v98(uuid,boolean) from public,anon;
grant execute on function public.definir_uchiha_habilidade_v98(uuid,boolean) to authenticated;

create or replace function public.copiar_habilidade_carmesim(personagem_alvo uuid,habilidade_fonte uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare p public.personagens;
begin
 select * into p from public.personagens where id=personagem_alvo for update;
 if p.id is null or auth.uid() is null or not public.usuario_e_mestre(p.rpg) then raise exception 'O Mestre precisa confirmar a habilidade presenciada.';end if;
 if p.rpg is distinct from 'abismo' or p.raca is distinct from 'Uchiha' or p.etapa_raca<2 then raise exception 'O Sharingan ainda não permite a Cópia Carmesim.';end if;
 if not exists(select 1 from public.habilidades_personagem where personagem_id=p.id and origem_habilidade='racial'
   and raca_origem='Uchiha' and chave_racial='sharingan' and ativa) then raise exception 'Ative o Sharingan primeiro.';end if;
 return public.copiar_habilidade_carmesim_base_v104(personagem_alvo,habilidade_fonte);
end $$;
revoke all on function public.copiar_habilidade_carmesim(uuid,uuid) from public,anon;
grant execute on function public.copiar_habilidade_carmesim(uuid,uuid) to authenticated;

-- Corrige somente ativações incompatíveis antigas. Não apaga habilidades, cópias ou recursos.
update public.habilidades_personagem h set ativa=false
where h.origem_habilidade='racial' and h.raca_origem='Uchiha' and h.chave_racial<>'sharingan' and h.ativa
and exists(select 1 from public.personagens p where p.id=h.personagem_id and p.rpg='abismo' and p.raca='Uchiha')
and not exists(select 1 from public.habilidades_personagem raiz where raiz.personagem_id=h.personagem_id
 and raiz.origem_habilidade='racial' and raiz.raca_origem='Uchiha' and raiz.chave_racial='sharingan' and raiz.ativa);
notify pgrst,'reload schema';
commit;
