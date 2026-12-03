import fs from 'node:fs';
import path from 'node:path';
import { getTableColumns, getTableName, is, SQL, Table } from 'drizzle-orm';
import { PgColumn, PgDialect } from 'drizzle-orm/pg-core';
import * as schema from './schema.ts';

const dialect = new PgDialect();
const DB_FILE_PATH = path.resolve(process.cwd(), '.data', 'raithaconnect-db.json');

type Row = Record<string, unknown>;
type JoinedCtx = Record<string, Row | null>;

interface TableMeta {
  table: Table;
  name: string;
  colSqlToJs: Map<string, string>;
  columns: Record<string, PgColumn>;
  uniqueSets: string[][];
}

const ALL_TABLES: Table[] = [
  schema.users,
  schema.farmerProfiles,
  schema.consumerProfiles,
  schema.categories,
  schema.products,
  schema.carts,
  schema.cartItems,
  schema.orders,
  schema.orderItems,
  schema.reviews,
  schema.notifications,
  schema.marketBenchmarks,
  schema.appSettings,
  schema.passwordResets,
  schema.contactMessages,
];

const UNIQUE_KEYS_BY_TABLE: Record<string, string[][]> = {
  users: [['uid'], ['email']],
  farmer_profiles: [['userId']],
  consumer_profiles: [['userId']],
  categories: [['name'], ['slug']],
  carts: [['consumerId']],
  cart_items: [['cartId', 'productId']],
  orders: [['orderCode']],
  app_settings: [['key']],
};

const tableMetas = new Map<string, TableMeta>();
for (const t of ALL_TABLES) {
  const name = getTableName(t);
  const cols = getTableColumns(t) as Record<string, PgColumn>;
  const colSqlToJs = new Map<string, string>();
  for (const [jsKey, col] of Object.entries(cols)) {
    colSqlToJs.set(col.name, jsKey);
  }
  tableMetas.set(name, {
    table: t,
    name,
    colSqlToJs,
    columns: cols,
    uniqueSets: UNIQUE_KEYS_BY_TABLE[name] ?? [],
  });
}

function getMeta(table: Table): TableMeta {
  const name = getTableName(table);
  const meta = tableMetas.get(name);
  if (!meta) throw new Error(`MockDB: Unknown table ${name}`);
  return meta;
}

function colRefToValue(tableName: string, sqlCol: string, ctx: JoinedCtx): unknown {
  const meta = tableMetas.get(tableName);
  const row = ctx[tableName];
  if (!meta || !row) return null;
  const jsKey = meta.colSqlToJs.get(sqlCol) ?? sqlCol;
  return row[jsKey] ?? null;
}

// Parse & evaluate PgDialect SQL strings with $1..$n params against a row/group context
function tokenizeSql(sqlText: string): string[] {
  const tokens: string[] = [];
  let i = 0;
  while (i < sqlText.length) {
    const ch = sqlText[i]!;
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      let val = quote;
      while (j < sqlText.length) {
        val += sqlText[j]!;
        if (sqlText[j] === quote) {
          if (sqlText[j + 1] === quote) {
            val += sqlText[j + 1]!;
            j += 2;
            continue;
          }
          j++;
          break;
        }
        j++;
      }
      tokens.push(val);
      i = j;
      continue;
    }
    if (sqlText.slice(i, i + 2) === '::') {
      // Skip PostgreSQL type casts like ::numeric or ::float
      let j = i + 2;
      while (j < sqlText.length && /[a-zA-Z0-9_]/.test(sqlText[j]!)) j++;
      i = j;
      continue;
    }
    if (
      sqlText.slice(i, i + 2) === '>=' ||
      sqlText.slice(i, i + 2) === '<=' ||
      sqlText.slice(i, i + 2) === '<>' ||
      sqlText.slice(i, i + 2) === '!='
    ) {
      tokens.push(sqlText.slice(i, i + 2));
      i += 2;
      continue;
    }
    if ('(),.+-*/=<>'.includes(ch)) {
      tokens.push(ch);
      i++;
      continue;
    }
    if (ch === '$') {
      let j = i + 1;
      while (j < sqlText.length && /\d/.test(sqlText[j]!)) j++;
      tokens.push(sqlText.slice(i, j));
      i = j;
      continue;
    }
    let j = i;
    while (j < sqlText.length && /[a-zA-Z0-9_.]/.test(sqlText[j]!)) j++;
    if (j === i) {
      tokens.push(ch);
      i++;
    } else {
      tokens.push(sqlText.slice(i, j));
      i = j;
    }
  }
  return tokens;
}

