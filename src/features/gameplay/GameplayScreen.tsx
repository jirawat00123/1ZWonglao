import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent, TransitionEvent } from 'react';
import { getWheelLabelLayout, getWheelLabelRotation } from './wheel-label-layout';
import { getPenaltyDisplayText, getSkipDisplayText } from './card-display-text';
import type { DeviceMode } from '../../domain/content/types';
import type { HapticsEvent } from '../../services/haptics/haptics-adapter';
import { SFX_EVENT_SOUND_MAP } from '../../services/audio/sfx-engine';
import { devLog } from '../../services/debug/dev-logger';
import type { SfxName } from '../../services/audio/sfx-engine';
import {
  getGameSessionRemainingSeconds,
  type GameSession,
  type GameSessionPhase,
} from '../../domain/game-engine/game-session';
import './gameplay.css';

interface GameplayScreenProps {
  session: GameSession;
  displayMode: DeviceMode;
  isDevPreview: boolean;
  onStart: () => void;
  onSpinWheel: () => void;
  onStartChallengeTimer: () => void;
  onSyncTime: (now: number) => void;
  onContinue: () => void;
  onEnd: () => void;
  onRestart: () => void;
  onOtherGame: () => void;
  onHome: () => void;
  onPlaySfx: (name: SfxName) => void;
  onPlayHaptics: (event: HapticsEvent) => void;
}

interface SecretCardContentProps {
  instruction: string;
  prompt: string;
}

function SecretCardContent({ instruction, prompt }: SecretCardContentProps) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const hide = () => setRevealed(false);
    const onVisibilityChange = () => {
      if (document.visibilityState !== 'visible') hide();
    };
    window.addEventListener('blur', hide);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('blur', hide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  function revealOnPointerDown(event: PointerEvent<HTMLButtonElement>): void {
    if (event.button !== 0) return;
    setRevealed(true);
  }

  function revealOnKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    setRevealed(true);
  }

  return (
    <div className="secret-reveal-area">
      <button
        className="secret-reveal-button"
        type="button"
        aria-pressed={revealed}
        aria-label="กดค้างเพื่อแอบดูโจทย์ลับ แล้วปล่อยเพื่อซ่อน"
        onPointerDown={revealOnPointerDown}
        onPointerUp={() => setRevealed(false)}
        onPointerLeave={() => setRevealed(false)}
        onPointerCancel={() => setRevealed(false)}
        onLostPointerCapture={() => setRevealed(false)}
        onMouseDown={(event) => {
          if (event.button === 0) setRevealed(true);
        }}
        onMouseUp={() => setRevealed(false)}
        onMouseLeave={() => setRevealed(false)}
        onKeyDown={revealOnKeyDown}
        onKeyUp={() => setRevealed(false)}
        onBlur={() => setRevealed(false)}
      >
        {revealed ? 'กำลังเปิดโจทย์ลับ · ปล่อยเพื่อซ่อน' : 'กดค้างเพื่อแอบดูโจทย์ลับ'}
      </button>
      {revealed ? (
        <div className="secret-revealed-content" aria-live="polite">
          <p className="game-card-instruction">{instruction}</p>
          <p className="game-card-prompt">{prompt}</p>
        </div>
      ) : <p className="secret-hidden-message">เนื้อหานี้ถูกซ่อนไว้</p>}
    </div>
  );
}

