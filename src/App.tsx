import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { soundEngine } from './audio/soundEngine';
import { EventLogDrawer } from './components/EventLogDrawer';
import { GameHud } from './components/GameHud';
import { GameOverModal, MatchesModal, PauseModal } from './components/Modals';
import { ThemeDrawer } from './components/ThemeDrawer';
import { TitleScreen } from './components/TitleScreen';
import { auth } from './firebase/config';
import {
  appendCloudMove,
  appendCloudRollback,
  createCloudMatch,
  joinCloudMatchByCode,
  signInWithGoogle,
  signOutUser,
  subscribeToCloudEvents,
  subscribeToCloudMatch,
  subscribeToUserMatches,
} from './firebase/gameService';
import { canPlaceMove, replayEvents } from './game/engine';
import { chooseAiMove } from './game/minimax';
import {
  DEFAULT_BOARD_THEME,
  DEFAULT_SURROUND_THEME,
  loadSavedThemes,
  saveThemes,
  type BoardThemeId,
  type SurroundThemeId,
} from './game/themes';
import type {
  AiDifficulty,
  GameEvent,
  GameMatchDoc,
  GameScreenState,
  PlayerMark,
} from './game/types';
import { buildShareLink, getPlayerMarkForUid, normalizeGameCodeInput } from './game/validation';
import { BoardSceneManager, type CameraPreset } from './three/BoardSceneManager';

const CAMERA_PRESETS: readonly CameraPreset[] = ['isometric', 'top', 'hero'];

function getInitialQueryParams(): { autostart: boolean; gameCode: string | null } {
  if (typeof window === 'undefined') return { autostart: false, gameCode: null };
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const rawGame = params.get('game');
  const cleanGame = rawGame ? normalizeGameCodeInput(rawGame) : '';
  return {
    autostart,
    gameCode: cleanGame.length >= 4 ? cleanGame : null,
  };
}

