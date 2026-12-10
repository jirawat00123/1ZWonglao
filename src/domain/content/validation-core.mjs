const GAME_TYPES = new Set(['ผลัดกันเล่น', 'โหวต', 'ภารกิจ']);
const record = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const nonEmpty = (value) => typeof value === 'string' && value.trim().length > 0;
const integer = Number.isInteger;
const issue = (issues, path, message) => issues.push({ path, message, severity: 'error' });
function checkAllowedKeys(value, allowed, path, issues) {
  Object.keys(value).forEach((key) => {
    if (!allowed.includes(key)) issue(issues, `${path}.${key}`, 'ไม่รองรับฟิลด์นี้ใน Data Contract');
  });
}

function validateModes(value, issues) {
  if (!record(value) || !Array.isArray(value.โหมด)) {
    issue(issues, 'modes.โหมด', 'ต้องเป็นรายการโหมด');
    return { modes: [], relationships: new Set() };
  }
  const ids = new Set();
  const relationships = new Set();
  value['โหมด'].forEach((mode, i) => {
    const path = `modes.โหมด[${i}]`;
    if (!record(mode)) { issue(issues, path, 'ข้อมูลโหมดต้องเป็น Object'); return; }
    checkAllowedKeys(mode, ['รหัส', 'ชื่อ', 'จำนวนผู้เล่น', 'เงื่อนไข'], path, issues);
    const id = mode.รหัส;
    if (!['general', 'adult'].includes(id)) issue(issues, path + '.รหัส', 'รองรับรหัส general หรือ adult เท่านั้น');
    else if (ids.has(id)) issue(issues, path + '.รหัส', 'รหัสโหมดซ้ำ: ' + id);
    else ids.add(id);
    if (!nonEmpty(mode.ชื่อ)) issue(issues, path + '.ชื่อ', 'ต้องระบุชื่อโหมด');
    const players = mode.จำนวนผู้เล่น;
    if (!record(players)) {
      issue(issues, path + '.จำนวนผู้เล่น', 'ต้องระบุกติกาจำนวนผู้เล่น');
    } else {
      checkAllowedKeys(players, ['minPlayers', 'maxPlayers', 'กลุ่มที่เลือกได้'], path + '.จำนวนผู้เล่น', issues);
      if (!integer(players.minPlayers) || players.minPlayers < 2) issue(issues, path + '.จำนวนผู้เล่น.minPlayers', 'ต้องเป็นจำนวนเต็มตั้งแต่ 2 ขึ้นไป');
      if (players.maxPlayers !== null && (!integer(players.maxPlayers) || !integer(players.minPlayers) || players.maxPlayers < players.minPlayers)) issue(issues, path + '.จำนวนผู้เล่น.maxPlayers', 'ต้องเป็น null หรือจำนวนเต็มไม่น้อยกว่า minPlayers');
      if (!Array.isArray(players['กลุ่มที่เลือกได้']) || players['กลุ่มที่เลือกได้'].some((v) => !nonEmpty(v))) issue(issues, path + '.จำนวนผู้เล่น.กลุ่มที่เลือกได้', 'ต้องเป็นรายการกลุ่มผู้เล่น');
      if (id === 'adult' && (players.minPlayers !== 2 || players.maxPlayers !== 2 || JSON.stringify(players['กลุ่มที่เลือกได้']) !== JSON.stringify(['2 คน']))) issue(issues, path + '.จำนวนผู้เล่น', 'โหมด 18+ ต้องรองรับเฉพาะ 2 คน และ minPlayers/maxPlayers ต้องเท่ากับ 2');
    }
    if (!Array.isArray(mode.เงื่อนไข) || mode['เงื่อนไข'].length === 0) { issue(issues, path + '.เงื่อนไข', 'ต้องมีเงื่อนไขอย่างน้อย 1 รายการ'); return; }
    mode['เงื่อนไข'].forEach((condition, j) => {
      const cp = `${path}.เงื่อนไข[${j}]`;
      if (!record(condition)) { issue(issues, cp, 'เงื่อนไขต้องเป็น Object'); return; }
      checkAllowedKeys(condition, ['ความสัมพันธ์', 'ระดับความแรง'], cp, issues);
      if (!nonEmpty(condition.ความสัมพันธ์)) issue(issues, cp + '.ความสัมพันธ์', 'ต้องระบุ Tag ความสัมพันธ์');
      else relationships.add(condition['ความสัมพันธ์']);
      if (!Array.isArray(condition.ระดับความแรง) || condition['ระดับความแรง'].length === 0 || condition['ระดับความแรง'].some((v) => !integer(v) || v < 1 || v > 4)) issue(issues, cp + '.ระดับความแรง', 'ต้องเป็นรายการระดับความแรง 1–4');
    });
  });
  ['general', 'adult'].forEach((id) => { if (!ids.has(id)) issue(issues, 'modes.โหมด', 'ต้องมีโหมด ' + id); });
  return { modes: value['โหมด'], relationships };
}

