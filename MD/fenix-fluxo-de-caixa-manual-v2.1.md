# Manual do usuário — Fênix | Fluxo de Caixa v{{VERSAO}}

Este manual mostra, passo a passo, como usar cada tela. Os exemplos usam a data de hoje como **02/11/2026** (e **06/11/2026** na parte de importação de extrato).

## 1. A ideia do aplicativo

O app mostra **quanto você tem, quanto deve, quanto vai receber e quando**. A regra principal é separar três coisas:

- **Realizado:** dinheiro que de fato entrou ou saiu.
- **Pendente:** conta ou recebimento que já deveria ter acontecido e ainda não foi confirmado.
- **Projetado:** movimento futuro esperado (só estimativa).

Por isso existem **dois saldos**, sempre no topo da tela:

| Saldo | O que é |
|---|---|
| **Saldo realizado** | Seu saldo inicial + o que você já recebeu − o que você já pagou. É o único que vale como "dinheiro disponível". |
| **Saldo projetado** | O saldo realizado + recebíveis previstos − débitos futuros e pendentes. É **estimativa**, nunca saldo do banco. |

O app **nunca marca nada como pago ou recebido sozinho**. Você sempre confirma.

## 2. Primeiro acesso

![Tela de abertura](img/01-abertura.png)

Na primeira vez o app pergunta:

1. **Como podemos te chamar?** Digite só o primeiro nome. Exemplo: `Cristiano`.
2. **Quanto você tem em conta hoje?** É o saldo inicial. Digite apenas os números: `800000` vira `R$ 8.000,00` (a máscara coloca vírgula e ponto sozinha). Exemplo: `80000` vira `R$ 800,00`.
3. **O saldo está negativo:** marque se você começa devendo ao banco.
4. **Data de referência do saldo:** o dia a que esse saldo se refere. Movimentos a partir dessa data entram na conta.
5. Toque em **Começar**.

![Tela de abertura preenchida](img/01b-abertura-preenchida.png)

Se você já tem um backup, toque em **Já tenho um backup — restaurar** e escolha o arquivo `.json`.

## 3. Conhecendo a tela

![Menu lateral](img/20-menu.png)

- **Topo:** menu (☰), alertas (sino), ocultar valores (olho) e seu avatar. O ponto verde mostra que o aparelho está online; amarelo significa offline (o app continua funcionando).
- **Barra de baixo:** Resumo, Débitos, o botão **+** no centro (novo lançamento), Fluxo e Mais.
- **Menu (☰):** todas as telas: Resumo, Dashboard dos Débitos, Dashboard dos Créditos, Fluxo de Caixa, **Contas**, **Faturas do cartão**, Lançar Débito, Lançar Crédito, Lançamentos, Extratos, **Importar extrato**, Comprometimento, Cadastros, Configurações e Sobre.

Todos os cartões e números do app são **clicáveis**: ao tocar, você abre a lista dos lançamentos que formam aquele valor.

## 4. Lançar um débito

Toque em **+** e depois em **Lançar débito** (ou use o menu).

![Lançar débito](img/02-debito-parcelado.png)

**Campos comuns a todos os débitos**

- **Categoria:** Cartão de crédito, Aluguel, Energia elétrica, Água, Internet, Condomínio, Financiamento, Empréstimo, Seguro, Telefonia, Assinaturas, Mensalidades, Impostos, Despesas pessoais ou Outras despesas. Você cria outras em **Cadastros**.
- **Descrição:** o nome que vai aparecer nas listas. Exemplo: `Notebook`.
- **Localização:** a qual imóvel ou estabelecimento a conta pertence (Residência, Escritório, Sítio…). Pode ficar em branco.
- **Como é esse débito?** **Único** (uma vez só), **Parcelado** ou **Recorrente** (repete todo período).
- **Valor** e **Vencimento:** digite o valor só com números e a data como `12112026` (vira 12/11/2026). O ícone de calendário ao lado abre um seletor.
- **Tipo de obrigação:** Despesa fixa, Parcela ou Outra obrigação. O app sugere sozinho (recorrente de valor fixo = fixa; parcelado = parcela) e você pode trocar. Esse tipo alimenta a análise de comprometimento da renda.
- **Observações:** texto livre.

**Cartão de crédito**

1. Se ainda não tem cartão, abra **+ Cadastrar novo cartão**, digite o nome (`Nubank`) e a instituição, e toque em **Cadastrar cartão**.
2. Em **O que você está lançando?** escolha **Compra individual** ou **Fatura do cartão**. Se você lançar a fatura de um mês, as compras do mesmo cartão que vencem nesse mês deixam de ser somadas, para o mesmo gasto não contar duas vezes. Depois de salvar a fatura, o app abre a tela dela para você detalhar as compras (veja a próxima seção).
3. Em compra, informe a **Data da compra**.

