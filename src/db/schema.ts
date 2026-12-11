import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    fullName: text('full_name').notNull(),
    username: text('username').notNull().unique(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    passwordSalt: text('password_salt').notNull(),
    role: text('role').notNull().default('user'),
    tokenVersion: integer('token_version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('users_role_idx').on(table.role)]
);

export const revokedTokens = pgTable(
  'revoked_tokens',
  {
    jti: text('jti').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('revoked_tokens_user_idx').on(table.userId),
    index('revoked_tokens_expires_idx').on(table.expiresAt),
  ]
);

export const passwordResets = pgTable(
  'password_resets',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('password_resets_user_idx').on(table.userId)]
);

export const terminals = pgTable(
  'terminals',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    amharicName: text('amharic_name'),
    aliases: jsonb('aliases').$type<string[]>().notNull().default([]),
    subcity: text('subcity').notNull(),
    locality: text('locality').notNull(),
    corridor: text('corridor').notNull(),
    lat: doublePrecision('lat').notNull(),
    lng: doublePrecision('lng').notNull(),
    coordinateSource: text('coordinate_source').notNull(),
    coordinateVerified: boolean('coordinate_verified').notNull().default(true),
    fieldSurveyStatus: text('field_survey_status').notNull().default('pending_field_survey'),
    nearbyTerminalIds: jsonb('nearby_terminal_ids').$type<string[]>().notNull().default([]),
    documentedNotes: text('documented_notes').notNull(),
    streetAddress: text('street_address'),
    operatingHours: text('operating_hours'),
    fareNote: text('fare_note'),
    verificationNote: text('verification_note').notNull(),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('terminals_subcity_idx').on(table.subcity),
    index('terminals_corridor_idx').on(table.corridor),
    index('terminals_name_idx').on(table.name),
  ]
);

export const routes = pgTable(
  'routes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    routeCode: text('route_code').notNull().unique(),
    name: text('name').notNull(),
    startTerminalId: text('start_terminal_id')
      .notNull()
      .references(() => terminals.id, { onDelete: 'restrict' }),
    endTerminalId: text('end_terminal_id')
      .notNull()
      .references(() => terminals.id, { onDelete: 'restrict' }),
    distanceKm: doublePrecision('distance_km'),
    estimatedDurationMin: integer('estimated_duration_min'),
    frequencyNote: text('frequency_note'),
    fareEtb: integer('fare_etb'),
    fareSource: text('fare_source'),
    dataVerification: text('data_verification').notNull().default('unverified'),
    notes: text('notes'),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('routes_start_terminal_idx').on(table.startTerminalId),
    index('routes_end_terminal_idx').on(table.endTerminalId),
  ]
);

export const routeStops = pgTable(
  'route_stops',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    routeId: uuid('route_id')
      .notNull()
      .references(() => routes.id, { onDelete: 'cascade' }),
    terminalId: text('terminal_id').references(() => terminals.id, { onDelete: 'set null' }),
    stopName: text('stop_name').notNull(),
    stopOrder: integer('stop_order').notNull(),
    lat: doublePrecision('lat').notNull(),
    lng: doublePrecision('lng').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('route_stops_order_uidx').on(table.routeId, table.stopOrder)]
);

export const searchHistory = pgTable(
  'search_history',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    originQuery: text('origin_query').notNull().default(''),
    destinationQuery: text('destination_query').notNull().default(''),
    subcityFilter: text('subcity_filter').notNull().default('all'),
    corridorFilter: text('corridor_filter').notNull().default('all'),
    resultCount: integer('result_count').notNull().default(0),
    selectedTerminalId: text('selected_terminal_id').references(() => terminals.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('search_history_user_created_idx').on(table.userId, table.createdAt)]
);

export const savedRoutes = pgTable(
  'saved_routes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    routeId: uuid('route_id')
      .notNull()
      .references(() => routes.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('saved_routes_user_route_uidx').on(table.userId, table.routeId)]
);

export const managementLogs = pgTable(
  'management_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    coordinatorId: uuid('coordinator_id').references(() => users.id, { onDelete: 'set null' }),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
    summary: text('summary').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('management_logs_created_idx').on(table.createdAt)]
);
