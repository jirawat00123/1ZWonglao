export type GameModeId = 'general' | 'adult';
export type PlayerGroup = 'two' | 'three-plus';
export type DeviceMode = 'mobile' | 'tv';
export type GameType = 'ผลัดกันเล่น' | 'โหวต' | 'ภารกิจ';

export interface GameCard {
  cardId: string;
  gameId: string;
  gameType: GameType;
  relationships: string[];
  intensityLevel: number;
  minPlayers: number;
  maxPlayers: number | null;
  isSecret: boolean;
  requiresPhoneHandoff: boolean;
  mobileText: string;
  tvText?: string | null;
  prompt: string;
  hasTimer: boolean;
  timerSeconds: number | null;
  skipRule: string;
  penaltyText: string;
}

export interface GameDefinition {
  gameId: string;
  name: string;
  description: string;
  gameType: GameType;
  minPlayableCards: number;
  /** Behavior after the current shuffled deck is exhausted. Defaults to end. */
  deckExhaustion?: 'end' | 'reshuffle';
}

export interface ModeCondition {
  ความสัมพันธ์: string;
  'ระดับความแรง': number[];
}

export interface GameModeDefinition {
  รหัส: GameModeId;
  ชื่อ: string;
  'จำนวนผู้เล่น': {
    minPlayers: number;
    maxPlayers: number | null;
    'กลุ่มที่เลือกได้': string[];
  };
  เงื่อนไข: ModeCondition[];
}

export interface IntensityLevel {
  ระดับ: number;
  ชื่อ: string;
  คำอธิบาย: string;
}

export interface ContentBundle {
  cards: GameCard[];
  games: GameDefinition[];
  modes: { โหมด: GameModeDefinition[] };
  intensityLevels: { ระดับความแรง: IntensityLevel[] };
}

export interface ContentSelection {
  mode: GameModeId;
  players: PlayerGroup;
  device: DeviceMode;
}

export interface GameAvailability {
  game: GameDefinition;
  cards: GameCard[];
  playableCardCount: number;
  minPlayableCards: number;
  isPlayable: boolean;
}

export interface ValidationIssue {
  path: string;
  message: string;
  severity: 'error' | 'warning';
}