**Compra parcelada** (exemplo: notebook em 10x de R$ 200,00, você está na parcela 5)

1. Marque **Parcelado**.
2. Escolha **Informar por: Valor da parcela** (ou **Valor total**; nesse caso o app divide e ajusta os centavos na última parcela).
3. **Valor da parcela:** `20000` (R$ 200,00).
4. **Quantas parcelas foram contratadas?** `10`.
5. **Qual parcela está sendo registrada?** `5`.
6. **Qual a data de vencimento da parcela registrada?** `12/11/2026`.

![Prévia das parcelas](img/02b-debito-previa.png)

O app mostra a prévia: **6 parcelas** (5/10 até 10/10), cada uma no mesmo dia dos meses seguintes. As parcelas anteriores (1 a 4) **não** são lançadas. Toque em **Salvar débito**.

**Recorrente** (exemplo: aluguel de R$ 1.600,00 todo dia 12)

![Débito recorrente](img/03-debito-recorrente.png)

1. Marque **Recorrente**.
2. **Periodicidade:** diária, semanal, quinzenal, mensal, bimestral, trimestral, semestral ou anual.
3. **Primeiro vencimento:** define o dia de vencimento (`12/11/2026`). Em meses curtos o app usa o último dia do mês.
4. **Data de encerramento:** opcional. Em branco, o app mantém gerando os próximos lançamentos.
5. **Valor:** **Fixo** ou **Variável (estimado)**, como a conta de luz. No variável, o valor digitado é a estimativa e você corrige quando a conta chegar.

Os lançamentos futuros entram como **previstos**. Se você tentar lançar um débito idêntico a outro (mesma descrição, valor e vencimento), o app avisa sobre a possível duplicidade.

## 5. Fatura do cartão: abrir e detalhar as compras

Para ter **controle imediato**, lance a fatura pelo **valor bruto** e vá detalhando as compras quando puder. O valor bruto é o que conta no saldo, no comprometimento e nos extratos; as compras só mostram **de onde veio** cada gasto, sem somar de novo.

**1. Lançar a fatura.** Menu → **Lançar Débito** → categoria **Cartão de crédito** → escolha o cartão → **O que você está lançando? Fatura do cartão** → valor e vencimento.

![Lançando a fatura](img/34-lancar-fatura.png)

Ao salvar, o app abre a **tela da fatura**. Ela também fica em **Menu → Faturas do cartão** e, em **Lançamentos**, o botão **Abrir fatura (compras)** no detalhe de qualquer fatura.

![Fatura recém-lançada](img/35-fatura-vazia.png)

**2. Adicionar compras.** Toque em **+ Adicionar compra** e preencha:

- **Data da compra**.
- **De onde veio (estabelecimento)**: o app sugere os que você já usou e já escolhe a categoria que você usou da última vez.
- **Por que veio (categoria)**: alimenta o limite de gasto.
- **Valor**.
- **Compra parcelada** (opcional): total de parcelas e a parcela desta fatura. Aqui o formato é **total/atual**: **10/03** é a 3ª de 10 parcelas, e o valor é o da parcela cobrada nesta fatura.
- **Observação** (opcional).

![Adicionando uma compra](img/36-adicionar-compra.png)

![Compra parcelada](img/37-compra-parcelada.png)

Use **Salvar e outra** para lançar várias compras seguidas: o formulário continua aberto e mantém a data da última.

**3. Acompanhar.** A barra mostra quanto da fatura já foi detalhado e quanto **falta detalhar**. Abaixo, o resumo **por categoria** (com o que ainda está como "Não detalhado") e a lista de compras, que você pode **editar** ou **remover** (o histórico é mantido). Compras que você lançou à parte nesse mesmo cartão e mês também contam como detalhadas.

![Fatura detalhada](img/38-fatura-detalhada.png)

Se os itens somarem **mais** que a fatura, o app avisa para você conferir o valor da fatura ou os itens.

**Limites por categoria.** As compras da fatura entram no limite do **mês da compra** (uma compra de 20/11 conta em novembro, mesmo que a fatura venza em dezembro). As parcelas **a partir da 2ª** contam no mês em que são cobradas. A parte ainda não detalhada fica na categoria da própria fatura, no mês do vencimento, então nada some nem conta duas vezes.

**4. Pagar a fatura.** Toque em **Pagar fatura**: é uma baixa só, como em qualquer débito. A saída de dinheiro é o pagamento da fatura; as compras não geram saída.

**E se pagar só uma parte?** Escolha **Foi parcial (o restante continua pendente)**. A fatura passa a mostrar quanto já foi pago e quanto falta.

![Fatura paga parcialmente](img/39-fatura-parcial.png)

Para levar o que sobrou para a próxima fatura, toque em **Rolar saldo para a próxima**:

