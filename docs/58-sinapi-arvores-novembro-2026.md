# OrçaPro SINAPI | Árvores de composições de novembro de 2026

## Estado publicado em 11/12/2026

| Ambiente | Editor | Referência | Resultado |
| --- | --- | --- | --- |
| Desenvolvimento | [Gestão de Prédios](https://gestaodepredios.com.br/orcapro/) | 11/2026, revisão 1 | Duas etapas publicadas e verificadas |
| Produção | [OrçaPro](https://sistema.orcaproobras.com.br/orcapro/) | 11/2026, revisão 1 | Mesmo módulo de navegação, integrado ao editor próprio de produção |

Nos dois ambientes, novembro era o padrão para novos orçamentos na conferência. Para visualizar as árvores, abra **Catálogo SINAPI** em um orçamento com referência **11/2026**. Um orçamento de outubro continua com sua referência e seu agrupamento. A atualização não migrou projetos, substituiu serviços nem alterou preços, coeficientes ou fichas analíticas.

A mudança ficou no editor web do OrçaPro SINAPI. Não houve gravação no banco, mudança na API, no Infraestrutura, na Gestão Contratual ou no site comercial. Este registro descreve as publicações já realizadas. O envio da documentação ao GitHub não inclui o código do editor.

## Resultado da reorganização

| Etapa | Grupos realocados na etapa | Composições abrangidas na etapa | Grupos em Outros serviços | Composições em Outros serviços |
| --- | ---: | ---: | ---: | ---: |
| Diagnóstico inicial | — | — | 31 | 803 |
| Primeira publicação em desenvolvimento | 13 | 388 | 18 | 415 |
| Segunda etapa e resultado nos dois ambientes | 18 | 415 | 0 | 0 |

O catálogo final tem **10.757 composições em 173 cadernos e 1.127 famílias**. As duas etapas realocaram 803 composições únicas. Os acessos compartilhados levam ao mesmo código. A categoria **Outros serviços** fica oculta quando vazia e continua disponível para cadernos sem classificação.

### Destinos dos 31 cadernos

A tabela usa os nomes finais das categorias. Para a contagem, cada caderno aparece uma vez, mesmo quando tem mais de um acesso.

| Categoria | Primeira etapa | Segunda etapa |
| --- | --- | --- |
| Serviços preliminares e canteiro de obras | — | Montagem de gruas e cremalheiras, Supressão Vegetal |
| Terraplenagem, escavações e dragagem | Escoramento e Preparo de Fundo de Valas | Dragagem, Esgotamento de Vala e Rebaixamento do Lençol Freático |
| Fundações, contenções e lastros | Tubulões | Lastro |
| Estruturas de concreto, aço e madeira | Concreto Projetado, Concreto Protendido | Solda de Topo em Elementos de Aço |
| Esquadrias, vidros e ferragens | Brises | — |
| Revestimentos, pisos e forros | Peitoris e Chapins | Monocapa |
| Instalações hidrossanitárias | — | Reservatórios de Concreto e Metálicos, Rasgos e Fixações (também em elétricas e especiais) |
| Instalações elétricas, SPDA e dados | Energia Solar para Edificações | — |
| Instalações especiais, incêndio, gás e climatização | — | Sistemas Hospitalares - Pontos de Consumo |
| Pavimentação, drenagem e infraestrutura | Galerias com Aduelas de Concreto, Passeios de Concreto, Sinalização Horizontal Viária, Sinalização Vertical Viária | Asfalto, Dissipadores de Energia, Tratamentos Superficiais, Tunnel Liner, Usinagens |
| Urbanização, acessibilidade e paisagismo | Parquinhos e Equipamentos de Ginástica ao Ar Livre | Acessibilidade |
| Composições auxiliares e produção de materiais | Produção de Concreto | Peneiramento e Ensacamento de Areia em Obra, Produção de Concretos e Argamassas Utilizando Agregado Reciclado |

### Como localizar os serviços

- **Rasgos e Fixações** apresenta 60 serviços em hidrossanitárias, 23 em elétricas e 5 em instalações especiais. A categoria de entrada filtra as 88 composições.
- **Lastro** oferece 8 opções em fundações e 8 em pisos. Três servem aos dois usos, totalizando 13 códigos distintos.
- **Supressão Vegetal** também aparece em urbanização e paisagismo. **Caixas Enterradas** ganhou um atalho em drenagem e conserva o acesso original.
- **Passeios de Concreto** reúne 29 serviços em uma árvore com aplicação, execução, acabamento, resistência, preparo, espessura, armadura e unidade.
- **Pintura em Superfícies Metálicas** distingue pintura e repintura por superfície, tinta, camada, acabamento, aplicação e demãos. A retirada por hidrojateamento tem atalho para 107869.
- **Estacas Raiz** separa perfuração em rocha e diâmetro. Os códigos 102649 a 102652 saíram da referência. Conferir 107904 a 107907 antes de substituir, inclusive mobilização e preços de martelos e bits DTH 45826 a 45830 na UF e regime escolhidos. Os códigos 101182 a 101187 têm atalho para estacas escavadas com fluido estabilizante.
- **Tampas de caixas enterradas** distinguem formato, material, medida, altura e fornecimento. **CPVC** mostra local de instalação antes de DN e transição ou rosca. **Fundações rasas** distingue a inclusão de escavação para fôrmas nos códigos 96520 a 96527.
- **Soldas** reúne 80 variantes por ligação, junta, eletrodo, espessura e execução. **Usinagens** organiza 26 composições em sete tipos de mistura.

## Conferência e manutenção

A comparação entre as revisões 1 de outubro e novembro identificou 51 inclusões (107857 a 107907), 4 saídas e 273 alterações cadastrais ou analíticas entre códigos mantidos. Os marcadores de nova e alterada não consideram variações exclusivamente de preço. Esses marcadores foram preparados para essa comparação. A ativação das árvores depende do mês 11/2026, sem verificação do número de revisão. Revalidar as listas se a mesma competência for republicada.

A ordenação por código antes do agrupamento estabilizou os resultados quando o projeto carrega serviços em outra ordem. Os testes automatizados cobriram as 10.757 composições em ordem normal e inversa, com seleção única, e a renderização de 35 caminhos dos 31 cadernos. O controle de outubro manteve o agrupamento anterior das 10.710 composições, inclusive oito seleções ambíguas preexistentes. A verificação HTTP confirmou os arquivos entregues. Não houve validação visual em sessão autenticada nessa publicação.

### Identificação dos arquivos publicados

O módulo local `scripts/orcapro/catalog-november-2026.js` foi incorporado a cada editor. O campo `catalogNovemberSha256` dos dois manifestos registra `7ab8879e862bdb2cfee5fd1bfe24c31b3af11e16bebb81c853fcd72784ec670a`. Os editores completos diferem entre ambientes.

| Ambiente | SHA-256 de `orcapro-legacy/editor.html` |
| --- | --- |
| Desenvolvimento | `8252758dfed96f0e2b8bee807c94f39b135234a945df82d9f8260e35d2660842` |
| Produção | `6a79c5378304c15b7fdb49e45c261933c3b7c2cbc0e38637e58e3b260007ae58` |

Antes de uma futura reconstrução, conferir se o código usado inclui o módulo e sua integração em `scripts/orcapro/build-cloud-editor.mjs`. Para uma reversão autorizada, conferir primeiro se existem entregas posteriores. Recuperar o par `editor.html` e `manifest.json` do backup do próprio ambiente, preservando alterações posteriores, e verificar os hashes e a abertura do catálogo. O desenvolvimento teve duas etapas e o backup intermediário conserva a primeira.
