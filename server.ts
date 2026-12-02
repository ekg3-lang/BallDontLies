import express from 'express';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { createServer as createViteServer } from 'vite';
import {
  calculateStandardElo,
  calculateIndividualEloInTeam,
  calculateModeAElo,
  generateBracket,
  generateRoundRobinMatchups,
} from './src/lib/elo.ts';
import type {
  Arena,
  Season,
  Participant,
  RatingFactor,
  Match,
  MatchParticipant,
  EloHistory,
  FactorEntry,
  ArenaMode,
  SeasonFormat,
  MatchWinner,
} from './src/types/database.ts';

interface StoredArena extends Arena {
  admin_token: string;
}

interface DatabaseSchema {
  arenas: StoredArena[];
  seasons: Season[];
  participants: Participant[];
  rating_factors: RatingFactor[];
  matches: Match[];
  match_participants: MatchParticipant[];
  elo_history: EloHistory[];
  factor_entries: FactorEntry[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'ball-dont-lie.json');

const EMPTY_DB: DatabaseSchema = {
  arenas: [],
  seasons: [],
  participants: [],
  rating_factors: [],
  matches: [],
  match_participants: [],
  elo_history: [],
  factor_entries: [],
};

function ensureDbLoaded(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(EMPTY_DB, null, 2), 'utf-8');
    return structuredClone(EMPTY_DB);
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      arenas: parsed.arenas || [],
      seasons: parsed.seasons || [],
      participants: parsed.participants || [],
      rating_factors: parsed.rating_factors || [],
      matches: parsed.matches || [],
      match_participants: parsed.match_participants || [],
      elo_history: parsed.elo_history || [],
      factor_entries: parsed.factor_entries || [],
    };
  } catch {
    return structuredClone(EMPTY_DB);
  }
}

let db: DatabaseSchema = ensureDbLoaded();

function persistDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

// SSE subscribers per arenaId
const sseClients = new Map<string, Set<express.Response>>();

function notifyArenaSubscribers(arenaId: string) {
  const clients = sseClients.get(arenaId);
  if (!clients) return;
  const payload = `data: ${JSON.stringify({ type: 'update', timestamp: Date.now() })}\n\n`;
  for (const res of clients) {
    try {
      res.write(payload);
    } catch {
      clients.delete(res);
    }
  }
}

function getAdminToken(req: express.Request): string | null {
  const header = req.headers['x-admin-token'];
  if (typeof header === 'string') return header;
  return null;
}

function isArenaAdmin(arenaId: string, token: string | null): boolean {
  if (!token) return false;
  const arena = db.arenas.find((a) => a.id === arenaId);
  return !!arena && arena.admin_token === token;
}

function requireAdmin(req: express.Request, res: express.Response, arenaId: string): boolean {
  const token = getAdminToken(req);
  if (!token) {
    res.status(401).json({ error: 'Admin token required' });
    return false;
  }
  if (!isArenaAdmin(arenaId, token)) {
    res.status(403).json({ error: 'Invalid admin token' });
    return false;
  }
  return true;
}

