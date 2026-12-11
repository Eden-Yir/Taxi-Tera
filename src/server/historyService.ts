import { and, desc, eq } from 'drizzle-orm';
import { getDb } from '../db/index.ts';
import { searchHistory, terminals } from '../db/schema.ts';

export interface HistoryEntryDto {
  id: string;
  query: string;
  originQuery: string;
  destinationQuery: string;
  subcityFilter: string;
  corridorFilter: string;
  resultCount: number;
  selectedTerminalId?: string;
  selectedTerminalName?: string;
  timestamp: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function serializeHistoryRow(row: {
  id: string;
  originQuery: string;
  destinationQuery: string;
  subcityFilter: string;
  corridorFilter: string;
  resultCount: number;
  selectedTerminalId: string | null;
  terminalName: string | null;
  createdAt: Date;
}): HistoryEntryDto {
  const primaryQuery = row.destinationQuery || row.originQuery;
  return {
    id: row.id,
    query: primaryQuery,
    originQuery: row.originQuery,
    destinationQuery: row.destinationQuery,
    subcityFilter: row.subcityFilter,
    corridorFilter: row.corridorFilter,
    resultCount: row.resultCount,
    selectedTerminalId: row.selectedTerminalId ?? undefined,
    selectedTerminalName: row.terminalName ?? undefined,
    timestamp: row.createdAt.toISOString(),
  };
}

export async function listUserHistory(userId: string, limit = 30): Promise<HistoryEntryDto[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: searchHistory.id,
      originQuery: searchHistory.originQuery,
      destinationQuery: searchHistory.destinationQuery,
      subcityFilter: searchHistory.subcityFilter,
      corridorFilter: searchHistory.corridorFilter,
      resultCount: searchHistory.resultCount,
      selectedTerminalId: searchHistory.selectedTerminalId,
      terminalName: terminals.name,
      createdAt: searchHistory.createdAt,
    })
    .from(searchHistory)
    .leftJoin(terminals, eq(searchHistory.selectedTerminalId, terminals.id))
    .where(eq(searchHistory.userId, userId))
    .orderBy(desc(searchHistory.createdAt))
    .limit(limit);

  return rows.map(serializeHistoryRow);
}

export async function addUserHistory(
  userId: string,
  input: {
    query?: unknown;
    originQuery?: unknown;
    destinationQuery?: unknown;
    subcityFilter?: unknown;
    corridorFilter?: unknown;
    resultCount?: unknown;
    selectedTerminalId?: unknown;
  }
): Promise<{ item: HistoryEntryDto; items: HistoryEntryDto[] }> {
  const db = getDb();

  const originQuery =
    typeof input.originQuery === 'string' ? input.originQuery.trim().slice(0, 120) : '';
  const rawDest =
    typeof input.destinationQuery === 'string'
      ? input.destinationQuery
      : typeof input.query === 'string'
        ? input.query
        : '';
  const destinationQuery = rawDest.trim().slice(0, 120);
  const subcityFilter =
    typeof input.subcityFilter === 'string' && input.subcityFilter.trim()
      ? input.subcityFilter.trim().slice(0, 60)
      : 'all';
  const corridorFilter =
    typeof input.corridorFilter === 'string' && input.corridorFilter.trim()
      ? input.corridorFilter.trim().slice(0, 40)
      : 'all';
  const resultCount =
    typeof input.resultCount === 'number' && Number.isFinite(input.resultCount) && input.resultCount >= 0
      ? Math.floor(input.resultCount)
      : 0;

  let resolvedTerminalId: string | null = null;
  let resolvedTerminalName: string | null = null;

  if (typeof input.selectedTerminalId === 'string' && input.selectedTerminalId.trim()) {
    const candidateId = input.selectedTerminalId.trim().slice(0, 80);
    const [terminal] = await db
      .select({ id: terminals.id, name: terminals.name })
      .from(terminals)
      .where(eq(terminals.id, candidateId))
      .limit(1);
    if (terminal) {
      resolvedTerminalId = terminal.id;
      resolvedTerminalName = terminal.name;
    }
  }

  const [created] = await db
    .insert(searchHistory)
    .values({
      userId,
      originQuery,
      destinationQuery,
      subcityFilter,
      corridorFilter,
      resultCount,
      selectedTerminalId: resolvedTerminalId,
    })
    .returning();

  const item = serializeHistoryRow({
    id: created.id,
    originQuery: created.originQuery,
    destinationQuery: created.destinationQuery,
    subcityFilter: created.subcityFilter,
    corridorFilter: created.corridorFilter,
    resultCount: created.resultCount,
    selectedTerminalId: created.selectedTerminalId,
    terminalName: resolvedTerminalName,
    createdAt: created.createdAt,
  });

  const items = await listUserHistory(userId, 30);
  return { item, items };
}

export async function deleteUserHistoryItem(
  userId: string,
  entryId: string
): Promise<{ deleted: boolean; items: HistoryEntryDto[] }> {
  if (!UUID_REGEX.test(entryId)) {
    return {
      deleted: false,
      items: await listUserHistory(userId, 30),
    };
  }

  const db = getDb();
  const removed = await db
    .delete(searchHistory)
    .where(and(eq(searchHistory.id, entryId), eq(searchHistory.userId, userId)))
    .returning({ id: searchHistory.id });

  const items = await listUserHistory(userId, 30);
  return {
    deleted: removed.length > 0,
    items,
  };
}

export async function clearUserHistory(userId: string): Promise<HistoryEntryDto[]> {
  const db = getDb();
  await db.delete(searchHistory).where(eq(searchHistory.userId, userId));
  return [];
}