export function GameplayScreen({
  session,
  displayMode,
  isDevPreview,
  onStart,
  onSpinWheel,
  onStartChallengeTimer,
  onSyncTime,
  onContinue,
  onEnd,
  onRestart,
  onOtherGame,
  onHome,
  onPlaySfx,
  onPlayHaptics,
}: GameplayScreenProps) {
  const [endConfirmationOpen, setEndConfirmationOpen] = useState(false);
  const [clockNow, setClockNow] = useState(() => Date.now());
  const previousCardIdRef = useRef<string | null>(null);
  const lastVoteTickRef = useRef<string | null>(null);
  const previousPhaseRef = useRef<GameSessionPhase | null>(null);
  const endGameTriggerRef = useRef<HTMLButtonElement>(null);
  const endConfirmationFirstButtonRef = useRef<HTMLButtonElement>(null);
  const wheelAnimationCompletedRef = useRef(false);
  const wheelAnimationStartedAtRef = useRef<number | null>(null);
  const wheelAnimationWatchdogRef = useRef<number | null>(null);
  const card = session.currentCard;
  const isSecret = card?.isSecret === true;
  const instruction = card
    ? displayMode === 'tv' ? (card.tvText?.trim() ? card.tvText : card.mobileText) : card.mobileText
    : '';
  const remainingSeconds = getGameSessionRemainingSeconds(session, clockNow);
  const isTimedChallenge = card?.gameType === 'ภารกิจ' && card.hasTimer;

  useEffect(() => {
    const cardId = card?.cardId ?? null;
    if (cardId && cardId !== previousCardIdRef.current) {
      previousCardIdRef.current = cardId;
      onPlaySfx(SFX_EVENT_SOUND_MAP.cardOpened);
      onPlayHaptics('reveal');
    } else if (!cardId) {
      previousCardIdRef.current = null;
    }
  }, [card?.cardId, onPlaySfx, onPlayHaptics]);

  useEffect(() => {
    if (session.phase !== 'vote-countdown' || remainingSeconds === null || !card) {
      lastVoteTickRef.current = null;
      return;
    }
    const tickKey = `${card.cardId}:${remainingSeconds}`;
    if (lastVoteTickRef.current === tickKey) return;
    lastVoteTickRef.current = tickKey;
    onPlaySfx(SFX_EVENT_SOUND_MAP.voteCountdown);
    onPlayHaptics('countdown');
  }, [session.phase, remainingSeconds, card, onPlaySfx, onPlayHaptics]);

  useEffect(() => {
    const previousPhase = previousPhaseRef.current;
    if (session.phase !== previousPhase) {
      if (session.phase === 'vote-result-waiting') {
        onPlaySfx(SFX_EVENT_SOUND_MAP.voteResult);
        onPlayHaptics('vote-result');
      } else if (session.phase === 'challenge-timeout-waiting') {
        onPlaySfx(SFX_EVENT_SOUND_MAP.challengeTimeout);
        onPlayHaptics('timeout');
      }
      previousPhaseRef.current = session.phase;
    }
  }, [session.phase, onPlaySfx, onPlayHaptics]);

  useEffect(() => {
    if (!endConfirmationOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    endConfirmationFirstButtonRef.current?.focus();

    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (['Escape', 'Back', 'BrowserBack', 'GoBack'].includes(event.key)) {
        setEndConfirmationOpen(false);
        window.setTimeout(() => endGameTriggerRef.current?.focus(), 0);
        event.preventDefault();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(document.querySelectorAll<HTMLElement>(
        '.game-confirm-dialog button:not(:disabled)',
      ));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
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
  }, [endConfirmationOpen]);

  useEffect(() => {
    const onTvBack = () => {
      if (endConfirmationOpen) {
        setEndConfirmationOpen(false);
        window.setTimeout(() => endGameTriggerRef.current?.focus(), 0);
      } else {
        setEndConfirmationOpen(true);
      }
    };
    window.addEventListener('zwonglao:tv-back', onTvBack);
    return () => window.removeEventListener('zwonglao:tv-back', onTvBack);
  }, [endConfirmationOpen]);

  useEffect(() => {
    if (session.deadlineAt === null) return;

    const updateClock = () => {
      const now = Date.now();
      setClockNow(now);
      onSyncTime(now);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') updateClock();
    };

    updateClock();
    const intervalId = window.setInterval(updateClock, 100);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', updateClock);
    window.addEventListener('pageshow', updateClock);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', updateClock);
      window.removeEventListener('pageshow', updateClock);
    };
  }, [session.deadlineAt, onSyncTime]);

  useEffect(() => {
    const duration = session.wheelSpinDurationMs;
    if (duration === null) return;

    wheelAnimationCompletedRef.current = false;
    wheelAnimationStartedAtRef.current = null;
    const watchdogStartedAt = performance.now();
    wheelAnimationWatchdogRef.current = window.setTimeout(() => {
      if (!wheelAnimationCompletedRef.current) {
        devLog.warn('วงล้อไม่มี transitionend ตามเวลาที่กำหนด', {
          expectedDurationMs: duration,
          elapsedMs: Math.round(performance.now() - watchdogStartedAt),
          rotationDegrees: session.wheelRotationDegrees,
          selectedCategory: session.wheelSelectedCategory?.categoryId,
          selectedCardId: session.wheelSelectedCard?.cardId,
          animationCompleted: false,
        });
      }
    }, duration + 750);

    return () => {
      if (wheelAnimationWatchdogRef.current !== null) {
        window.clearTimeout(wheelAnimationWatchdogRef.current);
        wheelAnimationWatchdogRef.current = null;
      }
    };
  }, [session.wheelSpinDurationMs, session.wheelRotationDegrees, session.wheelSelectedCategory?.categoryId, session.wheelSelectedCard?.cardId]);

  function handleWheelTransitionRun(event: TransitionEvent<HTMLDivElement>): void {
    if (event.propertyName !== 'transform') return;
    wheelAnimationStartedAtRef.current = performance.now();
    devLog.info('Wheel CSS transition started', {
      durationMs: session.wheelSpinDurationMs,
      startAngleDegrees: session.wheelRotationDegrees,
      selectedCategory: session.wheelSelectedCategory?.categoryId,
      selectedCardId: session.wheelSelectedCard?.cardId,
    });
  }

  function handleWheelTransitionEnd(event: TransitionEvent<HTMLDivElement>): void {
    if (event.propertyName !== 'transform') return;
    wheelAnimationCompletedRef.current = true;
    const elapsedMs = wheelAnimationStartedAtRef.current === null
      ? null
      : Math.round(performance.now() - wheelAnimationStartedAtRef.current);
    const normalizedStopAngle = ((session.wheelRotationDegrees % 360) + 360) % 360;
    const selectedCategoryIndex = session.wheelCategories.findIndex(
      (category) => category.categoryId === session.wheelSelectedCategory?.categoryId,
    );
    const pointerSectorIndex = Math.round(((360 - normalizedStopAngle) % 360) / 45) % 8;
    if (wheelAnimationWatchdogRef.current !== null) {
      window.clearTimeout(wheelAnimationWatchdogRef.current);
      wheelAnimationWatchdogRef.current = null;
    }
    devLog.info('Wheel CSS transition ended', {
      elapsedMs,
      cssElapsedSeconds: event.elapsedTime,
      expectedDurationMs: session.wheelSpinDurationMs,
      stopAngleDegrees: session.wheelRotationDegrees,
      normalizedStopAngleDegrees: normalizedStopAngle,
      selectedCategory: session.wheelSelectedCategory?.categoryId,
      selectedCategoryIndex,
      pointerSectorIndex,
      pointerSectorMatchesResult: selectedCategoryIndex === pointerSectorIndex,
      selectedCardId: session.wheelSelectedCard?.cardId,
      animationCompleted: true,
    });
  }

  function handleWheelTransitionCancel(event: TransitionEvent<HTMLDivElement>): void {
    if (event.propertyName !== 'transform') return;
    wheelAnimationCompletedRef.current = true;
    if (wheelAnimationWatchdogRef.current !== null) {
      window.clearTimeout(wheelAnimationWatchdogRef.current);
      wheelAnimationWatchdogRef.current = null;
    }
    devLog.warn('Wheel CSS transition cancelled', {
      propertyName: event.propertyName,
      expectedDurationMs: session.wheelSpinDurationMs,
      stopAngleDegrees: session.wheelRotationDegrees,
      selectedCategory: session.wheelSelectedCategory?.categoryId,
      selectedCardId: session.wheelSelectedCard?.cardId,
    });
  }

  if (session.phase === 'rules') {
    return (
      <section className="gameplay-screen rules-screen" aria-labelledby="game-rules-title">
        <button className="back-button" type="button" onClick={onOtherGame}>
          <span aria-hidden="true">←</span> กลับไปเลือกเกม
        </button>
        {isDevPreview ? <p className="dev-preview-label">DEV PREVIEW · ข้อมูลจำลอง ไม่ใช่เกมจริง</p> : null}
        <div className="gameplay-heading">
          <p className="eyebrow"><span className="eyebrow-mark" /> กติกาก่อนเริ่ม</p>
          <h1 id="game-rules-title">{session.game.name}</h1>
          <p>{session.game.description}</p>
        </div>
        <div className="rules-panel">
          <div className="rules-stat">
            <strong>{session.cards.length}</strong><span>การ์ดที่ผ่านการกรอง</span>
          </div>
          <div className="rules-stat">
            <strong>{session.game.minPlayableCards}</strong><span>การ์ดขั้นต่ำ</span>
          </div>
          <ul>
            <li>อ่านโจทย์และทำตามคำสั่งที่แสดงบนหน้าจอ</li>
            <li>{session.game.mechanic === 'wheel' ? 'กดหมุนเพื่อสุ่มหมวดหมู่ก่อน แล้วระบบสุ่มคำสั่งจากหมวดนั้น' : 'เมื่อทุกคนพร้อม กด “ไปต่อ!” เพื่อเปิดการ์ดใบถัดไป'}</li>
            <li>ไม่มีชื่อหรือหมายเลขผู้เล่น และไม่มีการเก็บคะแนนหรืออันดับ</li>
            <li>{session.game.mechanic === 'wheel'
              ? 'หมุนซ้ำได้เรื่อย ๆ หมวดหมู่และคำสั่งเดิมมีโอกาสออกซ้ำ เกมจบเมื่อผู้เล่นกดจบเอง'
              : session.game.deckExhaustion === 'reshuffle'
                ? 'เมื่อการ์ดหมด ระบบจะสับชุดใหม่โดยไม่ซ้ำภายในแต่ละชุด'
                : 'เมื่อใช้การ์ดครบชุด เกมจะจบโดยไม่สุ่มการ์ดซ้ำ'}</li>
          </ul>
        </div>
        <div className="gameplay-actions">
          <button className="game-primary-button" type="button" onClick={onStart}>เริ่มเกม!</button>
          <button className="game-secondary-button" type="button" onClick={onOtherGame}>เลือกเกมอื่น</button>
        </div>
      </section>
    );
  }

  if (session.phase === 'ended') {
    const exhausted = session.endReason === 'deck-exhausted';
    return (
      <section className="gameplay-screen game-ended-screen" aria-labelledby="game-ended-title">
        {isDevPreview ? <p className="dev-preview-label">DEV PREVIEW · ข้อมูลจำลอง ไม่ใช่เกมจริง</p> : null}
        <div className="game-ended-mark" aria-hidden="true">✓</div>
        <p className="eyebrow"><span className="eyebrow-mark" /> จบรอบการเล่น</p>
        <h1 id="game-ended-title">{exhausted ? 'ใช้การ์ดครบชุดแล้ว!' : 'จบเกมแล้ว!'}</h1>
        <p className="game-ended-description">{exhausted
          ? 'คุณเปิดการ์ดครบทุกใบในชุดนี้แล้ว'
          : 'เกมนี้จบลงตามที่ผู้เล่นเลือก'}</p>
        <div className="gameplay-actions">
          <button className="game-primary-button" type="button" onClick={onRestart}>เล่นเกมนี้อีกครั้ง</button>
          <button className="game-secondary-button" type="button" onClick={onOtherGame}>เลือกเกมอื่น</button>
          <button className="game-text-button" type="button" onClick={onHome}>กลับหน้าแรก</button>
        </div>
      </section>
    );
  }

  if (session.game.mechanic === 'wheel') {
    const spinning = session.phase === 'wheel-spinning';
    const waiting = session.phase === 'wheel-result-delay';
    const resultReady = session.phase === 'wheel-result' && card !== null;
    const canSpin = session.phase === 'wheel-ready' || session.phase === 'wheel-result';
    const duration = session.wheelSpinDurationMs ?? 10_000;
    const centerLabel = spinning ? 'กำลังหมุน' : waiting ? 'กำลังเปิด' : resultReady ? 'หมุนอีกครั้ง' : 'หมุนเลย';
    const centerAriaLabel = canSpin
      ? resultReady ? 'หมุนวงล้ออีกครั้ง' : 'เริ่มหมุนวงล้อ'
      : spinning ? 'วงล้อกำลังหมุน' : 'กำลังสุ่มคำสั่ง';

    return (
      <section className="gameplay-screen playing-screen wheel-game-screen" aria-label={`${session.game.name} — วงล้อสุ่ม 8 หมวดหมู่`}>
        <div className="playing-toolbar">
          <div>
            <p className="playing-game-name">{session.game.name}</p>
            <p className="playing-progress">หมุนแล้ว {session.cardsPlayed} ครั้ง · สุ่มซ้ำได้</p>
          </div>
          <button ref={endGameTriggerRef} className="end-game-button" type="button" onClick={() => setEndConfirmationOpen(true)}>จบเกม</button>
        </div>
        {isDevPreview ? <p className="dev-preview-label">DEV PREVIEW · ข้อมูลจำลอง ไม่ใช่เกมจริง</p> : null}

        <div className="wheel-play-layout">
          <div className="wheel-main">
            <fieldset className="wheel-stage">
              <legend className="sr-only">วงล้อสุ่ม 8 หมวดหมู่</legend>
              <span className="wheel-pointer" aria-hidden="true">▼</span>
              <div
                className="wheel-disc"
                aria-hidden="true"
                onTransitionRun={handleWheelTransitionRun}
                onTransitionEnd={handleWheelTransitionEnd}
                onTransitionCancel={handleWheelTransitionCancel}
                style={{
                  transform: `rotate(${session.wheelRotationDegrees}deg)`,
                  transitionDuration: `${duration}ms`,
                }}
              >
                {session.wheelCategories.map((category, index) => {
                  const angle = index * 45;
                  const labelLayout = getWheelLabelLayout(category.label);
                  const labelRotation = getWheelLabelRotation(angle);
                  const labelStyle = {
                    transform: `translate(-50%,-50%) rotate(${angle}deg) translateY(var(--wheel-label-offset)) rotate(${labelRotation - angle}deg)`,
                  } as CSSProperties;

                  return (
                    <span className="wheel-label" key={category.categoryId} style={labelStyle}>
                      {labelLayout.text}
                    </span>
                  );
                })}
              </div>
              <button className={`wheel-center-button ${spinning ? 'is-spinning' : ''}`}
                type="button" disabled={!canSpin} onClick={onSpinWheel}
                aria-label={centerAriaLabel} title={centerAriaLabel}>
                <span className="wheel-center-icon" aria-hidden="true">↻</span>
                <span className="wheel-center-label">{centerLabel}</span>
              </button>
            </fieldset>
            <p className="wheel-status" role="status" aria-live="polite">
              {spinning
                ? 'วงล้อกำลังหมุน...'
                : waiting
                  ? `หยุดที่ “${session.wheelSelectedCategory?.label ?? 'หมวดที่สุ่มได้'}” แล้ว · กำลังเปิดคำสั่ง`
                  : resultReady
                    ? `ผลสุ่มจากหมวด “${session.wheelSelectedCategory?.label ?? 'ผลลัพธ์'}”`
                    : 'แตะวงกลมตรงกลางวงล้อเพื่อเริ่มสุ่ม'}
            </p>
          </div>

          <div className={`wheel-result-area ${resultReady && card && session.wheelSelectedCategory ? 'has-result' : 'is-empty'}`}>
            {resultReady && card && session.wheelSelectedCategory ? (
              <article className={`playing-card wheel-result-card ${displayMode === 'tv' ? 'playing-card--tv' : ''}`}>
                <div className="playing-card-meta">
                  <span>{session.wheelSelectedCategory.label}</span>
                  <span>ระดับ {card.intensityLevel}</span>
                </div>
                <h1 id="current-game-title">{instruction}</h1>
                <p className="game-card-prompt">{card.prompt}</p>
                <div className="game-card-extra">
                  <p><strong>กติกาการข้าม:</strong> {getSkipDisplayText(card.skip)}</p>
                  <p><strong>ผลเมื่อข้าม:</strong> {getPenaltyDisplayText(card.penaltyText)}</p>
                </div>
              </article>
            ) : (
              <aside className="wheel-result-placeholder" aria-hidden="true">
                <span className="wheel-result-kicker">NEXT CHALLENGE</span>
                <strong>{session.cardsPlayed === 0 ? 'พร้อมสุ่มภารกิจแรก' : 'พร้อมสำหรับรอบถัดไป'}</strong>
                <p>ผลลัพธ์ที่สุ่มได้จะแสดงตรงนี้ทันที ไม่ต้องเลื่อนลงไปหา</p>
              </aside>
            )}
          </div>
        </div>

        {endConfirmationOpen ? (
          <div className="game-confirm-overlay" role="presentation">
            <section className="game-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="end-confirm-title">
              <h2 id="end-confirm-title">ต้องการจบเกมหรือไม่?</h2>
              <p>วงล้อจะหยุดทันทีและสิ้นสุดการเล่นรอบนี้</p>
              <div className="game-confirm-actions">
                <button ref={endConfirmationFirstButtonRef} className="game-secondary-button" type="button" onClick={() => { setEndConfirmationOpen(false); window.setTimeout(() => endGameTriggerRef.current?.focus(), 0); }}>เล่นต่อ</button>
                <button className="game-danger-button" type="button" onClick={() => { setEndConfirmationOpen(false); onEnd(); }}>ยืนยันจบเกม</button>
              </div>
            </section>
          </div>
        ) : null}
      </section>
    );
  }

  if (!card) {
    return (
      <section className="gameplay-screen" role="alert">
        <h1>ไม่พบการ์ดปัจจุบัน</h1>
        <p>กลับไปเลือกเกมแล้วลองเริ่มใหม่อีกครั้ง</p>
        <button className="game-secondary-button" type="button" onClick={onOtherGame}>กลับไปเลือกเกม</button>
      </section>
    );
  }

  const showContinue = session.phase === 'playing' ||
    session.phase === 'vote-result-waiting' ||
    session.phase === 'challenge-timeout-waiting' ||
    (session.phase === 'challenge-ready' && !card.hasTimer);

  return (
    <section className="gameplay-screen playing-screen" aria-labelledby="current-game-title">
      <div className="playing-toolbar">
        <div>
          <p className="playing-game-name">{session.game.name}</p>
          <p className="playing-progress">ชุดที่ {session.cycleNumber} · การ์ด {session.cardsPlayedInCycle}/{session.cards.length}</p>
        </div>
        <button ref={endGameTriggerRef} className="end-game-button" type="button" onClick={() => setEndConfirmationOpen(true)}>จบเกม</button>
      </div>

      {isDevPreview ? <p className="dev-preview-label">DEV PREVIEW · ข้อมูลจำลอง ไม่ใช่เกมจริง</p> : null}

      <article className={[
        'playing-card',
        isSecret ? 'playing-card--secret' : '',
        displayMode === 'tv' ? 'playing-card--tv' : '',
        card.gameType === 'โหวต' ? 'playing-card--vote' : '',
        card.gameType === 'ภารกิจ' ? 'playing-card--challenge' : '',
      ].filter(Boolean).join(' ')}>
        <div className="playing-card-meta">
          <span>{card.gameType}</span><span>ระดับ {card.intensityLevel}</span>
          {isSecret ? <span className="secret-chip">การ์ดลับ</span> : null}
        </div>
        <h1 id="current-game-title">
          {card.gameType === 'โหวต' ? 'คำถามโหวตทั้งวง' : card.gameType === 'ภารกิจ' ? 'ภารกิจของวง' : isSecret ? 'การ์ดลับของวง' : 'ทำตามโจทย์นี้!'}
        </h1>

        {isSecret && displayMode === 'mobile' ? (
          <SecretCardContent key={card.cardId} instruction={instruction} prompt={card.prompt} />
        ) : (
          <div className="game-card-content">
            <p className="game-card-instruction">{instruction}</p>
            <p className="game-card-prompt">{card.prompt}</p>
          </div>
        )}

        <div className="game-card-extra">
          <p><strong>กติกาการข้าม:</strong> {getSkipDisplayText(card.skip)}</p>
          <p><strong>บทลงโทษตามกติกา:</strong> {getPenaltyDisplayText(card.penaltyText)}</p>
        </div>
      </article>

      {session.phase === 'vote-countdown' ? (
        <section className="mechanic-status-panel vote-countdown-panel" aria-live="off" aria-label="กำลังนับถอยหลัง">
          <p>เตรียมตัวให้พร้อม</p>
          <strong>{remainingSeconds ?? 3}</strong>
          <span>กำลังนับถอยหลัง</span>
        </section>
      ) : null}

      {session.phase === 'vote-result-waiting' ? (
        <section className="mechanic-status-panel vote-result-panel" aria-live="assertive">
          <strong>ชี้เลย!</strong>
          <span>ทุกคนชี้พร้อมกัน แล้วกดไปต่อเมื่อพร้อม</span>
        </section>
      ) : null}

      {session.phase === 'challenge-ready' && isTimedChallenge ? (
        <section className="mechanic-status-panel challenge-ready-panel" aria-live="polite">
          <strong>{card.timerSeconds} วินาที</strong>
          <span>กดปุ่มเมื่อทุกคนพร้อมเริ่มภารกิจ</span>
        </section>
      ) : null}

      {session.phase === 'challenge-ready' && !isTimedChallenge ? (
        <section className="mechanic-status-panel challenge-ready-panel" aria-live="polite">
          <strong>ภารกิจทั่วไป</strong>
          <span>ทำภารกิจให้เสร็จ แล้วกดไปต่อเมื่อทุกคนพร้อม</span>
        </section>
      ) : null}

      {session.phase === 'challenge-running' ? (
        <section className="mechanic-status-panel challenge-running-panel" aria-live="off" aria-label="ตัวจับเวลาภารกิจ">
          <span>กำลังทำภารกิจ</span>
          <strong>{remainingSeconds ?? 0}</strong>
          <span>วินาที</span>
        </section>
      ) : null}

      {session.phase === 'challenge-timeout-waiting' ? (
        <section className="mechanic-status-panel challenge-timeout-panel" aria-live="assertive">
          <strong>หมดเวลา!</strong>
          <span>หยุดภารกิจและสรุปผลร่วมกัน จากนั้นกดไปต่อ</span>
        </section>
      ) : null}

      <div className="gameplay-actions playing-actions">
        {session.phase === 'challenge-ready' && isTimedChallenge ? (
          <button className="game-primary-button" type="button" onClick={onStartChallengeTimer}>เริ่มจับเวลา!</button>
        ) : null}
        {showContinue ? (
          <button className="game-primary-button" type="button" onClick={onContinue}>ไปต่อ!</button>
        ) : null}
      </div>

      {endConfirmationOpen ? (
        <div className="game-confirm-overlay" role="presentation">
          <section className="game-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="end-confirm-title">
            <h2 id="end-confirm-title">ต้องการจบเกมหรือไม่?</h2>
            <p>การจบเกมจะสิ้นสุดชุดการเล่นปัจจุบัน</p>
            <div className="game-confirm-actions">
              <button ref={endConfirmationFirstButtonRef} className="game-secondary-button" type="button" onClick={() => { setEndConfirmationOpen(false); window.setTimeout(() => endGameTriggerRef.current?.focus(), 0); }}>เล่นต่อ</button>
              <button className="game-danger-button" type="button" onClick={() => { setEndConfirmationOpen(false); onEnd(); }}>ยืนยันจบเกม</button>
            </div>
          </section>
        </div>
      ) : null}
    </section>
  );
}