function setupSeasonSchedule(
  arenaId: string,
  seasonId: string,
  format: SeasonFormat,
  participantIds: string[]
) {
  const now = new Date().toISOString();
  if (format === 'single_elimination' || format === 'double_elimination') {
    const bracketMatches = generateBracket(participantIds, format);
    const createdMatches: Match[] = bracketMatches.map((m) => ({
      id: uuidv4(),
      season_id: seasonId,
      arena_id: arenaId,
      match_date: now,
      status: 'scheduled',
      score_team1: null,
      score_team2: null,
      winner: null,
      match_weight: 1.0,
      bracket_round: m.round,
      bracket_position: m.position,
      created_at: now,
      updated_at: now,
    }));
    db.matches.push(...createdMatches);

    const round1Defs = bracketMatches.filter((m) => m.round === 1);
    for (const def of round1Defs) {
      const match = createdMatches.find(
        (cm) => cm.bracket_round === 1 && cm.bracket_position === def.position
      );
      if (!match) continue;
      if (def.team1Id) {
        const p = db.participants.find((x) => x.id === def.team1Id);
        db.match_participants.push({
          id: uuidv4(),
          match_id: match.id,
          participant_id: def.team1Id,
          team_side: 'team1',
          elo_before: p?.current_elo ?? 1000,
          elo_after: p?.current_elo ?? 1000,
          elo_change: 0,
        });
      }
      if (def.team2Id) {
        const p = db.participants.find((x) => x.id === def.team2Id);
        db.match_participants.push({
          id: uuidv4(),
          match_id: match.id,
          participant_id: def.team2Id,
          team_side: 'team2',
          elo_before: p?.current_elo ?? 1000,
          elo_after: p?.current_elo ?? 1000,
          elo_change: 0,
        });
      }

      // Auto-advance BYEs in Round 1
      if ((def.team1Id && !def.team2Id) || (!def.team1Id && def.team2Id)) {
        const advId = def.team1Id || def.team2Id;
        match.status = 'completed';
        match.winner = def.team1Id ? 'team1' : 'team2';
        match.score_team1 = def.team1Id ? 1 : 0;
        match.score_team2 = def.team2Id ? 1 : 0;
        const nextPos = Math.ceil(def.position / 2);
        const nextSide = def.position % 2 === 1 ? 'team1' : 'team2';
        const nextMatch = createdMatches.find(
          (cm) => cm.bracket_round === 2 && cm.bracket_position === nextPos
        );
        if (nextMatch && advId) {
          const p = db.participants.find((x) => x.id === advId);
          db.match_participants.push({
            id: uuidv4(),
            match_id: nextMatch.id,
            participant_id: advId,
            team_side: nextSide,
            elo_before: p?.current_elo ?? 1000,
            elo_after: p?.current_elo ?? 1000,
            elo_change: 0,
          });
        }
      }
    }
  } else if (format === 'round_robin') {
    const matchups = generateRoundRobinMatchups(participantIds);
    matchups.forEach((mu, idx) => {
      const matchId = uuidv4();
      db.matches.push({
        id: matchId,
        season_id: seasonId,
        arena_id: arenaId,
        match_date: now,
        status: 'scheduled',
        score_team1: null,
        score_team2: null,
        winner: null,
        match_weight: 1.0,
        bracket_round: 1,
        bracket_position: idx + 1,
        created_at: now,
        updated_at: now,
      });
      const p1 = db.participants.find((x) => x.id === mu.team1Id);
      const p2 = db.participants.find((x) => x.id === mu.team2Id);
      db.match_participants.push(
        {
          id: uuidv4(),
          match_id: matchId,
          participant_id: mu.team1Id,
          team_side: 'team1',
          elo_before: p1?.current_elo ?? 1000,
          elo_after: p1?.current_elo ?? 1000,
          elo_change: 0,
        },
        {
          id: uuidv4(),
          match_id: matchId,
          participant_id: mu.team2Id,
          team_side: 'team2',
          elo_before: p2?.current_elo ?? 1000,
          elo_after: p2?.current_elo ?? 1000,
          elo_change: 0,
        }
      );
    });
  }
}

function enrichMatch(match: Match) {
  const mps = db.match_participants
    .filter((mp) => mp.match_id === match.id)
    .map((mp) => ({
      ...mp,
      participants: db.participants.find((p) => p.id === mp.participant_id),
    }));
  return { ...match, match_participants: mps };
}

