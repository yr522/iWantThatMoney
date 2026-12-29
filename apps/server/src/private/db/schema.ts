import { sql } from 'drizzle-orm';
import { bigint, boolean, check, date, index, integer, jsonb, pgTable, primaryKey, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core';
import type {
  ActiveHuntRecord, BossId, CharacterProfile, CustomArtKind, Parcel, PetColorId, PetSpeciesId, PetTemperamentId, QuestState, RanchFeedId, RanchHelper, RanchNews, RanchRecord, RanchSpeciesId, ReportReason,
} from '@moratorium/shared';

/** Fields whose source of truth is a column or another table; never duplicated inside `profile`. */
export type StoredProfile = Omit<CharacterProfile, 'id' | 'nickname' | 'recoveryCode' | 'letters' | 'mailRevision' | 'lastActiveAt' | 'huntPaid' | 'pets'> & {
  quests?: QuestState;
};

const at = (name: string) => timestamp(name, { withTimezone: true });

export const accounts = pgTable(
  'accounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    recoveryHash: text('recovery_hash').notNull().unique(),
    status: text('status', { enum: ['active', 'blocked'] }).notNull().default('active'),
    /** Changed only from the operator's computer (gm.ts). */
    role: text('role', { enum: ['player', 'gm'] }).notNull().default('player'),
    createdAt: at('created_at').notNull().defaultNow(),
  },
  (t) => [check('accounts_status_check', sql`${t.status} in ('active', 'blocked')`), check('accounts_role_check', sql`${t.role} in ('player', 'gm')`)],
);

export const invites = pgTable('invites', {
  codeHash: text('code_hash').primaryKey(),
  usedBy: uuid('used_by').unique().references(() => accounts.id),
  expiresAt: at('expires_at').notNull(),
  createdAt: at('created_at').notNull().defaultNow(),
});

export const sessions = pgTable(
  'sessions',
  {
    tokenHash: text('token_hash').primaryKey(),
    accountId: uuid('account_id').notNull().references(() => accounts.id),
    expiresAt: at('expires_at').notNull(),
    revokedAt: at('revoked_at'),
    createdAt: at('created_at').notNull().defaultNow(),
  },
  (t) => [index('sessions_account_idx').on(t.accountId)],
);

export const characters = pgTable(
  'characters',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** Null once the player deleted the character (characterDeletion.ts), so lookups by account never find it. */
    accountId: uuid('account_id').unique().references(() => accounts.id),
    nickname: text('nickname').notNull(),
    /** Null once deleted, which frees the name. */
    nicknameKey: text('nickname_key').unique(),
    version: integer('version').notNull().default(1),
    lastSaveId: uuid('last_save_id'),
    /** Tabs share the cookie, so the tab currently allowed to change the character is tracked here. */
    activePlayId: uuid('active_play_id'),
    schemaVersion: integer('schema_version').notNull().default(1),
    profile: jsonb('profile').$type<StoredProfile>().notNull(),
    createdAt: at('created_at').notNull().defaultNow(),
    updatedAt: at('updated_at').notNull().defaultNow(),
    /** Last save, play start or plaza exit. Offline rewards count from here. */
    lastSeenAt: at('last_seen_at').notNull().defaultNow(),
    /** Millionths carried over instead of rounding away each small server payment. */
    huntGoldMicros: integer('hunt_gold_micros').notNull().default(0),
    /**
     * The hunt going on, or one that ended with kills still to be paid (docs/27-background-hunt.md §3-7). One value per
     * character, overwritten in place and set back to null when it is over, so it never grows.
     */
    activeHunt: jsonb('active_hunt').$type<ActiveHuntRecord | null>(),
    deletedAt: at('deleted_at'),
    /** Whose character it was, for the operator. */
    formerAccountId: uuid('former_account_id').references(() => accounts.id),
    /**
     * May choose its class once more for free (2026-12-25 class change, characters.ts reselectCharacterClass). Set by
     * migration 0010 for characters of a changed class; only the server changes it, never a save.
     */
    classReselectPending: boolean('class_reselect_pending').notNull().default(false),
    /** Waterings left in the watering can. Filled at the farm well, spent one per watering. */
    farmWater: integer('farm_water').notNull().default(0),
  },
  (t) => [
    check('hunt_gold_fraction', sql`${t.huntGoldMicros} between 0 and 999999`),
    check('characters_version_check', sql`${t.version} > 0`),
    check('characters_farm_water_check', sql`${t.farmWater} >= 0 and ${t.farmWater} <= 10`),
    check('characters_deleted_check', sql`(${t.deletedAt} is null) = (${t.accountId} is not null) and (${t.deletedAt} is null) = (${t.nicknameKey} is not null)`),
  ],
);