![Rolando o saldo](img/40-rolar-saldo.png)

- A fatura atual é encerrada no valor que você pagou.
- O saldo (mais os **juros e encargos** do rotativo, se você informar) vai para a fatura do novo vencimento: se ela já existir, é somada a ela; se não, é criada.
- Na nova fatura aparecem os itens **Saldo da fatura de…** e **Juros e encargos**. O saldo rolado não conta de novo nos limites; os juros contam em "Juros e encargos".

![Fatura com saldo rolado](img/41-fatura-rolada.png)

A lista **Faturas do cartão** mostra todas, com vencimento, situação e o quanto cada uma já foi detalhada.

![Lista de faturas](img/42-faturas.png)

## 6. Lançar um crédito (entrada de dinheiro)

![Crédito previsto](img/04-credito-previsto.png)

1. **Esse dinheiro…:** **Já entrou (recebido)** ou **Ainda vai entrar (recebível previsto)**. Um recebível previsto **não** soma no saldo realizado.
2. **Valor** e **Data do recebimento** (ou data prevista).
3. **Origem do recurso:** de onde veio. Exemplos: `Salário`, `Cliente João`, `Venda balcão`. O app lembra as origens já usadas.
4. **Categoria do crédito** e **Descrição complementar** (opcional).
5. **Como esse recebimento acontece?** **Uma vez só**, **Parcelado** (várias parcelas a receber) ou **Recorrente** (diário, semanal, quinzenal, mensal…).
6. **O valor a receber é fixo ou variável?** Quando o dinheiro ainda vai entrar (ou é parcelado/recorrente), o app pergunta:
   - **Fixo (combinado):** o valor lançado é o que você espera receber.
   - **Variável (estimado):** o valor lançado é só uma estimativa. Nas listas aparece **valor estimado** e, na hora de receber, o app pede o **valor real**. A diferença para a estimativa fica registrada no histórico.

![Crédito parcelado](img/43-credito-parcelado.png)

### Recebível parcelado

Marque **Parcelado**, informe em **quantas parcelas**, se o valor digitado é **da parcela** ou **o total** e **qual parcela** está lançando. O app mostra a prévia e cria todas as parcelas como **recebíveis previstos**, uma por vencimento. As parcelas aparecem no formato **total/atual** (`06/01` = 1ª de 6).

Exemplo: serviço de manutenção em 6 vezes de `500,00`, a partir de `15/12/2026`, valor **variável**. Entram 6 recebíveis previstos (dezembro a maio).

### Recebível recorrente (diário, semanal, mensal…)

Marque **Recorrente**, escolha a **periodicidade** e, se quiser, a data final. Cada ocorrência entra como recebível previsto no fluxo de caixa. Exemplo de salário: **Ainda vai entrar**, valor `300000`, data `05/12/2026`, origem `Salário`, **Recorrente**, **Mensal**.

![Crédito recorrente](img/05-credito-recorrente.png)

### Receber um valor variável

Em **Receber**, o app avisa que o valor é variável e, quando já existem recebimentos anteriores do mesmo parcelamento ou da mesma recorrência, mostra a **média dos últimos recebimentos** para ajudar a estimar os próximos. Informe o valor real; o saldo realizado só muda nesse momento.

![Baixa de valor variável](img/45-baixa-variavel.png)

![Recebíveis estimados](img/44-recebiveis-estimados.png)

> **Previsão de caixa.** Os recebíveis previstos entram no **saldo projetado** e no **fluxo de caixa**, mas nunca no saldo realizado.

Você pode lançar **quantas entradas quiser no mesmo dia**. Use **Salvar e lançar outro** para repetir mais rápido.

No **Resumo**, o app pergunta todo dia: **"Houve alguma entrada de capital hoje?"** Toque em **Sim, lançar entrada** ou **Não houve**.

## 7. Resumo do dia

![Resumo](img/06-resumo.png)

Mostra o que **vence hoje**, o que **precisa ser pago** (vencidos e de hoje), o que está **previsto para receber hoje**, o que **entrou hoje** e o que **saiu hoje**.

### Barras de evolução

![Barras de evolução](img/06b-barras.png)

- **Quitação do mês:** quanto do total de débitos do mês já foi pago. Pagamento parcial conta só o valor pago. Abaixo da barra aparece o **próximo vencimento** (descrição, valor, data e "faltam X dias"). A cor avisa: verde longe, amarelo perto (conforme a antecedência dos alertas) e vermelho vencido.
- **Recebíveis previstos do mês:** quanto do que estava previsto para receber no mês já foi **realmente recebido**. O previsto nunca preenche a barra até você confirmar. Abaixo, o **próximo recebimento previsto**.

Toque em qualquer barra para ver a lista detalhada.

## 8. Dashboard dos débitos

![Dashboard dos débitos](img/07-dash-debitos.png)

