import { useState, useEffect, useCallback } from 'react';
import type {
  Arena,
  Season,
  Participant,
  RatingFactor,
  MatchWithDetails,
} from '@/types/database';

interface ArenaData {
  arena: Arena | null;
  seasons: Season[];
  participants: Participant[];
  ratingFactors: RatingFactor[];
  isAdmin: boolean;
  loading: boolean;
  error: string | null;
  activeSeason: Season | null;
  refresh: () => Promise<void>;
}

export function useArena(arenaId: string, adminToken?: string): ArenaData {
  const [arena, setArena] = useState<Arena | null>(null);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [ratingFactors, setRatingFactors] = useState<RatingFactor[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!arenaId) return;
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (adminToken) headers['x-admin-token'] = adminToken;
      const response = await fetch(`/api/arenas/${arenaId}`, { headers });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to load arena');
      }
      const data = await response.json();
      setArena(data.arena);
      setSeasons(data.seasons || []);
      setParticipants(data.participants || []);
      setRatingFactors(data.rating_factors || []);
      setIsAdmin(Boolean(data.is_admin));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Foul ball! Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, [arenaId, adminToken]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!arenaId) return;
    const es = new EventSource(`/api/arenas/${arenaId}/events`);
    es.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed.type === 'update') {
          fetchData();
        }
      } catch {
        // ignore ping/parse errors
      }
    };
    return () => es.close();
  }, [arenaId, fetchData]);

  const activeSeason = seasons.find((s) => s.is_active) || seasons[0] || null;
  return {
    arena,
    seasons,
    participants,
    ratingFactors,
    isAdmin,
    loading,
    error,
    activeSeason,
    refresh: fetchData,
  };
}

export function useMatches(arenaId: string, seasonId?: string) {
  const [matches, setMatches] = useState<MatchWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMatches = useCallback(async () => {
    if (!arenaId) return;
    try {
      let url = `/api/arenas/${arenaId}/matches`;
      if (seasonId) url += `?season_id=${encodeURIComponent(seasonId)}`;
      const res = await fetch(url);
      if (res.ok) {
        setMatches(await res.json());
      }
    } catch (err) {
      console.error('Failed to fetch matches:', err);
    } finally {
      setLoading(false);
    }
  }, [arenaId, seasonId]);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  useEffect(() => {
    if (!arenaId) return;
    const es = new EventSource(`/api/arenas/${arenaId}/events`);
    es.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        if (parsed.type === 'update') {
          fetchMatches();
        }
      } catch {
        // ignore
      }
    };
    return () => es.close();
  }, [arenaId, fetchMatches]);

  return { matches, loading, refresh: fetchMatches };
}
