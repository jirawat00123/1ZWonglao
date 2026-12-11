import { useCallback, useEffect, useRef, useState } from 'react';
import { applyPwaUpdate } from '../services/pwa/register-pwa';
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  savePreferences,
  type AppPreferences,
} from '../services/preferences/preferences';
import { sfxEngine, SFX_EVENT_SOUND_MAP, type SfxName } from '../services/audio/sfx-engine';
import { hapticsAdapter, type HapticsEvent } from '../services/haptics/haptics-adapter';
import { screenWakeLock } from '../services/wake-lock/screen-wake-lock';
import { fullscreenController } from '../services/fullscreen/fullscreen-controller';
import { findDirectionalFocusIndex } from '../services/device/tv-navigation';
import { devLog } from '../services/debug/dev-logger';
import { loadContentBundle, ContentValidationError } from '../data/content-loader';
import { getGameAvailability } from '../domain/content/content-filter';
import type { ContentBundle, ContentSelection, GameAvailability } from '../domain/content/types';
import {
  advanceGameSession,
  createGameSession,
  endGameSession,
  restartGameSession,
  startChallengeTimer,
  startGameSession,
  spinWheelSession,
  syncGameSessionTime,
  type GameSession,
} from '../domain/game-engine/game-session';
import { GameplayScreen } from '../features/gameplay/GameplayScreen';
import { buildDevPreviewAvailability, type DevPreviewMechanic } from '../features/gameplay/dev-preview';
import {
  canContinueToGames,
  canSelectPlayerGroup,
  selectGameMode,
  selectPlayerGroup,
  type GameMode,
  type PlayerGroup,
} from '../features/home/home-selection';

type Notice = 'offline-ready' | 'update-ready' | 'haptics-unavailable' | null;
type Screen = 'home' | 'games' | 'rules' | 'playing' | 'ended';
type DisplayMode = 'mobile' | 'tv';
type SettingsFeedback = 'sfx-ok' | 'haptics-ok' | 'haptics-unavailable' | 'fullscreen-ok' | 'fullscreen-unavailable' | 'reset' | null;

const MODE_DETAILS: Record<GameMode, { title: string; subtitle: string; levels: string; symbol: string }> = {
  general: {
    title: 'โหมดทั่วไป',
    subtitle: 'ฮา แกล้งกัน และใกล้ชิดกันแบบพอดี',
    levels: 'ระดับความแรง 1–2',
    symbol: '✳',
  },
  adult: {
    title: 'โหมด 18+',
    subtitle: 'สำหรับคู่รักและผู้ใหญ่ เล่นสองคนเท่านั้น',
    levels: 'ระดับความแรง 3–4',
    symbol: '18+',
  },
};

const PLAYER_DETAILS: Record<PlayerGroup, { title: string; subtitle: string; symbol: string }> = {
  two: { title: '2 คน', subtitle: 'เล่นกันสองต่อสอง', symbol: 'Ⅱ' },
  'three-plus': { title: '3 คนขึ้นไป', subtitle: 'เล่นเป็นวงปาร์ตี้', symbol: 'Ⅲ+' },
};