- **Débitos por período:** hoje, semana, mês e ano.
- **Filtros:** categoria, localização, cartão ou instituição, situação e período.

![Situação do mês](img/07b-dash-debitos-mes.png)

- **Situação financeira do mês:** total de débitos, quitados, pendentes, vencidos, percentual de quitação e **o que falta quitar**. Use as setas para trocar de mês.
- **Limites de gasto do mês:** para cada categoria que tem limite, uma barra mostra quanto do limite as obrigações do mês já ocupam, quanto ainda cabe e quanto já foi pago (veja a seção "Limite de gasto por categoria").
- Há um atalho para a análise de comprometimento da renda.

## 9. Dashboard dos créditos

![Dashboard dos créditos](img/08-dash-creditos.png)

Mostra **separadamente** o que foi recebido e o que é previsto (hoje, semana, mês e ano), além de total pendente de recebimento, recebido parcialmente e inadimplido. Esses dois grupos nunca se misturam.

## 10. Fluxo de caixa

O Fluxo tem três visões, nas abas **Calendário**, **Linha do tempo** e **Lista**.

Na parte de cima ficam os cartões: **Disponível agora (realizado)**, **Comprometido no mês**, **Previsto a receber no mês** e **Poderá sobrar no fim do mês** (estimativa). Um aviso mostra se algum dia do mês fica com saldo projetado negativo.

### Calendário

![Calendário financeiro](img/09-calendario.png)

Cada dia mostra as **entradas** (verde), as **saídas** (vermelho) e, embaixo, o **saldo projetado** ao fim do dia. Valores **previstos** aparecem em itálico com traço; os realizados, em negrito. Dias com saldo projetado **negativo** ficam em vermelho, e o dia de hoje fica marcado. Use as setas para mudar de mês.

No exemplo, o dia 10 tem dinheiro entrando, mas no dia 12 vencem várias contas e o saldo projetado fica negativo.

### Detalhe do dia

![Detalhe do dia](img/10-dia.png)

Toque em um dia para ver entradas, saídas, saldos e todos os lançamentos dele. Em cada um, o botão **Pagar** (ou **Receber**) confirma na hora. Embaixo, **+ Débito** e **+ Crédito** já abrem o lançamento com aquela data.

### Linha do tempo

Mostra o saldo projetado por **dia, semana, mês ou ano**. Deslize para ver meses anteriores e futuros.

## 11. Comprometimento da renda

![Comprometimento da renda](img/11-comprometimento.png)

Responde: **quanto da minha renda do mês já está comprometido?**

- Escolha a **base da renda**: **Recebida**, **Prevista** ou **Total (recebida + prevista)**. O app diz qual está usando.
- O **percentual** aparece com a faixa: **Saudável** (até 50%), **Atenção** (até 70%) ou **Crítico** (acima). Toque em **Mudar faixas** para ajustar.
- Mais abaixo: a divisão por tipo (**despesas fixas, parcelas, outras obrigações**), o **comparativo com os meses anteriores** e a **evolução das despesas**.
- Parcelas e faturas contam uma única vez. Sem renda no mês, o app avisa em vez de mostrar um percentual enganoso.

## 12. Lista de lançamentos, detalhe e baixas

![Lista de lançamentos](img/12-lista.png)

A lista tem as abas **Todos / Débitos / Créditos**, **Mais filtros** (situação, categoria, período, "somente em aberto" e busca por texto) e o botão **Pagar/Receber** em cada linha. As situações são:

- **Débitos:** Previsto, Pendente, Pago parcialmente, Quitado, Vencido, Cancelado.
- **Créditos:** Previsto, Recebido parcialmente, Recebido, Pendente, Inadimplido, Cancelado.

Toque em uma linha para abrir o detalhe.

![Detalhe do lançamento](img/13-detalhe.png)

No detalhe você vê todos os dados, os pagamentos já feitos e o **Histórico de alterações**. Os botões:

- **Registrar pagamento / recebimento**
- **Adiar:** muda a data.
- **Não recebido** (créditos): o valor deixa de entrar na projeção e, passada a data, fica como inadimplido.
- **Nova previsão do saldo** (créditos): o que faltou receber vira um novo recebível previsto.
- **Editar:** descrição, valor, data, categoria, localização e observações.
- **Mudar valor daqui pra frente** e **Encerrar recorrência** (lançamentos recorrentes). Só mexem no que ainda está em aberto.
- **Cancelar lançamento:** o lançamento sai dos saldos, mas o histórico fica guardado e você pode **Reabrir**.

### Registrar um pagamento

![Registrar pagamento](img/14-pagamento.png)

1. **Data real do pagamento:** não pode ser futura.
2. **Valor efetivamente pago:** já vem com o que falta; altere se pagou outro valor.
3. **O que aconteceu?** **Quitei** (este é o valor final) ou **Foi parcial** (o restante continua pendente).
4. **Comprovante:** foto ou print, opcional.
5. **Observação:** opcional. Toque em **Confirmar**.

