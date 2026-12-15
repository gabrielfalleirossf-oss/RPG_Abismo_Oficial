# Vampiro — V106

Patch sobre a versão V105. Não publica o site, não cria confrontos e não redefine fichas existentes.

## Instalação

1. Execute o arquivo inteiro `database/VAMPIRO-HABILIDADES-V106-EXECUTAR.sql` no SQL Editor do Supabase. Requer as atualizações V104/V105 já instaladas. Todas as novas tabelas têm RLS e são acessadas apenas pelas funções autorizadas.
2. Copie o conteúdo deste ZIP para a raiz do seu repositório, mantendo as pastas, e substitua os arquivos correspondentes. Faça commit e push pelo GitHub Desktop.
3. Aguarde a publicação do Cloudflare e atualize com Ctrl+Shift+R. Abra uma ficha de Vampiro: as habilidades são sincronizadas sem precisar recriar o personagem.

O SQL é transacional e repetível: não recarrega Sangue nem reinicia contadores. Se o motor de combate tiver alterações incompatíveis, a instalação para com uma mensagem e desfaz a transação. Não execute versões antigas de SQL depois deste patch.

## Conteúdo por etapa

| Etapa | Novidades |
| --- | --- |
| Lua Nova | Dieta Sanguínea, Sangue Contaminado, Sangue Puro, Predador Superior, Maldição Solar, Anemia Reversa, Regeneração Sanguínea, Garras e Presas, Arsenal Hemático e Armazenamento Sanguíneo |
| Lua Crescente | Corpo de Névoa e Soberania Carmesim |
| Lua de Sangue | Arsenal Hemático Aprimorado e Soberania Carmesim Aprimorada substituem suas versões básicas; Enxame Noturno e Sentidos Aprimorados |
| Eclipse Eterno | Eclipse Eterno e a passiva condicional Domínio do Eclipse |

São 18 artes diferentes no catálogo completo; as duas substituições deixam 16 cartões na etapa máxima. Cada habilidade recebe sua própria arte, categoria, uso, descrição, custo de Sangue, duração e recarga. Passivas permanentes e condicionais aparecem com suas imagens entre os efeitos ativos da ficha de combate. Os filtros existentes de ações, reações, passivas e raciais continuam funcionando.

## Regras implementadas

- Reserva de Sangue inicial e máxima: 100. Recurso separado de Sanidade, exibido nas abas Combate e Habilidades. O Mestre altera o valor atual e o máximo nos controles da reserva. Sanidade fica oculta na ficha do Vampiro e não provoca derrota dessa raça; Sangue zero não é tratado como morte.
- Regeneração: escolhe a quantidade; provisoriamente, 1 Sangue para 1 Vida. Uma vez por confronto, sem ultrapassar a Vida máxima nem desperdiçar pontos. Eclipse dobra a cura por Sangue gasto.
- Arsenal básico: 15 Sangue, uma criação. Aprimorado: 20 por criação, dois espaços. Desfazer uma criação libera espaço, mas não devolve Sangue. O Mestre conduz forma, proteção e resolução do ataque.
- Corpo de Névoa: 15 Sangue, três usos por confronto, termina no próximo turno processado. Não protege do Sol nem concede esquiva automática.
- Soberania básica: 30 Sangue, uma vez por confronto. O botão registra custo, uso e estado ativo; o Mestre confirma que o alvo possui sangue, está ferido, não é Ghoul, compara as Vidas e conduz controle/paralisia. Encerre o efeito pelo botão sem recuperar o uso.
- Enxame Noturno: 20 Sangue, ação/reação, forma alternável com imunidade solar. O ataque evitado, o deslocamento e a vulnerabilidade mágica são conduzidos pelo Mestre; este patch não resolve essa reação automaticamente no motor.
- Eclipse: 50 Sangue para ativar, mais 15 a cada dois turnos próprios processados. Encerra quando não puder pagar. Domínio só aparece ativo durante o Eclipse. Bônus raciais dobrados e regeneração dobrada são computados; demais efeitos narrativos continuam com o Mestre.
- Maldição Solar: Mestre marca/encerra exposição pelo cartão; 10 de dano direto na Vida por turno processado. Névoa não protege; Enxame e Eclipse protegem. Vida zero continua causando derrota.
- Sangue Puro: +40% na Força e no dano; Contaminado: −30% em ambos. Mestre registra a ingestão. A nova qualidade substitui a anterior e dura até dois avanços de turno do Vampiro. Valores inteiros arredondam para baixo. No dano, aplica-se primeiro a Força modificada e depois o multiplicador de dano, pois ambos foram definidos pelo Mestre.
- Anemia Reversa: cada ingestão confirmada pelo Mestre tira 30% da Vida máxima, arredondado para cima. Não é uma perda por turno.
- Garras e Presas: valores do compêndio preservados (1d5 + dano / 1d7 + dano); o Mestre conduz o complemento não quantificado e a resolução do ataque.

Custos e usos são verificados no servidor. Atualizar página, consultar ficha, desfazer forma, sincronizar habilidades ou reaplicar este SQL não libera usos do mesmo confronto. Um confronto novo tem contadores novos, sem recuperar Sangue. O banco impede formas gratuitas pela RPC genérica e protege o espelho dos estados raciais.

Os efeitos por turno são automáticos no combate facilitado em grupo e no duelo legado, com controle para não repetir a cobrança por uma atualização de tela. Fora desse modo, o Mestre conduz a passagem do tempo e os efeitos; não existe desconto por simplesmente abrir a ficha.

## Aguardando os números do Mestre

Os cartões e as imagens já estão incluídos, mas os botões abaixo ficam bloqueados com explicação, sem cobrar valores inventados:

- Armazenamento Sanguíneo: capacidade de cada coração e regras para guardar/retirar Sangue.
- Soberania Carmesim Aprimorada: custo, frequência e drenagem. A drenagem coletiva do Domínio do Eclipse também permanece narrativa até ser quantificada.

Ainda não há aplicação automática de alvos, controle mental, paralisia, medo, detecção de seres com sangue ou deslocamento entre sombras. Essas regras estão descritas nos cartões para condução pelo Mestre.

## Validação

Testes automatizados com Happy DOM e PostgreSQL/PGlite cobrem catálogo, arte, progressão, botões bloqueados, permissões, custos, regeneração, limites, concorrência, idempotência, Sol, Eclipse, dano, grupo e duelo, além das regressões de Ghoul/Uchiha. Não foi feito um teste visual em navegador real nesta execução. Nada foi executado no seu Supabase de produção.

As artes e seus prompts estão documentados em `ARTES-VAMPIRO-V106.md`.