function validateLevels(value, issues) {
  if (!record(value) || !Array.isArray(value['ระดับความแรง'])) {
    issue(issues, 'intensityLevels.ระดับความแรง', 'ต้องเป็นรายการระดับความแรง');
    return new Set();
  }
  const levels = new Set();
  value['ระดับความแรง'].forEach((item, i) => {
    const path = 'intensityLevels.ระดับความแรง[' + i + ']';
    if (!record(item)) { issue(issues, path, 'ข้อมูลระดับความแรงต้องเป็น Object'); return; }
    checkAllowedKeys(item, ['ระดับ', 'ชื่อ', 'คำอธิบาย'], path, issues);
    const n = item['ระดับ'];
    if (!integer(n) || n < 1 || n > 4) issue(issues, path + '.ระดับ', 'ต้องเป็นจำนวนเต็ม 1–4');
    else if (levels.has(n)) issue(issues, path + '.ระดับ', 'ระดับความแรงซ้ำ: ' + n);
    else levels.add(n);
    if (!nonEmpty(item['ชื่อ'])) issue(issues, path + '.ชื่อ', 'ต้องระบุชื่อระดับ');
    if (!nonEmpty(item['คำอธิบาย'])) issue(issues, path + '.คำอธิบาย', 'ต้องระบุคำอธิบาย');
  });
  [1, 2, 3, 4].forEach((n) => { if (!levels.has(n)) issue(issues, 'intensityLevels.ระดับความแรง', 'ต้องมีระดับความแรง ' + n); });
  return levels;
}

function validateGames(value, issues) {
  if (!Array.isArray(value)) { issue(issues, 'games', 'games-data.json ต้องเป็น Array'); return new Map(); }
  const games = new Map();
  value.forEach((game, i) => {
    const path = 'games[' + i + ']';
    if (!record(game)) { issue(issues, path, 'ข้อมูลเกมต้องเป็น Object'); return; }
    checkAllowedKeys(game, ['gameId', 'name', 'description', 'gameType', 'mechanic', 'minPlayableCards', 'deckExhaustion'], path, issues);
    ['gameId', 'name', 'description'].forEach((key) => { if (!nonEmpty(game[key])) issue(issues, path + '.' + key, 'ต้องเป็นข้อความที่ไม่ว่าง'); });
    if (!GAME_TYPES.has(game.gameType)) issue(issues, path + '.gameType', 'ต้องเป็น ผลัดกันเล่น, โหวต หรือ ภารกิจ');
    if (!integer(game.minPlayableCards) || game.minPlayableCards < 1) issue(issues, path + '.minPlayableCards', 'ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป');
    if (game.mechanic !== undefined && game.mechanic !== 'wheel') issue(issues, path + '.mechanic', 'รองรับ mechanic: wheel หรือไม่กำหนดสำหรับเกมมาตรฐาน');
    if (game.mechanic === 'wheel' && game.gameType !== 'ภารกิจ') issue(issues, path + '.mechanic', 'เกม wheel ต้องใช้ gameType: ภารกิจ');
    if (game.deckExhaustion !== undefined && !['end', 'reshuffle'].includes(game.deckExhaustion)) issue(issues, path + '.deckExhaustion', 'ต้องเป็น end หรือ reshuffle');
    if (nonEmpty(game.gameId)) {
      if (games.has(game.gameId)) issue(issues, path + '.gameId', 'gameId ซ้ำ: ' + game.gameId);
      else games.set(game.gameId, game);
    }
  });
  return games;
}

function matchesMode(card, mode) {
  if (!Array.isArray(mode?.['เงื่อนไข']) || !Array.isArray(card.relationships)) return false;
  return mode['เงื่อนไข'].some((rule) =>
    record(rule) &&
    Array.isArray(rule['ระดับความแรง']) &&
    card.relationships.includes(rule['ความสัมพันธ์']) &&
    rule['ระดับความแรง'].includes(card.intensityLevel),
  );
}

