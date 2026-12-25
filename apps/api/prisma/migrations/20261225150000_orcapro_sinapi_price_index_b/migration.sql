-- Preserve the existing covering index (B). Never modify a foreign key.
-- Reject incompatible namesakes before any DDL, including ignored/invisible B.
SET @price_a = 'OrcaproInputPrice_referenceId_uf_regime_idx';
SET @price_b = 'wdbi_referenceid_uf_regime_amount_0188026d094e';
SET @price_visibility = IF(LOCATE('MariaDB', VERSION()) > 0,
    '`IGNORED` = ''NO''', '`IS_VISIBLE` = ''YES''');
SET @price_check = CONCAT(
    'SELECT COUNT(IF(INDEX_NAME = @price_a, 1, NULL)),
            COUNT(IF(INDEX_NAME = @price_b, 1, NULL)),
            GROUP_CONCAT(IF(INDEX_NAME = @price_a, LOWER(COLUMN_NAME), NULL) ORDER BY SEQ_IN_INDEX),
            GROUP_CONCAT(IF(INDEX_NAME = @price_b, LOWER(COLUMN_NAME), NULL) ORDER BY SEQ_IN_INDEX),
            MIN(NON_UNIQUE = 1 AND INDEX_TYPE = ''BTREE'' AND SUB_PART IS NULL
                AND COALESCE(COLLATION, '''') = ''A'' AND COLUMN_NAME IS NOT NULL
                AND (INDEX_NAME = @price_a OR ', @price_visibility, '))
     INTO @price_na, @price_nb, @price_cols_a, @price_cols_b, @price_valid
     FROM information_schema.STATISTICS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ''OrcaproInputPrice''
       AND INDEX_NAME IN (@price_a, @price_b)');
PREPARE price_stmt FROM @price_check;
EXECUTE price_stmt;
DEALLOCATE PREPARE price_stmt;

-- An unknown column fails at PREPARE on both engines without a stored routine.
SET @price_sql = CASE
    WHEN @price_valid = 0
      OR (@price_na > 0 AND (@price_na <> 3 OR @price_cols_a <> 'referenceid,uf,regime'))
      OR (@price_nb > 0 AND (@price_nb <> 4 OR @price_cols_b <> 'referenceid,uf,regime,amount'))
      THEN 'SELECT `ERROR_unexpected_OrcaproInputPrice_index_A_or_B` FROM (SELECT 1 AS guard_value) AS preflight'
    WHEN @price_nb = 0 THEN
      'ALTER TABLE `OrcaproInputPrice` ADD INDEX `wdbi_referenceid_uf_regime_amount_0188026d094e` (`referenceId`, `uf`, `regime`, `amount`), ALGORITHM=INPLACE, LOCK=NONE'
    ELSE 'DO 0'
END;
PREPARE price_stmt FROM @price_sql;
EXECUTE price_stmt;
DEALLOCATE PREPARE price_stmt;

SET @price_sql = IF(@price_na > 0,
    'ALTER TABLE `OrcaproInputPrice` DROP INDEX `OrcaproInputPrice_referenceId_uf_regime_idx`, ALGORITHM=INPLACE, LOCK=NONE',
    'DO 0');
PREPARE price_stmt FROM @price_sql;
EXECUTE price_stmt;
DEALLOCATE PREPARE price_stmt;
