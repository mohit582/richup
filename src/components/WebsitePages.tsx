import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Coins,
  Compass,
  Disc3,
  Globe,
  Layers,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Shield,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BOARD_MAP_LIST, GROUP_COLORS, getBoardConfig } from '../game/board';
import type { BoardMapId, PublicRoomSummary } from '../game/types';
import { Dice3D } from './Dice3D';

export type AppRouteView = 'home' | 'rooms' | 'store' | 'room';

interface TopNavProps {
  currentView: AppRouteView;
  nickname: string;
  muted: boolean;
  onToggleMute: () => void;
  onNavigate: (view: 'home' | 'rooms' | 'store') => void;
}

export function WebsiteTopNav({
  currentView,
  nickname,
  muted,
  onToggleMute,
  onNavigate,
}: TopNavProps) {
  return (
    <header className="w-full border-b border-[#26203a] bg-[#13101d]/95 sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center select-none cursor-pointer"
          >
            <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              RICH
            </span>
            <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#8172f8]">
              UP.io
            </span>
          </button>

          <nav className="hidden sm:flex items-center gap-1" aria-label="Main navigation">
            {(
              [
                ['home', 'Home'],
                ['rooms', 'All rooms'],
                ['store', 'Board Maps'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => onNavigate(key)}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  currentView === key
                    ? 'bg-[#28213f] text-white'
                    : 'text-slate-300 hover:text-white hover:bg-[#201a33]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <div className="sm:hidden flex items-center gap-1">
            <button
              type="button"
              onClick={() => onNavigate('rooms')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                currentView === 'rooms' ? 'bg-[#28213f] text-white' : 'text-slate-300'
              }`}
            >
              Rooms
            </button>
            <button
              type="button"
              onClick={() => onNavigate('store')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                currentView === 'store' ? 'bg-[#28213f] text-white' : 'text-slate-300'
              }`}
            >
              Boards
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            className="p-2 rounded-lg bg-[#1e192d] border border-[#2c2542] text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {nickname && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1e192d] border border-[#2c2542] text-xs font-semibold text-slate-200">
              <span className="w-2.5 h-2.5 rounded-full bg-[#9CD326]" />
              <span className="max-w-[120px] truncate">{nickname}</span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export function HomePage({
  nickname,
  selectedBoard,
  isCreating,
  onNicknameChange,
  onSelectBoard,
  onQuickPlay,
  onCreatePrivate,
  onNavigate,
}: {
  nickname: string;
  selectedBoard: BoardMapId;
  isCreating: boolean;
  onNicknameChange: (name: string) => void;
  onSelectBoard: (boardMap: BoardMapId) => void;
  onQuickPlay: (boardMap?: BoardMapId) => void;
  onCreatePrivate: (boardMap?: BoardMapId) => void;
  onNavigate: (view: 'home' | 'rooms' | 'store') => void;
}) {
  const activeBoard = getBoardConfig(selectedBoard);

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col">
      {/* Main Hero */}
      <section className="flex-1 flex flex-col items-center justify-center px-4 py-12 sm:py-16">
        <div className="w-full max-w-xl flex flex-col items-center text-center gap-6">
          <div className="flex flex-col items-center gap-3">
            <Dice3D dice={[5, 6]} rolling={false} />
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-none">
              RICH<span className="text-[#8172f8]">UP.io</span>
            </h1>
            <p className="text-base sm:text-lg text-slate-300 font-medium">
              Rule the economy
            </p>
          </div>

          {/* Nickname + Play Card */}
          <div className="w-full max-w-md rounded-2xl bg-[#1b1629] border border-[#2d2544] p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.55)] space-y-4">
            <div className="space-y-1.5 text-left">
              <label htmlFor="home-nickname" className="sr-only">
                Your nickname
              </label>
              <input
                id="home-nickname"
                type="text"
                maxLength={20}
                value={nickname}
                onChange={(e) => onNicknameChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onQuickPlay(selectedBoard);
                }}
                placeholder="Your nickname..."
                className="w-full bg-[#13101d] border border-[#322a4b] rounded-xl px-4 py-3 text-sm font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:border-[#7b6cf6]"
              />
            </div>

            {/* 5-Board Quick Selector */}
            <div className="space-y-2 text-left">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-300">Board map</span>
                <button
                  type="button"
                  onClick={() => onNavigate('store')}
                  className="text-[#9d92ff] hover:text-white font-semibold cursor-pointer"
                >
                  Compare all 5 →
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {BOARD_MAP_LIST.map((board) => {
                  const active = board.id === selectedBoard;
                  return (
                    <button
                      key={board.id}
                      type="button"
                      onClick={() => onSelectBoard(board.id)}
                      className={`px-2.5 py-2 rounded-lg text-xs font-bold border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[#2b2349] border-[#7b6cf6] text-white'
                          : 'bg-[#141020] border-[#29223d] text-slate-300 hover:border-[#3e345c] hover:text-white'
                      }`}
                    >
                      <div className="truncate">{board.name}</div>
                      <div className="text-[10px] font-medium text-slate-400">
                        {board.tileCount} tiles
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-400">{activeBoard.mechanicSummary}</p>
            </div>

            <button
              type="button"
              disabled={isCreating}
              onClick={() => onQuickPlay(selectedBoard)}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-xl bg-[#7b6cf6] hover:bg-[#6a5be2] active:scale-[0.99] disabled:opacity-50 text-white font-extrabold text-base shadow-[0_10px_28px_rgba(123,108,246,0.45)] transition-all cursor-pointer"
            >
              <span>»</span>
              <span>{isCreating ? 'Creating room...' : 'Play'}</span>
            </button>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('rooms')}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#251f38] hover:bg-[#31294a] border border-[#342c4f] text-xs sm:text-sm font-bold text-slate-100 transition-colors cursor-pointer"
              >
                <Users className="w-4 h-4 text-[#9d92ff]" />
                <span>All rooms</span>
              </button>
              <button
                type="button"
                disabled={isCreating}
                onClick={() => onCreatePrivate(selectedBoard)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#251f38] hover:bg-[#31294a] border border-[#342c4f] text-xs sm:text-sm font-bold text-slate-100 transition-colors cursor-pointer"
              >
                <Lock className="w-4 h-4 text-amber-400" />
                <span>Create a private game</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* How to Play Section */}
      <section className="border-t border-[#231d36] bg-[#161224] py-14 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">How to play</h2>
            <p className="text-sm text-slate-400">
              Turn-based property trading across 5 distinct global boards — play solo against bots or live with friends.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: <Globe className="w-5 h-5 text-[#8172f8]" />,
                title: '1. Choose a board',
                text: 'Pick Classic, Mr. Worldwide, World Wonders, Death Valley, or Lucky Wheel.',
              },
              {
                icon: <Coins className="w-5 h-5 text-emerald-400" />,
                title: '2. Acquire & build',
                text: 'Buy properties and landmarks, complete sets, and construct houses & hotels.',
              },
              {
                icon: <Disc3 className="w-5 h-5 text-amber-400" />,
                title: '3. Trade & auction',
                text: 'Negotiate multi-property trades, outbid rivals in auctions, or spin Lucky Wheels.',
              },
              {
                icon: <Users className="w-5 h-5 text-sky-400" />,
                title: '4. Multiplayer rooms',
                text: 'Copy your room link to invite friends into real-time WebSocket lobbies.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl bg-[#1e192d] border border-[#2c2542] p-5 space-y-2"
              >
                <div className="w-9 h-9 rounded-lg bg-[#28213f] flex items-center justify-center">
                  {item.icon}
                </div>
                <h3 className="text-sm font-bold text-white">{item.title}</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-[#231d36] py-6 px-4 text-center text-xs text-slate-500">
        Richup.io Multiplayer Economy Game · 5 Real-Time Boards
      </footer>
    </div>
  );
}

export function RoomsPage({
  nickname,
  isCreating,
  onJoinRoomCode,
  onCreateRoom,
}: {
  nickname: string;
  isCreating: boolean;
  onJoinRoomCode: (roomCode: string) => void;
  onCreateRoom: (boardMap: BoardMapId, privateRoom: boolean, maxPlayers: number) => void;
}) {
  const [rooms, setRooms] = useState<PublicRoomSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [newBoard, setNewBoard] = useState<BoardMapId>('Classic');
  const [newMaxPlayers, setNewMaxPlayers] = useState(4);

  const fetchRooms = async () => {
    try {
      const res = await fetch('/api/rooms');
      if (res.ok) {
        const data = (await res.json()) as { rooms: PublicRoomSummary[] };
        setRooms(data.rooms ?? []);
      }
    } catch {
      // ignore transient poll failure
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
    const id = window.setInterval(fetchRooms, 3500);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">All rooms</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Join an open multiplayer lobby or create a new room for {nickname || 'yourself'} and friends.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value)}
            placeholder="Room code..."
            aria-label="Join by room code"
            className="w-32 bg-[#1b1629] border border-[#2f2747] rounded-xl px-3 py-2 text-xs font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:border-[#7b6cf6]"
          />
          <button
            type="button"
            disabled={!joinCodeInput.trim()}
            onClick={() => onJoinRoomCode(joinCodeInput.trim())}
            className="px-3.5 py-2 rounded-xl bg-[#2a233d] hover:bg-[#382f52] disabled:opacity-40 text-xs font-bold text-white transition-colors cursor-pointer"
          >
            Join
          </button>
          <button
            type="button"
            onClick={fetchRooms}
            aria-label="Refresh rooms"
            className="p-2 rounded-xl bg-[#1e192d] border border-[#2c2542] text-slate-300 hover:text-white cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Create Public Room Bar */}
      <div className="rounded-2xl bg-[#1e192d] border border-[#2c2542] p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="create-room-board" className="block text-[11px] font-semibold text-slate-400 mb-1">
              Board map
            </label>
            <select
              id="create-room-board"
              value={newBoard}
              onChange={(e) => setNewBoard(e.target.value as BoardMapId)}
              className="bg-[#141020] border border-[#2d2644] rounded-lg px-3 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-[#7b6cf6]"
            >
              {BOARD_MAP_LIST.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.tileCount} tiles)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="create-room-max" className="block text-[11px] font-semibold text-slate-400 mb-1">
              Max players
            </label>
            <select
              id="create-room-max"
              value={newMaxPlayers}
              onChange={(e) => setNewMaxPlayers(Number(e.target.value))}
              className="bg-[#141020] border border-[#2d2644] rounded-lg px-3 py-1.5 text-xs font-bold text-white focus:outline-none focus:border-[#7b6cf6]"
            >
              {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n} value={n}>
                  {n} players
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          disabled={isCreating}
          onClick={() => onCreateRoom(newBoard, false, newMaxPlayers)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#7b6cf6] hover:bg-[#6a5be2] disabled:opacity-50 text-white text-xs sm:text-sm font-bold shadow cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create public game</span>
        </button>
      </div>

      {/* Live Server Rooms Grid */}
      {loading ? (
        <div className="rounded-2xl bg-[#1b1629] border border-[#2c2542] p-10 text-center text-sm text-slate-400">
          Loading active rooms...
        </div>
      ) : rooms.length === 0 ? (
        <div className="rounded-2xl bg-[#1b1629] border border-[#2c2542] p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-300">
            No public rooms open right now.
          </p>
          <p className="text-xs text-slate-400">
            Create a public room above and share the link or wait for other players to join!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {rooms.map((room) => {
            const b = getBoardConfig(room.boardMap);
            return (
              <div
                key={room.roomCode}
                className="rounded-xl bg-[#1e192d] border border-[#2c2542] p-4 flex items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-white truncate">
                      {room.hostName}&apos;s Room
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#28213f] text-[10px] font-bold text-[#a99eff]">
                      #{room.roomCode}
                    </span>
                  </div>
                  <div className="text-xs text-slate-300 flex flex-wrap items-center gap-2">
                    <span className="font-semibold" style={{ color: b.themeAccent }}>
                      {b.name}
                    </span>
                    <span>·</span>
                    <span>
                      {room.humanCount} online / {room.maxPlayers} seats
                    </span>
                    <span>·</span>
                    <span className="capitalize">{room.status}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onJoinRoomCode(room.roomCode)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7b6cf6] hover:bg-[#6a5be2] text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  <span>{room.status === 'lobby' ? 'Join' : 'Spectate'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function StorePage({
  isCreating,
  onPlayBoard,
}: {
  isCreating: boolean;
  onPlayBoard: (boardMap: BoardMapId) => void;
}) {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Board Maps</h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Every Richup.io board brings its own grid size, economy scale, and gameplay twist.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {BOARD_MAP_LIST.map((board) => {
          const propGroups = Array.from(
            new Set(
              board.tiles
                .filter((t) => t.type === 'property' && (t.colorHex || t.group))
                .map((t) => t.colorHex ?? (t.group ? GROUP_COLORS[t.group] : '#7b6cf6')),
            ),
          );

          return (
            <div
              key={board.id}
              className="rounded-2xl bg-[#1e192d] border border-[#2c2542] p-5 flex flex-col justify-between gap-4 hover:border-[#413663] transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-extrabold text-white">{board.name}</h2>
                      {board.singleTileSet && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                          1-Tile Sets
                        </span>
                      )}
                      {board.id === 'LuckyWheel' && (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                          Spin Wheel
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-slate-400">{board.subtitle}</p>
                  </div>
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${board.themeAccent}22`, color: board.themeAccent }}
                  >
                    {board.id === 'LuckyWheel' ? (
                      <Disc3 className="w-5 h-5" />
                    ) : board.id === 'WorldWonders' ? (
                      <Shield className="w-5 h-5" />
                    ) : board.id === 'DeathValley' ? (
                      <Compass className="w-5 h-5" />
                    ) : board.id === 'MrWorldwide' ? (
                      <Globe className="w-5 h-5" />
                    ) : (
                      <Layers className="w-5 h-5" />
                    )}
                  </div>
                </div>

                {/* Color Set Swatch Strip */}
                <div className="flex items-center gap-1.5">
                  {propGroups.map((hex, i) => (
                    <span
                      key={`${board.id}_c_${i}`}
                      className="h-2 flex-1 rounded-full"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{board.description}</p>

                <div className="rounded-xl bg-[#151122] border border-[#29223e] p-3 grid grid-cols-3 gap-2 text-center">
                  <div>
                    <div className="text-[10px] text-slate-400">Start cash</div>
                    <div className="text-xs font-bold text-white tabular-nums">
                      ${board.defaultStartingCash.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">START pass</div>
                    <div className="text-xs font-bold text-emerald-400 tabular-nums">
                      +${board.startSalary}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Prison bail</div>
                    <div className="text-xs font-bold text-amber-300 tabular-nums">
                      ${board.prisonBail}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={isCreating}
                onClick={() => onPlayBoard(board.id)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#7b6cf6] hover:bg-[#6a5be2] disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play {board.name}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
