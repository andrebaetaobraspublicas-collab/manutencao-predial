# Dependências das APIs SINAPI e Infra

Referência de 11/12/2026, revisão `security-20261211-r1`. Os dois serviços usam os mesmos pacotes. A preparação muda apenas o nome do pacote raiz para Infra e confere o SHA-256 do lock de cada serviço em JSON com dois espaços e LF final.

Em uma cópia local, use uma pasta de saída inexistente fora do repositório. Exemplo para SINAPI (substitua `sinapi` por `infra` para o segundo produto).

```sh
node scripts/orcapro-production/prepare-dependencies.mjs sinapi ../deps-sinapi
npm ci --prefix ../deps-sinapi --omit=dev --ignore-scripts
npm ci --prefix ../deps-sinapi/apps/api/dist --omit=dev --ignore-scripts
node scripts/gestao-production/verify-dependencies.mjs ../deps-sinapi
node scripts/gestao-production/verify-dependencies.mjs ../deps-sinapi/apps/api/dist
```

A segunda instalação reproduz o Nodemailer 10.3.1 separado do lock principal. O manifesto auxiliar é gerado com a integridade registrada no monorepo. A ferramenta prepara exclusivamente arquivos de dependências para conferência local. Ela não inclui a aplicação compilada, a inicialização, as configurações privadas nem uma implantação. Dependências nativas opcionais variam por plataforma.

A [Gestão Contratual](../gestao-production/README.md) usa receita própria com Nodemailer 10.5.0 e o alias stripe-gestao. Preserve o isolamento dos três serviços. Para testar as receitas localmente, execute na raiz do projeto

```sh
node --test scripts/orcapro-production/dependencies.test.mjs scripts/gestao-production/prepare.test.mjs scripts/gestao-production/source.test.mjs
```
