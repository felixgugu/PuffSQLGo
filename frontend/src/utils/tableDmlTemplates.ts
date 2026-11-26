import { mssqlDialect, type Dialect } from '@/dialects';
import { escapeIdentifier, formatTableName, type ColumnInfo } from './sqlGenerator';

/**
 * Templates for INSERT / UPDATE / DELETE opened from the Explorer.
 *
 * The Explorer has table metadata but no row, so every value is a bare `?` placeholder. There are
 * no comments to delete: the user only replaces the placeholders.
 */
export interface TableDmlTemplateParams {
  tableName: string;
  schema?: string;
  database?: string;
  columns: ColumnInfo[];
  primaryKeyColumns?: string[];
  dialect?: Dialect;
}

interface TemplateContext {
  fullTable: string;
  columns: ColumnInfo[];
  primaryKeyColumns: string[];
  dialect: Dialect;
}

const VALUE_PLACEHOLDER = '?';

function createContext(params: TableDmlTemplateParams): TemplateContext {
  const dialect = params.dialect ?? mssqlDialect;
  return {
    fullTable: formatTableName(params.tableName, params.schema, params.database, dialect),
    columns: params.columns,
    primaryKeyColumns: params.primaryKeyColumns ?? [],
    dialect,
  };
}

/** Identity, computed and rowversion columns are written by the server, never by the user. */
function isWritable(column: ColumnInfo): boolean {
  return !column.isIdentity && !column.isComputed && !column.isRowVersion;
}

function columnName(column: ColumnInfo, dialect: Dialect): string {
  return escapeIdentifier(column.name, dialect);
}

function primaryKeyColumns(ctx: TemplateContext): ColumnInfo[] {
  const byName = new Map(ctx.columns.map((column) => [column.name.toLowerCase(), column]));
  return ctx.primaryKeyColumns
    .map((name) => byName.get(name.toLowerCase()))
    .filter((column): column is ColumnInfo => Boolean(column));
}

/**
 * Keys the statement to the primary key when metadata has one. A table without a key would turn
 * the template into an unconstrained UPDATE/DELETE, so it deliberately matches no rows.
 */
function whereClause(ctx: TemplateContext): string {
  const keys = primaryKeyColumns(ctx);
  if (keys.length === 0) {
    return 'WHERE 1 = 0';
  }
  return `WHERE ${keys
    .map((column) => `${columnName(column, ctx.dialect)} = ${VALUE_PLACEHOLDER}`)
    .join('\n  AND ')}`;
}

export function generateInsertTemplate(params: TableDmlTemplateParams): string {
  const ctx = createContext(params);
  const writable = ctx.columns.filter(isWritable);

  if (writable.length === 0) {
    const defaults = ctx.dialect.engine === 'mysql' ? '() VALUES ()' : 'DEFAULT VALUES';
    return `INSERT INTO ${ctx.fullTable} ${defaults};`;
  }

  const names = writable.map((column) => `  ${columnName(column, ctx.dialect)}`).join(',\n');
  const values = writable.map(() => `  ${VALUE_PLACEHOLDER}`).join(',\n');

  return `INSERT INTO ${ctx.fullTable} (
${names}
)
VALUES (
${values}
);`;
}

export function generateUpdateTemplate(params: TableDmlTemplateParams): string {
  const ctx = createContext(params);
  const writable = ctx.columns.filter(isWritable);
  const keyNames = new Set(ctx.primaryKeyColumns.map((name) => name.toLowerCase()));
  const nonKey = writable.filter((column) => !keyNames.has(column.name.toLowerCase()));
  const setColumns = nonKey.length > 0 ? nonKey : writable;

  if (setColumns.length === 0) {
    throw new Error('此資料表沒有可更新的欄位（皆為識別欄位或計算欄位）');
  }

  const assignments = setColumns
    .map((column) => `  ${columnName(column, ctx.dialect)} = ${VALUE_PLACEHOLDER}`)
    .join(',\n');

  return `UPDATE ${ctx.fullTable}
SET
${assignments}
${whereClause(ctx)};`;
}

export function generateDeleteTemplate(params: TableDmlTemplateParams): string {
  const ctx = createContext(params);
  return `DELETE FROM ${ctx.fullTable}
${whereClause(ctx)};`;
}