export const letters = pgTable(
  'letters',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    senderId: uuid('sender_id').notNull().references(() => characters.id),
    recipientId: uuid('recipient_id').notNull().references(() => characters.id),
    /** Client-generated per confirmed send, so a retry never charges or sends twice. */
    sendKey: uuid('send_key').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    paper: text('paper').notNull(),
    items: jsonb('items').$type<Parcel[]>().notNull(),
    createdAt: at('created_at').notNull().defaultNow(),
    claimedAt: at('claimed_at'),
    deletedAt: at('deleted_at'),
  },
  (t) => [
    unique('letters_send_key_unique').on(t.senderId, t.sendKey),
    index('letters_inbox_idx').on(t.recipientId, t.createdAt.desc()).where(sql`${t.deletedAt} is null`),
    check('letters_delete_check', sql`${t.deletedAt} is null or ${t.claimedAt} is not null or jsonb_array_length(${t.items}) = 0`),
  ],
);

/** Portrait and skill cut-in a player chose. Kept apart from `profile`, which is sent with every save. */
export const characterArt = pgTable(
  'character_art',
  {
    characterId: uuid('character_id').notNull().references(() => characters.id),
    kind: text('kind').$type<CustomArtKind>().notNull(),
    /** Base64 JPEG without a data URL prefix. */
    image: text('image').notNull(),
    updatedAt: at('updated_at').notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.characterId, t.kind] }),
    check('character_art_kind_check', sql`${t.kind} in ('portrait', 'cutIn')`),
  ],
);

/** One player reporting another. Read by the operator with `admin reports`. */
export const reports = pgTable(
  'reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reporterId: uuid('reporter_id').notNull().references(() => characters.id),
    targetId: uuid('target_id').notNull().references(() => characters.id),
    reason: text('reason').$type<ReportReason>().notNull(),
    /** What the reported player had said lately, taken by the server: the reporter can't write it. */
    chats: jsonb('chats').$type<Array<{ at: number; text: string }>>().notNull(),
    /** KST calendar day, because one player reports another at most once a day. */
    day: date('day').notNull(),
    createdAt: at('created_at').notNull().defaultNow(),
  },
  (t) => [unique('reports_daily_unique').on(t.reporterId, t.targetId, t.day), index('reports_created_idx').on(t.createdAt.desc())],
);

/** Each character's best clear of a weekly boss. */
export const raidRecords = pgTable(
  'raid_records',
  {
    characterId: uuid('character_id').notNull().references(() => characters.id),
    bossId: text('boss_id').$type<BossId>().notNull(),
    /** KST week key; the ranking starts over every Monday. */
    week: text('week').notNull(),
    clearMs: integer('clear_ms').notNull(),
    achievedAt: at('achieved_at').notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.characterId, t.bossId, t.week] }),
    index('raid_records_rank_idx').on(t.bossId, t.week, t.clearMs),
    check('raid_records_time_check', sql`${t.clearMs} > 0`),
  ],
);

export const worldState = pgTable(
  'world_state',
  { key: text('key').primaryKey(), value: bigint('value', { mode: 'number' }).notNull() },
  (t) => [check('world_state_value_check', sql`${t.value} between 0 and 9007199254740991`)],
);

/** Answers to farm and ranch writes by client-chosen `actionId`, so a retried request never runs twice. */
export const farmActions = pgTable(
  'farm_actions',
  {
    characterId: uuid('character_id').notNull().references(() => characters.id, { onDelete: 'cascade' }),
    actionId: uuid('action_id').notNull(),
    response: jsonb('response').notNull(),
    createdAt: at('created_at').notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.characterId, t.actionId] }), index('farm_actions_created_idx').on(t.createdAt)],
);

