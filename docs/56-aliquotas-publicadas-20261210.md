# OrçaPro e Infraestrutura — alíquotas publicadas em 10/12/2026

## Estado dos ambientes

Este registro consolida as alterações tributárias já publicadas em 10/12/2026. A atualização deste documento não realiza uma nova implantação.

| Produto | Desenvolvimento | Produção | Estado |
| --- | --- | --- | --- |
| OrçaPro SINAPI | https://gestaodepredios.com.br/orcapro/ | https://sistema.orcaproobras.com.br/orcapro/ | Tabela anual, BDI e redutor atualizados nos dois ambientes |
| OrçaPro Infraestrutura | https://gestaodepredios.com.br/orcapro-infraestrutura/ | https://orcaproinfra.com.br/orcapro-infraestrutura/ | Tabela anual, BDI e redutor atualizados nos dois ambientes |

Gestão Contratual, site comercial e demais sistemas não integram esta alteração. As produções pertencem à conta de hospedagem de produção; o desenvolvimento permanece em conta separada. Conferir conta, domínio e destino antes de qualquer futura operação.

## Premissas finais de simulação

Valores solicitados pelo usuário como padrões da simulação, não como declaração de alíquotas legais definitivas:

| Exercício | CBS anual | IBS anual |
| --- | --- | --- |
| 2026 | 0,90% | 0,10% |
| 2027 | 10,40% | 0,10% |
| 2028 | 10,40% | 0,10% |
| 2029 | 10,50% | 1,95% |
| 2030 | 10,50% | 3,90% |
| 2031 | 10,50% | 5,85% |
| 2032 | 10,50% | 7,80% |
| 2033 em diante | 10,50% | 19,50% |

A referência nominal da CBS é 10,50%; a do IBS cheio é 19,50%, totalizando 30% no cenário completo. Em 2027 e 2028, a CBS anual da tabela é 10,40%: a referência de 10,50% não deve ser confundida com a alíquota daquele exercício. Esta tabela substitui a etapa inicial que adotava diretamente CBS de 10,50% em 2027. Os registros anteriores permanecem como histórico.

O redutor governamental padrão de **2027 é 39,70%**, correspondente a fator remanescente de **60,30%**. Quando a cumulação com redução setorial de 50% já é elegível no sistema, o fator remanescente conjunto é **30,15%**. Trata-se de fator aplicado à alíquota pertinente, não de uma alíquota tributária de 30,15%. Os demais exercícios conservam suas regras de redutor.

Permanecem as regras de elegibilidade, cumulação, créditos, combustíveis, depreciação e transição de ICMS/ISS. A precisão dos cálculos intermediários é preservada; arredondamentos seguem a apresentação existente.

## Abrangência e dados preservados

A atualização abrange a tabela da Reforma Tributária, padrões do BDI paramétrico, detalhado/exato e Simples Nacional, textos de referência, memórias e exportações alimentadas por esses cálculos.

Configurações reconhecidas como padrões antigos são atualizadas ao carregar; parâmetros personalizados, inclusive zero explícito, são preservados. A atualização não aplica automaticamente o BDI aos preços e não regrava orçamentos em lote. O exercício de 2026 mantém suas alíquotas anuais de 0,90% e 0,10%.

Na publicação de produção não houve consulta ou gravação direta em banco, migração, alteração de configuração ou reinício de API. Os arquivos foram preparados a partir de cópias atuais da própria produção, sem substituir o ambiente por um build completo do desenvolvimento. Foram publicados 12 arquivos (10 existentes e dois assets novos); outros 3.177 arquivos foram conferidos por SHA-256 e preservados. Módulos não tributários e dados embutidos do runtime Infraestrutura permaneceram idênticos.

## Evidências e limites da validação

As evidências abaixo pertencem à implementação/publicação anterior; não representam testes ou implantação executados por esta atualização documental.

- Desenvolvimento: validação dos padrões e das telas de Reforma Tributária e BDI, incluindo o fluxo de orçamento de teste, exercício de 2026 e parâmetros personalizados.
- Artefatos de produção: execução isolada dos motores/API e frontends dos dois produtos, cobrindo 2026–2037, três métodos de BDI, padrões salvos, personalizações, zero explícito e CSV.
- Regressão: resultados dos exemplos SINAPI preservados quando utilizadas explicitamente as premissas anteriores; catálogo SICRO, valores, prazo e módulos auxiliares do exemplo rodoviário comparados antes/depois.
- Conferência pública: cinco arquivos retornaram HTTP 200 por HTTPS com certificado validado e hashes iguais aos artefatos testados.
- Interface de produção: os dois editores carregaram até o aviso legal. Não foram criados orçamentos nem editados registros na validação final; portanto, não se declara uma validação completa de criação/exportação pela interface de produção.

Hashes SHA-256 dos principais artefatos públicos de produção:

| Artefato | SHA-256 |
| --- | --- |
| Editor SINAPI | `25af7207cfb42b8ea4e80ca3c386367d0bc4417d5002f506f0420b20069635d0` |
| Index Infraestrutura | `e10960da4125097daab73d9405c7a9cb1fa32be7044e5c89cad39dc4ea3296c4` |
| Bootstrap Infraestrutura | `debf7ed5eb4506c85c8266dff60f779c686a04b5bb6a4d3255f2a831773abfed` |

Recibos, cópias anteriores e evidências operacionais detalhadas permanecem no arquivo de trabalho privado. Não publicar credenciais, dados de orçamentos, backups ou detalhes privados de acesso no repositório público.

## Documentação no GitHub e futuras publicações

Esta entrega contém somente documentação, preparada sobre a versão corrente da main, preservando as alterações recentes e os registros da Gestão Contratual. É enviada em branch própria e PR em rascunho, com `[skip ci]`, sem atualizar main ou branches de implantação e sem alterar workflows.

Documentar o estado publicado **não sincroniza o código-fonte do GitHub com os ajustes seletivos feitos nos artefatos de produção**. Este documento não atesta equivalência integral de código ou de bytes entre GitHub, desenvolvimento e produção. As alterações locais de código pendentes não são incorporadas por esta entrega.

Antes de qualquer implantação futura, comparar o código e os artefatos com os destinos atuais e reconciliar estes ajustes tributários para evitar sua regressão. Não executar deploy geral, migrations, seeds, restauração de banco ou substituição de configuração como consequência desta atualização documental.
