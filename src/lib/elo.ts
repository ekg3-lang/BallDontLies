export interface EloTier {
  name: string;
  emoji: string;
  flavor: string;
  minElo: number;
}

export const ELO_TIERS: EloTier[] = [
  { name: 'Hall of Fame', emoji: '👑', flavor: "Ball don't lie", minElo: 1450 },
  { name: 'MVP', emoji: '🏆', flavor: 'Built different', minElo: 1300 },
  { name: 'All-Star', emoji: '🔥', flavor: 'They came to compete', minElo: 1150 },
  { name: 'Starter', emoji: '⚡', flavor: "Now we're playing", minElo: 1000 },
  { name: 'Rookie', emoji: '🏃', flavor: 'Getting in the game', minElo: 850 },
  { name: 'Benchwarmer', emoji: '🥉', flavor: 'Still warming up', minElo: 0 },
];

export function getEloTier(elo: number): EloTier {
  for (const tier of ELO_TIERS) {
    if (elo >= tier.minElo) return tier;
  }
  return ELO_TIERS[ELO_TIERS.length - 1];
}

export function getNextTier(elo: number): EloTier | null {
  const currentTier = getEloTier(elo);
  const idx = ELO_TIERS.indexOf(currentTier);
  return idx > 0 ? ELO_TIERS[idx - 1] : null;
}

