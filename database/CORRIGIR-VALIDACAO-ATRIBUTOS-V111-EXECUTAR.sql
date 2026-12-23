-- V111: não revalida pontos já definidos pelo Mestre ao atualizar apenas recursos/estado.
-- Continua bloqueando criação ou mudanças de atributos/nível acima do limite pelo jogador.
begin;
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
commit;
