export type ArenaMode = 'individual_performance' | 'team_vs_team' | 'individual_random_teams';
export type SeasonFormat = 'single_elimination' | 'double_elimination' | 'round_robin' | 'free_play' | 'custom';
export type ParticipantType = 'player' | 'team';
export type MatchStatus = 'scheduled' | 'completed' | 'cancelled';
export type MatchWinner = 'team1' | 'team2' | 'tie';
export type TeamSide = 'team1' | 'team2';
export type FactorInputType = 'number' | 'percentage' | 'multiplier';
export type EloChangeReason = 'match' | 'decay' | 'season_reset' | 'manual' | 'performance';

export interface Arena {
  id: string;
  admin_token?: string;
  name: string;
  description: string | null;
  mode: ArenaMode;
  k_factor: number;
  provisional_period: number;
  elo_decay_enabled: boolean;
  elo_decay_rate: number | null;
  elo_decay_threshold_days: number | null;
  match_value_weighting_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface Season {
  id: string;
  arena_id: string;
  name: string;
  start_date: string;
  end_date: string | null;
  format: SeasonFormat;
  is_active: boolean;
  created_at: string;
}

export interface Participant {
  id: string;
  arena_id: string;
  name: string;
  type: ParticipantType;
  current_elo: number;
  matches_played: number;
  wins: number;
  losses: number;
  ties: number;
  roster?: string[];
  created_at: string;
  updated_at: string;
}

export interface TeamRoster {
  id: string;
  team_id: string;
  player_name: string;
}

export interface RatingFactor {
  id: string;
  arena_id: string;
  name: string;
  weight: number;
  input_type: FactorInputType;
  sort_order: number;
}

export interface Match {
  id: string;
  season_id: string;
  arena_id: string;
  match_date: string;
  status: MatchStatus;
  score_team1: number | null;
  score_team2: number | null;
  winner: MatchWinner | null;
  match_weight: number;
  bracket_round: number | null;
  bracket_position: number | null;
  created_at: string;
  updated_at: string;
}

export interface MatchParticipant {
  id: string;
  match_id: string;
  participant_id: string;
  team_side: TeamSide;
  elo_before: number;
  elo_after: number;
  elo_change: number;
}

export interface MatchParticipantWithDetails extends MatchParticipant {
  participants?: Participant;
}

export interface MatchWithDetails extends Match {
  match_participants: MatchParticipantWithDetails[];
}

export interface EloHistory {
  id: string;
  participant_id: string;
  match_id: string | null;
  season_id: string;
  elo_value: number;
  change_amount: number;
  change_reason: EloChangeReason;
  created_at: string;
}

export interface FactorEntry {
  id: string;
  arena_id: string;
  season_id: string;
  participant_id: string;
  factor_id: string;
  value: number;
  entered_at: string;
}

export interface RecentArenaEntry {
  id: string;
  name: string;
  mode: ArenaMode;
  adminToken?: string;
  visitedAt: string;
}
