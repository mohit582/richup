import { useCallback, useEffect, useRef, useState } from 'react';
import { LeftSidebar } from './components/LeftSidebar';
import {
  AppearanceModal,
  AuctionModal,
  BankruptConfirmModal,
  CreateTradeModal,
  GameOverModal,
  HelpModal,
  InspectTradeModal,
  LuckyWheelModal,
  PropertyDeedModal,
  RoomSettingsModal,
} from './components/Modals';
import { MonopolyBoard } from './components/MonopolyBoard';
import { RightSidebar } from './components/RightSidebar';
import {
  HomePage,
  RoomsPage,
  StorePage,
  WebsiteTopNav,
  type AppRouteView,
} from './components/WebsitePages';
import { getCurrentPlayer, getPlayerById } from './game/engine';
import type { BoardMapId, GameRules, GameState, MoveSegment } from './game/types';
import { soundFX } from './utils/sound';

function getOrCreateSessionToken(): string {
  if (typeof window === 'undefined') return 'ssr_token';
  let tok = window.sessionStorage.getItem('richup_session_token');
  if (!tok) {
    tok =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `sess_${Math.random().toString(36).slice(2)}_${Date.now()}`;
    window.sessionStorage.setItem('richup_session_token', tok);
  }
  return tok;
}

function getInitialNickname(): string {
  if (typeof window === 'undefined') return '';
  return window.sessionStorage.getItem('richup_nickname') ?? '';
}

function parseRouteFromLocation(): {
  view: AppRouteView;
  roomCode: string | null;
} {
  if (typeof window === 'undefined') return { view: 'home', roomCode: null };
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);

  const queryRoom = params.get('room');
  if (queryRoom) {
    return { view: 'room', roomCode: queryRoom.toLowerCase() };
  }

  const roomMatch = pathname.match(/^\/room\/([a-zA-Z0-9_-]+)/);
  if (roomMatch) {
    return { view: 'room', roomCode: roomMatch[1].toLowerCase() };
  }

  if (pathname === '/rooms') return { view: 'rooms', roomCode: null };
  if (pathname === '/store') return { view: 'store', roomCode: null };
  return { view: 'home', roomCode: null };
}

function buildPositionMap(players: GameState['players']): Record<string, number> {
  const map: Record<string, number> = {};
  for (const p of players) {
    map[p.id] = p.position;
  }
  return map;
}

