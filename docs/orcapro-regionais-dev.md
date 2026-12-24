# OrçaPro • Catálogos regionais e manual 1.2.0

O desenvolvimento dispõe de seis catálogos adicionais. Esta consolidação no GitHub preserva a versão de desenvolvimento em [pacote opcional](../scripts/orcapro/regional-dev/README.md). Não houve implantação por este registro.

## Orçamentista

Em **Catálogos outros bancos**, escolha banco, edição e regime. Localize um serviço por grupo, família e fatores ou por código. Consulte o analítico, produtividade, memória tributária e créditos por exercício. Indique quantidade e etapa para incluir. Os menus Insumos e Composições permitem filtrar por fonte. A cópia própria pode ser adaptada pelo editor, com sincronização da biblioteca privada.

Em um orçamento misto, o preço, a unidade, os encargos e a origem de cada item são preservados. Não há equivalência automática de insumos entre bancos. A alteração da UF SINAPI não converte os preços regionais. A edição escolhida afeta novas inclusões, sem reprecificar as existentes.

## Administrador

Em **Base de dados → Gerenciador de Referências Regionais**, informe competência, revisão e base de comparação. Selecione os arquivos da mesma edição de uma só vez.

| Fonte | Conjunto |
| --- | --- |
| SEINFRA/CE | Quatro planilhas de insumos e composições dos dois regimes |
| ORSE/SE | TXT de período, serviços, insumos, preços, composições e equipamentos |
| EMOP/RJ | RAR ou seis planilhas COMP, DIPR, ELEM, EMOP, MAT e REUT |
| SICOR/MG | Dois XLSX de composição da Região Central |
| GOINFRA/GO | Cinco PDFs pesquisáveis de obras civis, material e pares de mão de obra e composição SD/CD |
| DER/ES | Três XLSX de Edificações, serviços, insumos e composições |

1. Importe como rascunho e compare inclusões, alterações e retiradas. SD indica sem desoneração e CD, com desoneração.
2. Em **Conferir e validar**, revise o grupo de cada serviço e o perfil de IVA dos insumos elegíveis. A opção Original desfaz a escolha manual. As regras especiais permanecem protegidas. Salve antes de sair.
3. Baixe o relatório e examine os impedimentos. Para corrigir uma dependência ausente ou circular, ajuste a origem e envie outra revisão. A ORSE conserva os auxiliares SINAPI integrados. Consulte as premissas de abertura de mão de obra e de equipamentos.
4. Valide, publique e, se necessário, marque como padrão. A edição integrada permanece disponível. Para arquivar a edição padrão, selecione outra antes. Reabrir uma arquivada a devolve a rascunho.

## API do OrçaPro

As rotas usam a sessão e as permissões do controlador existente sob `/api/v1/orcapro`.

| Rota | Acesso e finalidade |
| --- | --- |
| GET regional | Usuário habilitado, edições publicadas e padrão |
| GET regional/data/:id | Usuário habilitado, tabela publicada |
| GET admin/regional | Administrador, edições e histórico |
| GET admin/regional/:id | Administrador, relatório de conferência |
| POST admin/regional | Administrador, import, review, validate, publish, default, archive ou restore |

A escrita transmite a fonte, a versão esperada e os dados da ação. A API confere concorrência, integridade, estados e dependências. A autoria vem da sessão.

## Manual e homologação

A versão 1.2.0 possui 37 capítulos. Os capítulos 32 a 37 abordam navegação, orçamento misto, adaptações, IVA regional, importação e revisão. Há uma trilha de leitura, exemplo interativo, glossário, perguntas e exportação offline.

Em 24/12/2026, a homologação isolada do desenvolvimento incluiu 43 eventos administrativos e 68.996 consultas de custo. A amostra da GOINFRA foi de abril, comparada à edição integrada de agosto. O orçamento com SINAPI e seis fontes manteve preços e créditos após gravação e reabertura. Passaram 155 verificações fiscais. Esses resultados históricos são distintos dos testes locais do pacote, que verificam integridade do editor, carregamento dos catálogos, registro das permissões e ciclo de edição em armazenamento temporário.
