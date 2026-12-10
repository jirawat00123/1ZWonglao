export type GameMode = 'general' | 'adult';
export type PlayerGroup = 'two' | 'three-plus';

export type HomeSelection = {
  mode: GameMode | null;
  players: PlayerGroup | null;
};

/** โหมด 18+ บังคับจำนวนผู้เล่นเป็นสองคนทันที */
export function selectGameMode(selection: HomeSelection, mode: GameMode): HomeSelection {
  return {
    mode,
    players: mode === 'adult' ? 'two' : selection.players,
  };
}

export function canSelectPlayerGroup(mode: GameMode | null, group: PlayerGroup): boolean {
  return !(mode === 'adult' && group === 'three-plus');
}

export function selectPlayerGroup(selection: HomeSelection, group: PlayerGroup): HomeSelection {
  if (!canSelectPlayerGroup(selection.mode, group)) return selection;
  return { ...selection, players: group };
}

export function canContinueToGames(selection: HomeSelection): boolean {
  if (selection.mode === null || selection.players === null) return false;
  return selection.mode !== 'adult' || selection.players === 'two';
}

export function getMinimumPlayerCount(group: PlayerGroup): number {
  return group === 'two' ? 2 : 3;
}