Ao confirmar, o **saldo realizado** diminui (no pagamento) ou aumenta (no recebimento). O projetado só se ajusta pela diferença.

## 13. Extratos

![Extratos](img/15-extrato.png)

Escolha o período (**dia, semana, mês, ano ou intervalo personalizado**) e abra **Mais filtros** para filtrar por categoria, localização, instituição, origem do crédito, tipo de despesa e situação. O extrato traz data, descrição, categoria, origem ou destino, valor, tipo, situação e vencimento ou recebimento, com os **totais de entradas, saídas e o resultado**.

Botões: **CSV** (para planilha), **PDF** e **Imprimir**.

## 14. Contas e transferências entre contas

Cadastre as suas contas (Nubank, Mercado Pago, Bradesco, Itaú, Uber Conta, Inter, BV, dinheiro em espécie…) e o app passa a mostrar **quanto há em cada uma**. Menu (☰) → **Contas**.

![Tela Contas vazia](img/27-contas-vazio.png)

**1. Cadastrar a conta.** Toque em **+ Nova conta**, escreva o nome e, se quiser, o **saldo que ela tinha na data de referência** do seu saldo. Esse valor é somado ao saldo total. (Também dá para fazer isso em Cadastros → Contas e instituições financeiras.)

![Cadastro da conta](img/28-conta-cadastro.png)

**2. Dizer de qual conta é cada movimento.** Ao lançar um débito, um crédito ou registrar um pagamento ou recebimento, escolha a **conta** (é opcional). O saldo de cada conta é calculado sozinho a partir disso. O que não tem conta aparece em **Sem conta definida**, e o total geral nunca muda por causa disso.

![Contas com saldos](img/29-contas.png)

**3. Transferir entre contas.** Toque em **Transferir entre contas**:

![Transferir](img/30-transferir.png)

- **Conta de origem** e **conta de destino** (precisam ser diferentes).
- **Valor** e **data** (não pode ser futura).
- **Taxa** (opcional), se o banco cobrou alguma.

![Contas depois da transferência](img/31-contas-depois.png)

Como funciona a contabilidade:

- A transferência é só **dinheiro mudando de lugar**. Ela **não é entrada nem saída**: não entra nos extratos, nos dashboards, nos limites nem no comprometimento da renda. O saldo total continua igual.
- A **taxa**, se houver, é uma **despesa de verdade**: sai da conta de origem, além do valor transferido, e entra em **Tarifas bancárias**.
- Se o saldo da conta de origem for menor que o valor, o app avisa antes de transferir.
- **Cancelar** uma transferência desfaz tudo: os saldos voltam ao que eram e a taxa também é cancelada.

**Extrato da conta.** Em **Ver extrato**, cada conta mostra os seus movimentos e as transferências, com o saldo depois de cada um.

![Extrato da conta](img/32-extrato-conta.png)

**Na importação de extrato**, escolha de qual conta é o arquivo. Um movimento como "PIX enviado para o Inter" pode ser marcado como **Transferência para outra conta minha**, em vez de despesa. Se você importar também o extrato da outra conta, a mesma transferência não é duplicada.

![Importando uma transferência](img/33-importar-transferencia.png)

## 15. Dívidas e acordos (parcelas com pessoas)

Use quando você **deve** a alguém, ou alguém **vai te pagar**, em parcelas combinadas. Menu → **Dívidas e acordos** → **+ Novo acordo**.

![Novo acordo](img/46-novo-acordo.png)

1. **Qual é o acordo?** **Eu devo (vou pagar)** ou **Vão me pagar (a receber)**.
2. **Com quem?** O nome da pessoa. Exemplo: `Manoela`.
3. **Valor total do acordo.** Exemplo: `1.000,00`.
4. **Como são as parcelas?** Informe o **valor de cada parcela** (`100,00`) ou **em quantas parcelas**. Se o total não dividir certinho, a última parcela leva o que sobra.
5. **Vencimento da 1ª parcela.** As demais seguem todo mês.
6. **Forma de pagamento combinada:** Pix, em mãos (dinheiro), Pix ou em mãos, ou a combinar. Serve de lembrete.
7. **Conta** (opcional) e **observações**.

O app mostra a prévia e, ao criar, gera todas as parcelas: se você deve, viram **débitos** (categoria **Dívidas e acordos**); se vão te pagar, viram **recebíveis previstos** (categoria **Acordos a receber**).

![Acordo com a primeira parcela paga](img/48-acordo-pago.png)

### Acompanhar e pagar

