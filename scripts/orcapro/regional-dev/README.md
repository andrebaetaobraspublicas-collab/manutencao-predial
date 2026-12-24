# OrçaPro • Referências regionais de desenvolvimento

Esta pasta registra o código do desenvolvimento de 24/12/2026. O ponto de partida do repositório é `54616d14b1e03ba8cdf15d7b7474014b9c880839`, após o PR #91. O pacote é opcional. A compilação corrente, os fluxos de implantação, as aplicações de produção e os outros produtos permanecem independentes.

Consulte o [guia de uso e homologação](../../../docs/orcapro-regionais-dev.md).

## Montagem local

Use Node.js 22.24 e npm nesta pasta. A instalação tem lockfile próprio. A compilação só escreve em uma nova pasta local `out`. Se já houver uma montagem, preserve-a em outro diretório antes de repetir.

```sh
npm ci --ignore-scripts --workspaces=false
node build.cjs
node --test tests/regional.test.cjs
```

O modo acima monta o código. Para reproduzir a edição completa, antes de executar os comandos defina `ORCAPRO_REGIONAL_INPUT` com o caminho absoluto de uma pasta privada contendo os seis arquivos .bin listados em [registry.json](api/registry.json) e os cinco arquivos de calibração .gz listados em [private-inputs.json](private-inputs.json). Estes últimos correspondem aos registros normalizados das edições de referência, exceto GO, processado diretamente. O montador exige os hashes indicados. Não copie anexos brutos ou projetos pessoais para o Git. Sem os dados, os testes limitam-se ao código do editor, motores, rotas e validações que dispensam o catálogo.

## Organização

- `editor/` contém a interface regional, integração com cadastros próprios e biblioteca, navegação SINAPI, estilos e manual completo. A edição publicada usa o campo manualRegional com o valor 1.2.0. O manifesto reconstruído também corrige os campos antigos de versão, revisão e hashes do manual. O editor deve reproduzir o SHA-256 `c947ef1a571acffd9c0fbfb0296eea83a0a79d7f5b515966fcba406ad578aecc`.
- `patches/` registra as diferenças textuais do editor e do motor de desenvolvimento em relação à base Git, inclusive as premissas tributárias já presentes no desenvolvimento. O montador confere o contexto antes de aplicar as diferenças em memória. Não aplique os arquivos de diferença diretamente sobre a aplicação. Se o código de origem mudar, reconcilie os trechos e repita a homologação antes de atualizar os hashes.
- `manager/` contém o assistente de importação e os leitores dos seis formatos. O montador inclui as bibliotecas locais de XLS/XLSX, RAR, PDF e ZIP com suas licenças.
- `api/` contém o processador isolado, o armazenamento de edições e a integração com o controlador do OrçaPro. Os módulos do motor são verificados pelo manifesto.

## Limites da integração

A montagem gera cópias para revisão do painel TSX e do controlador TypeScript, um conjunto de arquivos do editor e os componentes de execução da API. Não compila o portal ou o servidor inteiros e não executa publicação. O painel e o controlador são gerados a partir das fontes do repositório, sem versionar o chunk do Next ou um controlador compilado de outro ambiente.

Uma futura integração deve considerar os arquivos gerados sob `out/apps` e o diretório privado separado `out/private`. No adaptador do repositório, os caminhos absolutos de armazenamento e leitura são fornecidos por `ORCAPRO_REGIONAL_DIR` e `ORCAPRO_REGIONAL_SOURCE`, respectivamente. Sem ambos, as rotas opcionais não são registradas. Não há caminho de conta de hospedagem incorporado. O armazenamento privado deve permanecer fora da raiz pública e ser preservado entre versões. O diretório da fonte contém os catálogos integrados verificados. O editor é específico do desenvolvimento.

O histórico de edições, os relatórios e os dados de usuários não são insumos de compilação. O catálogo é global, com escrita restrita ao administrador do OrçaPro e consulta pelos usuários habilitados. Não há migração de banco. Qualquer reversão deve preservar o diretório de edições e os registros já copiados para projetos. A integração em um fluxo automático de implantação exige revisão separada.
