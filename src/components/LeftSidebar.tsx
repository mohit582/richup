import { useState } from 'react';
import {
  Check,
  Copy,
  HelpCircle,
  Lightbulb,
  LogOut,
  Send,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GROUP_COLORS, getBoardTile } from '../game/board';
import { getPlayerById } from '../game/engine';
import type { GameState } from '../game/types';

interface LeftSidebarProps {
  state: GameState;
  muted: boolean;
  selectedTileId: number | null;
  onToggleMute: () => void;
  onOpenHelp: () => void;
  onLeaveRoom: () => void;
  onOpenRoomSettings: () => void;
  onSendChat: (text: string) => void;
  onInspectTile: (tileId: number) => void;
}

const TIPS = [
  'Own all properties in a color group (or 1 Wonder on World Wonders!) to build houses and hotels.',
  'When Auction is enabled, passing on a property lets all players bid — sometimes below retail price!',
  'Even build requires building and selling houses evenly across every city in a color set.',
  'Share your room URL from "Copy" so friends can join your exact lobby in real time.',
];

export function LeftSidebar({
  state,
  muted,
  selectedTileId,
  onToggleMute,
  onOpenHelp,
  onLeaveRoom,
  onOpenRoomSettings,
  onSendChat,
  onInspectTile,
}: LeftSidebarProps) {
  const [copied, setCopied] = useState(false);
  const [chatInput, setChatInput] = useState('');

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/room/${state.roomCode}`
      : `https://richup.io/room/${state.roomCode}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendChat(chatInput);
    setChatInput('');
  };

  const selectedTile =
    selectedTileId !== null
      ? getBoardTile(state.rules.boardMap, selectedTileId)
      : undefined;
  const selectedProp =
    selectedTile && state.properties[selectedTile.id]
      ? state.properties[selectedTile.id]
      : undefined;
  const selectedOwner = selectedProp?.ownerId
    ? getPlayerById(state, selectedProp.ownerId)
    : undefined;

  const tipIndex = state.turnNumber % TIPS.length;

  return (
    <aside className="flex flex-col gap-3 w-full lg:w-[270px] xl:w-[285px] shrink-0 h-full min-h-0">
      {/* Top Brand Header */}
      <div className="flex items-center justify-between px-1 pt-0.5">
        <button
          type="button"
          onClick={onLeaveRoom}
          className="flex items-center select-none cursor-pointer hover:opacity-90 transition-opacity"
          title="Return to Richup.io Home"
        >
          <span className="text-xl font-extrabold tracking-tight text-white">RICH</span>
          <span className="text-xl font-extrabold tracking-tight text-[#8172f8]">UP.io</span>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            title={muted ? 'Unmute sound' : 'Mute sound'}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#241e38] transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenHelp}
            aria-label="How to play"
            title="How to play"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#241e38] transition-colors cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onLeaveRoom}
            aria-label="Leave room"
            title="Leave room"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#241e38] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Share This Game Card */}
      <div className="rounded-xl bg-[#1e192d] border border-[#2c2542] p-3 space-y-2.5">
        <div className="text-xs font-semibold text-slate-300 text-center">
          Share this game
        </div>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            readOnly
            value={shareUrl}
            aria-label="Game share link"
            className="flex-1 min-w-0 bg-[#141020] border border-[#2d2644] rounded-lg px-2 py-1.5 text-[11px] text-slate-300 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#7b6cf6] hover:bg-[#6a5be2] text-white text-xs font-bold shrink-0 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        {state.status !== 'lobby' && (
          <button
            type="button"
            onClick={onOpenRoomSettings}
            className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#2a233d] hover:bg-[#352c4d] text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5 text-slate-300" />
            <span>View room settings</span>
          </button>
        )}
      </div>

      {/* Selected Space Quick Card / Board Tip */}
      <div className="rounded-xl bg-[#1e192d] border border-[#2c2542] p-3">
        {selectedTile && selectedTile.price !== undefined ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {(selectedTile.colorHex || selectedTile.group) && (
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{
                      backgroundColor:
                        selectedTile.colorHex ??
                        (selectedTile.group ? GROUP_COLORS[selectedTile.group] : '#7b6cf6'),
                    }}
                  />
                )}
                <span className="text-xs font-bold text-white truncate">
                  {selectedTile.name}
                </span>
              </div>
              <span className="text-xs font-bold text-[#a99eff] tabular-nums">
                ${selectedTile.price}
              </span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-300">
              <span>
                Owner:{' '}
                <strong className="text-white">
                  {selectedOwner ? selectedOwner.name : 'Unowned'}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => onInspectTile(selectedTile.id)}
                className="text-[#9d92ff] hover:text-white font-semibold cursor-pointer"
              >
                Inspect deed
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-2">
            <Lightbulb className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-300 leading-relaxed">{TIPS[tipIndex]}</p>
          </div>
        )}
      </div>

      {/* Live Chat Panel */}
      <div className="flex-1 min-h-[180px] flex flex-col rounded-xl bg-[#1e192d] border border-[#2c2542] overflow-hidden">
        <div className="px-3.5 py-2.5 border-b border-[#2c2542] flex items-center justify-between">
          <span className="text-xs font-bold text-slate-200">Chat</span>
          <span className="text-[11px] text-slate-400 tabular-nums">
            {state.chat.length > 0 ? `${state.chat.length}` : ''}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2">
          {state.chat.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              No messages yet
            </div>
          ) : (
            state.chat.map((msg) => (
              <div key={msg.id} className="text-xs leading-snug break-words">
                <span
                  className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle"
                  style={{ backgroundColor: msg.playerColor }}
                />
                <span className="font-bold text-white mr-1.5">{msg.playerName}:</span>
                <span className="text-slate-300">{msg.text}</span>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleChatSubmit}
          className="p-2 border-t border-[#2c2542] flex items-center gap-1.5 bg-[#191426]"
        >
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Say something..."
            aria-label="Chat message"
            className="flex-1 min-w-0 bg-[#141020] border border-[#2d2644] rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#7b6cf6]"
          />
          <button
            type="submit"
            aria-label="Send message"
            className="p-1.5 rounded-lg bg-[#2a233d] hover:bg-[#7b6cf6] text-slate-200 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </aside>
  );
}
