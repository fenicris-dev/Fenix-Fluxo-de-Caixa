# Fênix | Fluxo de Caixa — Changelog

## v2.1 — criada em 07/12/2026 · modificada em 07/12/2026

- **Correção visual no tema escuro:** avisos amarelos (como "Sem renda neste mês…" em Comprometimento da renda), mensagens de erro e etiquetas de atenção usavam texto escuro sobre fundo escuro e ficavam ilegíveis. Agora o texto é claro e legível.

## v2.0 — criada em 06/12/2026 · modificada em 06/12/2026

- **Empréstimo no cartão**: nova opção em Dívidas e acordos para quem usa o limite do cartão para receber dinheiro na conta (ex.: recebe R$ 1.000,00 e paga 10 × R$ 112,00).
- O app cria sozinho a **entrada na conta** (fora da renda) e as **parcelas no cartão**, calcula os **juros** (R$ 120,00) e a **taxa mensal efetiva** (cerca de 2,12% ao mês) e acompanha o saldo devedor junto com as outras dívidas.
- Cancelar e reabrir o empréstimo mexe na operação inteira; os dados sincronizam como os demais acordos.
- Nova categoria de crédito *Empréstimos recebidos*, que não entra no cálculo de comprometimento da renda.

## v1.9 — criada em 06/12/2026 · modificada em 06/12/2026

- **Pronto para Android (PWA):** adicionados o **manifesto** (`manifest.webmanifest`) e o **service worker** (`sw.js`), com ícones 192, 512 e *maskable*. O app pode ser **instalado** na tela inicial e **abre sem internet** depois da primeira visita.
- Botão **Instalar o app** em Configurações (quando o navegador permite) e dica de instalação para Android e iPhone.
- Aviso quando uma versão nova é baixada; o cache antigo é removido sozinho.
- Para publicar: `index.html`, `manifest.webmanifest`, `sw.js` e a pasta `Icon/` ficam juntos na raiz do repositório.

## v1.8 — criada em 06/12/2026 · modificada em 06/12/2026

- **Correção:** erro "Cannot read properties of undefined (reading 'saldoProjetado')" que deixava telas como Dashboard — Débitos em branco quando a data de referência do saldo (ou algum lançamento) tinha uma data absurda, como o ano 0026. O cálculo agora é protegido e o app não trava.
- A data de referência do saldo agora só aceita datas a partir de 2000 (abertura e Configurações).

## v1.7 — criada em 06/12/2026 · modificada em 06/12/2026

- **Fênix Core v6.8 integrado**: carregador oficial (com cópia em cache para offline), selo de versões `v | c` e Livro das Regras 6.8 (meta tags `fenix-livro` e Ficha de funções A, B, E, F, G, H, I e J).
- **Login** com e-mail e senha (criar conta, entrar, esqueci a senha). **Entrar com Google** só aparece para quem tem licença definitiva.
- **Onde guardar os dados**: só neste aparelho (como antes, continua sendo o caminho sem conta) ou na **nuvem**, com troca em Configurações → Conta e armazenamento.
- **Sincronia entre aparelhos** em tempo real, por registro, com fila offline; a senha de bloqueio do app não sobe.
- **Licença**: com teste ou licença vencida o app passa a **somente leitura** (nada é apagado).
- **Lembrete de backup** (mais de 7 dias sem cópia), **Compartilhar** na tela Sobre, **Sair da conta** e **Excluir minha conta** (digitar APAGAR + senha).
- Indicador de conexão no topo mostra o estado da sincronia.
- **Teste de 15 dias** desde o primeiro acesso (com conta: empresa criada com `testeInicio` do servidor; sem conta: contado no aparelho) e aviso com os dias restantes.
- **Tema escuro** opcional (Automático, Claro, Escuro) e preferências de som e animações em Sobre.
- **Splash com holofotes** e **farol** na tela de login, no padrão dos templates 6.8.
- **Primeiras informações** com e-mail da conta e **CNPJ opcional** (consulta pelo Core).
- Saldo realizado abre o Extrato; indicadores continuam abrindo os lançamentos que os compõem.
- Quem já usava o app **não perde nada**: os dados continuam no aparelho e podem ser enviados à nuvem quando você quiser.

