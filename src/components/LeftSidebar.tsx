import { useState } from 'react';
import { HelpCircle, LogOut, Settings, Volume2, VolumeX } from 'lucide-react';
import type { GameState } from '../game/types';

interface LeftSidebarProps {
  state: GameState;
  muted: boolean;
  onToggleMute: () => void;
  onOpenHelp: () => void;
  onLeaveRoom: () => void;
  onOpenRoomSettings: () => void;
  onSendChat: (text: string) => void;
}

export function LeftSidebar({
  state,
  muted,
  onToggleMute,
  onOpenHelp,
  onLeaveRoom,
  onOpenRoomSettings,
  onSendChat,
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
    } catch {
      // clipboard fallback ignored
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendChat(chatInput);
    setChatInput('');
  };

  return (
    <aside className="pt-aside pt-aside-left">
      {/* Top Brand Logo & Quick Controls */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onLeaveRoom}
          className="text-left bg-transparent border-0 p-0 cursor-pointer select-none"
          title="Return to Home"
        >
          <span className="text-[24px] font-black tracking-tight text-[var(--tx)]">
            RICH<span style={{ color: 'var(--ac)' }}>UP.io</span>
          </span>
        </button>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            title={muted ? 'Unmute sound' : 'Mute sound'}
            className="pt-btn px-2 py-1.5"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onOpenHelp}
            aria-label="How to play"
            title="How to play"
            className="pt-btn px-2 py-1.5"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onLeaveRoom}
            aria-label="Leave room"
            title="Leave room"
            className="pt-btn px-2 py-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Share this game */}
      <div className="pt-card space-y-2">
        <h4 className="pt-card-title">Share this game</h4>
        <div className="flex gap-1.5">
          <input
            type="text"
            readOnly
            value={shareUrl}
            aria-label="Game share link"
            className="pt-input flex-1 text-xs"
          />
          <button type="button" onClick={handleCopy} className="pt-btn shrink-0">
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        {state.status !== 'lobby' && (
          <button
            type="button"
            onClick={onOpenRoomSettings}
            className="pt-btn w-full inline-flex items-center justify-center gap-1.5 text-xs"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Room settings</span>
          </button>
        )}
      </div>

      {/* Chat */}
      <div className="pt-card flex-1 min-h-[180px] flex flex-col">
        <h4 className="pt-card-title">Chat</h4>
        <div className="flex-1 min-h-[120px] max-h-[38vh] overflow-y-auto text-[var(--mt)] mb-2 space-y-1">
          {state.chat.length === 0 ? (
            <p className="text-center text-xs py-6">No messages yet</p>
          ) : (
            state.chat.map((msg) => (
              <p key={msg.id} className="m-0 text-xs break-words">
                <b className="text-[var(--tx)]">{msg.playerName}:</b> {msg.text}
              </p>
            ))
          )}
        </div>

        <form onSubmit={handleChatSubmit} className="flex gap-1.5">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Say something…"
            aria-label="Chat message"
            className="pt-input flex-1 text-xs"
          />
          <button
            type="submit"
            aria-label="Send message"
            className="pt-btn shrink-0"
          >
            ➤
          </button>
        </form>
      </div>
    </aside>
  );
}
