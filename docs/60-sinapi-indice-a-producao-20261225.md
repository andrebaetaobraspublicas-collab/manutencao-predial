# OrçaPro SINAPI | Remoção do índice A em produção

Em 25/12/2026, às 14h08 UTC (11h08 em Brasília), a manutenção na API de produção do OrçaPro SINAPI removeu somente o índice A de `OrcaproInputPrice`. A operação levou **147 ms** com `ALGORITHM=INPLACE`, `LOCK=NONE` e espera máxima de 5 s por bloqueio de metadados. Não houve reconstrução da tabela, implantação de aplicação nem mudança no desenvolvimento, no Infraestrutura ou na Gestão Contratual.

| Índice | Colunas na ordem de pesquisa | Situação após a intervenção |
|---|---|---|
| A · `OrcaproInputPrice_referenceId_uf_regime_idx` | `referenceId, uf, regime` | Removido |
| B · `wdbi_referenceid_uf_regime_amount_0188026d094e` | `referenceId, uf, regime, amount` | Mantido |

B cobre o prefixo de A e inclui o preço. A comparação de `SHOW CREATE TABLE` antes e depois confirmou que somente a linha de A mudou. Permaneceram a chave primária, a unicidade por referência, insumo, UF e regime, o índice por insumo, os dois vínculos e a validação do preço.

## Conferência em produção

| Controle | Antes, cópia restaurada e depois |
|---|---:|
| Linhas | 2.023.785 |
| Preços preenchidos | 1.195.815 |
| Soma técnica de `amount` | 20.324.420.527,520000 |
| `CHECKSUM TABLE OrcaproInputPrice EXTENDED` | 2173106236 |

Os endpoints `/api/v1/health` e `/api/v1/health/ready` responderam HTTP 200 antes e depois. As referências de agosto a novembro de 2026 permaneceram publicadas. A consulta SP/SD retornou, respectivamente, 6.120, 6.124, 6.368 e 6.373 linhas. O plano de execução de novembro utilizou B.

As estatísticas de índices passaram de 1.087,94 para 973,94 MiB. O espaço interno livre estimado por `DATA_FREE` passou de 5 para 199 MiB. Os 194 MiB adicionais são reutilizáveis internamente. Não foi confirmada redução da cota física no hPanel. As duas métricas não devem ser somadas. Comparar a ocupação do painel e os tempos de consulta e importação na próxima competência.

## Testes isolados anteriores à mudança

- MariaDB 12.3.4, API local via HTTP e usuários fictícios. Os 21 testes da suíte `orcapro-isolation` passaram sem A. A prova integrada verificou edição, reabertura, versões, controle de concorrência, isolamento de usuários e prévia de troca de referência.
- As quatro planilhas oficiais geraram 495.720, 496.044, 515.808 e 516.213 preços de agosto a novembro. Novembro foi importado sem A. A primeira tentativa com buffer de 768 MiB falhou com HTTP 500 e preservou os 1.507.572 preços anteriores. A nova tentativa com 1.536 MiB concluiu em 185,1 s incluindo leitura e comparação. A causa da falha inicial não foi comprovada.
- A recriação de A com os quatro meses levou 44,8 s e preservou o checksum local, os projetos, as versões e os resultados nas 24 combinações de mês, UF (SP e CE) e regime (SD, CD e SE). O ensaio usou a composição 88316 e a consulta de insumo 10419.
- No ensaio de 50 mil preços em lotes de 700, a mediana passou de 1,297 s com ambos para 1,154 s sem A. Sem B, a consulta regional passou de 12,70 para 30,26 ms. A reconstrução foi testada somente em laboratório. A diferença entre arquivos reorganizados com e sem A foi de 168 MiB. Esses tempos e tamanhos não são garantias para a hospedagem.

## Backup utilizado

A revisão automática bloqueou a exportação integral por abranger dados de clientes. O backup efetivamente realizado contém **somente a estrutura e os preços de OrcaproInputPrice**, sem orçamentos, contas ou históricos. Foi gerado antes da remoção, em leitura consistente por SSH, comprimido, criptografado com AES-256-GCM e restaurado em instância local isolada. A restauração, em 126,8 s, recuperou os cinco índices originais e os controles da tabela acima. A instância temporária foi encerrada e removida.

O arquivo privado `precos.sql.gz.gcm` tem SHA-256 `973b1834569643e176c67efcc19c2348b2503cbe6bd0d0cc54667d72694e6d0e`. A chave protegida por DPAPI depende do perfil Windows original. Preservar esse perfil, a chave protegida, o arquivo e o procedimento de recuperação fora do Git. O backup é uma fotografia da tabela na data da intervenção e não recupera o banco completo.

## Plano de reversão

1. Se houver regressão confirmada, obter autorização e reservar janela sem importação ou publicação de referências. Confirmar a conta de produção e o destino de `api.orcaproobras.com.br`. Conferir a definição, as chaves, consultas em andamento, espaço temporário e limite de execução da sessão. Na intervenção, a sessão indicava 120 s por instrução. Registrar os controles atuais e preparar nova cópia consistente antes da reversão.
2. Confirmar que A está ausente e B permanece com a definição acima. Se A já existir, conferir sua definição e interromper. Em caso de divergência, investigar antes de prosseguir. A reversão normal consiste em recriar A sobre os preços atuais. O DDL não é desfeito com `ROLLBACK`.
3. Em conexão dedicada e somente após as verificações, usar a operação ensaiada abaixo. Não remover B nem executar `FORCE` ou `OPTIMIZE TABLE`.

```sql
SET SESSION lock_wait_timeout = 5;
ALTER TABLE OrcaproInputPrice
  ADD INDEX OrcaproInputPrice_referenceId_uf_regime_idx (referenceId, uf, regime),
  ALGORITHM=INPLACE, LOCK=NONE;
```

4. Em caso de timeout, bloqueio ou desconexão, confirmar o término da operação e consultar os índices antes de repetir. Não afrouxar bloqueios automaticamente. Se necessário, acionar a hospedagem e restaurar a cópia somente em banco isolado para comparação. Preservar todas as gravações posteriores.
5. Conferir os cinco índices, restrições, contagens, soma e checksum contra a linha de base da reversão. Testar saúde, prontidão, consulta regional, contagem, projetos de teste e histórico antes de liberar novas importações.

## Estado do repositório na intervenção

Na revisão `458201cc`, o [esquema Prisma](../apps/api/prisma/schema.prisma) ainda declara A e não declara B. A alteração em produção foi operacional. Este registro não aplica migration. Antes de sincronizar o esquema, revisar a divergência por ambiente, mapear B pelo nome real e preservar os vínculos. O diff automático ensaiado tentaria criar B novamente e recriar uma chave estrangeira. Não aplicá-lo diretamente nem editar migrations já executadas.

A compatibilização posterior no [modelo de dados](02-modelo-de-dados.md) mapeia B e acrescenta uma migration condicional. O registro no GitHub não significa que a migration tenha sido executada em desenvolvimento ou produção.
