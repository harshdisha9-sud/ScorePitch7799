import { useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { AuraCardsView } from './components/AuraCardsView';
import { DirectAuraCardView } from './components/DirectAuraCardView';
import { HomeHubView } from './components/HomeHubView';
import { LandingView } from './components/LandingView';
import { LiveScorerView } from './components/LiveScorerView';
import { MatchSetupView } from './components/MatchSetupView';
import {
  clearAuraCardFromUrl,
  parseAuraCardFromUrl,
  ParsedCardUrl,
} from './utils/auraCardLink';
import {
  DEFAULT_MATCH_CONFIG,
  INITIAL_MATCH_HISTORY,
  INITIAL_PLAYERS,
  LEGACY_SEEDED_MATCH_IDS,
  LEGACY_SEEDED_PLAYER_IDS,
  LEGACY_SEEDED_PLAYER_NAMES,
  MatchPreset,
} from './data/defaults';
import {
  AppTab,
  MatchConfig,
  MatchState,
  PlayerProfile,
  UserSession,
} from './types/cricket';
import {
  createMatchFromConfig,
  DeliveryInput,
  endCurrentInningsEarly,
  mergeMatchIntoPlayers,
  recordDelivery,
  registerLineupPlayers,
  startSecondInnings,
} from './utils/scoringEngine';

const STORAGE_KEYS = {
  session: 'crease_session_v1',
  theme: 'crease_theme_v1',
  activeMatch: 'crease_active_match_v1',
  history: 'crease_match_history_v1',
  players: 'crease_players_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function isLegacyDummyPlayer(player: PlayerProfile): boolean {
  return (
    LEGACY_SEEDED_PLAYER_IDS.has(player.id) ||
    LEGACY_SEEDED_PLAYER_NAMES.has(player.name.trim().toLowerCase())
  );
}

function loadCleanedHistory(): MatchState[] {
  const saved = loadJson<MatchState[]>(STORAGE_KEYS.history, INITIAL_MATCH_HISTORY);
  return saved.filter((m) => !LEGACY_SEEDED_MATCH_IDS.has(m.id));
}

function loadCleanedPlayers(
  currentMatch: MatchState | null,
  history: MatchState[]
): PlayerProfile[] {
  const saved = loadJson<PlayerProfile[]>(STORAGE_KEYS.players, INITIAL_PLAYERS);
  let cleaned = saved.filter((p) => !isLegacyDummyPlayer(p));

  // Ensure any real players from the user's current or saved matches are present in Aura Cards
  if (currentMatch) {
    cleaned = registerLineupPlayers(cleaned, currentMatch.config).filter(
      (p) => !isLegacyDummyPlayer(p)
    );
  }
  for (const m of history) {
    cleaned = registerLineupPlayers(cleaned, m.config).filter(
      (p) => !isLegacyDummyPlayer(p)
    );
  }

  return cleaned;
}

export default function App() {
  const [urlCard, setUrlCard] = useState<ParsedCardUrl | null>(() =>
    parseAuraCardFromUrl()
  );
  const [session, setSession] = useState<UserSession | null>(() =>
    loadJson<UserSession | null>(STORAGE_KEYS.session, null)
  );
  const [isDark, setIsDark] = useState<boolean>(() =>
    loadJson<boolean>(STORAGE_KEYS.theme, false)
  );
  const [activeTab, setActiveTab] = useState<AppTab>(() =>
    parseAuraCardFromUrl() ? 'aura' : 'home'
  );
  const [activeMatch, setActiveMatch] = useState<MatchState | null>(() =>
    loadJson<MatchState | null>(STORAGE_KEYS.activeMatch, null)
  );
  const [undoStack, setUndoStack] = useState<MatchState[]>([]);
  const [matchHistory, setMatchHistory] = useState<MatchState[]>(() => loadCleanedHistory());
  const [players, setPlayers] = useState<PlayerProfile[]>(() =>
    loadCleanedPlayers(
      loadJson<MatchState | null>(STORAGE_KEYS.activeMatch, null),
      loadCleanedHistory()
    )
  );
  const [setupDraftConfig, setSetupDraftConfig] = useState<MatchConfig | undefined>(undefined);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(isDark));
  }, [isDark]);

  useEffect(() => {
    if (session) {
      localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
    } else {
      localStorage.removeItem(STORAGE_KEYS.session);
    }
  }, [session]);

  useEffect(() => {
    if (activeMatch) {
      localStorage.setItem(STORAGE_KEYS.activeMatch, JSON.stringify(activeMatch));
    } else {
      localStorage.removeItem(STORAGE_KEYS.activeMatch);
    }
  }, [activeMatch]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(matchHistory));
  }, [matchHistory]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.players, JSON.stringify(players));
  }, [players]);

  const handleStartMatch = (config: MatchConfig) => {
    const newMatch = createMatchFromConfig(config);
    setPlayers((prev) => registerLineupPlayers(prev, config));
    setActiveMatch(newMatch);
    setUndoStack([]);
    setSetupDraftConfig(undefined);
    setActiveTab('live');
  };

  const handleStartPreset = (preset: MatchPreset) => {
    const config: MatchConfig = {
      ...DEFAULT_MATCH_CONFIG,
      playersPerSide: preset.playersPerSide,
      oversPerInnings: preset.oversPerInnings,
      teamAPlayers: Array.from({ length: preset.playersPerSide }, () => ''),
      teamBPlayers: Array.from({ length: preset.playersPerSide }, () => ''),
      rules: preset.rules,
    };
    setSetupDraftConfig(config);
    setActiveTab('setup');
  };

  const handleRecordDelivery = (input: DeliveryInput) => {
    if (!activeMatch) return;
    setUndoStack((prev) => [...prev.slice(-29), activeMatch]);
    const updated = recordDelivery(activeMatch, input);
    setActiveMatch(updated);
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setActiveMatch(previous);
  };

  const handleSwapStrike = () => {
    if (!activeMatch) return;
    const cloned: MatchState = JSON.parse(JSON.stringify(activeMatch));
    const inn = cloned.innings[cloned.currentInningsIndex];
    if (!inn || !inn.nonStriker) return;
    const temp = inn.striker;
    inn.striker = inn.nonStriker;
    inn.nonStriker = temp;
    setActiveMatch(cloned);
  };

  const handleChangeBowler = (bowlerName: string) => {
    if (!activeMatch) return;
    const cloned: MatchState = JSON.parse(JSON.stringify(activeMatch));
    const inn = cloned.innings[cloned.currentInningsIndex];
    if (!inn) return;
    inn.currentBowler = bowlerName;
    inn.needsNewBowler = false;
    if (!inn.bowlers[bowlerName]) {
      inn.bowlers[bowlerName] = {
        playerName: bowlerName,
        balls: 0,
        maidens: 0,
        runsConceded: 0,
        wickets: 0,
        currentOverRuns: 0,
      };
    }
    setActiveMatch(cloned);
  };

  const handleChangeStriker = (batterName: string) => {
    if (!activeMatch) return;
    const cloned: MatchState = JSON.parse(JSON.stringify(activeMatch));
    const inn = cloned.innings[cloned.currentInningsIndex];
    if (!inn) return;
    inn.striker = batterName;
    if (!inn.batters[batterName]) {
      inn.batters[batterName] = {
        playerName: batterName,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
      };
    }
    setActiveMatch(cloned);
  };

  const handleStartSecondInnings = () => {
    if (!activeMatch) return;
    setUndoStack((prev) => [...prev.slice(-29), activeMatch]);
    setActiveMatch(startSecondInnings(activeMatch));
  };

  const handleEndInningsEarly = () => {
    if (!activeMatch) return;
    setUndoStack((prev) => [...prev.slice(-29), activeMatch]);
    setActiveMatch(endCurrentInningsEarly(activeMatch));
  };

  const archiveMatchIfNeeded = (matchToArchive: MatchState) => {
    setMatchHistory((prev) => {
      if (prev.some((m) => m.id === matchToArchive.id)) return prev;
      return [matchToArchive, ...prev];
    });
    setPlayers((prev) => mergeMatchIntoPlayers(prev, matchToArchive));
  };

  const handleSaveAndExit = () => {
    if (activeMatch && activeMatch.status === 'completed') {
      archiveMatchIfNeeded(activeMatch);
    }
    setActiveMatch(null);
    setUndoStack([]);
    setActiveTab('home');
  };

  const handleRematch = () => {
    if (!activeMatch) return;
    if (activeMatch.status === 'completed') {
      archiveMatchIfNeeded(activeMatch);
    }
    handleStartMatch(activeMatch.config);
  };

  const handleAddPlayer = (player: PlayerProfile) => {
    setPlayers((prev) => {
      const exists = prev.some(
        (p) => p.name.trim().toLowerCase() === player.name.trim().toLowerCase()
      );
      if (exists) return prev;
      return [player, ...prev];
    });
  };

  const handleRemovePlayer = (playerId: string) => {
    setPlayers((prev) => prev.filter((p) => p.id !== playerId));
  };

  const rankedPlayers = useMemo(() => {
    return [...players].sort((a, b) => {
      if (b.auraPoints !== a.auraPoints) return b.auraPoints - a.auraPoints;
      if (b.runs !== a.runs) return b.runs - a.runs;
      if (b.wickets !== a.wickets) return b.wickets - a.wickets;
      return a.name.localeCompare(b.name);
    });
  }, [players]);

  const resolvedUrlCard = useMemo(() => {
    if (!urlCard) return null;
    const localIdx = rankedPlayers.findIndex((p) => p.id === urlCard.cardId);
    if (localIdx !== -1) {
      return {
        cardId: urlCard.cardId,
        player: rankedPlayers[localIdx],
        rank: localIdx + 1,
        totalPlayers: rankedPlayers.length,
        isAlreadyInSquad: true,
      };
    }
    if (urlCard.sharedSnapshot) {
      return {
        cardId: urlCard.cardId,
        player: urlCard.sharedSnapshot.player,
        rank: urlCard.sharedSnapshot.rank ?? 1,
        totalPlayers: urlCard.sharedSnapshot.totalPlayers ?? 1,
        isAlreadyInSquad: false,
      };
    }
    return {
      cardId: urlCard.cardId,
      player: null,
      rank: 1,
      totalPlayers: rankedPlayers.length,
      isAlreadyInSquad: false,
    };
  }, [urlCard, rankedPlayers]);

  const dismissDirectCard = (nextTab?: AppTab) => {
    clearAuraCardFromUrl();
    setUrlCard(null);
    if (nextTab) {
      setActiveTab(nextTab);
    }
  };

  const handleSelectTab = (tab: AppTab) => {
    if (urlCard) {
      clearAuraCardFromUrl();
      setUrlCard(null);
    }
    setActiveTab(tab);
  };

  // Direct Aura Card view for visitors who are not signed in yet
  if (!session && resolvedUrlCard) {
    return (
      <DirectAuraCardView
        cardId={resolvedUrlCard.cardId}
        player={resolvedUrlCard.player}
        rank={resolvedUrlCard.rank}
        totalPlayers={resolvedUrlCard.totalPlayers}
        isDark={isDark}
        isStandaloneGuest={true}
        onToggleTheme={() => setIsDark((d) => !d)}
        onViewAllCards={() => dismissDirectCard('aura')}
        onGoHome={() => dismissDirectCard('home')}
      />
    );
  }

  if (!session) {
    return (
      <LandingView
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onLogin={(newSession) => {
          setSession(newSession);
          setActiveTab('home');
        }}
      />
    );
  }

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      session={session}
      onSignOut={() => setSession(null)}
      isDark={isDark}
      onToggleTheme={() => setIsDark((d) => !d)}
      activeMatch={activeMatch}
    >
      {resolvedUrlCard ? (
        <DirectAuraCardView
          cardId={resolvedUrlCard.cardId}
          player={resolvedUrlCard.player}
          rank={resolvedUrlCard.rank}
          totalPlayers={resolvedUrlCard.totalPlayers}
          isDark={isDark}
          isStandaloneGuest={false}
          onViewAllCards={() => dismissDirectCard('aura')}
          onGoHome={() => dismissDirectCard('home')}
          onSaveToSquad={(playerToSave) => handleAddPlayer(playerToSave)}
          isAlreadyInSquad={resolvedUrlCard.isAlreadyInSquad}
        />
      ) : (
        <>
          {activeTab === 'home' && (
            <HomeHubView
              session={session}
              activeMatch={activeMatch}
              matchHistory={matchHistory}
              players={players}
              onNavigate={handleSelectTab}
              onStartPreset={handleStartPreset}
            />
          )}

          {activeTab === 'setup' && (
            <MatchSetupView
              initialConfig={setupDraftConfig}
              onCancel={() => {
                setSetupDraftConfig(undefined);
                setActiveTab('home');
              }}
              onStartMatch={handleStartMatch}
            />
          )}

          {activeTab === 'live' && (
            <LiveScorerView
              match={activeMatch}
              canUndo={undoStack.length > 0}
              onRecordDelivery={handleRecordDelivery}
              onUndo={handleUndo}
              onSwapStrike={handleSwapStrike}
              onChangeBowler={handleChangeBowler}
              onChangeStriker={handleChangeStriker}
              onEndInningsEarly={handleEndInningsEarly}
              onStartSecondInnings={handleStartSecondInnings}
              onSaveAndExit={handleSaveAndExit}
              onRematch={handleRematch}
              onNavigate={handleSelectTab}
            />
          )}

          {activeTab === 'aura' && (
            <AuraCardsView
              players={players}
              isDark={isDark}
              onAddPlayer={handleAddPlayer}
              onRemovePlayer={handleRemovePlayer}
            />
          )}
        </>
      )}
    </AppShell>
  );
}
