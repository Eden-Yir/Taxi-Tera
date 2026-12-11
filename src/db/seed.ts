import 'dotenv/config';
import { ADDIS_TERMINALS } from '../data/terminals.ts';
import { closeDb, getDb } from './index.ts';
import { terminals } from './schema.ts';

export async function seedTerminals(): Promise<{ attempted: number; inserted: number }> {
  const db = getDb();

  const rows = ADDIS_TERMINALS.map((t) => ({
    id: t.id,
    name: t.name,
    amharicName: t.amharicName ?? null,
    aliases: t.aliases,
    subcity: t.subcity,
    locality: t.locality,
    corridor: t.corridor,
    lat: t.lat,
    lng: t.lng,
    coordinateSource: t.coordinateSource,
    coordinateVerified: t.coordinateVerified,
    fieldSurveyStatus: t.fieldSurveyStatus,
    nearbyTerminalIds: t.nearbyTerminalIds,
    documentedNotes: t.documentedNotes,
    streetAddress: t.streetAddress,
    operatingHours: t.operatingHours,
    fareNote: t.fareNote,
    verificationNote: t.verificationNote,
  }));

  const inserted = await db
    .insert(terminals)
    .values(rows)
    .onConflictDoNothing({ target: terminals.id })
    .returning({ id: terminals.id });

  return {
    attempted: rows.length,
    inserted: inserted.length,
  };
}

const isMain = process.argv[1]?.endsWith('seed.ts');
if (isMain) {
  seedTerminals()
    .then((res) => {
      console.log('Seed completed:', res);
    })
    .catch((err) => {
      console.error('Seed failed:', err instanceof Error ? err.message : err);
      process.exitCode = 1;
    })
    .finally(() => closeDb());
}