## v1.6 — criada em 05/12/2026 · modificada em 05/12/2026

- **Dívidas e acordos**: nova tela (menu) para compromissos em parcelas com pessoas. Dois sentidos: **eu devo** (gera débitos) e **vão me pagar** (gera recebíveis previstos).
- Cadastro do acordo: pessoa, valor total, valor de cada parcela **ou** número de parcelas, 1º vencimento, forma de pagamento combinada (Pix, em mãos, Pix ou em mãos, a combinar), conta e observações. Prévia antes de criar; a última parcela fecha o total quando a divisão não é exata.
- Tela do acordo com **valor, pago/recebido, falta, % quitado, última parcela e valor atrasado**, botão **Pagar/Receber a próxima parcela** e lista das parcelas (total/atual).
- Painel com o **total que você deve** e o **total que têm a te pagar**, incluindo o já vencido.
- **Cancelar/Reabrir acordo** preservando o que já foi pago. Novas categorias **Dívidas e acordos** e **Acordos a receber**.
- Backup inclui os acordos; backups anteriores continuam abrindo.

## v1.5 — criada em 05/12/2026 · modificada em 05/12/2026

- **Crédito parcelado**: recebíveis a prazo (ex.: serviço vendido em 6x). Informe as parcelas, se o valor é da parcela ou o total e qual parcela está lançando; o app cria todas como recebíveis previstos, com prévia.
- **Pergunta "valor fixo ou variável?"** no lançamento de crédito (único previsto, parcelado e recorrente). Recebível variável aparece como **valor estimado** nas listas.
- **Receber valor variável**: aviso na baixa, valor real informado na hora e **média dos últimos recebimentos** do mesmo parcelamento/recorrência como referência.
- Formulário de crédito reorganizado: **Uma vez só · Parcelado · Recorrente** (periodicidades diária, semanal, quinzenal, mensal, bimestral, trimestral, semestral e anual).
- **Parcelas no formato total/atual** (06/01) em todo o app (lista, detalhe, extratos e fatura). Mudança só de exibição; os dados não mudam.
- Backups anteriores continuam abrindo.

## v1.4 — criada em 05/12/2026 · modificada em 05/12/2026

- **Fatura aberta**: a fatura do cartão continua sendo lançada pelo valor bruto (controle imediato e mensal), e agora pode ser aberta para detalhar cada compra: data, de onde veio, por que veio (categoria), valor, parcela e observação. As compras não mexem no saldo, no comprometimento nem nos extratos: só detalham a fatura.
- Tela da fatura com barra de **quanto já foi detalhado**, quanto falta detalhar, resumo por categoria e lista de compras (editar e remover mantêm o histórico). Compras lançadas à parte no mesmo cartão e mês contam como detalhadas.
- **Parcelas das compras da fatura no formato total/atual** (10/03 = 3ª de 10).
- **Limites por categoria pelo mês da compra**: compra à vista e 1ª parcela contam no mês em que foram feitas; da 2ª parcela em diante, no mês em que são cobradas. A parte ainda não detalhada fica na categoria da fatura.
- **Pagamento parcial da fatura** com **Rolar saldo para a próxima**: encerra a fatura no valor pago e leva o saldo, com juros e encargos opcionais, para a fatura do novo vencimento (somando a uma existente ou criando outra). Nova categoria **Juros e encargos**.
- Nova tela **Faturas do cartão** (menu), com o quanto cada fatura já foi detalhada, e o atalho **Abrir fatura (compras)** no detalhe do lançamento.
- Backup inclui as compras das faturas; backups anteriores continuam abrindo.

## v1.3 — criada em 03/11/2026 · modificada em 03/11/2026