/** Written by GMs in the game. A removed one is only hidden. */
export const notices = pgTable(
  'notices',
  {
    no: integer('no').primaryKey().generatedAlwaysAsIdentity(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    pinned: boolean('pinned').notNull().default(false),
    version: integer('version').notNull().default(1),
    authorId: uuid('author_id').notNull().references(() => accounts.id),
    createdAt: at('created_at').notNull().defaultNow(),
    updatedAt: at('updated_at'),
    removedAt: at('removed_at'),
  },
);

/** Everything done with or to a GM account. `response` answers a repeated `requestId`. Never holds a code or a cookie. */
export const gmActions = pgTable(
  'gm_actions',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    actor: text('actor', { enum: ['gm', 'operator'] }).notNull(),
    action: text('action').notNull(),
    /** The GM; empty for the operator's computer. */
    accountId: uuid('account_id').references(() => accounts.id),
    targetAccountId: uuid('target_account_id').references(() => accounts.id),
    noticeNo: integer('notice_no').references(() => notices.no),
    request: jsonb('request'),
    response: jsonb('response'),
    requestId: uuid('request_id'),
    createdAt: at('created_at').notNull().defaultNow(),
  },
  (t) => [
    unique('gm_actions_request_unique').on(t.accountId, t.requestId),
    check('gm_actions_actor_check', sql`(${t.actor} = 'gm' and ${t.accountId} is not null and ${t.requestId} is not null) or (${t.actor} = 'operator' and ${t.targetAccountId} is not null)`),
  ],
);

/** The world's farm plots (FARM_TOTAL_WORLD_PLOTS: 24 village + 32 meadow, docs/31), created on start. `ownerId` is null while a plot is for sale. */
export const farmPlots = pgTable(
  'farm_plots',
  {
    plotIndex: integer('plot_index').primaryKey(),
    ownerId: uuid('owner_id').references(() => characters.id, { onDelete: 'set null' }),
    purchasedAt: at('purchased_at'),
    /** Last time the owner tilled, planted, watered or harvested. Neighbours' help never changes it. */
    lastOwnerActionAt: at('last_owner_action_at'),
    warn3SentAt: at('warn3_sent_at'),
    warn1SentAt: at('warn1_sent_at'),
  },
  (t) => [
    index('farm_plots_owner_idx').on(t.ownerId),
    index('farm_plots_last_action_idx').on(t.lastOwnerActionAt),
    check('farm_plots_index_check', sql`${t.plotIndex} between 0 and 55`),
  ],
);

/** Nine tiles (3x3) per plot. Crop state is only timestamps; the stage is computed (see shared `evaluateFarmTileState`). */
export const farmTiles = pgTable(
  'farm_tiles',
  {
    plotIndex: integer('plot_index').notNull().references(() => farmPlots.plotIndex, { onDelete: 'cascade' }),
    tileIndex: integer('tile_index').notNull(),
    tilled: boolean('tilled').notNull().default(false),
    grade: integer('grade').notNull().default(0),
    /** Failed grade-up rolls in a row, for the pity guarantee. */
    failCount: integer('fail_count').notNull().default(0),
    cropId: text('crop_id'),
    plantedAt: at('planted_at'),
    lastWateredAt: at('last_watered_at'),
    waterCount: integer('water_count').notNull().default(0),
    /** Tilling hits so far; 5 = fully tilled (shared FARM_TILL_HITS_REQUIRED). */
    tillProgress: integer('till_progress').notNull().default(0),
  },
  (t) => [
    primaryKey({ columns: [t.plotIndex, t.tileIndex] }),
    check('farm_tiles_index_check', sql`${t.tileIndex} between 0 and 8`),
    check('farm_tiles_till_progress_check', sql`${t.tillProgress} between 0 and 5`),
    check('farm_tiles_grade_check', sql`${t.grade} between 0 and 4`),
    check('farm_tiles_counts_check', sql`${t.failCount} >= 0 and ${t.waterCount} >= 0`),
  ],
);

/**
 * The one shared ranch (docs/35). Its row is the lock of everything in it, and `version` tells a server whether what it
 * keeps in memory is still what is stored. Nothing ticks: `at` is the moment up to which it has been worked out.
 */
