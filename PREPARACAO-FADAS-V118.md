# Fadas — preparação visual e catálogo V118

> Registro histórico da primeira etapa, substituído pela integração completa. Para instalar a versão atual, siga `README-FADAS-V118.md` e use `database/INSTALAR-FADAS-V118.sql`. As perguntas abaixo já foram respondidas pelo Mestre e aplicadas ao catálogo atual.

**Esta é uma prévia técnica, não um instalador da habilidade no site. Não publicar como implementação concluída.**

O catálogo e as artes foram preparados a partir das páginas 28–32 do compêndio atual do repositório. A base consultada é o commit `58bd47f` (poder), com a V117 já presente.

Pronto nesta etapa:

- 17 definições, com dano, custo, requisito de estágio, evolução, uso e duração descritos.
- 17 artes individuais, originais e geradas para o projeto, em WEBP 3:1, prontas para os cards.
- Três passivas: Tesouro Espiritual, Corpo Frágil e Repouso Feérico.
- Quatro famílias com substituição da versão antiga pela aprimorada: Chastiefol, Guardião, Girassol e Aumentar.
- Quantidades por estágio: Sem Asas 7; Pequenas Asas 11; Asas Completas 11; Asas Primordiais 13.
- Testes de catálogo, disponibilidade por estágio, não duplicação, arquivos de imagem e valores numéricos do compêndio.

Ainda não foi alterado o carregador de habilidades nem instalado SQL. Nenhum recurso, confronto ou ficha foi alterado. A integração com banco, custos e efeitos de combate será concluída após confirmar:

1. **Acerto:** mesma regra da Kitsune (Poder igual/menor: automático; maior: Aptidão contra Esquiva/Bloqueio), ou sempre teste de Aptidão?
2. **Guardião:** usa a ação da Fada, ou tem turno próprio?
3. **Vestimenta de Yggdra:** o dano que excede a Vida da armadura chega à Fada, ou o golpe inteiro é anulado?
4. **Aumentar:** máximo de lâminas por uso, inclusive com custo zero nas Asas Primordiais.
5. **Asas Primordiais:** uma vez por sessão, uma vez por confronto, ou sem limite mas exigindo Energia maior que zero?

Não foram inventados limites numéricos ou automações para resolver essas lacunas. Recuperação de Vida do Guardião em vegetação, confirmação de concentração/imobilização e efeitos narrativos do Jardim de Pólen também precisam respeitar a condução do Mestre onde o compêndio não dá números.

Testar o catálogo em `tests/`: `node --test fada-v118.catalogo.test.mjs`.
