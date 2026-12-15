# Abismo V105 — botões com pré-requisitos visíveis

## Instalar

1. Execute inteiro `database/DEPENDENCIAS-HABILIDADES-V105-EXECUTAR.sql` no SQL Editor do Supabase. Requer as habilidades Uchiha V98; os arquivos deste pacote são uma atualização sobre o site V104.
2. Extraia o ZIP e copie os arquivos para a pasta do repositório, mantendo as subpastas e substituindo os correspondentes.
3. Confira no GitHub Desktop, faça commit e **Push origin**. Aguarde o Cloudflare publicar.
4. Reabra a ficha; se necessário, use **Ctrl + Shift + R** para deixar de usar os arquivos antigos em cache.

Sugestão de commit: `Mostra pré-requisitos e bloqueia habilidades dependentes`.

Não é necessário reinstalar SQLs V98, V103 ou V104 por cima. Este SQL apenas adiciona a dependência Uchiha; não reinicia usos do Salto nem recargas.

## Salto de Kagune

- Com Kagunes recolhidas, o botão fica desabilitado e informa **Exponha a Kagune primeiro**.
- O cartão mostra o motivo também em texto visível, sem depender de clicar ou passar o mouse.
- Ao expor a Kagune, o botão se atualiza sem recarregar a ficha, respeitando as demais condições.
- Com Três Kagunes expostas, o cartão explica que é necessário ativar **Vontade Humana** para usar o Salto naquela rodada.
- Sanidade zerada e a proteção de Vontade Humana também são refletidas no botão.
- O contador de dois usos por confronto continua valendo. Satisfazer o pré-requisito não recupera usos gastos.
- O atalho rápido do combate acompanha a mesma explicação.

Os avisos do servidor continuam existindo para falhas de conexão ou mudanças simultâneas em outra ficha, mas as dependências já conhecidas deixam de exigir uma tentativa inválida para serem explicadas.

## Uchiha

- **Sharingan** continua sendo o controle inicial, sem depender de outro poder.
- **Olho da Ilusão**, **Cópia Carmesim**, **Cópia Carmesim Aprimorada**, **Previsão do Futuro** e **Olhos que choram sangue** exigem Sharingan ativo.
- O botão do Mestre para registrar a Cópia Carmesim também fica bloqueado quando o Sharingan está desligado.
- Os três poderes do Mangekyou continuam dentro da interface de **Olhos que choram sangue**, exigindo esse poder ativo e o Sharingan ativo.
- Ao desligar Sharingan, os poderes raciais dependentes são desligados juntos; o menu do Mangekyou é fechado.
- Ao desligar apenas Olhos que choram sangue, seus três poderes são encerrados, mantendo Sharingan e os demais poderes raciais.
- A desativação de um poder continua permitida para não prender uma habilidade em estado ativo.
- Habilidades comuns e técnicas já copiadas continuam independentes. Não são apagadas, não perdem suas imagens e conservam as bordas de kunais e shurikens.

O requisito é protegido no banco, inclusive para as RPCs antigas/genéricas e alterações diretas dos registros. Não é somente uma aparência de botão bloqueado.

Se uma ficha antiga tiver poderes raciais ativos com Sharingan desligado, a instalação desativa somente essas ativações incompatíveis. Ela não liga Sharingan automaticamente, não apaga habilidades ou cópias e não altera recursos. Depois, basta ativar Sharingan e escolher novamente os poderes desejados.

## Preservação e testes

Base publicada: `9aca2da` (`Salto de kagune`). Foram preservados os filtros V104, o controle de sangue do Mestre, o limite de dois Saltos, a recarga de Vontade Humana, as imagens e o seletor de origens.

346 testes automatizados passaram, incluindo interface em DOM simulado e PostgreSQL local. Os novos casos cobrem bloqueio antes do clique, liberação sem reload, motivo visível no cartão, atualização em tempo real, fechamento do menu, desativação em cascata, validação das RPCs e preservação das habilidades comuns/copiar técnicas.

Nenhum banco de produção foi alterado e o site não foi publicado automaticamente. A atualização depende da execução do SQL e da publicação dos arquivos por você.
