# OrçaPro | Manutenção de segurança em produção em 11/12/2026

## Resultado

As três APIs de produção passaram a usar a versão `security-20261211-r1`, preparada separadamente a partir dos arquivos compilados de cada serviço. A ativação foi manual e sequencial, primeiro Infraestrutura, depois SINAPI e por último Gestão Contratual. As versões anteriores permaneceram disponíveis para reversão.

| API | Arquivos compilados conferidos por SHA-256 | Tabelas no backup SQL | Verificações na cópia isolada |
| --- | ---: | ---: | ---: |
| api.orcaproobras.com.br | 1.143 | 100 | 11 |
| api.orcaproinfra.com.br | 1.092 | 99 | 11 |
| api.orcaprogestaocontratual.com.br | 394 | 115 | 10 |
| **Total** | **2.629** | **314** | **32** |

Os arquivos compilados, os inicializadores e as configurações conferidos mantiveram seus hashes. Não foram executadas migrações, cargas iniciais, restaurações ou cobranças. A manutenção não alterou o desenvolvimento e não usou a implantação automática do GitHub.

## Versões das dependências

As colunas mostram as versões presentes nos arquivos de controle das dependências antes e depois da manutenção. Uma versão transitiva pode estar instalada mesmo sem importação direta pela aplicação.

| Pacote | SINAPI e Infraestrutura | Gestão Contratual |
| --- | --- | --- |
| mysql2 | 3.23.1 → 3.26.5 | Ausente |
| cross-spawn | 7.0.6 → 7.1.1 | Ausente |
| effect | 3.20.0 → 3.22.6 | Ausente |
| qs | 6.16.1 → 6.17.2 | 6.17.1 → 6.17.2 |
| js-yaml | 3.15.2, 4.3.2 e 5.4.2 → somente 5.4.2 | 5.3.0 → 5.4.2 |
| mariadb | 3.5.4 mantida | 3.4.5 e 3.5.4 → somente 3.5.4 |
| multer | 2.5.0 mantida | 2.4.0 e 2.5.0 → somente 2.5.0 |

As APIs SINAPI e Infraestrutura passaram a ter conjuntos isolados de dependências de execução. A atualização de mysql2 incluiu lru.min 1.1.5 e sql-escaper 1.10.3. O driver de banco usado pelos serviços continua sendo mariadb. Na Gestão Contratual, a primeira auditoria da cópia isolada indicou seis ocorrências. A revisão de js-yaml, mariadb e multer eliminou essas ocorrências antes da ativação.

## Site do editor e alertas da Hostinger

O relatório de 11/12/2026 às 04h26 de `sistema.orcaproobras.com.br` indicava 66 ocorrências em dez pacotes, incluindo duas críticas. As versões correspondiam ao arquivo de dependências da instalação antiga orcasmart2-saas. O editor publicado é estático e usa a API SINAPI separada.

A conferência de processos, vínculos públicos e tarefas agendadas não identificou uso da instalação antiga. Após o backup, apenas `node_modules`, `package.json` e `package-lock.json` dessa instalação foram isolados em área privada. Os bancos históricos ficaram no local original. A página inicial, o portal, o editor e o manifesto entregues por HTTPS mantiveram os hashes anteriores.

**Pendente:** confirmar o resultado de uma nova verificação da Hostinger. Não foi feita reimplantação para atualizar o painel. O resultado do npm nas APIs e o relatório histórico do domínio do editor são verificações distintas.

## Backups e recuperação

Os nove arquivos foram mantidos em diretório privado da própria hospedagem, com acesso restrito ao titular técnico. Os índices 0, 1 e 2 identificam, respectivamente, SINAPI, Infraestrutura e Gestão Contratual.

| Arquivos | Conteúdo e conferência |
| --- | --- |
| `db0.sql.gz`, `db1.sql.gz`, `db2.sql.gz` | Exportações transacionais dos bancos InnoDB. Compressão, marcador de conclusão e contagem de tabelas conferidos. |
| `api0.tgz`, `api1.tgz`, `api2.tgz` | Versões anteriores das APIs, com bibliotecas vinculadas e configurações privadas. |
| `files0.tgz`, `files2.tgz` | Arquivos de usuário disponíveis nos diretórios configurados. O diretório de uploads configurado do Infra não existia na conferência. |
| `web.tgz` | Site público do editor e instalação Node.js antiga, incluindo os bancos locais existentes. |

Os nove hashes SHA-256 foram reconferidos com os registros privados de integridade. Não houve ensaio de restauração. Os backups, os dados dos usuários, as credenciais e os caminhos privados ficam fora do repositório.

Para uma reversão autorizada, consultar o registro privado `final-verification.json` e verificar primeiro as entregas posteriores. Retornar somente a API afetada à versão anterior registrada, reiniciar seus processos e repetir os testes HTTP. Para o site antigo, consultar `web-isolated.json` antes de qualquer recuperação. Uma reversão de bibliotecas não exige restaurar os bancos. Restaurar uma cópia SQL sobre dados atuais pode eliminar alterações posteriores.

## Validações e limites

- **Dependências:** `npm audit --omit=dev` retornou zero ocorrências conhecidas nas três versões finais, inclusive após ativação. O escopo é o conjunto de pacotes auditados naquele momento.
- **Regressão local:** 83 testes aprovados em nove suítes, incluindo navegação SINAPI, motor de cálculo, Infra, operações contratuais, compartilhamento, preços de origem e exportação. Esses testes usaram o ambiente local.
- **Cópias no servidor:** 32 verificações aprovadas, incluindo carregamento de módulos, Excel em memória, hash de senha e conferências específicas de cada produto. Os testes usaram configuração fictícia sem conexão aos bancos reais.
- **Infra:** foram repostos os scripts originais, arquivos auxiliares, Worker e bases de exemplo necessários. O carregamento das funções de backup e importação foi confirmado. Sete testes auxiliares passaram. O oitavo, de integração SQL, foi ignorado porque exige um banco de teste separado. As filas reais e os agendamentos não foram executados manualmente.
- **Produção:** saúde e prontidão retornaram HTTP 200 nas três APIs. As rotas protegidas consultadas sem autenticação retornaram HTTP 401. Os processos apontavam para a nova versão. As páginas públicas responderam com HTTP 200, após o redirecionamento normal da Gestão Contratual.
- **Ainda sem validação completa:** fluxos autenticados de ponta a ponta, gravações em cópias de projetos e contratos e restauração em ambiente separado.

Esta nota registra o estado observado na hospedagem. O PR documental não leva os pacotes de produção ao GitHub. Antes de uma futura publicação, comparar as dependências do artefato candidato com esta versão e conferir os scripts e recursos das tarefas agendadas do Infra.
