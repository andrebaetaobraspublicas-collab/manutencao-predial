# OrçaPro | Atualização de segurança em produção em 25/12/2026

As APIs SINAPI e Infraestrutura receberam a correção de `semver` usada por `jsonwebtoken` 9.0.3. A equipe aplicou a atualização primeiro na Infraestrutura e depois no SINAPI, na versão ativa `security-20261211-r1` de cada serviço. O pacote veio do registro oficial npm e teve a integridade SHA-512 conferida.

| Serviço | Antes | Depois | Intervenção |
| --- | --- | --- | --- |
| api.orcaproinfra.com.br | 7.8.5 | 7.8.6 | Pacote, dois arquivos de controle e recarga |
| api.orcaproobras.com.br | 7.8.5 | 7.8.6 | Pacote, dois arquivos de controle e recarga |
| api.orcaprogestaocontratual.com.br | 7.8.6 | 7.8.6 | Apenas conferência |
| sistema.orcaproobras.com.br | Sem o pacote | Sem o pacote | Apenas conferência do editor |

O ajuste foi feito em `node_modules/jsonwebtoken/node_modules/semver`, `package-lock.json` e `node_modules/.package-lock.json` nas duas APIs. Os hashes do código compilado, de `main.js` e de `package.json` permaneceram iguais em cada serviço. Não houve migração, restauração, edição de registros, alteração no desenvolvimento ou implantação pelo GitHub.

## Relatório da Hostinger

Na consulta de 25/12, o hPanel ainda exibia para o editor a verificação de 21/12/2026 às 23h41. As 68 ocorrências em 12 pacotes incluíam 2 críticas, 38 altas, 24 moderadas, 3 baixas e 1 sem classificação. O inventário do domínio não encontrou esses pacotes na instalação atual do editor. As três APIs apareciam como “Ainda não escaneado”. A comparação independente identificou a mesma versão de `semver` mencionada no relatório em duas APIs.

**Pendência** — conferir a próxima varredura da Hostinger. O painel ainda não confirmou a baixa dos alertas. Não houve reimplantação para atualizar o relatório.

## Backup e reversão

Cada API alterada tem um diretório privado separado na hospedagem. O índice 0 identifica SINAPI e o índice 1 identifica Infraestrutura. Os caminhos completos constam do registro operacional local, fora do GitHub.

| Artefato | Conteúdo |
| --- | --- |
| `before/semver` | Cópia verificada da árvore 7.8.5 |
| `before/0` e `before/1` | Cópias do lockfile principal e do lockfile interno, respectivamente |
| `retained` | Diretório original do pacote anterior à ativação |
| `plan.json` | Hashes SHA-256 anteriores e posteriores por serviço |

O backup desta intervenção cobre a dependência e os arquivos de controle. Não foi criado novo backup SQL. Os bancos e históricos ficaram fora da operação.

Para reverter, confirmar o domínio e comparar o estado ativo com a seção `after` do plano. Se houver alterações posteriores, interromper e conciliá-las antes de restaurar. Conferir os hashes de `retained` e das duas cópias com `before`. Preservar a versão atual, restaurar o pacote e os dois arquivos correspondentes da mesma API, conferir novamente os hashes, recarregar somente esse serviço e repetir os testes abaixo. A reversão reintroduz a versão apontada pelo alerta. Não restaurar bancos nem substituir a aplicação inteira.

## Validação realizada

- Nas cópias isoladas e nas instalações atualizadas, o carregamento a partir de `jsonwebtoken` resolveu `semver` 7.8.6, compatível com a faixa `^7.5.4`. Os dois lockfiles foram conferidos.
- A assinatura e verificação de um token fictício passaram. A verificação com uma chave diferente foi rejeitada como esperado.
- O marcador de reinício não substituiu os processos antigos por si só. Após encerramento normal e recarga sequencial, foram confirmados novos processos e respostas HTTP 200 em saúde e prontidão.
- As três APIs responderam HTTP 200 em `/api/v1/health` e `/api/v1/health/ready`. A consulta anônima a `/api/v1/orcapro/admin/regional` no SINAPI retornou HTTP 401.
- Os hashes do editor e do autoteste fiscal coincidiram com a publicação anterior. O manual continuou em 1.2.0. Não houve teste com conta real, ensaio de restauração ou nova execução da suíte fiscal nesta manutenção.

## Próxima publicação

Este registro é documental. Antes de substituir os artefatos ativos, conferir a versão de `semver` resolvida pelo pacote de autenticação no candidato compilado e preservar as entregas regionais e o autoteste fiscal. A incorporação desta nota ao repositório não atualiza dependências.