function unquote(tok: string): string {
  if ((tok.startsWith('"') && tok.endsWith('"')) || (tok.startsWith("'") && tok.endsWith("'"))) {
    return tok.slice(1, -1);
  }
  return tok;
}

function evaluateSqlExpr(
  sqlObj: SQL,
  ctx: JoinedCtx,
  groupRows?: JoinedCtx[]
): unknown {
  const { sql: sqlText, params } = dialect.sqlToQuery(sqlObj);
  const tokens = tokenizeSql(sqlText);
  let pos = 0;

  const peek = () => tokens[pos];
  const next = () => tokens[pos++];

  function parseOr(): unknown {
    let left = parseAnd();
    while (peek()?.toLowerCase() === 'or') {
      next();
      const right = parseAnd();
      left = Boolean(left) || Boolean(right);
    }
    return left;
  }

  function parseAnd(): unknown {
    let left = parseCompare();
    while (peek()?.toLowerCase() === 'and') {
      next();
      const right = parseCompare();
      left = Boolean(left) && Boolean(right);
    }
    return left;
  }

  function parseCompare(): unknown {
    const left = parseAdd();
    const op = peek()?.toLowerCase();
    if (!op) return left;

    if (op === '=' || op === '<>' || op === '!=' || op === '>' || op === '>=' || op === '<' || op === '<=') {
      next();
      const right = parseAdd();
      if (op === '=') return left === right;
      if (op === '<>' || op === '!=') return left !== right;
      if (left === null || left === undefined || right === null || right === undefined) return false;
      if (op === '>') return Number(left) > Number(right);
      if (op === '>=') return Number(left) >= Number(right);
      if (op === '<') return Number(left) < Number(right);
      if (op === '<=') return Number(left) <= Number(right);
    }

    if (op === 'ilike' || op === 'like') {
      next();
      const right = String(parseAdd() ?? '');
      if (left === null || left === undefined) return false;
      const hay = String(left);
      const escaped = right.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.');
      const regex = new RegExp(`^${escaped}$`, op === 'ilike' ? 'i' : '');
      return regex.test(hay);
    }

    if (op === 'in') {
      next();
      if (peek() === '(') next();
      const items: unknown[] = [];
      while (peek() && peek() !== ')') {
        items.push(parseAdd());
        if (peek() === ',') next();
      }
      if (peek() === ')') next();
      return items.includes(left);
    }

    if (op === 'is') {
      next();
      if (peek()?.toLowerCase() === 'not') {
        next();
        if (peek()?.toLowerCase() === 'null') next();
        return left !== null && left !== undefined;
      }
      if (peek()?.toLowerCase() === 'null') next();
      return left === null || left === undefined;
    }

    return left;
  }

  function parseAdd(): unknown {
    let left = parseMul();
    while (peek() === '+' || peek() === '-') {
      const op = next();
      const right = parseMul();
      left = op === '+' ? Number(left ?? 0) + Number(right ?? 0) : Number(left ?? 0) - Number(right ?? 0);
    }
    return left;
  }

  function parseMul(): unknown {
    let left = parsePrimary();
    while (peek() === '*' || peek() === '/') {
      const op = next();
      const right = parsePrimary();
      left = op === '*' ? Number(left ?? 0) * Number(right ?? 0) : Number(left ?? 0) / Number(right ?? 1);
    }
    return left;
  }

  function parsePrimary(): unknown {
    const tok = peek();
    if (!tok) return undefined;

    if (tok === '(') {
      next();
      const val = parseOr();
      if (peek() === ')') next();
      return val;
    }

    if (tok.startsWith('$') && /^\$\d+$/.test(tok)) {
      next();
      const idx = Number(tok.slice(1)) - 1;
      return params[idx];
    }

    if (tok === '*') {
      next();
      return '*';
    }

    if (/^-?\d+(\.\d+)?$/.test(tok)) {
      next();
      return Number(tok);
    }

    if (tok.startsWith("'")) {
      next();
      return unquote(tok);
    }

    const lower = tok.toLowerCase();
    if (lower === 'true') {
      next();
      return true;
    }
    if (lower === 'false') {
      next();
      return false;
    }
    if (lower === 'null') {
      next();
      return null;
    }

    // Function call like count(*), AVG(...), ROUND(..., 1)
    if (tokens[pos + 1] === '(') {
      const fnName = next()!.toLowerCase();
      next(); // consume '('
      if (fnName === 'count') {
        // consume up to ')'
        let depth = 1;
        while (pos < tokens.length && depth > 0) {
          const t = next();
          if (t === '(') depth++;
          else if (t === ')') depth--;
        }
        return groupRows ? groupRows.length : 1;
      }
      if (fnName === 'avg') {
        const argStart = pos;
        let depth = 1;
        const innerTokens: string[] = [];
        while (pos < tokens.length && depth > 0) {
          const t = next()!;
          if (t === '(') depth++;
          else if (t === ')') {
            depth--;
            if (depth === 0) break;
          }
          innerTokens.push(t);
        }
        const rows = groupRows ?? [ctx];
        if (rows.length === 0) return null;
        // Evaluate inner column reference on each row
        let sum = 0;
        let cnt = 0;
        for (const r of rows) {
          const val = evalSimpleTokens(innerTokens, r, params);
          if (typeof val === 'number' && !Number.isNaN(val)) {
            sum += val;
            cnt++;
          }
        }
        void argStart;
        return cnt > 0 ? sum / cnt : null;
      }
      if (fnName === 'round') {
        const val = parseOr();
        let decimals = 0;
        if (peek() === ',') {
          next();
          decimals = Number(parseOr() ?? 0);
        }
        if (peek() === ')') next();
        if (val === null || val === undefined) return null;
        const factor = Math.pow(10, decimals);
        return Math.round(Number(val) * factor) / factor;
      }
      // Generic fallback: evaluate first arg
      const val = parseOr();
      while (peek() && peek() !== ')') next();
      if (peek() === ')') next();
      return val;
    }

    // Table.Column reference: "table"."col" or table.col
    if (tokens[pos + 1] === '.' && tokens[pos + 2]) {
      const tbl = unquote(next()!);
      next(); // '.'
      const col = unquote(next()!);
      return colRefToValue(tbl, col, ctx);
    }

    next();
    return unquote(tok);
  }

  return parseOr();
}

