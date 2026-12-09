import React, { useMemo, useState } from 'react';
import { PlayerProfile } from '../types/cricket';
import { calcEconomy, calcStrikeRate, formatOvers } from '../utils/scoringEngine';
import { ShareAuraModal } from './ShareAuraModal';

interface AuraCardsViewProps {
  players: PlayerProfile[];
  isDark?: boolean;
  onAddPlayer: (player: PlayerProfile) => void;
  onRemovePlayer: (playerId: string) => void;
}

type RoleFilter = 'All' | PlayerProfile['role'];

export const AuraCardsView: React.FC<AuraCardsViewProps> = ({
  players,
  isDark = false,
  onAddPlayer,
  onRemovePlayer,
}) => {
  const [filterRole, setFilterRole] = useState<RoleFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerProfile | null>(null);
  const [sharingPlayer, setSharingPlayer] = useState<PlayerProfile | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // New player form state
  const [newName, setNewName] = useState('');
  const [newTeam, setNewTeam] = useState('');
  const [newRole, setNewRole] = useState<PlayerProfile['role']>('All-Rounder');
  const [newAuraTitle, setNewAuraTitle] = useState('Street Finisher');

  const rankedPlayers = useMemo(() => {
    return [...players].sort((a, b) => {
      if (b.auraPoints !== a.auraPoints) return b.auraPoints - a.auraPoints;
      if (b.runs !== a.runs) return b.runs - a.runs;
      if (b.wickets !== a.wickets) return b.wickets - a.wickets;
      return a.name.localeCompare(b.name);
    });
  }, [players]);

  const rankById = useMemo(() => {
    const map = new Map<string, number>();
    rankedPlayers.forEach((p, idx) => {
      map.set(p.id, idx + 1);
    });
    return map;
  }, [rankedPlayers]);

  const topAuraLeader = rankedPlayers[0] ?? null;

  const filteredPlayers = useMemo(() => {
    return rankedPlayers.filter((p) => {
      const matchesRole = filterRole === 'All' || p.role === filterRole;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.auraTitle.toLowerCase().includes(q) ||
        p.teamTag.toLowerCase().includes(q);
      return matchesRole && matchesQuery;
    });
  }, [rankedPlayers, filterRole, searchQuery]);

  const handleCreatePlayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created: PlayerProfile = {
      id: `p-${Date.now()}`,
      name: newName.trim(),
      role: newRole,
      auraTitle: newAuraTitle.trim() || 'Pitch Spark',
      auraTier: 'Pitch Spark',
      teamTag: newTeam.trim() || 'Gully XI',
      matches: 0,
      runs: 0,
      ballsFaced: 0,
      fours: 0,
      sixes: 0,
      highScore: 0,
      wickets: 0,
      ballsBowled: 0,
      runsConceded: 0,
      auraPoints: 500,
    };
    onAddPlayer(created);
    setNewName('');
    setShowAddModal(false);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
        <div>
          <h1 className="font-headline text-[26px] leading-[32px] font-bold text-light-on-surface dark:text-dark-on-surface">
            Player Aura Cards
          </h1>
          <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Ranked by Aura XP from every scored match. Share any player’s branded poster on Instagram, WhatsApp, or X.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[14px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            person_add
          </span>
          <span>Add Player</span>
        </button>
      </section>

      {/* Top Aura Leader Share Spotlight */}
      {topAuraLeader && (
        <section className="bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0 flex flex-col gap-1">
            <p className="font-label text-[12px] font-semibold text-light-secondary dark:text-dark-secondary">
              #1 Aura Leader · {topAuraLeader.auraTier} · {topAuraLeader.teamTag}
            </p>
            <h2 className="font-headline text-[20px] leading-[26px] font-bold text-light-on-surface dark:text-dark-on-surface truncate">
              {topAuraLeader.name} leads with{' '}
              <span className="font-mono tabular-nums text-light-primary dark:text-dark-primary">
                {topAuraLeader.auraPoints} Aura XP
              </span>
            </h2>
            <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Flex the #1 Aura Card on Instagram Stories, WhatsApp Status, or social feeds with your Crease invite link built in.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSharingPlayer(topAuraLeader)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-95 font-label text-[13px] font-semibold whitespace-nowrap shrink-0 transition-opacity cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              share
            </span>
            <span>Share Top Aura Card</span>
          </button>
        </section>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-light-surface-container-low dark:bg-dark-surface-container rounded-[8px] border border-light-outline-variant dark:border-dark-outline-variant overflow-x-auto">
          {(['All', 'Batter', 'Bowler', 'All-Rounder', 'Keeper'] as RoleFilter[]).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setFilterRole(role)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-[6px] font-label text-[13px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                filterRole === role
                  ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-primary dark:text-dark-primary shadow-xs'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              {role}
            </button>
          ))}
        </div>

        <div className="relative flex items-center w-full md:w-72">
          <span
            aria-hidden="true"
            className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 pointer-events-none"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search player or aura title…"
            className="w-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant focus:border-light-primary dark:focus:border-dark-primary rounded-[6px] pl-10 pr-3 py-2 text-[14px] font-body focus:outline-none"
          />
        </div>
      </div>

      {/* Aura Cards Grid */}
      {filteredPlayers.length === 0 ? (
        <div className="bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[8px] p-8 text-center flex flex-col items-center gap-3">
          <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-md">
            {players.length === 0
              ? 'Only players you add or assign in match lineups appear here. Add your squad players now or start a new match.'
              : 'No players match that search. Add a new player to build their aura card.'}
          </p>
          {players.length === 0 && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[13px] font-semibold cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                person_add
              </span>
              <span>Add First Player</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPlayers.map((player) => {
            const sr = calcStrikeRate(player.runs, player.ballsFaced);
            const econ = calcEconomy(player.runsConceded, player.ballsBowled);
            const rank = rankById.get(player.id) ?? 1;
            const isLeader = rank === 1 && rankedPlayers.length > 1;

            return (
              <article
                key={player.id}
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary rounded-[8px] p-5 flex flex-col justify-between gap-4 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => setSelectedPlayer(player)}
                  className="text-left flex flex-col gap-4 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-[4px]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-label text-[12px] font-semibold text-light-secondary dark:text-dark-secondary truncate">
                        #{rank} {isLeader ? 'Top Aura · ' : '· '}
                        {player.auraTier} · {player.role}
                      </p>
                      <h2 className="font-headline text-[19px] font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                        {player.name}
                      </h2>
                      <p className="font-body text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        “{player.auraTitle}” · {player.teamTag}
                      </p>
                    </div>

                    <div className="px-2.5 py-1.5 rounded-[6px] bg-light-surface-container dark:bg-dark-surface-container-high text-right shrink-0">
                      <span className="block font-mono text-[15px] font-bold tabular-nums text-light-primary dark:text-dark-primary">
                        {player.auraPoints}
                      </span>
                      <span className="block font-label text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        AURA XP
                      </span>
                    </div>
                  </div>

                  {/* Stat Matrix */}
                  <div className="grid grid-cols-4 gap-2 pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <div>
                      <span className="block font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Runs
                      </span>
                      <span className="font-mono text-[15px] font-bold tabular-nums">
                        {player.runs}
                      </span>
                    </div>
                    <div>
                      <span className="block font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        SR
                      </span>
                      <span className="font-mono text-[15px] font-bold tabular-nums">
                        {sr}
                      </span>
                    </div>
                    <div>
                      <span className="block font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Wkts
                      </span>
                      <span className="font-mono text-[15px] font-bold tabular-nums text-light-secondary dark:text-dark-secondary">
                        {player.wickets}
                      </span>
                    </div>
                    <div>
                      <span className="block font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Econ
                      </span>
                      <span className="font-mono text-[15px] font-bold tabular-nums">
                        {econ}
                      </span>
                    </div>
                  </div>
                </button>

                {/* Card Footer: Matches & Direct Share */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {player.matches} {player.matches === 1 ? 'match' : 'matches'} · HS {player.highScore}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSharingPlayer(player)}
                    className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary text-light-primary dark:text-dark-primary font-label text-[12px] font-semibold whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      share
                    </span>
                    <span>Share Card</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Selected Player Aura Modal */}
      {selectedPlayer && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Player Aura Card Details"
        >
          <div className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[12px] p-6 flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-label text-[12px] font-semibold text-light-secondary dark:text-dark-secondary">
                  Rank #{rankById.get(selectedPlayer.id) ?? 1} · {selectedPlayer.auraTier} · {selectedPlayer.teamTag}
                </p>
                <h3 className="font-headline text-[24px] font-bold text-light-on-surface dark:text-dark-on-surface">
                  {selectedPlayer.name}
                </h3>
                <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Signature Aura: {selectedPlayer.auraTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlayer(null)}
                aria-label="Close player card"
                className="w-10 h-10 rounded-[6px] flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-light-surface-container-low dark:bg-dark-surface-container rounded-[8px] p-3.5">
                <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Batting Career
                </span>
                <p className="font-mono text-[20px] font-bold tabular-nums mt-0.5">
                  {selectedPlayer.runs} runs
                </p>
                <p className="font-mono text-[12px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  HS {selectedPlayer.highScore} · {selectedPlayer.fours}x4 · {selectedPlayer.sixes}x6
                </p>
              </div>

              <div className="bg-light-surface-container-low dark:bg-dark-surface-container rounded-[8px] p-3.5">
                <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Bowling Career
                </span>
                <p className="font-mono text-[20px] font-bold tabular-nums text-light-secondary dark:text-dark-secondary mt-0.5">
                  {selectedPlayer.wickets} wkts
                </p>
                <p className="font-mono text-[12px] tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                  {formatOvers(selectedPlayer.ballsBowled)} ov · Econ{' '}
                  {calcEconomy(selectedPlayer.runsConceded, selectedPlayer.ballsBowled)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant text-[13px]">
              <span className="font-body text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Matches Played:{' '}
                <strong className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                  {selectedPlayer.matches}
                </strong>
              </span>
              <span className="font-mono font-bold tabular-nums text-light-primary dark:text-dark-primary">
                {selectedPlayer.auraPoints} Aura XP
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  onRemovePlayer(selectedPlayer.id);
                  setSelectedPlayer(null);
                }}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant text-light-error dark:text-dark-error hover:bg-light-error-container/40 dark:hover:bg-dark-error-container/30 font-label text-[12px] font-semibold whitespace-nowrap cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  delete
                </span>
                <span>Remove Player</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = selectedPlayer;
                  setSelectedPlayer(null);
                  setSharingPlayer(target);
                }}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-95 font-label text-[13px] font-semibold whitespace-nowrap cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  share
                </span>
                <span>Share Aura Card</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Share Aura Card Modal */}
      {sharingPlayer && (
        <ShareAuraModal
          player={sharingPlayer}
          rank={rankById.get(sharingPlayer.id) ?? 1}
          totalPlayers={rankedPlayers.length}
          defaultDarkTheme={isDark}
          onClose={() => setSharingPlayer(null)}
        />
      )}

      {/* Add Player Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add Player"
        >
          <form
            onSubmit={handleCreatePlayer}
            className="w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant rounded-[12px] p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-[18px] font-bold">New Player Aura Card</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-9 h-9 rounded-[6px] flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold">Player Name</span>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Enter player name"
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[6px] px-3 py-2 text-[14px]"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold">Role</span>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as PlayerProfile['role'])}
                  className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[6px] px-3 py-2 text-[14px]"
                >
                  <option value="Batter">Batter</option>
                  <option value="Bowler">Bowler</option>
                  <option value="All-Rounder">All-Rounder</option>
                  <option value="Keeper">Keeper</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-[12px] font-semibold">Team</span>
                <input
                  type="text"
                  value={newTeam}
                  onChange={(e) => setNewTeam(e.target.value)}
                  placeholder="Enter team name"
                  className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[6px] px-3 py-2 text-[14px]"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold">Signature Aura Title</span>
              <input
                type="text"
                value={newAuraTitle}
                onChange={(e) => setNewAuraTitle(e.target.value)}
                placeholder="e.g. Straight Drive Artist"
                className="bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-[6px] px-3 py-2 text-[14px]"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="min-h-[42px] px-4 rounded-[6px] border border-light-outline-variant dark:border-dark-outline-variant font-label text-[13px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 rounded-[6px] bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[13px] font-semibold cursor-pointer"
              >
                Create Card
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
