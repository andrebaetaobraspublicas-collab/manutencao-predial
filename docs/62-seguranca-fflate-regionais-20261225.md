# OrçaPro | Segurança dos importadores regionais em 25/12/2026

## Correção publicada

O gerenciador de referências regionais usa `fflate` no navegador para abrir planilhas XLSX do SICOR/MG. O [aviso GHSA-px8p-9vwx-vf98](https://github.com/advisories/GHSA-px8p-9vwx-vf98) trata do risco de travamento ao ler arquivos ZIP64 malformados com `unzipSync`. A correção atualizou a biblioteca e sua licença em `/orcapro-legacy/regionais/`.

| Ambiente | Domínio do editor | Antes | Depois | Identificador do backup privado |
| --- | --- | --- | --- | --- |
| Desenvolvimento | gestaodepredios.com.br | 0.8.2 | 0.8.3 | `orcapro-dev-fflate-semver-20261225-r1` |
| Produção | sistema.orcaproobras.com.br | 0.8.2 | 0.8.3 | `orcapro-fflate-083-20261225-r1` |

Os backups ficam fora da área pública de cada hospedagem. Em produção, somente `zip.js` e `fflate.LICENSE.txt` foram substituídos. A conferência antes e depois confirmou a preservação dos demais arquivos do gerenciador, do editor e do manifesto. A correção não exigiu migrações, alterações em orçamentos, históricos ou catálogos, nem intervenções no Infraestrutura ou na Gestão Contratual. Os backups cobrem arquivos, sem cópia SQL.

## Complemento da manutenção em desenvolvimento

Na mesma intervenção de desenvolvimento, a API `api.gestaodepredios.com.br` recebeu `semver` 7.8.6 no lugar de 7.8.5 em `jsonwebtoken` 9.0.3. A cópia de segurança abrange os dois arquivos regionais, o pacote anterior e os dois lockfiles. Depois da recarga, o novo processo respondeu HTTP 200 em saúde e prontidão e HTTP 401 nas três rotas protegidas consultadas sem autenticação. Os testes de token fictício validaram a assinatura correta e rejeitaram uma chave diferente. O código compilado permaneceu intacto. A [manutenção anterior de semver em produção](61-seguranca-semver-producao-20261225.md) tem registro próprio.

## Verificação da biblioteca

A integridade SHA-512 do pacote npm foi conferida. A compilação local reproduziu os seguintes hashes SHA-256 dos arquivos usados na publicação.

| Arquivo | SHA-256 |
| --- | --- |
| `zip.js` 0.8.2, anterior | `c3b34f2e9f5e74d4d7d64e01cac7a0c01954c6c406414d42185c7b53d6875ddf` |
| `zip.js` 0.8.3 | `462ef8041fc970e3615a20a9dd2b2e3047a073b2da729ef4f02b634bba8b7b83` |
| `fflate.LICENSE.txt` 0.8.3 | `0a1df3a083d0c010560aa342e87959c8c1070e6fd54545741f083f22d0c8b551` |
| `leitura.js` preservado | `07451e3bb5eaa4cd5e26485aeb59047766430d611fc1331a4e33daa6c0319141` |

- Nos dois ambientes, o endereço público de `zip.js` respondeu HTTP 200 com o hash corrigido. A biblioteca entregue em desenvolvimento passou no teste de compactação e descompactação.
- Em produção, `index.html`, `admin.js`, `xlsx.js` e `leitura.js` também responderam HTTP 200. O leitor e a biblioteca obtidos do site foram testados localmente com um XLSX sintético. Os valores coincidiram com os esperados e com a versão anterior. Não houve importação real nem gravação no catálogo.
- O cache HTTP permite reutilizar arquivos por até sete dias. Se a cópia antiga persistir, recarregar sem cache e conferir o hash do arquivo entregue.

## Reprodução no repositório

O [gerenciador regional](https://github.com/andrebaetaobraspublicas-collab/manutencao-predial/blob/main/scripts/orcapro/regional-dev/README.md) tem manifesto e lockfile próprios. A versão exata 0.8.3 está fixada nos dois. Os comandos abaixo usam uma cópia limpa em `scripts/orcapro/regional-dev`, sem pasta `out` anterior.

```sh
npm ci --ignore-scripts --workspaces=false
npm audit --workspaces=false
node build.cjs
node --test tests/regional.test.cjs
```

Nesta revisão, a auditoria do pacote regional retornou zero vulnerabilidades e os três testes passaram. A montagem da branch foi feita sem catálogos externos privados. O resultado da auditoria se limita a essa árvore de dependências. A atualização das ferramentas de compilação do PR #97 é independente.

## Reversão da biblioteca

Confirmar o domínio, o identificador do backup e os hashes no `plan.json` privado. Se houver alterações posteriores, conciliá-las antes da restauração. Preservar os arquivos ativos e recuperar somente o par da biblioteca e licença da pasta `before` do mesmo ambiente. Em desenvolvimento, as cópias correspondem aos índices 0 e 1. Em produção, usam os nomes originais. Conferir os hashes, testar a entrega HTTP e repetir a leitura da planilha sintética. Evitar reverter a API junto com os arquivos regionais. A reversão reintroduz a versão afetada.