export default function App() {
  const initialRoute = parseRouteFromLocation();
  const [routeView, setRouteView] = useState<AppRouteView>(initialRoute.view);
  const [roomCode, setRoomCode] = useState<string | null>(initialRoute.roomCode);

  const [sessionToken] = useState<string>(() => getOrCreateSessionToken());
  const [nickname, setNickname] = useState<string>(() => getInitialNickname());
  const [selectedBoard, setSelectedBoard] = useState<BoardMapId>('Classic');
  const [isCreatingRoom, setIsCreatingRoom] = useState(false);

  const [state, setState] = useState<GameState | null>(null);
  const [humanPlayerId, setHumanPlayerId] = useState<string>('');
  const [wsConnected, setWsConnected] = useState(false);

  const [isRolling, setIsRolling] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [movingPlayerId, setMovingPlayerId] = useState<string | null>(null);
  const [moveStepTick, setMoveStepTick] = useState(0);
  const [visualPositions, setVisualPositions] = useState<Record<string, number>>({});
  const [cashDeltas, setCashDeltas] = useState<Record<string, number>>({});

  const [muted, setMuted] = useState(false);
  const [selectedTileId, setSelectedTileId] = useState<number | null>(null);
  const [inspectedTileId, setInspectedTileId] = useState<number | null>(null);
  const [showCreateTrade, setShowCreateTrade] = useState(false);
  const [inspectedTradeId, setInspectedTradeId] = useState<string | null>(null);
  const [showAppearance, setShowAppearance] = useState(false);
  const [showRoomSettings, setShowRoomSettings] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showBankruptConfirm, setShowBankruptConfirm] = useState(false);
  const [showAuctionModal, setShowAuctionModal] = useState(false);
  const [showWheelModal, setShowWheelModal] = useState(false);
  const [kickedNotice, setKickedNotice] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const timersRef = useRef<number[]>([]);
  const prevCashRef = useRef<Record<string, number>>({});
  const prevTurnPhaseRef = useRef<string | null>(null);
  const animationTokenRef = useRef(0);
  const isRollingRef = useRef(false);
  const isAnimatingRef = useRef(false);
  const latestServerStateRef = useRef<GameState | null>(null);
  const lastVersionRef = useRef(0);

  const updateNickname = (val: string) => {
    setNickname(val);
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem('richup_nickname', val);
    }
  };

  const navigate = useCallback(
    (nextView: AppRouteView, nextRoomCode: string | null = null) => {
      let url = '/';
      if (nextView === 'rooms') url = '/rooms';
      else if (nextView === 'store') url = '/store';
      else if (nextView === 'room' && nextRoomCode) url = `/room/${nextRoomCode}`;

      if (typeof window !== 'undefined' && window.location.pathname !== url) {
        window.history.pushState({}, '', url);
      }
      setRouteView(nextView);
      setRoomCode(nextRoomCode);
    },
    [],
  );

  useEffect(() => {
    const onPopState = () => {
      const parsed = parseRouteFromLocation();
      setRouteView(parsed.view);
      setRoomCode(parsed.roomCode);
      if (parsed.view !== 'room') {
        setState(null);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const clearScheduledTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const sendAction = useCallback(
    (action: string, payload: Record<string, unknown> = {}) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      ws.send(JSON.stringify({ type: 'game:action', action, payload }));
    },
    [],
  );

  const playMoveSegments = useCallback(
    (segments: MoveSegment[], onFinished: () => void) => {
      if (segments.length === 0) {
        onFinished();
        return;
      }

      const token = ++animationTokenRef.current;
      isAnimatingRef.current = true;
      setIsAnimating(true);

      let elapsed = 0;
      for (let sIdx = 0; sIdx < segments.length; sIdx++) {
        const seg = segments[sIdx];
        if (sIdx > 0) {
          elapsed += seg.kind === 'card' ? 320 : 240;
        }
        const stepMs =
          seg.kind === 'prison' ? 240 : seg.path.length > 10 ? 68 : 145;

        for (let i = 0; i < seg.path.length; i++) {
          const tileId = seg.path[i];
          const atTime = elapsed;
          scheduleTimer(() => {
            if (animationTokenRef.current !== token) return;
            setMovingPlayerId(seg.playerId);
            setMoveStepTick((t) => t + 1);
            setVisualPositions((prev) => ({
              ...prev,
              [seg.playerId]: tileId,
            }));
            if (seg.kind === 'prison') soundFX.playPrison();
            else soundFX.playStep();
          }, atTime);
          elapsed += stepMs;
        }
      }

      scheduleTimer(() => {
        if (animationTokenRef.current !== token) return;
        isAnimatingRef.current = false;
        setMovingPlayerId(null);
        setIsAnimating(false);
        onFinished();
      }, elapsed + 80);
    },
    [scheduleTimer],
  );

  // Manage Real-Time WebSocket Room Connection
  useEffect(() => {
    if (routeView !== 'room' || !roomCode) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setWsConnected(false);
      return;
    }

    let disposed = false;
    let reconnectTimer: number | null = null;
    lastVersionRef.current = 0;

    const connect = () => {
      if (disposed) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.addEventListener('open', () => {
        if (disposed) return;
        setWsConnected(true);
        ws.send(
          JSON.stringify({
            type: 'room:join',
            roomCode,
            sessionToken,
            playerName: nickname.trim(),
          }),
        );
      });

      ws.addEventListener('message', (ev) => {
        if (disposed) return;
        try {
          const msg = JSON.parse(ev.data as string) as {
            type?: string;
            message?: string;
            state?: GameState;
            playerId?: string;
            version?: number;
            event?: { kind: string; actorId?: string };
          };
          if (msg.type === 'room:kicked') {
            disposed = true;
            if (reconnectTimer) window.clearTimeout(reconnectTimer);
            clearScheduledTimers();
            setWsConnected(false);
            setState(null);
            setKickedNotice(
              msg.message || 'You were removed from the room by the host.',
            );
            ws.close();
            navigate('home');
            return;
          }
          if (msg.type === 'room:state' && msg.state) {
            const incoming = msg.state;
            const myId = msg.playerId ?? '';
            setHumanPlayerId(myId);
            latestServerStateRef.current = incoming;
            const ver = msg.version ?? 0;

            const isNewRoll =
              msg.event?.kind === 'game:roll' &&
              ver > lastVersionRef.current &&
              incoming.status === 'playing';
            lastVersionRef.current = ver;

            if (isNewRoll) {
              isRollingRef.current = true;
              setIsRolling(true);
              soundFX.playDiceRoll();

              scheduleTimer(() => {
                if (disposed) return;
                isRollingRef.current = false;
                setIsRolling(false);
                // Show settled dice immediately while holding cash/logs/outcome until token lands
                setState((prev) => (prev ? { ...prev, dice: incoming.dice } : incoming));

                playMoveSegments(incoming.lastMoveSegments, () => {
                  if (disposed) return;
                  const latest = latestServerStateRef.current ?? incoming;
                  setState(latest);
                  const cur = getCurrentPlayer(latest);
                  if (cur?.inPrison) soundFX.playPrison();
                  else if (latest.turnPhase === 'debt_resolution') soundFX.playPay();
                });
              }, 680);
            } else if (!isRollingRef.current && !isAnimatingRef.current) {
              if (msg.event?.kind === 'game:buy') soundFX.playBuy();
              else if (msg.event?.kind === 'game:acceptTrade') soundFX.playTrade();
              else if (msg.event?.kind === 'game:start') soundFX.playCash();
              setState(incoming);
            }
          }
        } catch {
          // ignore malformed frames
        }
      });

      ws.addEventListener('close', () => {
        if (disposed) return;
        setWsConnected(false);
        reconnectTimer = window.setTimeout(connect, 1400);
      });
    };

    connect();

    return () => {
      disposed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      clearScheduledTimers();
      animationTokenRef.current += 1;
      isRollingRef.current = false;
      isAnimatingRef.current = false;
      setIsRolling(false);
      setIsAnimating(false);
      setMovingPlayerId(null);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [routeView, roomCode, sessionToken, scheduleTimer, playMoveSegments, clearScheduledTimers]);

  // Sync body dataset state
  useEffect(() => {
    if (routeView !== 'room' || !state) {
      document.body.dataset.state = 'title';
      return;
    }
    document.body.dataset.state =
      state.status === 'lobby'
        ? 'title'
        : state.status === 'gameover'
          ? 'gameover'
          : 'playing';
  }, [routeView, state?.status]);

  // Auto-open Auction or Lucky Wheel modal ONLY when transitioning into that phase for the active player
  useEffect(() => {
    if (!state) return;
    if (state.turnPhase === 'auction' && prevTurnPhaseRef.current !== 'auction') {
      setShowAuctionModal(true);
    } else if (state.turnPhase !== 'auction') {
      setShowAuctionModal(false);
    }

    if (
      state.turnPhase === 'awaiting_wheel_spin' &&
      prevTurnPhaseRef.current !== 'awaiting_wheel_spin' &&
      getCurrentPlayer(state).id === humanPlayerId
    ) {
      setShowWheelModal(true);
    }

    prevTurnPhaseRef.current = state.turnPhase;
  }, [state, humanPlayerId]);

  // Keep visualPositions synced when not actively stepping
  useEffect(() => {
    if (state && !isAnimating) {
      setVisualPositions(buildPositionMap(state.players));
    }
  }, [state, isAnimating]);

  // Cash change delta badges
  useEffect(() => {
    if (!state || state.status !== 'playing') {
      const resetMap: Record<string, number> = {};
      if (state) {
        for (const p of state.players) resetMap[p.id] = p.cash;
      }
      prevCashRef.current = resetMap;
      setCashDeltas({});
      return;
    }

    const changed: Record<string, number> = {};
    for (const p of state.players) {
      const prev = prevCashRef.current[p.id];
      if (prev !== undefined && prev !== p.cash) {
        changed[p.id] = p.cash - prev;
      }
      prevCashRef.current[p.id] = p.cash;
    }

    if (Object.keys(changed).length > 0) {
      setCashDeltas((old) => ({ ...old, ...changed }));
      const clearId = window.setTimeout(() => {
        setCashDeltas((old) => {
          const copy = { ...old };
          for (const k of Object.keys(changed)) {
            delete copy[k];
          }
          return copy;
        });
      }, 1700);
      return () => window.clearTimeout(clearId);
    }
  }, [state]);

  // Create room helper (via real REST endpoint) & navigate to room
  const createAndEnterRoom = useCallback(
    async (
      boardMap: BoardMapId = selectedBoard,
      privateRoom = false,
      maxPlayers = 4,
    ) => {
      setIsCreatingRoom(true);
      setKickedNotice(null);
      try {
        const res = await fetch('/api/rooms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            boardMap,
            privateRoom,
            maxPlayers,
            hostName: nickname.trim(),
            sessionToken,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { roomCode: string };
          navigate('room', data.roomCode);
        }
      } finally {
        setIsCreatingRoom(false);
      }
    },
    [selectedBoard, nickname, sessionToken, navigate],
  );

  // Handle ?autostart=1 quick play
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && routeView === 'home' && !isCreatingRoom) {
      createAndEnterRoom(selectedBoard, false, 4);
    }
  }, [routeView, isCreatingRoom, createAndEnterRoom, selectedBoard]);

  const handleLeaveRoom = useCallback(() => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'room:leave' }));
    }
    setState(null);
    setSelectedTileId(null);
    setInspectedTileId(null);
    setShowWheelModal(false);
    setShowAuctionModal(false);
    navigate('home');
  }, [navigate]);

  // Keyboard shortcuts inside room
  useEffect(() => {
    if (routeView !== 'room' || !state) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (
        showCreateTrade ||
        showAppearance ||
        showRoomSettings ||
        showHelp ||
        showBankruptConfirm ||
        showWheelModal ||
        inspectedTileId !== null ||
        inspectedTradeId !== null
      ) {
        return;
      }
      if (e.code === 'Space') {
        const me = getPlayerById(state, humanPlayerId);
        if (state.status === 'lobby' && me?.isHost && state.players.length >= 2) {
          e.preventDefault();
          sendAction('game:start');
          return;
        }
        if (state.status === 'playing' && !isRolling && !isAnimating) {
          const current = getCurrentPlayer(state);
          if (current.id === humanPlayerId) {
            if (state.turnPhase === 'waiting_for_roll') {
              e.preventDefault();
              sendAction('game:roll');
            } else if (state.turnPhase === 'turn_end_ready') {
              e.preventDefault();
              sendAction('game:endTurn');
            }
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    routeView,
    state,
    humanPlayerId,
    isRolling,
    isAnimating,
    showCreateTrade,
    showAppearance,
    showRoomSettings,
    showHelp,
    showBankruptConfirm,
    showWheelModal,
    inspectedTileId,
    inspectedTradeId,
    sendAction,
  ]);

  // Render Website Pages when not inside a game room
  if (routeView !== 'room') {
    return (
      <div className="min-h-screen w-full bg-[#13101d] text-[#f4f2fa] flex flex-col">
        <WebsiteTopNav
          currentView={routeView}
          nickname={nickname}
          muted={muted}
          onToggleMute={() => {
            const next = !muted;
            soundFX.muted = next;
            setMuted(next);
          }}
          onNavigate={(v) => navigate(v)}
        />

        {kickedNotice && (
          <div role="alert" className="max-w-xl mx-auto mt-4 px-4 w-full">
            <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-4 py-3 flex items-center justify-between gap-3 text-sm text-rose-200">
              <span>{kickedNotice}</span>
              <button
                type="button"
                onClick={() => setKickedNotice(null)}
                className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-xs font-bold text-white cursor-pointer shrink-0"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {routeView === 'home' && (
          <HomePage
            nickname={nickname}
            selectedBoard={selectedBoard}
            isCreating={isCreatingRoom}
            onNicknameChange={updateNickname}
            onSelectBoard={setSelectedBoard}
            onQuickPlay={(b) => createAndEnterRoom(b ?? selectedBoard, false, 4)}
            onCreatePrivate={(b) => createAndEnterRoom(b ?? selectedBoard, true, 4)}
            onNavigate={(v) => navigate(v)}
          />
        )}

        {routeView === 'rooms' && (
          <RoomsPage
            nickname={nickname}
            isCreating={isCreatingRoom}
            onJoinRoomCode={(code) => navigate('room', code.toLowerCase())}
            onCreateRoom={(b, priv, maxP) => createAndEnterRoom(b, priv, maxP)}
          />
        )}

        {routeView === 'store' && (
          <StorePage
            isCreating={isCreatingRoom}
            onPlayBoard={(b) => {
              setSelectedBoard(b);
              createAndEnterRoom(b, false, 4);
            }}
          />
        )}
      </div>
    );
  }

  // Loading state while WebSocket connects & receives room:state
  if (!state) {
    return (
      <div className="min-h-screen w-full bg-[#13101d] text-white flex flex-col items-center justify-center gap-3 p-4">
        <div className="text-2xl font-extrabold tracking-tight">
          RICH<span className="text-[#8172f8]">UP.io</span>
        </div>
        <p className="text-sm text-slate-300">
          {wsConnected ? `Loading room #${roomCode}...` : `Connecting to room #${roomCode}...`}
        </p>
        <button
          type="button"
          onClick={handleLeaveRoom}
          className="px-4 py-2 rounded-lg bg-[#251f38] hover:bg-[#32294a] text-xs font-semibold text-slate-200 cursor-pointer"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const humanPlayer = getPlayerById(state, humanPlayerId);
  const inspectedTrade = inspectedTradeId
    ? state.trades.find((t) => t.id === inspectedTradeId)
    : undefined;

  return (
    <div className="pt-app">
      <LeftSidebar
        state={state}
        muted={muted}
        onToggleMute={() => {
          const next = !muted;
          soundFX.muted = next;
          setMuted(next);
        }}
        onOpenHelp={() => setShowHelp(true)}
        onLeaveRoom={handleLeaveRoom}
        onOpenRoomSettings={() => setShowRoomSettings(true)}
        onSendChat={(text) => sendAction('game:chat', { text })}
      />

      <main className="pt-main">
        <MonopolyBoard
          state={state}
          humanPlayerId={humanPlayerId}
          isRolling={isRolling}
          isAnimating={isAnimating}
          visualPositions={visualPositions}
          movingPlayerId={movingPlayerId}
          moveStepTick={moveStepTick}
          selectedTileId={selectedTileId}
          onSelectTile={(tileId) => setSelectedTileId(tileId)}
          onInspectDeedModal={(tileId) => setInspectedTileId(tileId)}
          onBuildHouse={(tileId) => {
            soundFX.playBuy();
            sendAction('game:buildHouse', { tileId });
          }}
          onSellHouse={(tileId) => {
            soundFX.playCash();
            sendAction('game:sellHouse', { tileId });
          }}
          onMortgage={(tileId) => {
            soundFX.playCash();
            sendAction('game:mortgage', { tileId });
          }}
          onUnmortgage={(tileId) => {
            soundFX.playPay();
            sendAction('game:unmortgage', { tileId });
          }}
          onStartGame={() => sendAction('game:start')}
          onRollDice={() => {
            if (!isRolling && !isAnimating) sendAction('game:roll');
          }}
          onBuyProperty={() => {
            soundFX.playBuy();
            sendAction('game:buy');
          }}
          onAuctionProperty={() => sendAction('game:auctionOrSkip')}
          onOpenWheelModal={() => setShowWheelModal(true)}
          onEndTurn={() => {
            if (!isRolling && !isAnimating) sendAction('game:endTurn');
          }}
          onPayPrisonFine={() => {
            soundFX.playPay();
            sendAction('game:payPrison');
          }}
          onUsePrisonCard={() => {
            soundFX.playCash();
            sendAction('game:usePrisonCard');
          }}
          onPayDebt={() => {
            soundFX.playPay();
            sendAction('game:payDebt');
          }}
          onDeclareBankruptcy={() => setShowBankruptConfirm(true)}
          onOpenAuctionModal={() => setShowAuctionModal(true)}
        />
      </main>

      <RightSidebar
        state={state}
        humanPlayerId={humanPlayerId}
        cashDeltas={cashDeltas}
        onUpdateRules={(patch: Partial<GameRules>) =>
          sendAction('game:updateRules', { patch })
        }
        onAddBot={() => sendAction('game:addBot')}
        onRemoveBot={(botId) => sendAction('game:removeBot', { botId })}
        onKickPlayer={(targetPlayerId) =>
          sendAction('game:kickPlayer', { targetPlayerId })
        }
        onOpenAppearance={() => setShowAppearance(true)}
        onBankruptClick={() => setShowBankruptConfirm(true)}
        onCreateTradeClick={() => setShowCreateTrade(true)}
        onInspectTrade={(tradeId) => setInspectedTradeId(tradeId)}
        onInspectProperty={(tileId) => setInspectedTileId(tileId)}
      />

      {inspectedTileId !== null && (
        <PropertyDeedModal
          state={state}
          tileId={inspectedTileId}
          humanPlayerId={humanPlayerId}
          onClose={() => setInspectedTileId(null)}
          onBuildHouse={(tid) => {
            soundFX.playBuy();
            sendAction('game:buildHouse', { tileId: tid });
          }}
          onSellHouse={(tid) => {
            soundFX.playCash();
            sendAction('game:sellHouse', { tileId: tid });
          }}
          onMortgage={(tid) => {
            soundFX.playCash();
            sendAction('game:mortgage', { tileId: tid });
          }}
          onUnmortgage={(tid) => {
            soundFX.playPay();
            sendAction('game:unmortgage', { tileId: tid });
          }}
        />
      )}

      {showWheelModal && (
        <LuckyWheelModal
          state={state}
          isHumanTurn={getCurrentPlayer(state).id === humanPlayerId}
          onSpin={() => {
            soundFX.playDiceRoll();
            sendAction('game:spinWheel');
          }}
          onClose={() => setShowWheelModal(false)}
        />
      )}

      {showCreateTrade && (
        <CreateTradeModal
          state={state}
          humanPlayerId={humanPlayerId}
          onClose={() => setShowCreateTrade(false)}
          onSubmitTrade={(offer) => {
            sendAction('game:createTrade', offer);
            setShowCreateTrade(false);
          }}
        />
      )}

      {inspectedTrade && (
        <InspectTradeModal
          state={state}
          trade={inspectedTrade}
          humanPlayerId={humanPlayerId}
          onClose={() => setInspectedTradeId(null)}
          onAccept={(tradeId) => {
            soundFX.playTrade();
            sendAction('game:acceptTrade', { tradeId });
            setInspectedTradeId(null);
          }}
          onDecline={(tradeId) => {
            sendAction('game:declineTrade', { tradeId });
            setInspectedTradeId(null);
          }}
        />
      )}

      {showAuctionModal && state.auction && (
        <AuctionModal
          state={state}
          humanPlayerId={humanPlayerId}
          onClose={() => setShowAuctionModal(false)}
          onBid={(amount) => {
            soundFX.playCash();
            sendAction('game:auctionBid', { amount });
          }}
          onPass={() => sendAction('game:auctionPass')}
        />
      )}

      {showAppearance && humanPlayer && (
        <AppearanceModal
          currentName={humanPlayer.name}
          currentColor={humanPlayer.color}
          onClose={() => setShowAppearance(false)}
          onSave={(name, color) => {
            updateNickname(name);
            sendAction('game:updateAppearance', { name, color });
          }}
        />
      )}

      {showRoomSettings && (
        <RoomSettingsModal state={state} onClose={() => setShowRoomSettings(false)} />
      )}

      {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}

      {showBankruptConfirm && (
        <BankruptConfirmModal
          onClose={() => setShowBankruptConfirm(false)}
          onConfirm={() => {
            setShowBankruptConfirm(false);
            sendAction('game:bankrupt');
          }}
        />
      )}

      {state.status === 'gameover' && (
        <GameOverModal
          state={state}
          humanPlayerId={humanPlayerId}
          isHost={Boolean(humanPlayer?.isHost)}
          onPlayAgain={() => sendAction('game:playAgain')}
        />
      )}
    </div>
  );
}
