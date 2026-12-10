import { validateContentBundle } from './content-validator';
import type { ContentBundle } from '../domain/content/types';

const CONTENT_FILES = {
  cards: 'cards-data.json',
  games: 'games-data.json',
  modes: 'game-modes.json',
  intensityLevels: 'intensity-levels.json',
  wheelCategories: 'wheel-categories.json',
} as const;

export class ContentLoadError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'ContentLoadError';
  }
}

export class ContentValidationError extends Error {
  constructor(readonly issues: ReturnType<typeof validateContentBundle>) {
    super(issues.map((item) => `${item.path}: ${item.message}`).join('\n'));
    this.name = 'ContentValidationError';
  }
}

async function readJson(fileName: string, fetcher: typeof fetch): Promise<unknown> {
  const url = `${import.meta.env.BASE_URL}content/${fileName}`;
  let response: Response;
  try {
    response = await fetcher(url);
  } catch (error) {
    throw new ContentLoadError('เชื่อมต่อเพื่ออ่าน ' + fileName + ' ไม่สำเร็จ', { cause: error });
  }
  if (!response.ok) throw new ContentLoadError(`อ่าน ${fileName} ไม่สำเร็จ (HTTP ${response.status})`);
  try {
    return await response.json();
  } catch (error) {
    throw new ContentLoadError(`${fileName} มีรูปแบบ JSON ไม่ถูกต้อง`, { cause: error });
  }
}

export async function loadContentBundle(fetcher: typeof fetch = fetch): Promise<ContentBundle> {
  const [cards, games, modes, intensityLevels, wheelCategories] = await Promise.all([
    readJson(CONTENT_FILES.cards, fetcher),
    readJson(CONTENT_FILES.games, fetcher),
    readJson(CONTENT_FILES.modes, fetcher),
    readJson(CONTENT_FILES.intensityLevels, fetcher),
    readJson(CONTENT_FILES.wheelCategories, fetcher),
  ]);
  const bundle = { cards, games, modes, intensityLevels, wheelCategories };
  const issues = validateContentBundle(bundle);
  if (issues.some((item) => item.severity === 'error')) throw new ContentValidationError(issues);
  return bundle as ContentBundle;
}