function applyMatchEloAndStats(
  arena: StoredArena,
  match: Match,
  team1Ids: string[],
  team2Ids: string[],
  winner: MatchWinner
) {
  const now = new Date().toISOString();
  const team1Players = team1Ids
    .map((id) => db.participants.find((p) => p.id === id))
    .filter((p): p is Participant => !!p);
  const team2Players = team2Ids
    .map((id) => db.participants.find((p) => p.id === id))
    .filter((p): p is Participant => !!p);

  const updates: {
    participant: Participant;
    team_side: 'team1' | 'team2';
    elo_before: number;
    elo_after: number;
    elo_change: number;
  }[] = [];

  if (arena.mode === 'individual_random_teams') {
    for (const p of team1Players) {
      const res = calculateIndividualEloInTeam({
        playerElo: p.current_elo,
        playerMatchesPlayed: p.matches_played,
        teammateElos: team1Players.filter((x) => x.id !== p.id).map((x) => x.current_elo),
        opponentElos: team2Players.map((x) => x.current_elo),
        won: winner === 'team1',
        isTie: winner === 'tie',
        kFactor: arena.k_factor,
        matchWeight: match.match_weight,
        provisionalPeriod: arena.provisional_period,
      });
      updates.push({
        participant: p,
        team_side: 'team1',
        elo_before: p.current_elo,
        elo_after: res.newElo,
        elo_change: res.change,
      });
    }
    for (const p of team2Players) {
      const res = calculateIndividualEloInTeam({
        playerElo: p.current_elo,
        playerMatchesPlayed: p.matches_played,
        teammateElos: team2Players.filter((x) => x.id !== p.id).map((x) => x.current_elo),
        opponentElos: team1Players.map((x) => x.current_elo),
        won: winner === 'team2',
        isTie: winner === 'tie',
        kFactor: arena.k_factor,
        matchWeight: match.match_weight,
        provisionalPeriod: arena.provisional_period,
      });
      updates.push({
        participant: p,
        team_side: 'team2',
        elo_before: p.current_elo,
        elo_after: res.newElo,
        elo_change: res.change,
      });
    }
  } else {
    const avg1 =
      team1Players.reduce((s, p) => s + p.current_elo, 0) / Math.max(1, team1Players.length);
    const avg2 =
      team2Players.reduce((s, p) => s + p.current_elo, 0) / Math.max(1, team2Players.length);
    const minMatches1 = Math.min(...team1Players.map((p) => p.matches_played), 999);
    const minMatches2 = Math.min(...team2Players.map((p) => p.matches_played), 999);
    const res = calculateStandardElo(
      avg1,
      avg2,
      winner,
      arena.k_factor,
      match.match_weight,
      minMatches1,
      minMatches2,
      arena.provisional_period
    );
    for (const p of team1Players) {
      updates.push({
        participant: p,
        team_side: 'team1',
        elo_before: p.current_elo,
        elo_after: Math.max(100, p.current_elo + res.change1),
        elo_change: res.change1,
      });
    }
    for (const p of team2Players) {
      updates.push({
        participant: p,
        team_side: 'team2',
        elo_before: p.current_elo,
        elo_after: Math.max(100, p.current_elo + res.change2),
        elo_change: res.change2,
      });
    }
  }

  // Remove existing match_participants for this match if updating a scheduled match
  db.match_participants = db.match_participants.filter((mp) => mp.match_id !== match.id);

  for (const u of updates) {
    db.match_participants.push({
      id: uuidv4(),
      match_id: match.id,
      participant_id: u.participant.id,
      team_side: u.team_side,
      elo_before: u.elo_before,
      elo_after: u.elo_after,
      elo_change: u.elo_change,
    });

    const isW =
      (winner === 'team1' && u.team_side === 'team1') ||
      (winner === 'team2' && u.team_side === 'team2');
    const isL =
      (winner === 'team1' && u.team_side === 'team2') ||
      (winner === 'team2' && u.team_side === 'team1');
    const isT = winner === 'tie';

    u.participant.current_elo = u.elo_after;
    u.participant.matches_played += 1;
    u.participant.wins += isW ? 1 : 0;
    u.participant.losses += isL ? 1 : 0;
    u.participant.ties += isT ? 1 : 0;
    u.participant.updated_at = now;

    db.elo_history.push({
      id: uuidv4(),
      participant_id: u.participant.id,
      match_id: match.id,
      season_id: match.season_id,
      elo_value: u.elo_after,
      change_amount: u.elo_change,
      change_reason: 'match',
      created_at: now,
    });
  }

  // Advance winner in bracket if applicable
  if (
    match.bracket_round !== null &&
    match.bracket_position !== null &&
    (winner === 'team1' || winner === 'team2')
  ) {
    const winningIds = winner === 'team1' ? team1Ids : team2Ids;
    const nextRound = match.bracket_round + 1;
    const nextPos = Math.ceil(match.bracket_position / 2);
    const nextSide = match.bracket_position % 2 === 1 ? 'team1' : 'team2';
    const nextMatch = db.matches.find(
      (m) =>
        m.season_id === match.season_id &&
        m.bracket_round === nextRound &&
        m.bracket_position === nextPos &&
        m.status === 'scheduled'
    );
    if (nextMatch) {
      db.match_participants = db.match_participants.filter(
        (mp) => !(mp.match_id === nextMatch.id && mp.team_side === nextSide)
      );
      for (const pid of winningIds) {
        const p = db.participants.find((x) => x.id === pid);
        db.match_participants.push({
          id: uuidv4(),
          match_id: nextMatch.id,
          participant_id: pid,
          team_side: nextSide,
          elo_before: p?.current_elo ?? 1000,
          elo_after: p?.current_elo ?? 1000,
          elo_change: 0,
        });
      }
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // SSE stream for live arena updates
  app.get('/api/arenas/:arenaId/events', (req, res) => {
    const { arenaId } = req.params;
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    if (!sseClients.has(arenaId)) {
      sseClients.set(arenaId, new Set());
    }
    sseClients.get(arenaId)!.add(res);

    res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.get(arenaId)?.delete(res);
    });
  });

  // Create Arena
  app.post('/api/arenas', (req, res) => {
    try {
      const {
        name,
        description,
        mode,
        k_factor = 32,
        provisional_period = 5,
        elo_decay_enabled = false,
        elo_decay_rate = null,
        elo_decay_threshold_days = null,
        match_value_weighting_enabled = false,
        participants = [],
        rating_factors = [],
        season,
      } = req.body;

      if (!name || !mode) {
        return res.status(400).json({ error: 'Arena name and mode are required' });
      }
      if (!Array.isArray(participants) || participants.length < 2) {
        return res.status(400).json({ error: 'At least 2 participants are required' });
      }

      const now = new Date().toISOString();
      const arenaId = uuidv4();
      const adminToken = uuidv4();

      const newArena: StoredArena = {
        id: arenaId,
        admin_token: adminToken,
        name: String(name).trim(),
        description: description ? String(description).trim() : null,
        mode: mode as ArenaMode,
        k_factor: Number(k_factor) || 32,
        provisional_period: Number(provisional_period) ?? 5,
        elo_decay_enabled: Boolean(elo_decay_enabled),
        elo_decay_rate: elo_decay_enabled ? Number(elo_decay_rate) || 10 : null,
        elo_decay_threshold_days: elo_decay_enabled ? Number(elo_decay_threshold_days) || 14 : null,
        match_value_weighting_enabled: Boolean(match_value_weighting_enabled),
        created_at: now,
        updated_at: now,
      };
      db.arenas.push(newArena);

      const createdParticipants: Participant[] = participants.map((p: { name: string; roster?: string[] }) => ({
        id: uuidv4(),
        arena_id: arenaId,
        name: String(p.name).trim(),
        type: mode === 'team_vs_team' ? 'team' : 'player',
        current_elo: 1000,
        matches_played: 0,
        wins: 0,
        losses: 0,
        ties: 0,
        roster: Array.isArray(p.roster) ? p.roster.filter(Boolean) : undefined,
        created_at: now,
        updated_at: now,
      }));
      db.participants.push(...createdParticipants);

      if (mode === 'individual_performance' && Array.isArray(rating_factors)) {
        rating_factors.forEach(
          (f: { name: string; weight: number; input_type: 'number' | 'percentage' | 'multiplier' }, idx: number) => {
            db.rating_factors.push({
              id: uuidv4(),
              arena_id: arenaId,
              name: String(f.name).trim(),
              weight: Number(f.weight) || 0,
              input_type: f.input_type || 'number',
              sort_order: idx,
            });
          }
        );
      }

      if (season) {
        const seasonId = uuidv4();
        const newSeason: Season = {
          id: seasonId,
          arena_id: arenaId,
          name: String(season.name || 'Season 1').trim(),
          start_date: season.start_date || now.split('T')[0],
          end_date: season.end_date || null,
          format: (season.format as SeasonFormat) || 'free_play',
          is_active: true,
          created_at: now,
        };
        db.seasons.push(newSeason);

        const pIds = createdParticipants.map((p) => p.id);
        setupSeasonSchedule(arenaId, seasonId, newSeason.format, pIds);

        createdParticipants.forEach((p) => {
          db.elo_history.push({
            id: uuidv4(),
            participant_id: p.id,
            match_id: null,
            season_id: seasonId,
            elo_value: 1000,
            change_amount: 0,
            change_reason: 'manual',
            created_at: now,
          });
        });
      }

      persistDb();
      return res.status(201).json({
        arena_id: arenaId,
        admin_token: adminToken,
        public_url: `/arena/${arenaId}`,
        admin_url: `/arena/${arenaId}/admin/${adminToken}`,
      });
    } catch (err) {
      console.error('Arena creation error:', err);
      return res.status(500).json({ error: 'Foul ball! Failed to create arena.' });
    }
  });

  // Get Arena
  app.get('/api/arenas/:arenaId', (req, res) => {
    const { arenaId } = req.params;
    const arena = db.arenas.find((a) => a.id === arenaId);
    if (!arena) {
      return res.status(404).json({ error: "This arena doesn't exist." });
    }
    const token = getAdminToken(req);
    const isAdmin = token ? arena.admin_token === token : false;

    const seasons = db.seasons
      .filter((s) => s.arena_id === arenaId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    const participants = db.participants
      .filter((p) => p.arena_id === arenaId)
      .sort((a, b) => b.current_elo - a.current_elo);
    const rating_factors = db.rating_factors
      .filter((f) => f.arena_id === arenaId)
      .sort((a, b) => a.sort_order - b.sort_order);

    const { admin_token: _secret, ...publicArena } = arena;
    return res.json({
      arena: isAdmin ? arena : publicArena,
      seasons,
      participants,
      rating_factors,
      is_admin: isAdmin,
    });
  });

  // Update Arena
  app.put('/api/arenas/:arenaId', (req, res) => {
    const { arenaId } = req.params;
    if (!requireAdmin(req, res, arenaId)) return;
    const arena = db.arenas.find((a) => a.id === arenaId);
    if (!arena) return res.status(404).json({ error: 'Arena not found' });

    const allowed = [
      'name',
      'description',
      'k_factor',
      'provisional_period',
      'elo_decay_enabled',
      'elo_decay_rate',
      'elo_decay_threshold_days',
      'match_value_weighting_enabled',
    ] as const;

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        (arena as unknown as Record<string, unknown>)[key] = req.body[key];
      }
    }
    arena.updated_at = new Date().toISOString();
    persistDb();
    notifyArenaSubscribers(arenaId);
    return res.json({ arena });
  });

  // Delete Arena
  app.delete('/api/arenas/:arenaId', (req, res) => {
    const { arenaId } = req.params;
    if (!requireAdmin(req, res, arenaId)) return;
    const participantIds = new Set(
      db.participants.filter((p) => p.arena_id === arenaId).map((p) => p.id)
    );
    const matchIds = new Set(db.matches.filter((m) => m.arena_id === arenaId).map((m) => m.id));

    db.arenas = db.arenas.filter((a) => a.id !== arenaId);
    db.seasons = db.seasons.filter((s) => s.arena_id !== arenaId);
    db.participants = db.participants.filter((p) => p.arena_id !== arenaId);
    db.rating_factors = db.rating_factors.filter((f) => f.arena_id !== arenaId);
    db.matches = db.matches.filter((m) => m.arena_id !== arenaId);
    db.match_participants = db.match_participants.filter((mp) => !matchIds.has(mp.match_id));
    db.elo_history = db.elo_history.filter((eh) => !participantIds.has(eh.participant_id));
    db.factor_entries = db.factor_entries.filter((fe) => fe.arena_id !== arenaId);

    persistDb();
    notifyArenaSubscribers(arenaId);
    return res.json({ message: 'Deleted' });
  });

  // Validate admin token
  app.post('/api/arenas/:arenaId/validate-admin', (req, res) => {
    const { arenaId } = req.params;
    const { admin_token } = req.body;
    return res.json({ valid: isArenaAdmin(arenaId, admin_token || null) });
  });

  // Participants
  app.get('/api/arenas/:arenaId/participants', (req, res) => {
    const list = db.participants
      .filter((p) => p.arena_id === req.params.arenaId)
      .sort((a, b) => b.current_elo - a.current_elo);
    return res.json(list);
  });

  app.post('/api/arenas/:arenaId/participants', (req, res) => {
    const { arenaId } = req.params;
    if (!requireAdmin(req, res, arenaId)) return;
    const { name, type = 'player', roster } = req.body;
    if (!name || !String(name).trim()) return res.status(400).json({ error: 'Name required' });

    const now = new Date().toISOString();
    const participant: Participant = {
      id: uuidv4(),
      arena_id: arenaId,
      name: String(name).trim(),
      type,
      current_elo: 1000,
      matches_played: 0,
      wins: 0,
      losses: 0,
      ties: 0,
      roster: Array.isArray(roster) ? roster : undefined,
      created_at: now,
      updated_at: now,
    };
    db.participants.push(participant);

    const activeSeason = db.seasons.find((s) => s.arena_id === arenaId && s.is_active);
    if (activeSeason) {
      db.elo_history.push({
        id: uuidv4(),
        participant_id: participant.id,
        match_id: null,
        season_id: activeSeason.id,
        elo_value: 1000,
        change_amount: 0,
        change_reason: 'manual',
        created_at: now,
      });
    }

    persistDb();
    notifyArenaSubscribers(arenaId);
    return res.status(201).json(participant);
  });

  app.get('/api/arenas/:arenaId/participants/:participantId', (req, res) => {
    const { arenaId, participantId } = req.params;
    const participant = db.participants.find(
      (p) => p.id === participantId && p.arena_id === arenaId
    );
    if (!participant) return res.status(404).json({ error: 'Participant not found' });

    const arena = db.arenas.find((a) => a.id === arenaId);
    const elo_history = db.elo_history
      .filter((eh) => eh.participant_id === participantId)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

    const match_history = db.match_participants
      .filter((mp) => mp.participant_id === participantId)
      .map((mp) => ({
        ...mp,
        matches: db.matches.find((m) => m.id === mp.match_id) || null,
      }))
      .sort((a, b) => {
        const da = a.matches?.match_date ? new Date(a.matches.match_date).getTime() : 0;
        const dbDate = b.matches?.match_date ? new Date(b.matches.match_date).getTime() : 0;
        return dbDate - da;
      });

    const factor_entries = db.factor_entries
      .filter((fe) => fe.participant_id === participantId)
      .sort((a, b) => new Date(b.entered_at).getTime() - new Date(a.entered_at).getTime());
    const rating_factors = db.rating_factors.filter((f) => f.arena_id === arenaId);

    return res.json({
      participant,
      arena_name: arena?.name || 'Arena',
      arena_mode: arena?.mode,
      elo_history,
      match_history,
      factor_entries,
      rating_factors,
    });
  });

  app.put('/api/arenas/:arenaId/participants/:participantId', (req, res) => {
    const { arenaId, participantId } = req.params;
    if (!requireAdmin(req, res, arenaId)) return;
    const participant = db.participants.find(
      (p) => p.id === participantId && p.arena_id === arenaId
    );
    if (!participant) return res.status(404).json({ error: 'Participant not found' });

    if (req.body.name !== undefined) {
      if (!String(req.body.name).trim()) return res.status(400).json({ error: 'Name required' });
      participant.name = String(req.body.name).trim();
    }
    if (req.body.roster !== undefined) {
      participant.roster = req.body.roster;
    }
    participant.updated_at = new Date().toISOString();
    persistDb();
    notifyArenaSubscribers(arenaId);
    return res.json(participant);
  });

  app.delete('/api/arenas/:arenaId/participants/:participantId', (req, res) => {
    const { arenaId, participantId } = req.params;
    if (!requireAdmin(req, res, arenaId)) return;

    db.participants = db.participants.filter(
      (p) => !(p.id === participantId && p.arena_id === arenaId)
    );
    db.match_participants = db.match_participants.filter(
      (mp) => mp.participant_id !== participantId
    );
    db.elo_history = db.elo_history.filter((eh) => eh.participant_id !== participantId);
    db.factor_entries = db.factor_entries.filter((fe) => fe.participant_id !== participantId);

    persistDb();
    notifyArenaSubscribers(arenaId);
    return res.json({ message: 'Removed' });
  });

  // Seasons
  app.get('/api/arenas/:arenaId/seasons', (req, res) => {
    const seasons = db.seasons
      .filter((s) => s.arena_id === req.params.arenaId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return res.json(seasons);
  });

  app.post('/api/arenas/:arenaId/seasons', (req, res) => {
    const { arenaId } = req.params;
    if (!requireAdmin(req, res, arenaId)) return;
    const { name, start_date, end_date, format, reset_elo = false } = req.body;
    if (!name || !format) return res.status(400).json({ error: 'Name and format required' });

    const now = new Date().toISOString();
    db.seasons.forEach((s) => {
      if (s.arena_id === arenaId && s.is_active) s.is_active = false;
    });

    const season: Season = {
      id: uuidv4(),
      arena_id: arenaId,
      name: String(name).trim(),
      start_date: start_date || now.split('T')[0],
      end_date: end_date || null,
      format: format as SeasonFormat,
      is_active: true,
      created_at: now,
    };
    db.seasons.push(season);

    const arenaParticipants = db.participants.filter((p) => p.arena_id === arenaId);
    for (const p of arenaParticipants) {
      if (reset_elo) {
        p.current_elo = 1000;
        p.matches_played = 0;
        p.wins = 0;
        p.losses = 0;
        p.ties = 0;
        p.updated_at = now;
      }
      db.elo_history.push({
        id: uuidv4(),
        participant_id: p.id,
        match_id: null,
        season_id: season.id,
        elo_value: p.current_elo,
        change_amount: 0,
        change_reason: 'season_reset',
        created_at: now,
      });
    }

    setupSeasonSchedule(
      arenaId,
      season.id,
      season.format,
      arenaParticipants.map((p) => p.id)
    );

    persistDb();
    notifyArenaSubscribers(arenaId);
    return res.status(201).json(season);
  });

  // Matches
  app.get('/api/arenas/:arenaId/matches', (req, res) => {
    const { arenaId } = req.params;
    const seasonId = typeof req.query.season_id === 'string' ? req.query.season_id : null;
    const matches = db.matches
      .filter((m) => m.arena_id === arenaId && (!seasonId || m.season_id === seasonId))
      .sort((a, b) => new Date(b.match_date).getTime() - new Date(a.match_date).getTime())
      .map(enrichMatch);
    return res.json(matches);
  });

  app.post('/api/arenas/:arenaId/matches', (req, res) => {
    const { arenaId } = req.params;
    if (!requireAdmin(req, res, arenaId)) return;
    const arena = db.arenas.find((a) => a.id === arenaId);
    if (!arena) return res.status(404).json({ error: 'Arena not found' });

    const {
      season_id,
      team1_participant_ids,
      team2_participant_ids,
      score_team1,
      score_team2,
      match_weight = 1.0,
      auto_complete = false,
    } = req.body;

    if (!season_id || !team1_participant_ids?.length || !team2_participant_ids?.length) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const now = new Date().toISOString();
    let status: 'scheduled' | 'completed' = 'scheduled';
    let winner: MatchWinner | null = null;
    if (auto_complete && score_team1 !== undefined && score_team2 !== undefined) {
      status = 'completed';
      winner =
        Number(score_team1) > Number(score_team2)
          ? 'team1'
          : Number(score_team2) > Number(score_team1)
            ? 'team2'
            : 'tie';
    }

    const match: Match = {
      id: uuidv4(),
      season_id,
      arena_id: arenaId,
      match_date: now,
      status,
      score_team1: score_team1 !== undefined && score_team1 !== null ? Number(score_team1) : null,
      score_team2: score_team2 !== undefined && score_team2 !== null ? Number(score_team2) : null,
      winner,
      match_weight: Number(match_weight) || 1.0,
      bracket_round: null,
      bracket_position: null,
      created_at: now,
      updated_at: now,
    };
    db.matches.push(match);

    if (status === 'completed' && winner) {
      applyMatchEloAndStats(arena, match, team1_participant_ids, team2_participant_ids, winner);
    } else {
      for (const id of team1_participant_ids) {
        const p = db.participants.find((x) => x.id === id);
        db.match_participants.push({
          id: uuidv4(),
          match_id: match.id,
          participant_id: id,
          team_side: 'team1',
          elo_before: p?.current_elo ?? 1000,
          elo_after: p?.current_elo ?? 1000,
          elo_change: 0,
        });
      }
      for (const id of team2_participant_ids) {
        const p = db.participants.find((x) => x.id === id);
        db.match_participants.push({
          id: uuidv4(),
          match_id: match.id,
          participant_id: id,
          team_side: 'team2',
          elo_before: p?.current_elo ?? 1000,
          elo_after: p?.current_elo ?? 1000,
          elo_change: 0,
        });
      }
    }

    persistDb();
    notifyArenaSubscribers(arenaId);
    return res.status(201).json(enrichMatch(match));
  });

  // Complete a scheduled match (e.g. from Bracket or Round Robin)
  app.put('/api/arenas/:arenaId/matches/:matchId', (req, res) => {
    const { arenaId, matchId } = req.params;
    if (!requireAdmin(req, res, arenaId)) return;
    const arena = db.arenas.find((a) => a.id === arenaId);
    const match = db.matches.find((m) => m.id === matchId && m.arena_id === arenaId);
    if (!arena || !match) return res.status(404).json({ error: 'Match not found' });
    if (match.status === 'completed') {
      return res.status(400).json({ error: 'Match already completed' });
    }

    const { score_team1, score_team2, match_weight } = req.body;
    if (score_team1 === undefined || score_team2 === undefined) {
      return res.status(400).json({ error: 'Both scores are required' });
    }

    const mps = db.match_participants.filter((mp) => mp.match_id === matchId);
    const t1Ids = mps.filter((mp) => mp.team_side === 'team1').map((mp) => mp.participant_id);
    const t2Ids = mps.filter((mp) => mp.team_side === 'team2').map((mp) => mp.participant_id);
    if (!t1Ids.length || !t2Ids.length) {
      return res.status(400).json({ error: 'Both teams must have participants assigned' });
    }

    const s1 = Number(score_team1);
    const s2 = Number(score_team2);
    const winner: MatchWinner = s1 > s2 ? 'team1' : s2 > s1 ? 'team2' : 'tie';

    match.score_team1 = s1;
    match.score_team2 = s2;
    match.winner = winner;
    match.status = 'completed';
    match.match_date = new Date().toISOString();
    match.updated_at = new Date().toISOString();
    if (match_weight !== undefined) match.match_weight = Number(match_weight) || 1.0;

    applyMatchEloAndStats(arena, match, t1Ids, t2Ids, winner);

    persistDb();
    notifyArenaSubscribers(arenaId);
    return res.json(enrichMatch(match));
  });

  // Delete match (and revert ELO/stats if completed)
  app.delete('/api/arenas/:arenaId/matches/:matchId', (req, res) => {
    const { arenaId, matchId } = req.params;
    if (!requireAdmin(req, res, arenaId)) return;
    const match = db.matches.find((m) => m.id === matchId && m.arena_id === arenaId);
    if (!match) return res.status(404).json({ error: 'Match not found' });

    if (match.status === 'completed') {
      const mps = db.match_participants.filter((mp) => mp.match_id === matchId);
      for (const mp of mps) {
        const p = db.participants.find((x) => x.id === mp.participant_id);
        if (p) {
          const isW =
            (match.winner === 'team1' && mp.team_side === 'team1') ||
            (match.winner === 'team2' && mp.team_side === 'team2');
          const isL =
            (match.winner === 'team1' && mp.team_side === 'team2') ||
            (match.winner === 'team2' && mp.team_side === 'team1');
          const isT = match.winner === 'tie';
          p.current_elo = Math.max(100, p.current_elo - mp.elo_change);
          p.matches_played = Math.max(0, p.matches_played - 1);
          p.wins = Math.max(0, p.wins - (isW ? 1 : 0));
          p.losses = Math.max(0, p.losses - (isL ? 1 : 0));
          p.ties = Math.max(0, p.ties - (isT ? 1 : 0));
          p.updated_at = new Date().toISOString();
        }
      }
    }

    db.matches = db.matches.filter((m) => m.id !== matchId);
    db.match_participants = db.match_participants.filter((mp) => mp.match_id !== matchId);
    db.elo_history = db.elo_history.filter((eh) => eh.match_id !== matchId);

    persistDb();
    notifyArenaSubscribers(arenaId);
    return res.json({ message: 'Deleted' });
  });

  // Mode A: Individual Performance Factor Evaluation
  app.post('/api/arenas/:arenaId/factors', (req, res) => {
    const { arenaId } = req.params;
    if (!requireAdmin(req, res, arenaId)) return;
    const arena = db.arenas.find((a) => a.id === arenaId);
    if (!arena) return res.status(404).json({ error: 'Arena not found' });

    const { season_id, entries } = req.body as {
      season_id: string;
      entries: { participant_id: string; factor_values: Record<string, number> }[];
    };

    if (!season_id || !Array.isArray(entries) || entries.length < 2) {
      return res.status(400).json({ error: 'At least 2 participants with factor values required' });
    }

    const factors = db.rating_factors
      .filter((f) => f.arena_id === arenaId)
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((f) => ({
        id: f.id,
        name: f.name,
        weight: f.weight,
        inputType: f.input_type,
      }));

    if (factors.length === 0) {
      return res.status(400).json({ error: 'No rating factors configured for this arena' });
    }

    const participantInputs = entries
      .map((e) => {
        const p = db.participants.find((x) => x.id === e.participant_id && x.arena_id === arenaId);
        if (!p) return null;
        return {
          participantId: p.id,
          currentElo: p.current_elo,
          matchesPlayed: p.matches_played,
          factorValues: e.factor_values,
        };
      })
      .filter((x): x is NonNullable<typeof x> => !!x);

    const results = calculateModeAElo(
      participantInputs,
      factors,
      arena.k_factor,
      arena.provisional_period
    );

    const now = new Date().toISOString();
    for (const entry of entries) {
      for (const [factorId, val] of Object.entries(entry.factor_values)) {
        if (val !== undefined && val !== null && !Number.isNaN(Number(val))) {
          db.factor_entries.push({
            id: uuidv4(),
            arena_id: arenaId,
            season_id,
            participant_id: entry.participant_id,
            factor_id: factorId,
            value: Number(val),
            entered_at: now,
          });
        }
      }
    }

    for (const r of results) {
      const p = db.participants.find((x) => x.id === r.participantId);
      if (p) {
        p.current_elo = r.newElo;
        p.matches_played += 1;
        if (r.change > 0) p.wins += 1;
        else if (r.change < 0) p.losses += 1;
        else p.ties += 1;
        p.updated_at = now;

        db.elo_history.push({
          id: uuidv4(),
          participant_id: p.id,
          match_id: null,
          season_id,
          elo_value: r.newElo,
          change_amount: r.change,
          change_reason: 'performance',
          created_at: now,
        });
      }
    }

    persistDb();
    notifyArenaSubscribers(arenaId);
    return res.status(201).json({ results });
  });

  // Trigger ELO decay manually for inactive participants
  app.post('/api/arenas/:arenaId/decay', (req, res) => {
    const { arenaId } = req.params;
    if (!requireAdmin(req, res, arenaId)) return;
    const arena = db.arenas.find((a) => a.id === arenaId);
    if (!arena) return res.status(404).json({ error: 'Arena not found' });
    if (!arena.elo_decay_enabled) {
      return res.status(400).json({ error: 'ELO decay is not enabled in this arena' });
    }

    const rate = arena.elo_decay_rate || 10;
    const thresholdDays = arena.elo_decay_threshold_days || 14;
    const cutoff = Date.now() - thresholdDays * 24 * 60 * 60 * 1000;
    const activeSeason = db.seasons.find((s) => s.arena_id === arenaId && s.is_active);
    const now = new Date().toISOString();

    let decayedCount = 0;
    const arenaParticipants = db.participants.filter((p) => p.arena_id === arenaId);

    for (const p of arenaParticipants) {
      const lastEvent = db.elo_history
        .filter((eh) => eh.participant_id === p.id && eh.change_reason !== 'manual')
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];
      const lastTime = lastEvent ? new Date(lastEvent.created_at).getTime() : new Date(p.created_at).getTime();

      if (lastTime < cutoff && p.current_elo > 100) {
        const nextElo = Math.max(100, p.current_elo - rate);
        const actualDrop = nextElo - p.current_elo;
        if (actualDrop !== 0) {
          p.current_elo = nextElo;
          p.updated_at = now;
          decayedCount++;
          if (activeSeason) {
            db.elo_history.push({
              id: uuidv4(),
              participant_id: p.id,
              match_id: null,
              season_id: activeSeason.id,
              elo_value: nextElo,
              change_amount: actualDrop,
              change_reason: 'decay',
              created_at: now,
            });
          }
        }
      }
    }

    persistDb();
    notifyArenaSubscribers(arenaId);
    return res.json({ decayedCount });
  });

  // Vite or static serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ball Don't Lie server running at http://localhost:${PORT}`);
  });
}

startServer();