function validateCards(value, games, modeDefinitions, relationships, levels, issues) {
  if (!Array.isArray(value)) { issue(issues, 'cards', 'cards-data.json ต้องเป็น Array'); return; }
  const ids = new Set();
  const adult = modeDefinitions.find((mode) => mode && mode['รหัส'] === 'adult');
  value.forEach((card, i) => {
    const path = 'cards[' + i + ']';
    if (!record(card)) { issue(issues, path, 'ข้อมูลการ์ดต้องเป็น Object'); return; }
    checkAllowedKeys(card, ['cardId', 'gameId', 'gameType', 'relationships', 'intensityLevel', 'minPlayers', 'maxPlayers', 'isSecret', 'requiresPhoneHandoff', 'mobileText', 'tvText', 'prompt', 'hasTimer', 'timerSeconds', 'skip', 'penaltyText'], path, issues);
    ['cardId', 'gameId', 'mobileText', 'prompt', 'skip', 'penaltyText'].forEach((key) => { if (!nonEmpty(card[key])) issue(issues, path + '.' + key, 'ต้องเป็นข้อความที่ไม่ว่าง'); });
    if (nonEmpty(card.cardId)) { if (ids.has(card.cardId)) issue(issues, path + '.cardId', 'cardId ซ้ำ: ' + card.cardId); ids.add(card.cardId); }
    if (!GAME_TYPES.has(card.gameType)) issue(issues, path + '.gameType', 'ต้องเป็น ผลัดกันเล่น, โหวต หรือ ภารกิจ');
    if (!Array.isArray(card.relationships) || !card.relationships.length || card.relationships.some((v) => !nonEmpty(v))) issue(issues, path + '.relationships', 'ต้องเป็นรายการ Tag ความสัมพันธ์อย่างน้อย 1 รายการ');
    else {
      if (new Set(card.relationships).size !== card.relationships.length) issue(issues, path + '.relationships', 'Tag ความสัมพันธ์ในรายการเดียวกันห้ามซ้ำ');
      card.relationships.forEach((v) => { if (!relationships.has(v)) issue(issues, path + '.relationships', 'ไม่พบ Tag ความสัมพันธ์ใน game-modes.json: ' + v); });
    }
    if (!integer(card.intensityLevel) || card.intensityLevel < 1 || card.intensityLevel > 4 || !levels.has(card.intensityLevel)) issue(issues, path + '.intensityLevel', 'ต้องอ้างถึงระดับความแรง 1–4 ที่มีอยู่');
    if (!integer(card.minPlayers) || card.minPlayers < 2) issue(issues, path + '.minPlayers', 'ต้องเป็นจำนวนเต็มตั้งแต่ 2 ขึ้นไป');
    if (card.maxPlayers !== null && (!integer(card.maxPlayers) || !integer(card.minPlayers) || card.maxPlayers < card.minPlayers)) issue(issues, path + '.maxPlayers', 'ต้องเป็น null หรือจำนวนเต็มไม่น้อยกว่า minPlayers');
    ['isSecret', 'requiresPhoneHandoff', 'hasTimer'].forEach((key) => { if (typeof card[key] !== 'boolean') issue(issues, path + '.' + key, 'ต้องเป็น Boolean'); });
    if (card.tvText !== undefined && card.tvText !== null && typeof card.tvText !== 'string') issue(issues, path + '.tvText', 'ต้องเป็นข้อความหรือ null');
    if (card.hasTimer === true && (!integer(card.timerSeconds) || card.timerSeconds < 1)) issue(issues, path + '.timerSeconds', 'เมื่อ hasTimer เป็น true ต้องกำหนดเวลาอย่างน้อย 1 วินาที');
    if (card.hasTimer === false && card.timerSeconds !== null) issue(issues, path + '.timerSeconds', 'เมื่อ hasTimer เป็น false ต้องกำหนด timerSeconds เป็น null');
    const game = games.get(card.gameId);
    if (!game) issue(issues, path + '.gameId', 'ไม่พบ gameId ใน games-data.json: ' + card.gameId);
    else if (game.gameType !== card.gameType) issue(issues, path + '.gameType', 'ประเภทเกมไม่ตรงกับ games-data.json ของ ' + card.gameId);
    if (adult && Array.isArray(card.relationships) && matchesMode(card, adult) && (card.minPlayers !== 2 || card.maxPlayers !== 2)) issue(issues, path, 'การ์ดที่เข้าเงื่อนไขโหมด 18+ ต้องกำหนด minPlayers และ maxPlayers เป็น 2 เท่านั้น');
  });
}


