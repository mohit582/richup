export type BoardMapId =
  | 'Classic'
  | 'MrWorldwide'
  | 'WorldWonders'
  | 'DeathValley'
  | 'LuckyWheel';

export type PropertyGroup = string;

export type CountryCode =
  | 'BR'
  | 'IL'
  | 'IT'
  | 'DE'
  | 'CN'
  | 'FR'
  | 'GB'
  | 'US'
  | 'MX'
  | 'ES'
  | 'JP'
  | 'KR'
  | 'AU'
  | 'CA'
  | 'CH'
  | 'IN'
  | 'AE'
  | 'EG'
  | 'JO'
  | 'PE';

export type TileType =
  | 'start'
  | 'property'
  | 'airport'
  | 'utility'
  | 'treasure'
  | 'surprise'
  | 'tax'
  | 'prison'
  | 'vacation'
  | 'go_to_prison'
  | 'wheel';

export interface TileDefinition {
  id: number;
  name: string;
  type: TileType;
  group?: PropertyGroup;
  groupLabel?: string;
  colorHex?: string;
  country?: CountryCode;
  price?: number;
  houseCost?: number;
  /** [base, 1h, 2h, 3h, 4h, hotel] for color properties */
  rents?: [number, number, number, number, number, number];
  taxLabel?: string;
  taxRate?: number;
  taxFlat?: number;
}

export interface BoardConfig {
  id: BoardMapId;
  name: string;
  subtitle: string;
  description: string;
  mechanicSummary: string;
  tileCount: number;
  sideLength: number;
  startSalary: number;
  prisonBail: number;
  defaultStartingCash: number;
  singleTileSet?: boolean;
  themeAccent: string;
  boardBg: string;
  tiles: TileDefinition[];
}

export interface PropertyState {
  ownerId: string | null;
  houses: number; // 0..4 houses, 5 = hotel
  mortgaged: boolean;
}

export interface GameRules {
  maxPlayers: number;
  privateRoom: boolean;
  allowBots: boolean;
  boardMap: BoardMapId;
  doubleRentOnFullSet: boolean;
  vacationCash: boolean;
  allowAuction: boolean;
  dontCollectRentInPrison: boolean;
  allowMortgage: boolean;
  evenBuild: boolean;
  startingCash: number;
  randomizePlayerOrder: boolean;
}

export interface PlayerStats {
  totalRentCollected: number;
  totalRentPaid: number;
  timesInPrison: number;
  turnsTaken: number;
  doublesRolled: number;
  housesBuilt: number;
  tradesCompleted: number;
}

export interface Player {
  id: string;
  name: string;
  color: string;
  isBot: boolean;
  isHost: boolean;
  connected?: boolean;
  cash: number;
  position: number;
  inPrison: boolean;
  prisonTurns: number;
  getOutOfPrisonCards: number;
  bankrupt: boolean;
  stats: PlayerStats;
}

export type TurnPhase =
  | 'waiting_for_roll'
  | 'awaiting_buy_decision'
  | 'awaiting_wheel_spin'
  | 'auction'
  | 'debt_resolution'
  | 'turn_end_ready'
  | 'game_over';

export interface WheelOutcome {
  id: string;
  label: string;
  description: string;
  color: string;
  kind: 'cash' | 'tax' | 'steal' | 'free_house' | 'start' | 'prison';
  amount?: number;
}

export interface AuctionState {
  tileId: number;
  highestBid: number;
  highestBidderId: string | null;
  activeBidderIds: string[];
  currentTurnBidderId: string;
  passedPlayerIds: string[];
}

export interface TradeOffer {
  id: string;
  fromPlayerId: string;
  toPlayerId: string;
  offerCash: number;
  requestCash: number;
  offerPropertyIds: number[];
  requestPropertyIds: number[];
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
  createdAt: number;
}

export interface GameLogEntry {
  id: string;
  icon:
    | 'dice'
    | 'buy'
    | 'rent'
    | 'tax'
    | 'prison'
    | 'card'
    | 'trade'
    | 'auction'
    | 'build'
    | 'bankrupt'
    | 'system'
    | 'vacation'
    | 'wheel';
  playerId?: string;
  playerName?: string;
  playerColor?: string;
  text: string;
  timestamp: number;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  playerColor: string;
  text: string;
  timestamp: number;
}

export interface CardOutcome {
  id: string;
  deck: 'surprise' | 'treasure';
  title: string;
  description: string;
  kind:
    | 'collect'
    | 'pay'
    | 'collect_from_each'
    | 'repairs'
    | 'move_to'
    | 'move_back'
    | 'go_to_prison'
    | 'get_out_of_prison';
  amount?: number;
  perHouse?: number;
  perHotel?: number;
  targetTileId?: number;
  stepsBack?: number;
}

export interface MoveSegment {
  playerId: string;
  path: number[];
  kind: 'walk' | 'card' | 'prison';
}

export interface GameState {
  roomCode: string;
  status: 'lobby' | 'playing' | 'gameover';
  rules: GameRules;
  players: Player[];
  turnOrder: string[];
  currentTurnIndex: number;
  turnPhase: TurnPhase;
  dice: [number, number];
  doublesCount: number;
  hasRolledThisTurn: boolean;
  lastRollWasDoubles: boolean;
  pendingTileId: number | null;
  debtAmount: number;
  debtCreditorId: string | null;
  vacationPot: number;
  properties: Record<number, PropertyState>;
  auction: AuctionState | null;
  trades: TradeOffer[];
  logs: GameLogEntry[];
  chat: ChatMessage[];
  lastDrawnCard: CardOutcome | null;
  lastWheelOutcome: WheelOutcome | null;
  lastMoveSegments: MoveSegment[];
  turnNumber: number;
  winnerId: string | null;
}

export interface PublicRoomSummary {
  roomCode: string;
  boardMap: BoardMapId;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  humanCount: number;
  status: 'lobby' | 'playing' | 'gameover';
}