export function App() {
  const [notice, setNotice] = useState<Notice>(null);
  const [screen, setScreen] = useState<Screen>('home');
  const [selectedMode, setSelectedMode] = useState<GameMode | null>(null);
  const [selectedPlayers, setSelectedPlayers] = useState<PlayerGroup | null>(null);
  const [displayMode, setDisplayMode] = useState<DisplayMode>('mobile');
  const [preferences, setPreferences] = useState<AppPreferences>(() => loadPreferences());
  const [systemPrefersReducedMotion, setSystemPrefersReducedMotion] = useState(() =>
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(() => typeof document !== 'undefined' && Boolean(document.fullscreenElement));
  const [settingsFeedback, setSettingsFeedback] = useState<SettingsFeedback>(null);
  const [catalogStatus, setCatalogStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [catalogAvailability, setCatalogAvailability] = useState<GameAvailability[]>([]);
  const [catalogBundle, setCatalogBundle] = useState<ContentBundle | null>(null);
  const [gameSession, setGameSession] = useState<GameSession | null>(null);
  const [isDevPreview, setIsDevPreview] = useState(false);
  const [catalogError, setCatalogError] = useState('');
  const [catalogRequest, setCatalogRequest] = useState(0);
  const settingsCloseRef = useRef<HTMLButtonElement>(null);
  const settingsPanelRef = useRef<HTMLElement>(null);
  const settingsTriggerRef = useRef<HTMLButtonElement>(null);
  const hapticsUnsupportedNotifiedRef = useRef(false);

  const reconcileGameSessionTime = useCallback((now: number) => {
    setGameSession((current) => current ? syncGameSessionTime(current, now) : current);
  }, []);

  const canBrowseGames = canContinueToGames({ mode: selectedMode, players: selectedPlayers });
  const selectedModeLabel = selectedMode ? MODE_DETAILS[selectedMode].title : '';
  const selectedPlayerLabel = selectedPlayers ? PLAYER_DETAILS[selectedPlayers].title : '';
  const isGameFlow = screen === 'rules' || screen === 'playing' || screen === 'ended';
  const reducedMotion = preferences.reducedMotion || systemPrefersReducedMotion;

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncSystemPreference = () => setSystemPrefersReducedMotion(mediaQuery.matches);
    mediaQuery.addEventListener('change', syncSystemPreference);
    return () => mediaQuery.removeEventListener('change', syncSystemPreference);
  }, []);

  useEffect(() => {
    const onOfflineReady = () => setNotice('offline-ready');
    const onUpdateReady = () => setNotice('update-ready');

    window.addEventListener('zwonglao:offline-ready', onOfflineReady);
    window.addEventListener('zwonglao:update-ready', onUpdateReady);

    return () => {
      window.removeEventListener('zwonglao:offline-ready', onOfflineReady);
      window.removeEventListener('zwonglao:update-ready', onUpdateReady);
    };
  }, []);

  useEffect(() => {
    if (screen !== 'games' || !selectedMode || !selectedPlayers) return;

    let active = true;
    devLog.info('กำลังโหลดคลังเกม', { attempt: catalogRequest + 1 });
    setCatalogStatus('loading');
    setCatalogError('');

    void loadContentBundle()
      .then((bundle) => {
        if (!active) return;
        setCatalogBundle(bundle);
        setCatalogAvailability(getGameAvailability(bundle, {
          mode: selectedMode,
          players: selectedPlayers,
          device: displayMode,
        }));
        setCatalogStatus('loaded');
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof ContentValidationError
          ? error.message
          : error instanceof Error
            ? error.message
            : 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ';
        setCatalogError(message);
        setCatalogStatus('error');
        devLog.warn('โหลดคลังเกมไม่สำเร็จ', { error });
      });

    return () => {
      active = false;
    };
  }, [screen, selectedMode, selectedPlayers, displayMode, catalogRequest]);

  useEffect(() => {
    const onFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (!active && displayMode === 'tv') {
        devLog.info('ออกจาก Fullscreen แล้ว: คง TV Layout ในหน้าต่างปกติ');
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, [displayMode]);

  useEffect(() => {
    if (screen !== 'playing' || !preferences.soundEnabled) return;

    const resumeAudio = () => {
      if (document.visibilityState === 'visible') {
        void sfxEngine.unlock();
      }
    };
    document.addEventListener('visibilitychange', resumeAudio);
    window.addEventListener('pageshow', resumeAudio);
    return () => {
      document.removeEventListener('visibilitychange', resumeAudio);
      window.removeEventListener('pageshow', resumeAudio);
    };
  }, [screen, preferences.soundEnabled]);

  useEffect(() => {
    if (screen !== 'playing') {
      void screenWakeLock.release();
      return;
    }

    let active = true;
    void screenWakeLock.request();
    const onVisibilityChange = () => {
      if (active && document.visibilityState === 'visible') {
        void screenWakeLock.request();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      void screenWakeLock.release();
    };
  }, [screen]);

  useEffect(() => {
    if (displayMode !== 'tv') return;

    const isEditable = (element: HTMLElement | null): boolean => {
      if (!element) return false;
      const tag = element.tagName;
      return element.isContentEditable ||
        tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (isEditable(target)) return;

      if (event.key.startsWith('Arrow')) {
        const direction = event.key.slice(5).toLowerCase() as 'up' | 'down' | 'left' | 'right';
        if (!['up', 'down', 'left', 'right'].includes(direction)) return;
        const activeDialog = document.querySelector<HTMLElement>(
          '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]',
        );
        const focusRoot: ParentNode = activeDialog ?? document;
        const focusable = Array.from(focusRoot.querySelectorAll<HTMLElement>(
          'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
        )).filter((element) =>
          element.getClientRects().length > 0 &&
          !element.closest('[aria-hidden="true"]') &&
          !element.closest('[inert]'),
        );
        if (focusable.length === 0) return;

        const currentIndex = focusable.indexOf(document.activeElement as HTMLElement);
        let nextIndex: number | null;
        if (currentIndex < 0) {
          nextIndex = direction === 'right' || direction === 'down' ? 0 : focusable.length - 1;
        } else {
          const rectangles = focusable.map((element) => {
            const rect = element.getBoundingClientRect();
            return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
          });
          nextIndex = findDirectionalFocusIndex(currentIndex, rectangles, direction);
        }
        if (nextIndex !== null) {
          focusable[nextIndex]?.focus();
        }
        event.preventDefault();
        return;
      }

      if (['OK', 'Select', 'Accept'].includes(event.key)) {
        const activeElement = document.activeElement;
        if (activeElement instanceof HTMLElement && !isEditable(activeElement)) {
          activeElement.click();
          event.preventDefault();
        }
        return;
      }

      const activeDialog = document.querySelector(
        '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]',
      );
      if (settingsOpen || activeDialog) return;
      if (['Escape', 'Back', 'BrowserBack', 'GoBack'].includes(event.key)) {
        if (screen === 'games') {
          setScreen('home');
          event.preventDefault();
        } else if (screen === 'rules') {
          setGameSession(null);
          setIsDevPreview(false);
          setScreen('games');
          event.preventDefault();
        } else if (screen === 'playing') {
          window.dispatchEvent(new Event('zwonglao:tv-back'));
          event.preventDefault();
        } else if (screen === 'ended') {
          setScreen('games');
          event.preventDefault();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [displayMode, screen, settingsOpen]);

  useEffect(() => {
    if (!settingsOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    settingsCloseRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (['Escape', 'Back', 'BrowserBack', 'GoBack'].includes(event.key)) {
        setSettingsOpen(false);
        setSettingsFeedback(null);
        window.setTimeout(() => settingsTriggerRef.current?.focus(), 0);
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = settingsPanelRef.current?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), [href], [tabindex]:not([tabindex="-1"])',
      );
      if (!focusable?.length) return;
      const first = focusable.item(0);
      const last = focusable.item(focusable.length - 1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [settingsOpen]);

  async function playSfxFromGesture(name: SfxName): Promise<boolean> {
    if (!preferences.soundEnabled) return false;
    const unlocked = await sfxEngine.unlock();
    if (!unlocked) return false;
    sfxEngine.play(name, preferences.sfxVolume);
    return true;
  }

  async function playPreparedSfx(name: SfxName): Promise<void> {
    if (!preferences.soundEnabled) return;
    const unlocked = await sfxEngine.unlock();
    if (unlocked) sfxEngine.play(name, preferences.sfxVolume);
  }

  function playHaptics(event: HapticsEvent, force = false): 'played' | 'unsupported' | 'disabled' {
    const result = hapticsAdapter.play(event, force || preferences.hapticsEnabled);
    if (result === 'unsupported' && !hapticsUnsupportedNotifiedRef.current) {
      hapticsUnsupportedNotifiedRef.current = true;
      setNotice('haptics-unavailable');
    }
    return result;
  }

  async function playTap(): Promise<void> {
    await playSfxFromGesture(SFX_EVENT_SOUND_MAP.selection);
  }

  function updatePreference(next: AppPreferences): void {
    setPreferences(next);
    savePreferences(next);
  }

  function chooseMode(mode: GameMode): void {
    const next = selectGameMode({ mode: selectedMode, players: selectedPlayers }, mode);
    setSelectedMode(next.mode);
    setSelectedPlayers(next.players);
    void playTap();
    playHaptics('select-mode');
  }

  function choosePlayers(group: PlayerGroup): void {
    const next = selectPlayerGroup({ mode: selectedMode, players: selectedPlayers }, group);
    setSelectedPlayers(next.players);
    void playTap();
  }

  function openGames(): void {
    if (!canBrowseGames) return;
    setScreen('games');
    void playTap();
  }

  function goHome(): void {
    setGameSession(null);
    setIsDevPreview(false);
    setScreen('home');
    void playTap();
  }

  function openGameSession(availability: GameAvailability, devPreview = false): void {
    if (!selectedMode || !selectedPlayers || !availability.isPlayable) return;
    const selection: ContentSelection = { mode: selectedMode, players: selectedPlayers, device: displayMode };
    try {
      setGameSession(createGameSession(availability, selection));
      setIsDevPreview(devPreview);
      setScreen('rules');
      void playTap();
      playHaptics('select-game');
    } catch (error) {
      devLog.warn('เริ่มเตรียมเกมไม่สำเร็จ', { error, gameId: availability.game.gameId });
    }
  }

  function openDevPreview(mechanic: DevPreviewMechanic = 'turn-based'): void {
    if (!import.meta.env.DEV || !catalogBundle || !selectedMode || !selectedPlayers) return;
    try {
      const selection: ContentSelection = { mode: selectedMode, players: selectedPlayers, device: displayMode };
      openGameSession(buildDevPreviewAvailability(catalogBundle, selection, mechanic), true);
    } catch (error) {
      devLog.warn('สร้างข้อมูลจำลองสำหรับทดสอบ Engine ไม่สำเร็จ', { error });
    }
  }

  function startSelectedGame(): void {
    if (!gameSession) return;
    try {
      setGameSession(startGameSession(gameSession));
      setScreen('playing');
      if (preferences.soundEnabled) void sfxEngine.unlock();
      playHaptics('start-game');
    } catch (error) {
      devLog.warn('เริ่มเกมไม่สำเร็จ', { error });
    }
  }

  function spinCurrentWheel(): void {
    if (!gameSession) return;
    try {
      const duration = 10_000;
      const startedAt = Date.now();
      const nextSession = spinWheelSession(gameSession, Math.random, startedAt, duration);
      devLog.info('เริ่มหมุนวงล้อ', {
        startedAt: new Date(startedAt).toISOString(),
        requestedDurationMs: duration,
        appReducedMotion: preferences.reducedMotion,
        systemReducedMotion: systemPrefersReducedMotion,
        combinedReducedMotion: reducedMotion,
        startAngleDegrees: gameSession.wheelRotationDegrees,
        stopAngleDegrees: nextSession.wheelRotationDegrees,
        selectedCategory: nextSession.wheelSelectedCategory?.categoryId,
        selectedCategoryLabel: nextSession.wheelSelectedCategory?.label,
        selectedCardId: nextSession.wheelSelectedCard?.cardId,
      });
      setGameSession(nextSession);
      void playSfxFromGesture(SFX_EVENT_SOUND_MAP.selection);
      playHaptics('select-game');
    } catch (error) {
      devLog.warn('หมุนวงล้อไม่สำเร็จ', { error });
    }
  }

  function startChallengeCurrentTimer(): void {
    if (!gameSession) return;
    try {
      setGameSession(startChallengeTimer(gameSession));
      void playSfxFromGesture(SFX_EVENT_SOUND_MAP.challengeTimerStarted);
      playHaptics('start-timer');
    } catch (error) {
      devLog.warn('เริ่มจับเวลา Challenge ไม่สำเร็จ', { error });
    }
  }

  function continueGame(): void {
    if (!gameSession) return;
    try {
      const next = advanceGameSession(gameSession);
      setGameSession(next);
      if (next.phase === 'ended') {
        setScreen('ended');
        void playPreparedSfx(SFX_EVENT_SOUND_MAP.gameEnded);
        playHaptics('game-end');
      }
    } catch (error) {
      devLog.warn('เปิดการ์ดถัดไปไม่สำเร็จ', { error });
    }
  }

  function finishCurrentGame(): void {
    if (!gameSession) return;
    setGameSession(endGameSession(gameSession));
    setScreen('ended');
    void playPreparedSfx(SFX_EVENT_SOUND_MAP.gameEnded);
    playHaptics('game-end');
  }

  function replayCurrentGame(): void {
    if (!gameSession) return;
    try {
      setGameSession(restartGameSession(gameSession));
      setScreen('playing');
      if (preferences.soundEnabled) void sfxEngine.unlock();
      playHaptics('start-game');
    } catch (error) {
      devLog.warn('เริ่มเกมเดิมอีกครั้งไม่สำเร็จ', { error });
    }
  }

  const chooseAnotherGame = useCallback((): void => {
    setGameSession(null);
    setIsDevPreview(false);
    setScreen('games');
  }, []);

  function closeSettings(): void {
    setSettingsOpen(false);
    setSettingsFeedback(null);
    window.setTimeout(() => settingsTriggerRef.current?.focus(), 0);
  }

  async function testSfx(): Promise<void> {
    if (!preferences.soundEnabled) return;
    const unlocked = await sfxEngine.unlock();
    if (!unlocked) {
      devLog.warn('ทดสอบเสียงเอฟเฟกต์ไม่ได้: เบราว์เซอร์ไม่อนุญาตให้เริ่มระบบเสียง');
      return;
    }
    sfxEngine.play(SFX_EVENT_SOUND_MAP.cardOpened, preferences.sfxVolume);
    setSettingsFeedback('sfx-ok');
  }

  function testHaptics(): void {
    const result = playHaptics('vote-result', true);
    setSettingsFeedback(result === 'played' ? 'haptics-ok' : 'haptics-unavailable');
    if (result === 'unsupported') {
      devLog.warn('อุปกรณ์หรือเบราว์เซอร์นี้ไม่รองรับ Haptics: เกมยังเล่นต่อได้ตามปกติ');
    }
  }

  function resetPreferences(): void {
    updatePreference({ ...DEFAULT_PREFERENCES });
    setSettingsFeedback('reset');
  }

  function toggleDisplayMode(): void {
    setDisplayMode(displayMode === 'mobile' ? 'tv' : 'mobile');
    void playTap();
  }

  async function toggleFullscreen(): Promise<void> {
    const result = isFullscreen
      ? await fullscreenController.exit()
      : await fullscreenController.enter();
    const succeeded = result === 'entered' || result === 'already-active' || result === 'exited' || result === 'already-inactive';
    if (succeeded) {
      setSettingsFeedback('fullscreen-ok');
    } else {
      setSettingsFeedback('fullscreen-unavailable');
      devLog.warn('สลับ Fullscreen ไม่สำเร็จ', { action: isFullscreen ? 'exit' : 'enter', result });
    }
  }

  return (
    <main className={[
      'app-shell',
      displayMode === 'tv' ? 'app-shell--tv' : '',
      reducedMotion ? 'app-shell--reduced-motion' : '',
    ].filter(Boolean).join(' ')}>
      <div className="app-frame">
        <header className="topbar">
          <button className="brand" type="button" onClick={goHome} disabled={isGameFlow} aria-label="กลับหน้าแรก 1ZWonglao">
            <span className="brand-mark" aria-hidden="true">1Z</span>
            <span className="brand-name">1ZWonglao</span>
          </button>

          <div className="topbar-actions">
            <button
              className={`utility-button utility-button--tv ${displayMode === 'tv' ? 'is-active' : ''}`}
              type="button"
              aria-pressed={displayMode === 'tv'}
              onClick={toggleDisplayMode}
              disabled={isGameFlow}
              title={isGameFlow ? 'ออกจากเกมก่อนเปลี่ยนรูปแบบหน้าจอ' : displayMode === 'tv' ? 'กลับสู่รูปแบบมือถือ' : 'เปิด TV Layout'}
            >
              <span aria-hidden="true">▣</span>
              <span className="utility-label">{displayMode === 'tv' ? 'กลับสู่มือถือ' : 'โหมดทีวี'}</span>
            </button>
            <button
              ref={settingsTriggerRef}
              className="utility-button utility-button--settings"
              type="button"
              aria-haspopup="dialog"
              aria-expanded={settingsOpen}
              onClick={() => { setSettingsOpen(true); void playTap(); }}
              title="เปิดการตั้งค่า"
            >
              <span aria-hidden="true">⚙</span>
              <span className="utility-label">ตั้งค่า</span>
            </button>
          </div>
        </header>

        {screen === 'home' ? (
          <section className="home-screen" aria-labelledby="home-title">
            <div className="hero-copy">
              <p className="eyebrow"><span className="eyebrow-mark" /> เกมปาร์ตี้กลางวง</p>
              <h1 id="home-title">คืนนี้วงเรา<br /><span>พร้อมหรือยัง?</span></h1>
              <p className="hero-subtitle">เลือกโหมด เลือกจำนวนคน แล้วเริ่มสนุกกันเลย</p>
            </div>

            <div className="setup-grid">
              <section className="selection-section" aria-labelledby="mode-title">
                <div className="section-heading">
                  <span className="section-step">01</span>
                  <div>
                    <h2 id="mode-title">เลือกโหมดการเล่น</h2>
                    <p>คืนนี้อยากเล่นแบบไหน?</p>
                  </div>
                </div>

                <div className="choice-grid">
                  {(Object.keys(MODE_DETAILS) as GameMode[]).map((mode) => {
                    const details = MODE_DETAILS[mode];
                    const selected = selectedMode === mode;
                    return (
                      <button
                        className={`mode-card mode-card--${mode} ${selected ? 'is-selected' : ''}`}
                        type="button"
                        key={mode}
                        aria-pressed={selected}
                        onClick={() => chooseMode(mode)}
                      >
                        <span className="mode-card-top">
                          <span className="mode-symbol" aria-hidden="true">{details.symbol}</span>
                          <span className="selection-indicator" aria-hidden="true">{selected ? '✓' : '+'}</span>
                        </span>
                        <span className="mode-title">{details.title}</span>
                        <span className="mode-subtitle">{details.subtitle}</span>
                        <span className="mode-level">{details.levels}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="selection-section player-section" aria-labelledby="players-title">
                <div className="section-heading">
                  <span className="section-step">02</span>
                  <div>
                    <h2 id="players-title">เล่นกันกี่คน?</h2>
                    <p>เลือกตามจำนวนคนในวง</p>
                  </div>
                </div>

                <div className="choice-grid">
                  {(Object.keys(PLAYER_DETAILS) as PlayerGroup[]).map((group) => {
                    const details = PLAYER_DETAILS[group];
                    const selected = selectedPlayers === group;
                    const disabled = !canSelectPlayerGroup(selectedMode, group);
                    return (
                      <button
                        className={`player-card ${selected ? 'is-selected' : ''} ${disabled ? 'is-disabled' : ''}`}
                        type="button"
                        key={group}
                        aria-pressed={selected}
                        disabled={disabled}
                        onClick={() => choosePlayers(group)}
                      >
                        <span className="player-symbol" aria-hidden="true">{details.symbol}</span>
                        <span className="player-title">{details.title}</span>
                        <span className="player-subtitle">{details.subtitle}</span>
                        {disabled ? <span className="player-lock-note">โหมด 18+ สำหรับเล่น 2 คนเท่านั้น</span> : null}
                        <span className="selection-indicator" aria-hidden="true">{selected ? '✓' : disabled ? '—' : '+'}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>

            <div className="home-action">
              <button className="primary-button" type="button" disabled={!canBrowseGames} onClick={openGames}>
                <span>เลือกเกมเลย!</span>
                <span className="button-arrow" aria-hidden="true">→</span>
              </button>
              <p className="action-hint">
                {canBrowseGames
                  ? `${selectedModeLabel} · ${selectedPlayerLabel} · ${displayMode === 'tv' ? 'โหมดจอใหญ่กลางวง' : 'โหมดมือถือ'}`
                  : 'เลือกโหมดและจำนวนผู้เล่นเพื่อไปต่อ'}
              </p>
            </div>

            <footer className="home-footer">
              <span>เล่นด้วยกันบนอุปกรณ์เดียว</span>
              <span className="footer-dot" aria-hidden="true">·</span>
              <span>ไม่ต้องสมัครสมาชิก</span>
            </footer>
          </section>
        ) : screen === 'games' ? (
          <section className="games-screen" aria-labelledby="games-title">
            <button className="back-button" type="button" onClick={goHome}>
              <span aria-hidden="true">←</span> กลับไปเลือกโหมด
            </button>
            <div className="games-heading">
              <p className="eyebrow"><span className="eyebrow-mark" /> พร้อมเริ่มความสนุก</p>
              <h1 id="games-title">เลือกเกมที่อยากเล่น</h1>
              <p>ตรวจสอบเกมที่พร้อมเล่นตามโหมด จำนวนผู้เล่น และอุปกรณ์</p>
            </div>

            <section className="selection-summary" aria-label="ตัวเลือกปัจจุบัน">
              <span className={`summary-chip summary-chip--${selectedMode}`}>{selectedMode ? MODE_DETAILS[selectedMode].title : ''}</span>
              <span className="summary-chip">{selectedPlayers ? PLAYER_DETAILS[selectedPlayers].title : ''}</span>
              <span className="summary-chip">{displayMode === 'tv' ? 'จอใหญ่กลางวง' : 'มือถือ'}</span>
            </section>

{catalogStatus === 'loading' ? (
              <div className="empty-games" role="status">
                <h2>กำลังโหลดคลังเกม</h2>
                <p>กำลังอ่านและตรวจสอบข้อมูลเกมตามตัวเลือกของคุณ</p>
              </div>
            ) : null}

            {catalogStatus === 'error' ? (
              <div className="empty-games catalog-error" role="alert">
                <h2>อ่านคลังเกมไม่สำเร็จ</h2>
                <p>ตรวจสอบ JSON ในโฟลเดอร์ public/content แล้วลองใหม่อีกครั้ง</p>
                <pre>{catalogError}</pre>
                <button className="secondary-button" type="button" onClick={() => setCatalogRequest((value) => value + 1)}>ลองโหลดอีกครั้ง</button>
              </div>
            ) : null}

            {catalogStatus === 'loaded' && catalogAvailability.length === 0 ? (
              <div className="empty-games" role="status">
                <div className="empty-art" aria-hidden="true"><span className="empty-card empty-card--back">?</span><span className="empty-card empty-card--front">✳</span></div>
                <h2>ยังไม่มีเกมในคลัง</h2>
                <p>ยังไม่พบรายการเกมใน games-data.json</p>
                <p className="empty-note">เมื่อเพิ่มข้อมูลเกมและการ์ดที่ผ่านการตรวจ เกมจะแสดงตามโหมด จำนวนผู้เล่น และอุปกรณ์ที่เลือก</p>
                <button className="secondary-button" type="button" onClick={goHome}>กลับไปหน้าแรก</button>
                {import.meta.env.DEV ? (
                  <div className="dev-preview-box">
                    <p>Developer Preview เท่านั้น · ข้อมูลจำลองจาก Source Code ไม่ได้เพิ่มเกมหรือการ์ดลง Production Data</p>
                    <div className="dev-preview-actions">
                      <button className="dev-preview-button" type="button" onClick={() => openDevPreview('turn-based')}>ทดลองผลัดกันเล่นและการ์ดลับ</button>
                      <button className="dev-preview-button" type="button" onClick={() => openDevPreview('vote')}>ทดลอง Group Vote</button>
                      <button className="dev-preview-button" type="button" onClick={() => openDevPreview('challenge-general')}>ทดลอง Challenge ทั่วไป</button>
                      <button className="dev-preview-button" type="button" onClick={() => openDevPreview('challenge-timer')}>ทดลอง Challenge Timer</button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {catalogStatus === 'loaded' && catalogAvailability.length > 0 ? (
              <div className="game-catalog" aria-live="polite">
                {catalogAvailability.map((item) => (
                  <article className={`game-catalog-card ${item.isPlayable ? 'is-playable' : 'is-unavailable'}`} key={item.game.gameId}>
                    <div className="game-catalog-heading">
                      <span className="game-type-label">{item.game.gameType}</span>
                      <span className={`game-catalog-status ${item.isPlayable ? 'is-ready' : 'is-not-ready'}`}>
                        {!item.isPlayable ? 'เนื้อหายังไม่ครบ' : item.game.mechanic === 'wheel' || item.game.gameType === 'ผลัดกันเล่น' ? 'พร้อมเล่น' : 'รอ Phase 4'}
                      </span>
                    </div>
                    <h2>{item.game.name}</h2>
                    <p>{item.game.description}</p>
                    <div className="game-catalog-count">
                      <strong>{item.playableCardCount}</strong>
                      <span>/ {item.minPlayableCards} การ์ดขั้นต่ำที่ต้องมี</span>
                    </div>
                    <p className="game-catalog-note">
                      {!item.isPlayable
                        ? 'เกมนี้ยังไม่พร้อมเล่น เพราะจำนวนการ์ดหลังกรองยังไม่ถึงเกณฑ์ขั้นต่ำ'
                        : item.game.mechanic === 'wheel'
                          ? 'วงล้อสุ่มหมวดหมู่ก่อน แล้วสุ่มคำสั่งจากหมวดที่ได้'
                          : item.game.gameType === 'ผลัดกันเล่น'
                            ? 'เกมนี้ผ่านการกรองและสามารถเข้าสู่หน้ากติกาก่อนเริ่มได้'
                            : 'กลไกโหวตและภารกิจจะพัฒนาใน Phase 4'}
                    </p>
                    <button
                      className="catalog-play-button"
                      type="button"
                      disabled={!item.isPlayable || (item.game.gameType !== 'ผลัดกันเล่น' && item.game.mechanic !== 'wheel')}
                      onClick={() => openGameSession(item)}
                    >
                      {!item.isPlayable ? 'เนื้อหายังไม่พร้อม' : item.game.mechanic === 'wheel' || item.game.gameType === 'ผลัดกันเล่น' ? 'เลือกเกมนี้' : 'รอ Phase 4'}
                    </button>
                  </article>
                ))}
              </div>
            ) : null}

            {catalogStatus === 'loaded' && catalogAvailability.length > 0 && import.meta.env.DEV ? (
              <div className="dev-preview-box">
                <p>Developer Preview เท่านั้น · ข้อมูลจำลองจาก Source Code ไม่ได้เพิ่มเกมหรือการ์ดลง Production Data</p>
                <div className="dev-preview-actions">
                  <button className="dev-preview-button" type="button" onClick={() => openDevPreview('turn-based')}>ทดลองผลัดกันเล่นและการ์ดลับ</button>
                  <button className="dev-preview-button" type="button" onClick={() => openDevPreview('vote')}>ทดลอง Group Vote</button>
                  <button className="dev-preview-button" type="button" onClick={() => openDevPreview('challenge-general')}>ทดลอง Challenge ทั่วไป</button>
                  <button className="dev-preview-button" type="button" onClick={() => openDevPreview('challenge-timer')}>ทดลอง Challenge Timer</button>
                </div>
              </div>
            ) : null}
          </section>
        ) : gameSession ? (
          <GameplayScreen
            session={gameSession}
            displayMode={displayMode}
            isDevPreview={isDevPreview}
            onStart={startSelectedGame}
            onSpinWheel={spinCurrentWheel}
            reducedMotion={reducedMotion}
            onStartChallengeTimer={startChallengeCurrentTimer}
            onSyncTime={reconcileGameSessionTime}
            onContinue={continueGame}
            onEnd={finishCurrentGame}
            onRestart={replayCurrentGame}
            onOtherGame={chooseAnotherGame}
            onHome={goHome}
            onPlaySfx={playPreparedSfx}
            onPlayHaptics={playHaptics}
          />
        ) : (
          <section className="games-screen">
            <div className="empty-games">
              <h2>ไม่พบสถานะการเล่น</h2>
              <p>กลับไปเลือกเกมแล้วเริ่มใหม่อีกครั้ง</p>
              <button className="secondary-button" type="button" onClick={chooseAnotherGame}>กลับไปเลือกเกม</button>
            </div>
          </section>
        )}
      </div>

      {settingsOpen ? (
        <div className="settings-overlay" role="presentation">
          <section
            ref={settingsPanelRef}
            className="settings-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-title"
            aria-describedby="settings-description"
          >
            <div className="settings-panel-header">
              <div>
                <p className="settings-kicker">ปรับให้เข้ากับวงของคุณ</p>
                <h2 id="settings-title">ตั้งค่า</h2>
                <p id="settings-description">การตั้งค่าจะถูกบันทึกไว้ในอุปกรณ์นี้ทันที</p>
              </div>
              <button ref={settingsCloseRef} className="settings-close" type="button" onClick={closeSettings} aria-label="ปิดหน้าตั้งค่า">×</button>
            </div>

            <div className="settings-content">
              <div className="setting-row setting-row--toggle">
                <div><h3>เสียงทั้งหมด</h3><p>ควบคุมเสียงเกมและเสียงเอฟเฟกต์จากจุดเดียว</p></div>
                <button className={`switch ${preferences.soundEnabled ? 'is-on' : ''}`} type="button" role="switch" aria-checked={preferences.soundEnabled} onClick={async () => {
                  const next = { ...preferences, soundEnabled: !preferences.soundEnabled };
                  updatePreference(next);
                  if (next.soundEnabled) {
                    const unlocked = await sfxEngine.unlock();
                    if (unlocked) sfxEngine.play(SFX_EVENT_SOUND_MAP.selection, next.sfxVolume);
                  }
                }}>
                  <span />
                  <span className="sr-only">{preferences.soundEnabled ? 'ปิดเสียงทั้งหมด' : 'เปิดเสียงทั้งหมด'}</span>
                </button>
              </div>

              <div className={`setting-row setting-row--volume ${!preferences.soundEnabled ? 'is-muted' : ''}`}>
                <div className="setting-volume-heading"><div><h3>ระดับเสียง</h3><p>ปรับระดับความดังของเสียงเกม</p></div><output htmlFor="sfx-volume">{Math.round(preferences.sfxVolume * 100)}%</output></div>
                <input
                  id="sfx-volume"
                  className="volume-slider"
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={Math.round(preferences.sfxVolume * 100)}
                  disabled={!preferences.soundEnabled}
                  onChange={(event) => updatePreference({ ...preferences, sfxVolume: Number(event.target.value) / 100 })}
                />
              </div>

              <div className="setting-row setting-row--toggle">
                <div><h3>เต็มหน้าจอ</h3><p>ใช้พื้นที่แสดงผลเต็มจอโดยซ่อนแถบเบราว์เซอร์</p></div>
                <button className={`switch ${isFullscreen ? 'is-on' : ''}`} type="button" role="switch" aria-checked={isFullscreen} onClick={() => void toggleFullscreen()}>
                  <span />
                  <span className="sr-only">{isFullscreen ? 'ออกจากเต็มหน้าจอ' : 'เปิดเต็มหน้าจอ'}</span>
                </button>
              </div>

              <div className="setting-row setting-row--toggle">
                <div><h3>การสั่น</h3><p>ตอบสนองเมื่อเกิดจังหวะสำคัญ (ถ้าอุปกรณ์รองรับ)</p></div>
                <button className={`switch ${preferences.hapticsEnabled ? 'is-on' : ''}`} type="button" role="switch" aria-checked={preferences.hapticsEnabled} onClick={() => updatePreference({ ...preferences, hapticsEnabled: !preferences.hapticsEnabled })}>
                  <span /><span className="sr-only">{preferences.hapticsEnabled ? 'เปิดการสั่น' : 'ปิดการสั่น'}</span>
                </button>
              </div>

              <div className="setting-row setting-row--toggle">
                <div><h3>ลดการเคลื่อนไหว</h3><p>ลด Animation และ Transition ที่ไม่จำเป็น</p></div>
                <button
                  className={`switch ${preferences.reducedMotion ? 'is-on' : ''}`}
                  type="button"
                  role="switch"
                  aria-checked={preferences.reducedMotion}
                  onClick={() => updatePreference({ ...preferences, reducedMotion: !preferences.reducedMotion })}
                >
                  <span />
                  <span className="sr-only">{preferences.reducedMotion ? 'เปิดการลดการเคลื่อนไหว' : 'ปิดการลดการเคลื่อนไหว'}</span>
                </button>
              </div>

              <div className="settings-tests">
                <button className="test-button" type="button" disabled={!preferences.soundEnabled} onClick={() => void testSfx()}>ทดลองเสียงเอฟเฟกต์</button>
                <button className="test-button" type="button" onClick={testHaptics}>ทดลองการสั่น</button>
              </div>

              {settingsFeedback ? (
                <p className={`settings-feedback settings-feedback--${settingsFeedback}`} role="status">
                  {settingsFeedback === 'sfx-ok' ? 'เล่นเสียงทดสอบแล้ว' : null}
                  {settingsFeedback === 'haptics-ok' ? 'ส่งคำสั่งทดสอบการสั่นแล้ว' : null}
                  {settingsFeedback === 'haptics-unavailable' ? 'อุปกรณ์หรือเบราว์เซอร์นี้ไม่รองรับการสั่น' : null}
                  {settingsFeedback === 'fullscreen-ok' ? 'เปลี่ยนสถานะเต็มหน้าจอแล้ว' : null}
                  {settingsFeedback === 'fullscreen-unavailable' ? 'เบราว์เซอร์หรืออุปกรณ์ไม่อนุญาตให้ใช้เต็มหน้าจอ' : null}
                  {settingsFeedback === 'reset' ? 'คืนค่าการตั้งค่าเริ่มต้นแล้ว' : null}
                </p>
              ) : null}

              <button className="reset-button" type="button" onClick={resetPreferences}>คืนค่าการตั้งค่าเริ่มต้น</button>
            </div>
          </section>
        </div>
      ) : null}

      {notice && (
        <aside className="pwa-notice" role="status">
          <p>{notice === 'offline-ready'
              ? 'แอปพร้อมเปิดใช้งานแบบออฟไลน์แล้ว'
              : notice === 'update-ready'
                ? 'มีเวอร์ชันใหม่พร้อมอัปเดต'
                : 'อุปกรณ์หรือเบราว์เซอร์นี้ไม่รองรับการสั่น แต่ยังเล่นเกมได้ตามปกติ'}</p>
          {notice === 'update-ready' ? (
            <button type="button" onClick={() => void applyPwaUpdate()}>อัปเดตแอป</button>
          ) : (
            <button type="button" onClick={() => setNotice(null)}>รับทราบ</button>
          )}
        </aside>
      )}
    </main>
  );
}