function validateWheelCategories(value, games, cards, issues) {
  if (!Array.isArray(value)) { issue(issues, 'wheelCategories', 'wheel-categories.json ต้องเป็น Array'); return; }
  const categoryIds = new Set();
  const mapped = new Set();
  const cardById = new Map(cards.filter((card) => record(card) && nonEmpty(card.cardId)).map((card) => [card.cardId, card]));
  value.forEach((category, i) => {
    const path = 'wheelCategories[' + i + ']';
    if (!record(category)) { issue(issues, path, 'ข้อมูลหมวดหมู่วงล้อต้องเป็น Object'); return; }
    checkAllowedKeys(category, ['gameId', 'categoryId', 'label', 'cardIds'], path, issues);
    if (!nonEmpty(category.gameId)) issue(issues, path + '.gameId', 'ต้องระบุ gameId');
    if (!nonEmpty(category.categoryId)) issue(issues, path + '.categoryId', 'ต้องระบุ categoryId');
    if (!nonEmpty(category.label)) issue(issues, path + '.label', 'ต้องระบุชื่อหมวดหมู่');
    const game = games.get(category.gameId);
    if (!game || game.mechanic !== 'wheel') issue(issues, path + '.gameId', 'หมวดหมู่ต้องอ้างถึงเกมที่กำหนด mechanic: wheel');
    const key = String(category.gameId) + ':' + String(category.categoryId);
    if (categoryIds.has(key)) issue(issues, path + '.categoryId', 'categoryId ซ้ำในเกมเดียวกัน');
    categoryIds.add(key);
    if (!Array.isArray(category.cardIds) || category.cardIds.length === 0) { issue(issues, path + '.cardIds', 'แต่ละหมวดต้องมี cardId อย่างน้อย 1 ใบ'); return; }
    const local = new Set();
    category.cardIds.forEach((cardId, j) => {
      const cp = path + '.cardIds[' + j + ']';
      if (!nonEmpty(cardId)) { issue(issues, cp, 'cardId ต้องเป็นข้อความที่ไม่ว่าง'); return; }
      if (local.has(cardId)) issue(issues, cp, 'cardId ซ้ำในหมวดเดียวกัน');
      local.add(cardId);
      const card = cardById.get(cardId);
      if (!card) issue(issues, cp, 'ไม่พบ cardId ใน cards-data.json: ' + cardId);
      else if (card.gameId !== category.gameId) issue(issues, cp, 'การ์ดต้องอ้างถึงเกมเดียวกับหมวดหมู่');
      if (mapped.has(cardId)) issue(issues, cp, 'การ์ดหนึ่งใบต้องอยู่ใน Wheel Category ได้เพียงหมวดเดียว');
      mapped.add(cardId);
    });
  });
  for (const [gameId, game] of games.entries()) {
    if (game.mechanic !== 'wheel') continue;
    const group = value.filter((category) => record(category) && category.gameId === gameId);
    if (group.length !== 8) issue(issues, 'wheelCategories', gameId + ' ต้องมีหมวดหมู่ 8 หมวดพอดี');
    cards.filter((card) => record(card) && card.gameId === gameId).forEach((card) => {
      if (!mapped.has(card.cardId)) issue(issues, 'wheelCategories', 'ยังไม่ได้ผูกการ์ด ' + card.cardId + ' กับหมวดหมู่');
    });
  }
}

/** Empty games/cards arrays are valid while content packs are being authored. */
export function validateContentBundle(bundle) {
  const issues = [];
  if (!record(bundle)) return [{ path: 'root', message: 'ชุดข้อมูลต้องเป็น Object', severity: 'error' }];
  const modeResult = validateModes(bundle.modes, issues);
  const levels = validateLevels(bundle.intensityLevels, issues);
  const games = validateGames(bundle.games, issues);
  validateCards(bundle.cards, games, modeResult.modes, modeResult.relationships, levels, issues);
  validateWheelCategories(bundle.wheelCategories ?? [], games, Array.isArray(bundle.cards) ? bundle.cards : [], issues);
  return issues;
}
