import type { ContentBundle, ContentSelection, GameAvailability, GameCard, GameDefinition } from './types';

function matchesMode(card: GameCard, bundle: ContentBundle, modeId: ContentSelection['mode']): boolean {
  const mode = bundle.modes.โหมด.find((item) => item.รหัส === modeId);
  if (!mode) return false;
  return mode.เงื่อนไข.some((condition) =>
    card.relationships.includes(condition.ความสัมพันธ์) &&
    condition.ระดับความแรง.includes(card.intensityLevel),
  );
}

function supportsPlayerGroup(card: GameCard, players: ContentSelection['players']): boolean {
  if (players === 'two') return card.minPlayers <= 2 && (card.maxPlayers === null || card.maxPlayers >= 2);
  return card.minPlayers <= 3 && card.maxPlayers === null;
}

function supportsDevice(card: GameCard, device: ContentSelection['device']): boolean {
  if (device === 'mobile') return true;
  return !card.isSecret &&
    !card.requiresPhoneHandoff &&
    typeof card.tvText === 'string' &&
    card.tvText.trim().length > 0;
}

export function filterCardsForGame(bundle: ContentBundle, game: GameDefinition, selection: ContentSelection): GameCard[] {
  return bundle.cards.filter((card) =>
    card.gameId === game.gameId &&
    card.gameType === game.gameType &&
    matchesMode(card, bundle, selection.mode) &&
    supportsPlayerGroup(card, selection.players) &&
    supportsDevice(card, selection.device),
  );
}

export function getGameAvailability(bundle: ContentBundle, selection: ContentSelection): GameAvailability[] {
  return bundle.games.map((game) => {
    const cards = filterCardsForGame(bundle, game, selection);
    const wheelCategories = bundle.wheelCategories?.filter((category) => category.gameId === game.gameId);
    return {
      game,
      cards,
      ...(wheelCategories ? { wheelCategories } : {}),
      playableCardCount: cards.length,
      minPlayableCards: game.minPlayableCards,
      isPlayable: cards.length >= game.minPlayableCards,
    };
  });
}