export const ranchWorld = pgTable(
  'ranch_world',
  {
    id: integer('id').primaryKey(),
    version: integer('version').notNull().default(1),
    at: at('at').notNull(),
    /** Set while the operator has stopped the ranch (`admin ranch pause`). */
    pausedAt: at('paused_at'),
    /** Portions in each trough. */
    food: jsonb('food').$type<Record<RanchFeedId, number>>().notNull(),
  },
  (t) => [check('ranch_world_one_check', sql`${t.id} = 1`)],
);

/** Everybody's animals. The columns are the fields of shared `RanchAnimal`; where an animal stands is never stored. */
export const ranchAnimals = pgTable(
  'ranch_animals',
  {
    id: uuid('id').primaryKey(),
    ownerId: uuid('owner_id').notNull().references(() => characters.id),
    species: text('species').$type<RanchSpeciesId>().notNull(),
    name: text('name').notNull(),
    fullUntil: at('full_until').notNull(),
    meals: integer('meals').notNull(),
    grown: integer('grown').notNull(),
    grownAt: at('grown_at').notNull(),
    need: integer('need').notNull(),
    harvests: integer('harvests').notNull(),
    /** Bit 0 and 1: the first and second wish of this harvest were answered. */
    cared: integer('cared').notNull(),
    helpers: jsonb('helpers').$type<RanchHelper[]>().notNull(),
    boughtAt: at('bought_at').notNull().defaultNow(),
  },
  (t) => [
    index('ranch_animals_owner_idx').on(t.ownerId),
    check('ranch_animals_counts_check', sql`${t.meals} >= 0 and ${t.grown} >= 0 and ${t.need} > 0 and ${t.harvests} >= 0 and ${t.cared} between 0 and 3`),
  ],
);

/** What a character's ranch days left behind: retired animals, and what happened while away. */
export const ranchKeepers = pgTable('ranch_keepers', {
  characterId: uuid('character_id').primaryKey().references(() => characters.id),
  retired: integer('retired').notNull().default(0),
  /** Portions poured that have not made up a whole reward yet. */
  poured: integer('poured').notNull().default(0),
  records: jsonb('records').$type<RanchRecord[]>().notNull().default([]),
  news: jsonb('news').$type<RanchNews[]>().notNull().default([]),
});

/**
 * The pet a character tamed (docs/40-pets.md). Three slots per character. Slot range and uniqueness hold
 * true even when two tames of one character race. The character row is never deleted, so deletion removes it itself.
 */
export const characterPets = pgTable(
  'character_pets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    characterId: uuid('character_id').notNull().references(() => characters.id, { onDelete: 'cascade' }),
    slot: integer('slot').notNull().default(0),
    following: boolean('following').notNull().default(false),
    species: text('species').$type<PetSpeciesId>().notNull(),
    color: text('color').$type<PetColorId>().notNull(),
    name: text('name').notNull(),
    tamedAt: at('tamed_at').notNull().defaultNow(),
    /** Fullness as of `fullnessAt`; one point falls every PET_FULLNESS_DECAY_MS_PER_POINT after it (shared/pets.ts). */
    fullness: integer('fullness').notNull().default(80),
    fullnessAt: at('fullness_at').notNull().defaultNow(),
    bondLevel: integer('bond_level').notNull().default(1),
    bondExp: integer('bond_exp').notNull().default(0),
    /**
     * Rolled by the server when the taming is stored (insertTamedPet). The random default gave each pet from before
     * temperaments its own, and covers a server of the version before while a deploy is under way.
     */
    temperament: text('temperament').$type<PetTemperamentId>().notNull()
      .default(sql`(array['cuddly','foodie','timid','genius'])[1 + floor(random() * 4)::int]`),
    /** Last stroking, first the taming itself. Null only for pets from before stroking: at once (migration 0017). */
    strokedAt: at('stroked_at').defaultNow(),
    /** Grows with every change of the row, so the client keeps only the newest news about the pet. */
    rev: integer('rev').notNull().default(0),
  },
  (t) => [
    unique('character_pets_owner_slot').on(t.characterId, t.slot),
    check('character_pets_slot_check', sql`${t.slot} between 0 and 2`),
    check('character_pets_coat_check', sql`(
      (${t.species} = 'squirrel' and ${t.color} in ('chestnut','cream','gray')) or
      (${t.species} = 'fox' and ${t.color} in ('red','brown','silver','black')) or
      (${t.species}, ${t.color}) in (('gecko','amber'),('collie','panda'),('frog','leaf'),('cat','ginger'))
    )`),
    check('character_pets_name_check', sql`char_length(${t.name}) between 1 and 12`),
    check('character_pets_fullness_check', sql`${t.fullness} between 0 and 100`),
    check('character_pets_bond_level_check', sql`${t.bondLevel} between 1 and 10`),
    check('character_pets_bond_exp_check', sql`${t.bondExp} >= 0`),
    check('character_pets_temperament_check', sql`${t.temperament} in ('cuddly','foodie','timid','genius')`),
    check('character_pets_rev_check', sql`${t.rev} >= 0`),
  ],
);