A tela do acordo mostra o **valor do acordo**, **quanto já foi pago (ou recebido)**, **quanto falta**, a barra de quitação, a última parcela e, se houver, o valor atrasado. O botão **Pagar a próxima parcela** (ou **Receber**) abre a baixa: informe a **data real**, o **valor** e a **conta de onde saiu** (sua conta do Pix ou **Espécie**, se foi em mãos). Anote "Pix" ou "em mãos" na observação e, se quiser, anexe o comprovante.

![Lista de acordos](img/49-acordos.png)

- Cada parcela é um lançamento comum: aparece na lista, no calendário e no fluxo de caixa, e só mexe no saldo realizado quando você registra o pagamento.
- A tela **Dívidas e acordos** soma tudo o que você deve e tudo o que têm a te pagar, com o valor já vencido.
- **Cancelar acordo** cancela as parcelas ainda sem pagamento; o que já foi pago ou recebido continua registrado. **Reabrir acordo** desfaz.
- Para adiar ou mudar o valor de uma parcela, abra-a na lista (**Adiar** ou **Editar**).

## 16. Importar extrato do banco

Em vez de digitar tudo, você pode trazer o extrato do banco. Menu (☰) → **Importar extrato**.

![Importar extrato](img/22-importar-inicio.png)

1. Baixe o extrato no app ou no site do seu banco, em **OFX** (o melhor formato) ou **CSV**.
2. Toque em **Arquivo do extrato** e escolha o arquivo. Se for **fatura de cartão** cujos valores positivos são compras, marque **Neste arquivo, valores positivos são saídas** antes de escolher o arquivo (dá para marcar depois também).

Nada é gravado ainda. O app lê o arquivo e mostra cada movimento para você conferir:

![Conferindo o extrato](img/23-importar-conferir.png)

![Lista de movimentos](img/23b-importar-lista.png)

Escolha, no alto, **de qual conta é o extrato** (opcional, mas necessário para marcar transferências). Cada movimento recebe uma etiqueta e uma sugestão:

| Etiqueta | O que significa | Sugestão |
|---|---|---|
| **Parece já lançado** | Existe um débito ou crédito em aberto com o mesmo valor e data próxima | **Dar baixa** nele (registra o pagamento ou recebimento) |
| **Confira** | Existem lançamentos parecidos, mas não iguais | Você escolhe: dar baixa em um deles ou lançar como novo |
| **Novo** | Não existe nada parecido | **Lançar como novo, já pago ou recebido**, na categoria sugerida |
| **Possível duplicata** | Você já registrou um pagamento ou recebimento igual naquele dia | **Ignorar**, para não contar duas vezes |
| **Já importado** | Esse movimento já veio de uma importação anterior | Nada a fazer |
| **Data futura** | O app só registra o que já aconteceu | Ignorar |

Em cada movimento você pode trocar o **O que fazer** (dar baixa em um lançamento, lançar como novo ou ignorar) e, nos novos, escolher a **Categoria**. O app aprende: da próxima vez, um movimento parecido já vem com a categoria que você escolheu.

Quando estiver tudo certo, toque em **Importar agora** e confirme.

![Confirmando](img/24-importar-confirmar.png)

Depois de importar:

- As baixas e os novos lançamentos mudam o **saldo realizado**. Os movimentos marcados como "ignorar" não são perguntados de novo.
- Importar o **mesmo arquivo de novo** não duplica nada: o app reconhece os movimentos.
- Movimentos realizados **anteriores à data de referência do saldo** também contam: o saldo e o calendário passam a começar no dia em que o movimento aconteceu. Se o saldo do app não bater com o do banco no fim, use **Ajustar saldo** (Configurações).

**Dicas:** importe a partir do dia em que você começou a usar o app, e confira sempre a coluna de valores (positivo/negativo) no primeiro arquivo de cada banco.

## 17. Cadastros

![Cadastros](img/16-cadastros.png)

Aqui você cria e edita, sem mexer na estrutura do app (e define o **limite mensal** das categorias de débito): **categorias de débito**, **categorias de crédito**, **localizações**, **instituições financeiras** e **cartões**. As categorias padrão do app e qualquer item que já tem lançamentos não podem ser excluídos (para não perder histórico), mas podem ser renomeados.

### Limite de gasto por categoria

![Definindo o limite](img/21-limite-cadastro.png)

Em **Cadastros → Categorias de débito → Editar**, preencha **Limite de gasto mensal (opcional)**. Exemplo: `Despesas pessoais`, limite de `R$ 100,00` (digite `10000`). Deixe em branco para não ter limite.

O app soma as **obrigações do mês** da categoria (pagas e a pagar, sem contar duas vezes compra e fatura) e compara com o limite:

![Limites no dashboard](img/25-limites-dashboard.png)

- **Dentro do limite:** abaixo de 80%.
- **Atenção:** de 80% até 100%. O app avisa no sino.
- **Estourou:** acima de 100%. Alerta em vermelho.

