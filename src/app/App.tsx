import { useEffect, useRef, useState } from 'react';
import { applyPwaUpdate } from '../services/pwa/register-pwa';
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  savePreferences,
  type AppPreferences,
} from '../services/preferences/preferences';
import { sfxEngine } from '../services/audio/sfx-engine';
import { devLog } from '../services/debug/dev-logger';
import {
  canContinueToGames,
  canSelectPlayerGroup,
  selectGameMode,
  selectPlayerGroup,
  type GameMode,
  type PlayerGroup,
} from '../features/home/home-selection';

type Notice = 'offline-ready' | 'update-ready' | null;
type Screen = 'home' | 'games';
type DisplayMode = 'mobile' | 'tv';
type SettingsFeedback = 'sfx-ok' | 'haptics-ok' | 'haptics-unavailable' | 'reset' | null;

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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsFeedback, setSettingsFeedback] = useState<SettingsFeedback>(null);
  const settingsCloseRef = useRef<HTMLButtonElement>(null);
  const settingsPanelRef = useRef<HTMLElement>(null);
  const settingsTriggerRef = useRef<HTMLButtonElement>(null);

  const canBrowseGames = canContinueToGames({ mode: selectedMode, players: selectedPlayers });
  const selectedModeLabel = selectedMode ? MODE_DETAILS[selectedMode].title : '';
  const selectedPlayerLabel = selectedPlayers ? PLAYER_DETAILS[selectedPlayers].title : '';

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
    if (!settingsOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    settingsCloseRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeSettings();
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

  async function playTap(): Promise<void> {
    if (!preferences.sfxEnabled) return;
    const unlocked = await sfxEngine.unlock();
    if (unlocked) sfxEngine.play('tap', preferences.sfxVolume);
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
    setScreen('home');
    void playTap();
  }

  function closeSettings(): void {
    setSettingsOpen(false);
    setSettingsFeedback(null);
    window.setTimeout(() => settingsTriggerRef.current?.focus(), 0);
  }

  async function testSfx(): Promise<void> {
    const unlocked = await sfxEngine.unlock();
    if (!unlocked) {
      devLog.warn('ทดสอบเสียงเอฟเฟกต์ไม่ได้: เบราว์เซอร์ไม่อนุญาตให้เริ่มระบบเสียง');
      return;
    }
    sfxEngine.play('reveal', preferences.sfxVolume);
    setSettingsFeedback('sfx-ok');
  }

  function testHaptics(): void {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      setSettingsFeedback('haptics-unavailable');
      devLog.warn('อุปกรณ์หรือเบราว์เซอร์นี้ไม่รองรับการสั่นผ่าน Vibration API');
      return;
    }
    const worked = navigator.vibrate([70, 45, 70]);
    setSettingsFeedback(worked ? 'haptics-ok' : 'haptics-unavailable');
  }

  function resetPreferences(): void {
    updatePreference({ ...DEFAULT_PREFERENCES });
    setSettingsFeedback('reset');
  }

  async function toggleDisplayMode(): Promise<void> {
    const enteringTv = displayMode === 'mobile';
    setDisplayMode(enteringTv ? 'tv' : 'mobile');
    void playTap();

    if (enteringTv && document.fullscreenEnabled && !document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen();
      } catch (error) {
        devLog.warn('เปิดโหมดเต็มหน้าจอไม่ได้ แต่ยังใช้งานรูปแบบจอใหญ่ต่อได้', { error });
      }
    } else if (enteringTv && !document.fullscreenEnabled) {
      devLog.warn('เบราว์เซอร์นี้ไม่รองรับ Fullscreen API: ใช้รูปแบบจอใหญ่โดยไม่บังคับเต็มหน้าจอ');
    } else if (!enteringTv && document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch (error) {
        devLog.warn('ออกจากโหมดเต็มหน้าจอไม่สำเร็จ', { error });
      }
    }
  }

  return (
    <main className={`app-shell ${displayMode === 'tv' ? 'app-shell--tv' : ''}`}>
      <div className="app-frame">
        <header className="topbar">
          <a className="brand" href="#home" onClick={(event) => { event.preventDefault(); goHome(); }} aria-label="กลับหน้าแรก 1ZWonglao">
            <span className="brand-mark" aria-hidden="true">1Z</span>
            <span className="brand-name">1ZWonglao</span>
          </a>

          <div className="topbar-actions">
            <button
              className={`utility-button utility-button--sound ${preferences.sfxEnabled ? 'is-active' : ''}`}
              type="button"
              aria-pressed={preferences.sfxEnabled}
              onClick={async () => {
                const next = { ...preferences, sfxEnabled: !preferences.sfxEnabled };
                updatePreference(next);
                if (next.sfxEnabled) {
                  const unlocked = await sfxEngine.unlock();
                  if (unlocked) sfxEngine.play('tap', next.sfxVolume);
                }
              }}
              title={preferences.sfxEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
            >
              <span aria-hidden="true">{preferences.sfxEnabled ? '●' : '○'}</span>
              <span className="utility-label">เสียง</span>
            </button>
            <button
              className={`utility-button utility-button--tv ${displayMode === 'tv' ? 'is-active' : ''}`}
              type="button"
              aria-pressed={displayMode === 'tv'}
              onClick={toggleDisplayMode}
              title={displayMode === 'tv' ? 'กลับสู่รูปแบบมือถือ' : 'เปิดโหมดจอใหญ่'}
            >
              <span aria-hidden="true">▣</span>
              <span className="utility-label">{displayMode === 'tv' ? 'กลับสู่มือถือ' : 'จอใหญ่'}</span>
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
        ) : (
          <section className="games-screen" aria-labelledby="games-title">
            <button className="back-button" type="button" onClick={goHome}>
              <span aria-hidden="true">←</span> กลับไปเลือกโหมด
            </button>
            <div className="games-heading">
              <p className="eyebrow"><span className="eyebrow-mark" /> พร้อมเริ่มความสนุก</p>
              <h1 id="games-title">เลือกเกมที่อยากเล่น</h1>
              <p>เลือกเกมแล้วเริ่มเล่นได้ทันที</p>
            </div>

            <div className="selection-summary" aria-label="ตัวเลือกปัจจุบัน">
              <span className={`summary-chip summary-chip--${selectedMode}`}>{selectedMode ? MODE_DETAILS[selectedMode].title : ''}</span>
              <span className="summary-chip">{selectedPlayers ? PLAYER_DETAILS[selectedPlayers].title : ''}</span>
              <span className="summary-chip">{displayMode === 'tv' ? 'จอใหญ่กลางวง' : 'มือถือ'}</span>
            </div>

            <div className="empty-games" role="status">
              <div className="empty-art" aria-hidden="true"><span className="empty-card empty-card--back">?</span><span className="empty-card empty-card--front">✳</span></div>
              <h2>กำลังเตรียมคลังเกม</h2>
              <p>รายการเกมจะปรากฏที่นี่เมื่อเพิ่มข้อมูลเกมและการ์ดแล้ว</p>
              <p className="empty-note">ตัวเลือกของคุณพร้อมแล้ว สามารถกลับไปเปลี่ยนโหมดหรือจำนวนผู้เล่นได้</p>
              <button className="secondary-button" type="button" onClick={goHome}>กลับไปหน้าแรก</button>
            </div>
          </section>
        )}
      </div>

      {settingsOpen ? (
        <div className="settings-overlay" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) closeSettings(); }}>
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
                <div><h3>เสียงเอฟเฟกต์</h3><p>เสียงตอบสนองเมื่อแตะและเล่นเกม</p></div>
                <button className={`switch ${preferences.sfxEnabled ? 'is-on' : ''}`} type="button" role="switch" aria-checked={preferences.sfxEnabled} onClick={() => updatePreference({ ...preferences, sfxEnabled: !preferences.sfxEnabled })}>
                  <span />
                  <span className="sr-only">{preferences.sfxEnabled ? 'เปิดเสียงเอฟเฟกต์' : 'ปิดเสียงเอฟเฟกต์'}</span>
                </button>
              </div>

              <div className={`setting-row setting-row--volume ${!preferences.sfxEnabled ? 'is-muted' : ''}`}>
                <div className="setting-volume-heading"><div><h3>ระดับเสียง</h3><p>ปรับความดังของเสียงเอฟเฟกต์</p></div><output htmlFor="sfx-volume">{Math.round(preferences.sfxVolume * 100)}%</output></div>
                <input
                  id="sfx-volume"
                  className="volume-slider"
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={Math.round(preferences.sfxVolume * 100)}
                  disabled={!preferences.sfxEnabled}
                  onChange={(event) => updatePreference({ ...preferences, sfxVolume: Number(event.target.value) / 100 })}
                />
              </div>

              <div className="setting-row setting-row--toggle">
                <div><h3>การสั่น</h3><p>ตอบสนองเมื่อเกิดจังหวะสำคัญ (ถ้าอุปกรณ์รองรับ)</p></div>
                <button className={`switch ${preferences.hapticsEnabled ? 'is-on' : ''}`} type="button" role="switch" aria-checked={preferences.hapticsEnabled} onClick={() => updatePreference({ ...preferences, hapticsEnabled: !preferences.hapticsEnabled })}>
                  <span /><span className="sr-only">{preferences.hapticsEnabled ? 'เปิดการสั่น' : 'ปิดการสั่น'}</span>
                </button>
              </div>

              <div className="settings-tests">
                <button className="test-button" type="button" onClick={() => void testSfx()}>ทดลองเสียงเอฟเฟกต์</button>
                <button className="test-button" type="button" onClick={testHaptics}>ทดลองการสั่น</button>
              </div>

              {settingsFeedback ? (
                <p className={`settings-feedback settings-feedback--${settingsFeedback}`} role="status">
                  {settingsFeedback === 'sfx-ok' ? 'เล่นเสียงทดสอบแล้ว' : null}
                  {settingsFeedback === 'haptics-ok' ? 'ส่งคำสั่งทดสอบการสั่นแล้ว' : null}
                  {settingsFeedback === 'haptics-unavailable' ? 'อุปกรณ์หรือเบราว์เซอร์นี้ไม่รองรับการสั่น' : null}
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
          <p>{notice === 'offline-ready' ? 'แอปพร้อมเปิดใช้งานแบบออฟไลน์แล้ว' : 'มีเวอร์ชันใหม่พร้อมอัปเดต'}</p>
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