export default function App() {
  const initialQuery = useMemo(() => getInitialQueryParams(), []);

  // Auth & Cloud Match state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [userMatches, setUserMatches] = useState<GameMatchDoc[]>([]);
  const [pendingJoinCode, setPendingJoinCode] = useState<string | null>(
    initialQuery.gameCode,
  );

  // Active Match Mode ('practice' works offline/instant; 'cloud' syncs with Firestore)
  const [matchMode, setMatchMode] = useState<'practice' | 'cloud'>('practice');
  const [activeCloudMatchId, setActiveCloudMatchId] = useState<string | null>(null);
  const [cloudMatch, setCloudMatch] = useState<GameMatchDoc | null>(null);
  const [cloudEvents, setCloudEvents] = useState<GameEvent[]>([]);

  // Local practice event stream
  const [localEvents, setLocalEvents] = useState<GameEvent[]>([]);
  const [aiDifficulty, setAiDifficulty] = useState<AiDifficulty>('unbeatable');

  // Theme state (persisted in localStorage)
  const initialThemes = useMemo(() => loadSavedThemes(), []);
  const [boardTheme, setBoardTheme] = useState<BoardThemeId>(initialThemes.boardTheme);
  const [surroundTheme, setSurroundTheme] = useState<SurroundThemeId>(initialThemes.surroundTheme);

  // Game Shell & HUD UI state
  const [screenState, setScreenState] = useState<GameScreenState>(
    initialQuery.autostart ? 'playing' : 'title',
  );
  const [previewTurnIndex, setPreviewTurnIndex] = useState<number | null>(null);
  const [aiThinking, setAiThinking] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [eventLogOpen, setEventLogOpen] = useState(false);
  const [themeDrawerOpen, setThemeDrawerOpen] = useState(false);
  const [matchesModalOpen, setMatchesModalOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('isometric');
  const [copiedField, setCopiedField] = useState<'code' | 'link' | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [suppressGameOverModal, setSuppressGameOverModal] = useState(false);

  // Refs for Three.js isolation & AI scheduling
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<BoardSceneManager | null>(null);
  const aiTimerRef = useRef<number | null>(null);
  const gameOverTimerRef = useRef<number | null>(null);
  const prevOutcomeRef = useRef<string>('in_progress');
  const autoJoinedCodeRef = useRef<string | null>(null);

  const activeEvents = matchMode === 'cloud' ? cloudEvents : localEvents;
  const reconstructed = useMemo(() => replayEvents(activeEvents), [activeEvents]);

  const activeSnapshot = useMemo(() => {
    if (
      previewTurnIndex !== null &&
      previewTurnIndex >= 0 &&
      previewTurnIndex < reconstructed.turnSnapshots.length
    ) {
      return reconstructed.turnSnapshots[previewTurnIndex];
    }
    return reconstructed.turnSnapshots[reconstructed.turnSnapshots.length - 1];
  }, [previewTurnIndex, reconstructed]);

  const humanMark: PlayerMark | null = useMemo(() => {
    if (matchMode === 'practice') return 'X';
    if (!cloudMatch || !user) return null;
    if (cloudMatch.mode === 'ai') return 'X';
    return getPlayerMarkForUid(cloudMatch.playerXId, cloudMatch.playerOId, user.uid);
  }, [matchMode, cloudMatch, user]);

  const effectiveAiDifficulty: AiDifficulty = useMemo(() => {
    if (matchMode === 'cloud' && cloudMatch?.mode === 'ai' && cloudMatch.aiDifficulty !== 'none') {
      return cloudMatch.aiDifficulty;
    }
    return aiDifficulty;
  }, [matchMode, cloudMatch, aiDifficulty]);

  // Sync document.body.dataset.state for Game Shell contract
  useEffect(() => {
    document.body.dataset.state = screenState;
  }, [screenState]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // Subscribe to user's cloud matches when authenticated
  useEffect(() => {
    if (authLoading || !user) {
      setUserMatches([]);
      return;
    }
    const unsub = subscribeToUserMatches(
      user.uid,
      (list) => setUserMatches(list),
      (err) => setActionError(err.message),
    );
    return () => unsub();
  }, [authLoading, user]);

  // Subscribe to active cloud match & its events subcollection
  useEffect(() => {
    if (matchMode !== 'cloud' || !activeCloudMatchId || !user) {
      return;
    }

    const unsubMatch = subscribeToCloudMatch(
      activeCloudMatchId,
      (m) => setCloudMatch(m),
      (err) => setActionError(err.message),
    );
    const unsubEvents = subscribeToCloudEvents(
      activeCloudMatchId,
      user.uid,
      (evts) => setCloudEvents(evts),
      (err) => setActionError(err.message),
    );

    return () => {
      unsubMatch();
      unsubEvents();
    };
  }, [matchMode, activeCloudMatchId, user]);

  // Auto-join ?game=CODE once user signs in
  useEffect(() => {
    if (!user || !pendingJoinCode || autoJoinedCodeRef.current === pendingJoinCode) {
      return;
    }
    autoJoinedCodeRef.current = pendingJoinCode;
    setBusyAction('join');
    void joinCloudMatchByCode(pendingJoinCode, user)
      .then((joined) => {
        setMatchMode('cloud');
        setActiveCloudMatchId(joined.id);
        setCloudMatch(joined);
        setCloudEvents([]);
        setPreviewTurnIndex(null);
        setSuppressGameOverModal(false);
        setPendingJoinCode(null);
        setScreenState('playing');
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Unable to join match.';
        setAuthError(msg);
        setActionError(msg);
        setPendingJoinCode(null);
      })
      .finally(() => setBusyAction(null));
  }, [user, pendingJoinCode]);

  const clearTimers = useCallback(() => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    if (gameOverTimerRef.current !== null) {
      window.clearTimeout(gameOverTimerRef.current);
      gameOverTimerRef.current = null;
    }
  }, []);

  // Place a move (either local practice or Firestore atomic batch)
  const handleCellClick = useCallback(
    async (cellIndex: number) => {
      if (screenState !== 'playing') return;
      if (previewTurnIndex !== null) return;
      if (aiThinking || busyAction) return;

      setActionError(null);

      if (matchMode === 'practice') {
        if (!canPlaceMove(reconstructed, cellIndex, 'X')) return;
        const seq = reconstructed.currentSeq + 1;
        const moveEvt: GameEvent = {
          id: `evt_${seq}`,
          seq,
          type: 'MOVE',
          cell: cellIndex,
          player: 'X',
          targetSeq: -1,
          actorId: 'local-player',
          participants: ['local-player'],
          createdAtMs: Date.now(),
        };
        soundEngine.playPlacePiece('X');
        setLocalEvents((prev) => [...prev, moveEvt]);
        return;
      }

      // Cloud match mode
      if (!user || !cloudMatch) return;
      if (cloudMatch.mode === 'multiplayer' && cloudMatch.status !== 'active') {
        setActionError('Waiting for your friend to join with the share code.');
        return;
      }

      const myMark = cloudMatch.mode === 'ai' ? 'X' : humanMark;
      if (!myMark || !canPlaceMove(reconstructed, cellIndex, myMark)) return;

      setBusyAction('move');
      soundEngine.playPlacePiece(myMark);
      try {
        await appendCloudMove({
          match: cloudMatch,
          events: activeEvents,
          cell: cellIndex,
          player: myMark,
          actorId: user.uid,
        });
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Failed to save move.');
      } finally {
        setBusyAction(null);
      }
    },
    [
      screenState,
      previewTurnIndex,
      aiThinking,
      busyAction,
      matchMode,
      reconstructed,
      user,
      cloudMatch,
      humanMark,
      activeEvents,
    ],
  );

  // Trigger Minimax AI response when it's O's turn in an AI match
  useEffect(() => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }

    const isAiMatch =
      matchMode === 'practice' ||
      (matchMode === 'cloud' && cloudMatch?.mode === 'ai' && cloudMatch.status === 'active');

    if (
      !isAiMatch ||
      screenState !== 'playing' ||
      previewTurnIndex !== null ||
      reconstructed.matchOutcome !== 'in_progress' ||
      reconstructed.nextTurn !== 'O'
    ) {
      setAiThinking(false);
      return;
    }

    setAiThinking(true);
    aiTimerRef.current = window.setTimeout(async () => {
      aiTimerRef.current = null;
      const aiCell = chooseAiMove(reconstructed.board, 'O', effectiveAiDifficulty);
      if (aiCell < 0) {
        setAiThinking(false);
        return;
      }

      if (matchMode === 'practice') {
        const seq = reconstructed.currentSeq + 1;
        const aiEvent: GameEvent = {
          id: `evt_${seq}`,
          seq,
          type: 'MOVE',
          cell: aiCell,
          player: 'O',
          targetSeq: -1,
          actorId: 'minimax-ai',
          participants: ['local-player'],
          createdAtMs: Date.now(),
        };
        soundEngine.playPlacePiece('O');
        setLocalEvents((prev) => [...prev, aiEvent]);
        setAiThinking(false);
      } else if (user && cloudMatch) {
        try {
          soundEngine.playPlacePiece('O');
          await appendCloudMove({
            match: cloudMatch,
            events: activeEvents,
            cell: aiCell,
            player: 'O',
            actorId: user.uid,
          });
        } catch (err) {
          setActionError(err instanceof Error ? err.message : 'AI move failed to sync.');
        } finally {
          setAiThinking(false);
        }
      }
    }, 340);

    return () => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    };
  }, [
    matchMode,
    cloudMatch,
    screenState,
    previewTurnIndex,
    reconstructed,
    effectiveAiDifficulty,
    user,
    activeEvents,
  ]);

  // Handle victory / draw beat & GameOverModal presentation
  useEffect(() => {
    const prev = prevOutcomeRef.current;
    const curr = reconstructed.matchOutcome;
    prevOutcomeRef.current = curr;

    if (curr === 'in_progress') {
      if (gameOverTimerRef.current !== null) {
        window.clearTimeout(gameOverTimerRef.current);
        gameOverTimerRef.current = null;
      }
      return;
    }

    if (
      prev === 'in_progress' &&
      screenState === 'playing' &&
      previewTurnIndex === null &&
      !suppressGameOverModal
    ) {
      if (reconstructed.winner) {
        soundEngine.playWin();
      } else {
        soundEngine.playDraw();
      }
      gameOverTimerRef.current = window.setTimeout(() => {
        setScreenState('gameover');
      }, 620);
    }
  }, [reconstructed, screenState, previewTurnIndex, suppressGameOverModal]);

  // Rollback to a prior event sequence (append ROLLBACK event)
  const handleRestoreToSeq = useCallback(
    async (targetSeq: number) => {
      clearTimers();
      setAiThinking(false);
      setActionError(null);
      setSuppressGameOverModal(false);

      if (matchMode === 'practice') {
        const seq = reconstructed.currentSeq + 1;
        const rollbackEvt: GameEvent = {
          id: `evt_${seq}`,
          seq,
          type: 'ROLLBACK',
          cell: -1,
          player: 'SYSTEM',
          targetSeq,
          actorId: 'local-player',
          participants: ['local-player'],
          createdAtMs: Date.now(),
        };
        soundEngine.playRollback();
        setLocalEvents((prev) => [...prev, rollbackEvt]);
        setPreviewTurnIndex(null);
        setScreenState('playing');
        return;
      }

      if (!user || !cloudMatch) return;
      setBusyAction('rollback');
      try {
        await appendCloudRollback({
          match: cloudMatch,
          events: activeEvents,
          targetSeq,
          actorId: user.uid,
        });
        soundEngine.playRollback();
        setPreviewTurnIndex(null);
        setScreenState('playing');
      } catch (err) {
        setActionError(err instanceof Error ? err.message : 'Rollback failed.');
      } finally {
        setBusyAction(null);
      }
    },
    [clearTimers, matchMode, reconstructed.currentSeq, user, cloudMatch, activeEvents],
  );

  // Start flows
  const handleStartAiFromTitle = useCallback(async () => {
    clearTimers();
    setAuthError(null);
    setActionError(null);
    setPreviewTurnIndex(null);
    setSuppressGameOverModal(false);

    if (user) {
      setBusyAction('create-ai');
      try {
        const created = await createCloudMatch({
          user,
          mode: 'ai',
          aiDifficulty,
        });
        setMatchMode('cloud');
        setActiveCloudMatchId(created.id);
        setCloudMatch(created);
        setCloudEvents([]);
        setScreenState('playing');
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Could not start cloud match.');
      } finally {
        setBusyAction(null);
      }
    } else {
      setMatchMode('practice');
      setActiveCloudMatchId(null);
      setCloudMatch(null);
      setLocalEvents([]);
      setScreenState('playing');
    }
  }, [clearTimers, user, aiDifficulty]);

  const handleCreateMultiplayer = useCallback(async () => {
    if (!user) return;
    clearTimers();
    setAuthError(null);
    setActionError(null);
    setPreviewTurnIndex(null);
    setSuppressGameOverModal(false);
    setBusyAction('create-mp');

    try {
      const created = await createCloudMatch({
        user,
        mode: 'multiplayer',
      });
      setMatchMode('cloud');
      setActiveCloudMatchId(created.id);
      setCloudMatch(created);
      setCloudEvents([]);
      setMatchesModalOpen(false);
      setScreenState('playing');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not create multiplayer match.');
    } finally {
      setBusyAction(null);
    }
  }, [clearTimers, user]);

  const handleJoinByCode = useCallback(
    async (code: string) => {
      if (!user) {
        setPendingJoinCode(code);
        return;
      }
      clearTimers();
      setAuthError(null);
      setActionError(null);
      setBusyAction('join');
      try {
        const joined = await joinCloudMatchByCode(code, user);
        setMatchMode('cloud');
        setActiveCloudMatchId(joined.id);
        setCloudMatch(joined);
        setCloudEvents([]);
        setPreviewTurnIndex(null);
        setSuppressGameOverModal(false);
        setMatchesModalOpen(false);
        setScreenState('playing');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to join match.';
        setAuthError(msg);
        setActionError(msg);
      } finally {
        setBusyAction(null);
      }
    },
    [clearTimers, user],
  );

  const handleSignInGoogle = useCallback(async () => {
    setAuthError(null);
    setBusyAction('signin');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setBusyAction(null);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    clearTimers();
    autoJoinedCodeRef.current = null;
    await signOutUser();
    setMatchMode('practice');
    setActiveCloudMatchId(null);
    setCloudMatch(null);
    setCloudEvents([]);
    setLocalEvents([]);
    setPreviewTurnIndex(null);
    setScreenState('title');
  }, [clearTimers]);

  const handlePlayAgain = useCallback(() => {
    if (matchMode === 'practice') {
      clearTimers();
      setLocalEvents([]);
      setPreviewTurnIndex(null);
      setSuppressGameOverModal(false);
      prevOutcomeRef.current = 'in_progress';
      setScreenState('playing');
    } else if (user && cloudMatch?.mode === 'ai') {
      void handleStartAiFromTitle();
    } else {
      // Multiplayer rematch resets via ROLLBACK to 0 so both players stay in the same room!
      void handleRestoreToSeq(0);
    }
  }, [matchMode, clearTimers, user, cloudMatch, handleStartAiFromTitle, handleRestoreToSeq]);

  const handleCopyShare = useCallback(
    async (kind: 'code' | 'link') => {
      if (!cloudMatch) return;
      const text =
        kind === 'code'
          ? cloudMatch.id
          : buildShareLink(window.location.origin, cloudMatch.id);
      let copied = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          copied = true;
        }
      } catch {
        copied = false;
      }
      if (!copied) {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          copied = document.execCommand('copy');
          document.body.removeChild(ta);
        } catch {
          copied = false;
        }
      }
      if (copied) {
        setCopiedField(kind);
        window.setTimeout(() => setCopiedField(null), 1800);
      } else {
        setActionError('Clipboard permission unavailable.');
      }
    },
    [cloudMatch],
  );

  // Refs for stable Three.js scene callbacks
  const cellClickRef = useRef(handleCellClick);
  cellClickRef.current = handleCellClick;

  // Mount Three.js scene once
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const manager = new BoardSceneManager(mountEl, {
      onCellClick: (idx) => {
        void cellClickRef.current(idx);
      },
      onCellHover: (idx) => {
        if (idx !== null) {
          soundEngine.playHoverTick();
        }
      },
      initialBoardTheme: initialThemes.boardTheme,
      initialSurroundTheme: initialThemes.surroundTheme,
    });
    sceneRef.current = manager;

    return () => {
      manager.dispose();
      sceneRef.current = null;
    };
  }, [initialThemes]);

  // Sync theme changes to Three.js scene & localStorage
  useEffect(() => {
    saveThemes(boardTheme, surroundTheme);
    sceneRef.current?.setThemes(boardTheme, surroundTheme);
  }, [boardTheme, surroundTheme]);

  // Push board & screen state to Three.js scene without remounting WebGL
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.setScreenState(screenState);
  }, [screenState]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (screenState === 'title') {
      scene.setBoardState({
        board: ['X', null, 'O', null, 'X', null, null, 'O', null],
        winningLine: null,
        ghostBoard: null,
      });
      return;
    }
    const isPreview =
      previewTurnIndex !== null &&
      previewTurnIndex !== reconstructed.turnSnapshots.length - 1;
    scene.setBoardState({
      board: activeSnapshot.board,
      winningLine: activeSnapshot.winningLine,
      ghostBoard: isPreview ? reconstructed.board : null,
    });
  }, [screenState, activeSnapshot, previewTurnIndex, reconstructed]);

  // Global keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (screenState === 'title') {
        if (e.key === 'Escape' && themeDrawerOpen) {
          setThemeDrawerOpen(false);
          return;
        }
        if (
          (e.key === 'Enter' || e.key === ' ') &&
          target?.tagName !== 'BUTTON' &&
          target?.tagName !== 'A'
        ) {
          e.preventDefault();
          void handleStartAiFromTitle();
        }
        return;
      }

      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        if (matchesModalOpen) {
          setMatchesModalOpen(false);
        } else if (themeDrawerOpen && e.key === 'Escape') {
          setThemeDrawerOpen(false);
        } else if (eventLogOpen && e.key === 'Escape') {
          setEventLogOpen(false);
        } else if (screenState === 'playing') {
          setScreenState('paused');
        } else if (screenState === 'paused') {
          setScreenState('playing');
        }
        return;
      }

      if (screenState !== 'playing') return;

      if (e.key >= '1' && e.key <= '9') {
        const idx = Number(e.key) - 1;
        void cellClickRef.current(idx);
      } else if (e.key.toLowerCase() === 'h') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key.toLowerCase() === 't') {
        setEventLogOpen(false);
        setThemeDrawerOpen((prev) => !prev);
      } else if (e.key.toLowerCase() === 'm') {
        setMuted((prev) => {
          const next = !prev;
          soundEngine.setMuted(next);
          return next;
        });
      } else if (e.key.toLowerCase() === 'c') {
        setCameraPreset((prev) => {
          const nextIdx = (CAMERA_PRESETS.indexOf(prev) + 1) % CAMERA_PRESETS.length;
          const next = CAMERA_PRESETS[nextIdx];
          sceneRef.current?.setCameraPreset(next);
          return next;
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screenState, matchesModalOpen, themeDrawerOpen, eventLogOpen, handleStartAiFromTitle]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#11161d]">
      {/* Isolated WebGL Canvas Mount */}
      <div
        ref={canvasMountRef}
        className="fixed inset-0 z-0"
        aria-label="3D Tic-Tac-Toe Board Viewport"
      />

      {screenState === 'title' && (
        <TitleScreen
          user={user}
          authLoading={authLoading}
          authError={authError}
          pendingJoinCode={pendingJoinCode}
          busyAction={busyAction}
          themeDrawerOpen={themeDrawerOpen}
          onStartAi={() => void handleStartAiFromTitle()}
          onCreateMultiplayer={() => void handleCreateMultiplayer()}
          onJoinByCode={(code) => void handleJoinByCode(code)}
          onSignInGoogle={() => void handleSignInGoogle()}
          onSignOut={() => void handleSignOut()}
          onToggleThemeDrawer={() => setThemeDrawerOpen((p) => !p)}
        />
      )}

      {screenState !== 'title' && (
        <>
          <GameHud
            matchMode={matchMode}
            cloudMatch={cloudMatch}
            reconstructed={reconstructed}
            previewTurnIndex={previewTurnIndex}
            activeSnapshot={activeSnapshot}
            humanMark={humanMark}
            aiDifficulty={effectiveAiDifficulty}
            aiThinking={aiThinking}
            dockCollapsed={dockCollapsed}
            eventLogOpen={eventLogOpen}
            themeDrawerOpen={themeDrawerOpen}
            muted={muted}
            cameraPreset={cameraPreset}
            copiedField={copiedField}
            actionBusy={Boolean(busyAction)}
            actionError={actionError}
            isSignedIn={Boolean(user)}
            onCellClick={(idx) => void handleCellClick(idx)}
            onSelectPreviewTurn={(idx) => setPreviewTurnIndex(idx)}
            onRestoreToSeq={(seq) => void handleRestoreToSeq(seq)}
            onChangeAiDifficulty={(diff) => setAiDifficulty(diff)}
            onToggleDock={() => setDockCollapsed((p) => !p)}
            onToggleEventLog={() => {
              setThemeDrawerOpen(false);
              setEventLogOpen((p) => !p);
            }}
            onToggleThemeDrawer={() => {
              setEventLogOpen(false);
              setThemeDrawerOpen((p) => !p);
            }}
            onToggleMute={() => {
              setMuted((prev) => {
                const next = !prev;
                soundEngine.setMuted(next);
                return next;
              });
            }}
            onCycleCamera={() => {
              setCameraPreset((prev) => {
                const next =
                  CAMERA_PRESETS[(CAMERA_PRESETS.indexOf(prev) + 1) % CAMERA_PRESETS.length];
                sceneRef.current?.setCameraPreset(next);
                return next;
              });
            }}
            onOpenPause={() => setScreenState('paused')}
            onOpenMatches={() => setMatchesModalOpen(true)}
            onCopyShare={(kind) => void handleCopyShare(kind)}
            onResetMatch={() => void handleRestoreToSeq(0)}
          />

          <EventLogDrawer
            open={eventLogOpen}
            events={reconstructed.orderedEvents}
            activeHeadSeq={reconstructed.activeHeadSeq}
            canRollback={!busyAction && !aiThinking}
            onClose={() => setEventLogOpen(false)}
            onRestoreToSeq={(seq) => {
              setEventLogOpen(false);
              void handleRestoreToSeq(seq);
            }}
          />
        </>
      )}

      <ThemeDrawer
        open={themeDrawerOpen && (screenState === 'title' || screenState === 'playing')}
        boardTheme={boardTheme}
        surroundTheme={surroundTheme}
        onSelectBoardTheme={(id) => setBoardTheme(id)}
        onSelectSurroundTheme={(id) => setSurroundTheme(id)}
        onResetThemes={() => {
          setBoardTheme(DEFAULT_BOARD_THEME);
          setSurroundTheme(DEFAULT_SURROUND_THEME);
        }}
        onClose={() => setThemeDrawerOpen(false)}
      />

      <PauseModal
        open={screenState === 'paused'}
        onResume={() => setScreenState('playing')}
        onRestart={() => void handleRestoreToSeq(0)}
        onReturnTitle={() => {
          clearTimers();
          setEventLogOpen(false);
          setThemeDrawerOpen(false);
          setPreviewTurnIndex(null);
          setScreenState('title');
        }}
      />

      <GameOverModal
        open={screenState === 'gameover'}
        reconstructed={reconstructed}
        humanMark={humanMark}
        onPlayAgain={handlePlayAgain}
        onInspectTimeline={() => {
          setSuppressGameOverModal(true);
          setDockCollapsed(false);
          setScreenState('playing');
        }}
        onReturnTitle={() => {
          clearTimers();
          setEventLogOpen(false);
          setThemeDrawerOpen(false);
          setPreviewTurnIndex(null);
          setSuppressGameOverModal(false);
          setScreenState('title');
        }}
      />

      <MatchesModal
        open={matchesModalOpen}
        matches={userMatches}
        currentMatchId={activeCloudMatchId}
        aiDifficulty={aiDifficulty}
        busy={Boolean(busyAction)}
        onClose={() => setMatchesModalOpen(false)}
        onCreateCloudAi={(diff) => {
          setAiDifficulty(diff);
          setMatchesModalOpen(false);
          void handleStartAiFromTitle();
        }}
        onCreateMultiplayer={() => void handleCreateMultiplayer()}
        onJoinByCode={(code) => void handleJoinByCode(code)}
        onSelectMatch={(match) => {
          clearTimers();
          setMatchMode('cloud');
          setActiveCloudMatchId(match.id);
          setCloudMatch(match);
          setCloudEvents([]);
          setPreviewTurnIndex(null);
          setSuppressGameOverModal(false);
          setMatchesModalOpen(false);
          setScreenState('playing');
        }}
      />
    </main>
  );
}