![Alerta de limite](img/26-alerta-limite.png)

As barras ficam no **Dashboard dos débitos** e são clicáveis: ao tocar, você vê os lançamentos daquela categoria no mês.

## 18. Configurações

![Configurações](img/17-config.png)

- **Nome** exibido no app.
- **Saldo inicial** e **Ajustar saldo:** se o saldo do banco for diferente do saldo do app, informe o valor real. O app cria um lançamento "Ajuste de saldo" com histórico, sem apagar nada.
- **Alertas e análise de renda:** quantos dias antes do vencimento o app avisa, qual a renda base padrão e as faixas do comprometimento (débitos próximos, vencidos, recebimentos do dia e não confirmados, parcelas futuras, comprometimento excessivo e saldo projetado negativo).
- **Senha do aparelho:** opcional. Protege o acesso ao app e bloqueia sozinho depois de 1, 5, 15 ou 30 minutos fora da tela (você escolhe). Ela não criptografa os dados guardados no aparelho. **Sem a senha não há como abrir os dados**, então guarde um backup.
- **Backup:** **Exportar** baixa um arquivo `.json` com tudo. **Importar** restaura. O arquivo traz a versão do esquema e um campo de origem externa em cada lançamento, preparado para conversar no futuro com outros apps Fênix (Precificação Pro, Recibo Pro e Gestor de Contratos).
- **Apagar tudo:** exige digitar **APAGAR** para liberar o botão.

## 19. Ocultar valores

![Valores ocultos](img/18-ocultos.png)

Toque no **olho** no topo: todos os valores em reais viram `•••••`, inclusive saldos e barras. Datas e descrições continuam visíveis. A escolha fica valendo enquanto você navega, até tocar de novo.

## 20. Sobre, Changelog e Manual

![Sobre](img/19-sobre.png)

Em **Sobre** ficam a versão do app e do Livro das Regras, onde os dados ficam guardados, os links dos **Termos de Uso** e da **Política de Privacidade**, o **Changelog** e este **Manual** (para ler e baixar em `.md` ou `.pdf`).

## 21. Conta, login e onde ficam seus dados

Na **v1.7** o app passou a usar o **Fênix Core** (o núcleo comum dos apps Fênix). Isso traz **login** e a opção de **guardar os dados na nuvem**, para usar o mesmo Fluxo de Caixa em mais de um aparelho. Você escolhe:

- **Continuar sem conta (só neste aparelho)** — o jeito de antes: nada sai do aparelho e o app funciona sem internet. Faça **backup** com frequência (Configurações → Backup → Exportar). Limpar os dados do navegador apaga tudo.
- **Entrar ou criar conta + guardar na nuvem** — seus dados ficam ligados à sua conta e **sincronizam entre aparelhos**, em tempo real. Sem internet, o app continua funcionando e envia o que mudou quando a conexão volta.

![Tela de login](img/50-login.png)

**Como entrar.** Na primeira abertura aparece a tela de login: informe e-mail e senha e toque em **Entrar**, ou em **Criar conta** (mínimo de 6 caracteres). **Esqueci a senha** envia um e-mail de redefinição. O botão **Entrar com Google** só aparece para quem tem a **licença definitiva** (regra da Fênix).

![Onde guardar](img/51-onde-guardar.png)

**Onde guardar.** Depois do login o app pergunta: **na nuvem** (recomendado) ou **só neste aparelho**. Dá para mudar depois em **Configurações → Conta e armazenamento**. Ao passar para a nuvem, os dados do aparelho são enviados; ao voltar para o aparelho, a sincronia é desligada e o que você registrar daí em diante fica só aqui.

![Conta e armazenamento](img/52-conta.png)

**O indicador no topo** mostra *Online · sincronizado*, *sincronizando…*, *offline* ou *erro ao sincronizar*. Em **Sobre** aparece o selo de versões (ex.: `v1.7 | c 6.8`: versão do app e versão do Core) e o botão **Compartilhar**.

**O que sincroniza.** Lançamentos, recorrências, contas, cartões, transferências, acordos, ajustes, histórico, itens importados do extrato e suas configurações. A **senha de bloqueio do app** é só deste aparelho e **não** vai para a nuvem.

**Dois aparelhos ao mesmo tempo.** Se o mesmo registro for alterado nos dois, vale a alteração mais recente (por registro). Mantenha a hora do aparelho certa.

**Teste de 15 dias.** O uso é integral e gratuito por **15 dias a partir do primeiro acesso**. Com conta, a data é gravada pelo servidor ao criar a conta; sem conta, é contada no próprio aparelho (limpar os dados do navegador reinicia essa contagem). Um aviso amarelo mostra os dias restantes.

**Licença.** Se o teste acabar ou a licença da sua conta estiver vencida, o app entra em **somente leitura**: você consulta tudo e exporta backup, mas não cria, edita nem apaga até regularizar. Nada é apagado por isso.