- **Contas**: cadastro das suas contas (Nubank, Mercado Pago, Bradesco, Itaú, Uber Conta, Inter, BV, espécie…) com saldo por conta, calculado a partir dos lançamentos. Nova tela **Contas** e card "Saldo por conta" no Resumo.
- **Transferência entre contas**: origem, destino, valor, data e taxa opcional. A transferência não é entrada nem saída (não entra em extratos, dashboards, limites nem comprometimento) e o saldo total não muda; só a taxa conta como despesa (Tarifas bancárias). Dá para cancelar, e o saldo é avisado se a origem não tiver o valor.
- Débitos, créditos e baixas passam a aceitar a **conta** do movimento.
- **Extrato de cada conta** com saldo corrido, incluindo as transferências.
- **Importação de extrato**: escolha da conta do arquivo e nova opção "Transferência para outra conta minha"; importar os dois lados da mesma transferência não duplica.
- Backup inclui contas (saldo inicial) e transferências; backups anteriores continuam abrindo.

## v1.2 — criada em 02/11/2026 · modificada em 02/11/2026

- Correção: recebimentos e pagamentos com data anterior à data de referência do saldo (ex.: 01/11 com referência em 02/11) agora aparecem no calendário e entram no saldo e nos totais. O saldo passa a começar no dia do movimento realizado mais antigo; a importação de extrato segue a mesma regra.

## v1.1 — criada em 02/11/2026 · modificada em 02/11/2026

- O app passa a se chamar **Fênix | Fluxo de Caixa**, com o ícone oficial (a arte enviada, sem alterações) no cabeçalho, na abertura, no login, no Sobre, no favicon e no manifesto.
- **Importar extrato do banco** (OFX e CSV): confere cada movimento antes de gravar, sugere dar baixa em lançamentos em aberto, cria os novos já pagos ou recebidos, aprende a categoria, avisa de possível duplicata e reconhece movimentos já importados (reimportar não duplica). Entende CSV com colunas Débito/Crédito separadas, valores com sinal invertido (fatura de cartão) e arquivos em UTF-8 ou Windows-1252.
- **Limite de gasto por categoria**: limite mensal por categoria de débito (Cadastros), barras no Dashboard dos débitos e alertas de atenção (a partir de 80%) e de estouro.
- Links dos **Termos de Uso** e da **Política de Privacidade** na abertura e em Sobre.
- Backup com novo identificador do app, compatível com os backups da v1.0; o backup agora leva também os limites, os movimentos importados e as categorias aprendidas.
- Correções: lista de lançamentos que passava da largura em telas de 360 px, título do cabeçalho cortado e aviso de formulário na abertura.
- Os dados da v1.0 neste aparelho continuam valendo (mesmo armazenamento).

## v1.0 — criada em 01/11/2026 · modificada em 02/11/2026

Primeira versão do aplicativo (então chamado Fênix | Controle Financeiro).

- Débitos: cartão de crédito (compra parcelada com parcela atual, compra única e fatura), aluguel, energia, água, internet e outras despesas, com localização, recorrência e classificação (fixa, parcela, outra).
- Créditos: entradas recebidas e recebíveis previstos, recorrentes ou não, com confirmação integral, parcial, não recebido, adiar e nova previsão.
- Pergunta diária "Houve alguma entrada de capital hoje?" e resumo do dia.
- Dois saldos sempre separados: realizado (dinheiro disponível) e projetado (estimativa).
- Dashboard dos débitos e dos créditos, com filtros e todos os indicadores clicáveis.
- Barra de quitação do mês e barra de recebíveis previstos, com o próximo vencimento e o próximo recebimento.
- Fluxo de caixa: calendário financeiro, linha do tempo (dia, semana, mês, ano) e lista, com aviso de risco de saldo negativo.
- Análise de comprometimento da renda: percentual, divisão por tipo de obrigação, comparativo mês a mês e evolução.
- Extratos com filtros, exportação em CSV e PDF e impressão.
- Alertas com antecedência configurável.
- Saldo inicial, ajuste de saldo com histórico, ocultar valores, senha opcional do aparelho.
- Cadastros livres de categorias, localizações, instituições e cartões.
- Backup e restauração em JSON (esquema v1, com campo de origem externa para integrações futuras).
- Histórico de alterações de cada lançamento; nada é apagado ao editar ou cancelar.
- Manual e changelog dentro do app, para ler e baixar.