function evalSimpleTokens(tokens: string[], ctx: JoinedCtx, params: unknown[]): unknown {
  if (tokens.length === 3 && tokens[1] === '.') {
    return colRefToValue(unquote(tokens[0]!), unquote(tokens[2]!), ctx);
  }
  if (tokens.length === 1 && tokens[0]!.startsWith('$')) {
    return params[Number(tokens[0]!.slice(1)) - 1];
  }
  return null;
}

function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a === null || a === undefined) return 1;
  if (b === null || b === undefined) return -1;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b));
}

function applyDefaults(meta: TableMeta, input: Row, nextId: number): Row {
  const row: Row = {};
  for (const [jsKey, col] of Object.entries(meta.columns)) {
    if (input[jsKey] !== undefined) {
      row[jsKey] = input[jsKey];
    } else if (col.name === 'id' && col.dataType === 'number') {
      row[jsKey] = nextId;
    } else if (col.hasDefault) {
      if (col.default !== undefined) {
        row[jsKey] = col.default;
      } else if (col.dataType === 'date') {
        row[jsKey] = new Date();
      } else {
        row[jsKey] = null;
      }
    } else {
      row[jsKey] = null;
    }
  }
  return row;
}

export function createMockDb() {
  const tables = new Map<string, Row[]>();
  const seqs = new Map<string, number>();

  for (const t of ALL_TABLES) {
    const name = getTableName(t);
    tables.set(name, []);
    seqs.set(name, 1);
  }

  // Load persisted state from disk if available
  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const raw = fs.readFileSync(DB_FILE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as {
        tables?: Record<string, Row[]>;
        seqs?: Record<string, number>;
      };
      if (parsed.tables) {
        for (const [name, rows] of Object.entries(parsed.tables)) {
          const meta = tableMetas.get(name);
          if (!meta) continue;
          const revived = rows.map((row) => {
            const out: Row = { ...row };
            for (const [jsKey, col] of Object.entries(meta.columns)) {
              if (col.dataType === 'date' && typeof out[jsKey] === 'string') {
                out[jsKey] = new Date(out[jsKey] as string);
              }
            }
            return out;
          });
          tables.set(name, revived);
        }
      }
      if (parsed.seqs) {
        for (const [name, nextVal] of Object.entries(parsed.seqs)) {
          if (typeof nextVal === 'number') seqs.set(name, nextVal);
        }
      }
    }
  } catch (err) {
    console.warn('[AI Studio] Could not load persisted mock DB file, starting fresh:', err);
  }

  let inTransaction = false;

  function persistToDisk() {
    if (inTransaction) return;
    try {
      fs.mkdirSync(path.dirname(DB_FILE_PATH), { recursive: true });
      const payload = {
        tables: Object.fromEntries(tables.entries()),
        seqs: Object.fromEntries(seqs.entries()),
      };
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(payload), 'utf8');
    } catch (err) {
      console.warn('[AI Studio] Failed to persist mock DB to disk:', err);
    }
  }

  function getRows(tableName: string): Row[] {
    return tables.get(tableName) ?? [];
  }

  function cloneState() {
    const snapTables = new Map<string, Row[]>();
    const snapSeqs = new Map<string, number>();
    for (const [k, v] of tables.entries()) {
      snapTables.set(
        k,
        v.map((r) => ({ ...r }))
      );
    }
    for (const [k, v] of seqs.entries()) {
      snapSeqs.set(k, v);
    }
    return { snapTables, snapSeqs };
  }

  function restoreState(snap: { snapTables: Map<string, Row[]>; snapSeqs: Map<string, number> }) {
    for (const [k, v] of snap.snapTables.entries()) {
      tables.set(k, v);
    }
    for (const [k, v] of snap.snapSeqs.entries()) {
      seqs.set(k, v);
    }
  }

  function select(fields?: Record<string, unknown>) {
    let baseTable: Table | null = null;
    const joins: Array<{ type: 'inner' | 'left'; table: Table; on: SQL }> = [];
    let whereCond: SQL | undefined;
    let groupCols: PgColumn[] = [];
    let orderExprs: Array<PgColumn | SQL> = [];
    let limitNum: number | undefined;

    const execute = async (): Promise<unknown[]> => {
      if (!baseTable) return [];
      const baseMeta = getMeta(baseTable);
      let contexts: JoinedCtx[] = getRows(baseMeta.name).map((r) => ({
        [baseMeta.name]: r,
      }));

      for (const j of joins) {
        const jMeta = getMeta(j.table);
        const jRows = getRows(jMeta.name);
        const nextContexts: JoinedCtx[] = [];
        for (const ctx of contexts) {
          let matchedAny = false;
          for (const jr of jRows) {
            const candidate: JoinedCtx = { ...ctx, [jMeta.name]: jr };
            if (Boolean(evaluateSqlExpr(j.on, candidate))) {
              nextContexts.push(candidate);
              matchedAny = true;
            }
          }
          if (!matchedAny && j.type === 'left') {
            nextContexts.push({ ...ctx, [jMeta.name]: null });
          }
        }
        contexts = nextContexts;
      }

      if (whereCond) {
        contexts = contexts.filter((ctx) => Boolean(evaluateSqlExpr(whereCond!, ctx)));
      }

      const resolveField = (spec: unknown, ctx: JoinedCtx, grp?: JoinedCtx[]) => {
        if (is(spec, PgColumn)) {
          const tName = getTableName(spec.table);
          const meta = tableMetas.get(tName);
          const row = ctx[tName];
          if (!meta || !row) return null;
          const jsKey = meta.colSqlToJs.get(spec.name) ?? spec.name;
          return row[jsKey] ?? null;
        }
        if (is(spec, SQL)) {
          return evaluateSqlExpr(spec, ctx, grp);
        }
        return spec ?? null;
      };

      // Handle groupBy or pure aggregate select (e.g., select({ value: count() }))
      const hasAggregateOnly =
        fields &&
        groupCols.length === 0 &&
        Object.values(fields).some((v) => {
          if (!is(v, SQL)) return false;
          const q = dialect.sqlToQuery(v).sql.toLowerCase();
          return q.includes('count(') || q.includes('avg(');
        });

      if (groupCols.length > 0) {
        const groups = new Map<string, JoinedCtx[]>();
        for (const ctx of contexts) {
          const key = JSON.stringify(groupCols.map((c) => resolveField(c, ctx)));
          const list = groups.get(key) ?? [];
          list.push(ctx);
          groups.set(key, list);
        }
        const out: Row[] = [];
        for (const grp of groups.values()) {
          const rep = grp[0]!;
          const rowOut: Row = {};
          if (fields) {
            for (const [k, spec] of Object.entries(fields)) {
              rowOut[k] = resolveField(spec, rep, grp);
            }
          }
          out.push(rowOut);
        }
        contexts = out.map((r) => ({ __projected: r }));
        if (limitNum !== undefined) contexts = contexts.slice(0, limitNum);
        return contexts.map((c) => c.__projected);
      }

      if (hasAggregateOnly && fields) {
        const rep = contexts[0] ?? {};
        const rowOut: Row = {};
        for (const [k, spec] of Object.entries(fields)) {
          rowOut[k] = resolveField(spec, rep, contexts);
        }
        return [rowOut];
      }

      if (orderExprs.length > 0) {
        contexts = [...contexts].sort((a, b) => {
          for (const expr of orderExprs) {
            let cmp = 0;
            if (is(expr, PgColumn)) {
              cmp = compareValues(resolveField(expr, a), resolveField(expr, b));
            } else if (is(expr, SQL)) {
              const q = dialect.sqlToQuery(expr).sql;
              const isDesc = /\s+desc\s*$/i.test(q);
              const clean = q.replace(/\s+(desc|asc)\s*$/i, '').trim();
              const toks = tokenizeSql(clean);
              const va = evalSimpleTokens(toks, a, []);
              const vb = evalSimpleTokens(toks, b, []);
              cmp = compareValues(va, vb);
              if (isDesc) cmp = -cmp;
            }
            if (cmp !== 0) return cmp;
          }
          return 0;
        });
      }

      if (limitNum !== undefined) {
        contexts = contexts.slice(0, limitNum);
      }

      if (!fields) {
        return contexts.map((ctx) => ({ ...ctx[baseMeta.name] }));
      }

      return contexts.map((ctx) => {
        const out: Row = {};
        for (const [k, spec] of Object.entries(fields)) {
          out[k] = resolveField(spec, ctx);
        }
        return out;
      });
    };

    const builder: Record<string, unknown> = {
      from(table: Table) {
        baseTable = table;
        return builder;
      },
      innerJoin(table: Table, on: SQL) {
        joins.push({ type: 'inner', table, on });
        return builder;
      },
      leftJoin(table: Table, on: SQL) {
        joins.push({ type: 'left', table, on });
        return builder;
      },
      where(cond: SQL | undefined) {
        whereCond = cond;
        return builder;
      },
      groupBy(...cols: PgColumn[]) {
        groupCols = cols;
        return builder;
      },
      orderBy(...cols: Array<PgColumn | SQL>) {
        orderExprs = cols;
        return builder;
      },
      limit(n: number) {
        limitNum = n;
        return builder;
      },
      then<TResult1 = unknown[], TResult2 = never>(
        onfulfilled?: ((value: unknown[]) => TResult1 | PromiseLike<TResult1>) | null,
        onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
      ) {
        return execute().then(onfulfilled, onrejected);
      },
    };

    return builder;
  }

  function insert(table: Table) {
    const meta = getMeta(table);
    let rowsToInsert: Row[] = [];
    let conflictMode: 'none' | 'nothing' | 'update' = 'none';
    let conflictTargetKeys: string[] | null = null;
    let conflictSet: Row | null = null;
    let shouldReturn = false;

    const execute = async (): Promise<Row[]> => {
      const tableRows = getRows(meta.name);
      const resultRows: Row[] = [];

      for (const rawInput of rowsToInsert) {
        let matchedRow: Row | undefined;

        if (conflictMode === 'update' && conflictTargetKeys) {
          matchedRow = tableRows.find((r) =>
            conflictTargetKeys!.every((k) => r[k] === rawInput[k])
          );
        } else if (conflictMode === 'nothing') {
          matchedRow = tableRows.find((r) =>
            meta.uniqueSets.some((keys) =>
              keys.every((k) => rawInput[k] !== undefined && r[k] === rawInput[k])
            )
          );
        }

        if (matchedRow) {
          if (conflictMode === 'update' && conflictSet) {
            for (const [k, v] of Object.entries(conflictSet)) {
              if (v !== undefined) matchedRow[k] = v;
            }
            if ('updatedAt' in meta.columns && conflictSet.updatedAt === undefined) {
              matchedRow.updatedAt = new Date();
            }
            resultRows.push({ ...matchedRow });
          }
          continue;
        }

        const nextId = seqs.get(meta.name) ?? 1;
        seqs.set(meta.name, nextId + 1);
        const created = applyDefaults(meta, rawInput, nextId);
        tableRows.push(created);
        resultRows.push({ ...created });
      }

      persistToDisk();
      return shouldReturn ? resultRows : [];
    };

    const builder: Record<string, unknown> = {
      values(vals: Row | Row[]) {
        rowsToInsert = Array.isArray(vals) ? vals : [vals];
        return builder;
      },
      onConflictDoNothing() {
        conflictMode = 'nothing';
        return builder;
      },
      onConflictDoUpdate(opts: { target: PgColumn | PgColumn[]; set: Row }) {
        conflictMode = 'update';
        const targets = Array.isArray(opts.target) ? opts.target : [opts.target];
        conflictTargetKeys = targets.map((c) => meta.colSqlToJs.get(c.name) ?? c.name);
        conflictSet = opts.set;
        return builder;
      },
      returning() {
        shouldReturn = true;
        return builder;
      },
      then<TResult1 = Row[], TResult2 = never>(
        onfulfilled?: ((value: Row[]) => TResult1 | PromiseLike<TResult1>) | null,
        onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
      ) {
        return execute().then(onfulfilled, onrejected);
      },
    };

    return builder;
  }

  function update(table: Table) {
    const meta = getMeta(table);
    let setVals: Row = {};
    let whereCond: SQL | undefined;
    let shouldReturn = false;

    const execute = async (): Promise<Row[]> => {
      const tableRows = getRows(meta.name);
      const updatedRows: Row[] = [];

      for (const row of tableRows) {
        const ctx: JoinedCtx = { [meta.name]: row };
        if (!whereCond || Boolean(evaluateSqlExpr(whereCond, ctx))) {
          const nextValues: Row = {};
          for (const [k, v] of Object.entries(setVals)) {
            if (is(v, SQL)) {
              nextValues[k] = evaluateSqlExpr(v, ctx);
            } else if (v !== undefined) {
              nextValues[k] = v;
            }
          }
          Object.assign(row, nextValues);
          updatedRows.push({ ...row });
        }
      }

      persistToDisk();
      return shouldReturn ? updatedRows : [];
    };

    const builder: Record<string, unknown> = {
      set(vals: Row) {
        setVals = vals;
        return builder;
      },
      where(cond: SQL | undefined) {
        whereCond = cond;
        return builder;
      },
      returning() {
        shouldReturn = true;
        return builder;
      },
      then<TResult1 = Row[], TResult2 = never>(
        onfulfilled?: ((value: Row[]) => TResult1 | PromiseLike<TResult1>) | null,
        onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
      ) {
        return execute().then(onfulfilled, onrejected);
      },
    };

    return builder;
  }

  function del(table: Table) {
    const meta = getMeta(table);
    let whereCond: SQL | undefined;

    const execute = async (): Promise<void> => {
      const tableRows = getRows(meta.name);
      const remaining: Row[] = [];
      const removedIds: unknown[] = [];

      for (const row of tableRows) {
        const ctx: JoinedCtx = { [meta.name]: row };
        if (!whereCond || Boolean(evaluateSqlExpr(whereCond, ctx))) {
          removedIds.push(row.id);
        } else {
          remaining.push(row);
        }
      }

      tables.set(meta.name, remaining);

      // Basic cascade/set-null referential integrity for product deletion
      if (meta.name === 'products' && removedIds.length > 0) {
        const removedSet = new Set(removedIds);
        tables.set(
          'cart_items',
          getRows('cart_items').filter((ci) => !removedSet.has(ci.productId))
        );
        for (const oi of getRows('order_items')) {
          if (removedSet.has(oi.productId)) oi.productId = null;
        }
      }
      persistToDisk();
    };

    const builder: Record<string, unknown> = {
      where(cond: SQL | undefined) {
        whereCond = cond;
        return builder;
      },
      then<TResult1 = void, TResult2 = never>(
        onfulfilled?: ((value: void) => TResult1 | PromiseLike<TResult1>) | null,
        onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
      ) {
        return execute().then(onfulfilled, onrejected);
      },
    };

    return builder;
  }

  interface MockDbClient {
    select: typeof select;
    insert: typeof insert;
    update: typeof update;
    delete: typeof del;
    transaction<T>(fn: (tx: MockDbClient) => Promise<T>): Promise<T>;
  }

  const dbApi: MockDbClient = {
    select,
    insert,
    update,
    delete: del,
    async transaction<T>(fn: (tx: MockDbClient) => Promise<T>): Promise<T> {
      const snap = cloneState();
      const prevTx = inTransaction;
      inTransaction = true;
      try {
        const res = await fn(dbApi);
        inTransaction = prevTx;
        persistToDisk();
        return res;
      } catch (err) {
        inTransaction = prevTx;
        restoreState(snap);
        throw err;
      }
    },
  };

  return dbApi;
}