**Backup.** O app lembra de fazer backup quando passam mais de 7 dias sem cópia, mesmo usando a nuvem.

**Tema e preferências.** Em **Sobre → Preferências** você escolhe o **tema** (Automático, Claro ou Escuro), **Reduzir animações** e **Som de abertura**.

![Tema escuro](img/53-escuro.png)

**Primeiras informações.** Na primeira abertura o app pede seu primeiro nome, o saldo inicial e, se quiser, o **CNPJ** (os dados da empresa são buscados sozinhos). O CNPJ é usado só para notas e recibos.

**Sair da conta** e **Excluir minha conta** ficam em Configurações → Conta e armazenamento. Para excluir é preciso digitar **APAGAR** e a senha. Os dados deste aparelho continuam nele.

Se o Fênix Core não puder ser carregado (sem internet e sem cópia guardada), o app abre normalmente em modo **só neste aparelho**.

## 22. Empréstimo no cartão

Na **v2.0** dá para registrar a modalidade em que você **usa o limite do cartão para receber dinheiro na conta** e paga em parcelas na fatura. Exemplo: cai **R$ 1.000,00** na conta e você paga **10 × R$ 112,00** no cartão.

![Empréstimo no cartão](img/55-emprestimo-novo.png)

Vá em **Dívidas e acordos → + Empréstimo no cartão** e informe: o **cartão**, o **valor que caiu na conta**, a **conta** que recebeu, a **data**, o **número de parcelas**, o **valor de cada parcela** e o **vencimento da 1ª parcela**. Antes de salvar, o app mostra o resumo: quanto entra, quanto sai do cartão, os **juros** e a **taxa mensal efetiva**.

![Detalhe do empréstimo](img/56-emprestimo-detalhe.png)

O que o app cria, tudo ligado:

- **Entrada de R$ 1.000,00** na conta, na categoria *Empréstimos recebidos*. Ela aumenta o saldo, mas **não conta como renda** na análise de comprometimento.
- **10 parcelas de R$ 112,00** como compras parceladas no cartão, que entram nas faturas dos meses seguintes e no fluxo projetado (categoria *Empréstimo*).
- **Juros = total das parcelas − valor recebido** (R$ 1.120,00 − R$ 1.000,00 = **R$ 120,00**, cerca de **2,12% ao mês**).
- O saldo devedor aparece em **Dívidas e acordos**, com a barra de progresso e a opção de pagar a próxima parcela.

Cancelar o empréstimo cancela as parcelas ainda sem pagamento. O dinheiro que já entrou na conta continua registrado. Se a fatura do mês já tiver sido lançada, a parcela dentro dela não é somada duas vezes (regra das faturas).

## 23. Instalar no celular e usar sem internet

Na **v1.9** o app virou um **PWA instalável**: tem *manifesto* (nome, ícone e cores) e *service worker* (guarda o app no aparelho). Resultado: ícone na tela inicial, abertura em tela cheia e **uso sem internet** depois da primeira visita.

![Instalar no celular](img/54-instalar.png)

- **Android (Chrome):** abra o endereço do app, toque no menu **⋮** e em **Instalar app** (ou **Adicionar à tela inicial**). Se o navegador oferecer, aparece também o botão **Instalar o app** em *Configurações → Instalar no celular*.
- **iPhone (Safari):** toque em **Compartilhar** e em **Adicionar à Tela de Início**.
- **Primeira abertura:** precisa de internet, para o app e o Fênix Core ficarem guardados. Depois disso abre mesmo offline.
- **Atualizações:** quando há versão nova, o app baixa sozinho e avisa *"Nova versão baixada. Feche e abra o app para atualizar."* Seus dados não são apagados.
- A instalação exige endereço seguro (**https**), como o do GitHub Pages. Abrindo o arquivo direto do aparelho (`file://`) o app funciona, mas sem instalação.

## 24. Dúvidas comuns

- **O saldo realizado não bate com o banco.** Use **Ajustar saldo**. O app registra o ajuste.
- **Lancei a fatura e a compra e o total não dobrou.** Correto: compra do mesmo cartão e mês de uma fatura lançada não é somada duas vezes.
- **Mudei de celular, como levo meus dados?** Entre com a mesma conta e escolha a nuvem: tudo chega sozinho. Sem conta, exporte o backup no antigo e importe no novo.
- **Esqueci a senha do aparelho.** Só é possível apagar tudo e restaurar um backup.
- **O valor que recebo muda a cada vez.** Lance como **Variável (estimado)**; na hora de receber, informe o valor real.
- **Um recebimento não veio.** Abra o lançamento e toque em **Não recebido** ou **Nova previsão do saldo**.

---

**Fênix Soluções Tecnológicas**