function expectedOutcome(ratingA: number, ratingB: number): number {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

function effectiveKFactor(kFactor: number, matchesPlayed: number, provisionalPeriod: number): number {
  return matchesPlayed < provisionalPeriod ? Math.round(kFactor * 1.5) : kFactor;
}

export interface StandardEloResult {
  newElo1: number;
  newElo2: number;
  change1: number;
  change2: number;
}

export function calculateStandardElo(
  elo1: number,
  elo2: number,
  winner: 'team1' | 'team2' | 'tie',
  kFactor: number,
  matchWeight: number = 1.0,
  matches1Played: number = 999,
  matches2Played: number = 999,
  provisionalPeriod: number = 5
): StandardEloResult {
  const k1 = effectiveKFactor(kFactor, matches1Played, provisionalPeriod) * matchWeight;
  const k2 = effectiveKFactor(kFactor, matches2Played, provisionalPeriod) * matchWeight;
  const expected1 = expectedOutcome(elo1, elo2);
  const expected2 = expectedOutcome(elo2, elo1);
  let actual1: number;
  let actual2: number;
  if (winner === 'tie') {
    actual1 = 0.5;
    actual2 = 0.5;
  } else if (winner === 'team1') {
    actual1 = 1;
    actual2 = 0;
  } else {
    actual1 = 0;
    actual2 = 1;
  }
  const change1 = Math.round(k1 * (actual1 - expected1));
  const change2 = Math.round(k2 * (actual2 - expected2));
  return {
    newElo1: Math.max(100, elo1 + change1),
    newElo2: Math.max(100, elo2 + change2),
    change1,
    change2,
  };
}

export interface IndividualTeamEloInput {
  playerElo: number;
  playerMatchesPlayed: number;
  teammateElos: number[];
  opponentElos: number[];
  won: boolean;
  isTie: boolean;
  kFactor: number;
  matchWeight?: number;
  provisionalPeriod?: number;
}

export interface IndividualTeamEloResult {
  newElo: number;
  change: number;
}

export function calculateIndividualEloInTeam({
  playerElo,
  playerMatchesPlayed,
  teammateElos,
  opponentElos,
  won,
  isTie,
  kFactor,
  matchWeight = 1.0,
  provisionalPeriod = 5,
}: IndividualTeamEloInput): IndividualTeamEloResult {
  const allTeamElos = [playerElo, ...teammateElos];
  const teamAvgElo = allTeamElos.reduce((a, b) => a + b, 0) / allTeamElos.length;
  const opponentAvgElo = opponentElos.reduce((a, b) => a + b, 0) / opponentElos.length;
  const expectedWin = expectedOutcome(teamAvgElo, opponentAvgElo);
  const avgTeammateElo =
    teammateElos.length > 0
      ? teammateElos.reduce((a, b) => a + b, 0) / teammateElos.length
      : playerElo;
  const eloDiff = playerElo - avgTeammateElo;
  const teammateAdjustment = 1 + (eloDiff / (Math.abs(eloDiff) + 400)) * 0.3;
  const actualScore = isTie ? 0.5 : won ? 1 : 0;
  const k = effectiveKFactor(kFactor, playerMatchesPlayed, provisionalPeriod) * matchWeight;
  const baseChange = k * (actualScore - expectedWin);
  const adjustedChange = Math.round(baseChange * teammateAdjustment);
  return {
    newElo: Math.max(100, playerElo + adjustedChange),
    change: adjustedChange,
  };
}

export interface FactorConfig {
  id: string;
  name: string;
  weight: number;
  inputType: 'number' | 'percentage' | 'multiplier';
}

export interface ParticipantFactorData {
  participantId: string;
  currentElo: number;
  matchesPlayed: number;
  factorValues: Record<string, number>;
}

export interface ModeAEloResult {
  participantId: string;
  newElo: number;
  change: number;
  compositeScore: number;
}

export function calculateModeAElo(
  participants: ParticipantFactorData[],
  factors: FactorConfig[],
  kFactor: number,
  provisionalPeriod: number = 5
): ModeAEloResult[] {
  if (participants.length === 0 || factors.length === 0) return [];
  const composites: {
    participantId: string;
    score: number;
    currentElo: number;
    matchesPlayed: number;
  }[] = [];

  for (const p of participants) {
    let composite = 0;
    let totalWeight = 0;
    for (const factor of factors) {
      const rawValue = p.factorValues[factor.id];
      if (rawValue === undefined || rawValue === null || Number.isNaN(rawValue)) continue;
      let normalizedValue: number;
      switch (factor.inputType) {
        case 'percentage':
          normalizedValue = rawValue / 100;
          break;
        case 'multiplier':
          normalizedValue = (rawValue - 1) / 4;
          break;
        default:
          normalizedValue = rawValue;
          break;
      }
      composite += normalizedValue * factor.weight;
      totalWeight += factor.weight;
    }
    if (totalWeight > 0) composite /= totalWeight;
    composites.push({
      participantId: p.participantId,
      score: composite,
      currentElo: p.currentElo,
      matchesPlayed: p.matchesPlayed,
    });
  }

  const scores = composites.map((c) => c.score);
  const minScore = Math.min(...scores);
  const maxScore = Math.max(...scores);
  const scoreRange = maxScore - minScore || 1;
  const avgComposite = scores.reduce((a, b) => a + b, 0) / scores.length;

  const results: ModeAEloResult[] = [];
  for (const c of composites) {
    const deviation = (c.score - avgComposite) / scoreRange;
    const k = effectiveKFactor(kFactor, c.matchesPlayed, provisionalPeriod);
    const change = Math.round(k * deviation);
    results.push({
      participantId: c.participantId,
      newElo: Math.max(100, c.currentElo + change),
      change,
      compositeScore: c.score,
    });
  }
  return results;
}

export function predictWinProbability(elo1: number, elo2: number) {
  const team1Probability = expectedOutcome(elo1, elo2);
  return {
    team1Probability: Math.round(team1Probability * 1000) / 10,
    team2Probability: Math.round((1 - team1Probability) * 1000) / 10,
  };
}

export function predictEloChanges(
  elo1: number,
  elo2: number,
  kFactor: number,
  matchWeight: number = 1.0
) {
  const t1w = calculateStandardElo(elo1, elo2, 'team1', kFactor, matchWeight);
  const t2w = calculateStandardElo(elo1, elo2, 'team2', kFactor, matchWeight);
  const tie = calculateStandardElo(elo1, elo2, 'tie', kFactor, matchWeight);
  return {
    ifTeam1Wins: { change1: t1w.change1, change2: t1w.change2 },
    ifTeam2Wins: { change1: t2w.change1, change2: t2w.change2 },
    ifTie: { change1: tie.change1, change2: tie.change2 },
  };
}

export function calculateStreak(
  matchResults: ('win' | 'loss' | 'tie')[]
): { type: 'W' | 'L' | 'T' | null; count: number } {
  if (matchResults.length === 0) return { type: null, count: 0 };
  const latest = matchResults[0];
  let count = 0;
  for (const result of matchResults) {
    if (result === latest) count++;
    else break;
  }
  const type = latest === 'win' ? 'W' : latest === 'loss' ? 'L' : 'T';
  return { type, count };
}

export function generateBracket(
  participantIds: string[],
  format: 'single_elimination' | 'double_elimination'
) {
  const n = participantIds.length;
  const bracketSize = Math.pow(2, Math.ceil(Math.log2(Math.max(2, n))));
  const totalRounds = Math.ceil(Math.log2(bracketSize));
  const shuffled = [...participantIds].sort(() => Math.random() - 0.5);
  while (shuffled.length < bracketSize) shuffled.push('BYE');
  const seeded: string[] = new Array(shuffled.length);
  for (let i = 0; i < shuffled.length / 2; i++) {
    seeded[i * 2] = shuffled[i];
    seeded[i * 2 + 1] = shuffled[shuffled.length - 1 - i];
  }
  const matches: {
    round: number;
    position: number;
    team1Id: string | null;
    team2Id: string | null;
  }[] = [];
  for (let i = 0; i < seeded.length; i += 2) {
    matches.push({
      round: 1,
      position: Math.floor(i / 2) + 1,
      team1Id: seeded[i] === 'BYE' ? null : seeded[i],
      team2Id: seeded[i + 1] === 'BYE' ? null : seeded[i + 1],
    });
  }
  for (let round = 2; round <= totalRounds; round++) {
    const count = bracketSize / Math.pow(2, round);
    for (let pos = 1; pos <= count; pos++) {
      matches.push({ round, position: pos, team1Id: null, team2Id: null });
    }
  }
  if (format === 'double_elimination') {
    matches.push({ round: totalRounds + 1, position: 1, team1Id: null, team2Id: null });
  }
  return matches;
}

export function generateRoundRobinMatchups(participantIds: string[]) {
  const matchups: { team1Id: string; team2Id: string }[] = [];
  for (let i = 0; i < participantIds.length; i++) {
    for (let j = i + 1; j < participantIds.length; j++) {
      matchups.push({ team1Id: participantIds[i], team2Id: participantIds[j] });
    }
  }
  return matchups.sort(() => Math.random() - 0.5);
}
