# Reset completo de ficha — V108

Atualização baseada no commit c7ac311 (Vampiro correções). Não publica o site nem reseta fichas durante a instalação.

## Instalação

1. Execute `database/RESET-FICHA-MESTRE-V108-EXECUTAR.sql` no SQL Editor do Supabase. O arquivo SQL avulso entregue é idêntico. É necessário ter o histórico da jornada e as atualizações anteriores instalados.
2. Extraia o ZIP na raiz do repositório do site, mesclando as pastas e substituindo apenas os arquivos correspondentes. Não substitua a pasta inteira do projeto.
3. Faça commit/push pelo GitHub Desktop, espere a publicação no Cloudflare e atualize a ficha com Ctrl+Shift+R.

## Uso e efeitos

Como Mestre, abra a ficha do personagem e entre em **Descrição → Resetar ficha do zero**. Salve ou cancele qualquer edição aberta antes. Leia o aviso, digite **RESETAR**, marque a confirmação e confirme. O banco verifica a permissão de Mestre e bloqueia fichas em confronto ativo.

O reset mantém o mesmo personagem e vínculo com jogador/campanha. Ele:

- Zera nível, XP e os cinco atributos; devolve 5 pontos para distribuir.
- Remove origem, raça, estágio racial, estados e bônus de perícia personalizados.
- Restaura Vida 15/15, Defesa 10, Energia 0/0 e Sanidade 100/100.
- Remove habilidades raciais e copiadas; encerra ativações das habilidades comuns preservadas.
- Limpa histórico pessoal da jornada, contadores de sessões/batalhas/XP dessa jornada e rolagens pessoais da ficha.
- Reinicia os controles raciais particulares de Ghoul/Vampiro.

**Preserva:** nome, foto, textos da descrição (inclusive História), inventário, habilidades comuns, dono e campanha. Corações de sangue já existentes continuam no inventário. Os registros compartilhados dos confrontos não são apagados, para não alterar o histórico dos outros jogadores.

A tela é atualizada sem recarregar a página e permanece na aba Descrição. O formulário passa a mostrar “Origem não definida”, sem assumir Nerd automaticamente. A limpeza do histórico também ignora eventos antigos que cheguem atrasados pela conexão em tempo real.

## Segurança e cópia administrativa

Cada reset cria uma cópia privada em `resets_ficha_v108`: ficha anterior, habilidades, histórico, rolagens e controles raciais removidos. A tabela tem RLS, sem acesso direto para clientes. A RPC `obter_backup_reset_v108(reset_alvo)` permite consulta somente ao Mestre autorizado. O retorno do reset inclui `backup_id`. Não há botão de desfazer nem restauração automática nesta atualização.

Ficha, registros e cópia são tratados em uma única transação: se qualquer etapa falhar, nada é parcialmente resetado. Reenviar a mesma tentativa não limpa uma nova jornada duas vezes. Nenhuma ficha real foi resetada para validar esta entrega.

## Validação

**429 testes passaram, sem falhas.** Os testes automatizados executam o SQL em PostgreSQL/PGlite, com a cadeia real de regras raciais até V107, e a interface em Happy DOM. Há cobertura de autorização, confirmação, confronto ativo, preservação dos dados, limpeza do histórico, recuperação Uchiha, inventário Vampiro, repetição idempotente, rollback e integração com a ficha do Mestre sem reload. A sintaxe dos scripts alterados e a consistência do diff também foram verificadas.

Não houve teste visual em navegador real nem execução no banco de produção. Após instalar, confira primeiro em uma ficha de teste: distribuir os cinco pontos, selecionar novamente origem/raça e verificar que os campos preservados e o inventário continuam corretos.