/** Every time someone rented a room of the inn. A room is taken while `endsAt` lies ahead. */
export const innRentals = pgTable(
  'inn_rentals',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    room: integer('room').notNull(),
    characterId: uuid('character_id').notNull().references(() => characters.id),
    /** KST calendar day, because a character may rent once a day. */
    day: date('day').notNull(),
    startsAt: at('starts_at').notNull(),
    endsAt: at('ends_at').notNull(),
  },
  (t) => [
    unique('inn_rentals_daily_unique').on(t.characterId, t.day),
    index('inn_rentals_ends_idx').on(t.endsAt),
    check('inn_rentals_room_check', sql`${t.room} > 0`),
    check('inn_rentals_time_check', sql`${t.endsAt} > ${t.startsAt}`),
  ],
);

/** Only the outcome belongs to a receipt. A replay reads the current profile under the same character lock. */
export const economyCommands = pgTable('economy_commands', {
  characterId: uuid('character_id').notNull().references(() => characters.id),
  key: uuid('command_key').notNull(),
  input: jsonb('input').notNull(),
  result: jsonb('result').$type<import('@moratorium/shared').EconomyOutcome>().notNull(),
  createdAt: at('created_at').notNull().defaultNow(),
}, t => [primaryKey({ columns: [t.characterId, t.key] }),
  index('economy_recent_idx').on(t.characterId, t.createdAt),
]);

/** A grant has a business identity even if two clients use different request keys. */
export const settlements = pgTable('settlements', {
  characterId: uuid('character_id').notNull().references(() => characters.id),
  source: text('source').notNull(),
  through: integer('through').notNull().default(1),
  createdAt: at('created_at').notNull().defaultNow(),
}, t => [primaryKey({ columns: [t.characterId, t.source] }), check('positive_cursor', sql`${t.through} > 0`)]);

/** Append-only resource movements, including letter escrow. Written by the database with the source row. */
export const ledger = pgTable('ledger', {
  id: uuid('id').primaryKey().defaultRandom(),
  characterId: uuid('character_id').notNull().references(() => characters.id),
  letterId: uuid('letter_id').references(() => letters.id),
  reason: text('reason').notNull(),
  reference: text('reference').notNull(),
  delta: jsonb('delta').$type<Record<string, number>>().notNull(),
  createdAt: at('created_at').notNull().defaultNow(),
}, t => [index('ledger_character_idx').on(t.characterId, t.createdAt)]);

/** Unique custody index derived from the server profile and unclaimed letters. */
export const gearCustody = pgTable('gear_custody', {
  itemId: text('item_id').primaryKey(),
  characterId: uuid('character_id').notNull().references(() => characters.id),
  letterId: uuid('letter_id').references(() => letters.id),
  slot: text('slot').notNull(),
}, t => [index('gear_owner_idx').on(t.characterId)]);

/** Server-issued events waiting for the next synchronised character update. */
export const earnedEvents = pgTable('earned_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  characterId: uuid('character_id').notNull().references(() => characters.id),
  payload: jsonb('payload').notNull(),
  createdAt: at('created_at').notNull().defaultNow(),
}, t => [index('earned_owner_idx').on(t.characterId, t.createdAt)]);

export const economyOrigin = pgTable('economy_origin', {
  id: integer('id').primaryKey(),
  inherited: boolean('inherited').notNull(),
});
