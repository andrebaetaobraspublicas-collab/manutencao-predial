> OrçaPro SINAPI · 25/12/2026 · [Remoção do índice A em produção, testes, backup e reversão](60-sinapi-indice-a-producao-20261225.md)

> Gestão Contratual em 21/11/2026: consulte a [sincronização do código publicado, sem implantação](54-sincronizacao-gestao-producao-20261121.md) e o [estado funcional dos ambientes](53-gestao-contratual-publicado-20261121.md). Para os demais produtos, permanece a referência do [estado consolidado de 15/11/2026](46-estado-consolidado-programas-20261115.md). Os documentos anteriores conservam o histórico das entregas.

> OrçaPro SINAPI — 11/12/2026 · [Árvores de novembro de 2026 em desenvolvimento e produção](58-sinapi-arvores-novembro-2026.md).

# Documentação do Gestão de Prédios

Gestão Contratual: [preparação do pacote reproduzível, sem implantação — 21/11/2026](55-gestao-pacote-reproduzivel-20261121.md). A preparação no GitHub não modifica o estado publicado dos ambientes.

Este diretório é a fonte de verdade funcional e técnica do produto. Atualize os documentos no mesmo pull request que alterar regras de negócio, integrações, modelo de dados ou arquitetura.

## Ordem recomendada de leitura

1. [Especificação do produto](00-especificacao-do-produto.md)
2. [Arquitetura técnica](01-arquitetura-tecnica.md)
3. [Modelo e dicionário de dados](02-modelo-de-dados.md)
4. [Regras das ordens de serviço](03-regras-ordens-de-servico.md)
5. [Contrato inicial da API](04-contrato-api.md)
6. [Roadmap e critérios de aceite](05-roadmap.md)
7. [Modelo de monetização](06-monetizacao.md)
8. [Implantação na Hostinger](07-deploy-hostinger.md)
9. [Transferência e continuidade no Codex](08-handoff-codex.md)
10. [Segurança, LGPD e auditoria](09-seguranca-lgpd.md)
11. [Estratégia de testes e qualidade](10-testes-qualidade.md)
12. [Catálogo inicial de KPIs e relatórios](11-kpis-relatorios.md)
13. [Estado verificável da implementação](12-status-da-implementacao.md)
14. [Plano inicial de issues para o Codex](13-plano-inicial-de-issues-codex.md)
15. [Diagnóstico e estabilização da Fase A](14-diagnostico-fase-a.md)
16. [Staging, backup e roteiro do piloto](15-gp031-staging-backup-piloto.md)
17. [Piloto operacional e homologação](16-gp044-piloto-homologacao.md)
18. [Interface, contratos e SINAPI](17-v011-interface-contratos-sinapi.md)
19. [Orçamentos e planos inteligentes](18-v012-orcamentos-planos-inteligentes.md)
20. [Gestão por desempenho](19-v013-gestao-por-desempenho.md)
21. [Governança operacional](20-v014-governanca-operacional.md)
22. [Dossiê patrimonial e vistorias](21-v015-dossie-patrimonial.md)
23. [Carteira contratual fictícia](22-v015-dados-ficticios-contratos.md)
24. [Anexos de edificações](24-v0161-anexos-edificacoes.md)
25. [Manual interativo](26-v017-manual-interativo.md)
26. [Orçamento contratual e importação XLSB](27-v018-orcamento-contratual.md)

As decisões arquiteturais permanentes ficam em [`docs/adr`](adr/).

## Diagramas exportados

- [Arquitetura técnica — SVG](assets/arquitetura-tecnica.svg)
- [Arquitetura técnica — PNG](assets/arquitetura-tecnica.png)
- [Modelo de dados central — SVG](assets/modelo-dados-central.svg)
- [Modelo de dados central — PNG](assets/modelo-dados-central.png)

Os arquivos-fonte Graphviz estão em [`docs/diagrams`](diagrams/).


- [Segurança em produção em 25/12/2026 — atualização de semver, backups e testes](61-seguranca-semver-producao-20261225.md)
- [Correção do fflate no OrçaPro em desenvolvimento e produção | 25/12/2026](62-seguranca-fflate-regionais-20261225.md)
