type LogContext = Record<string, unknown>;
type LogLevel = 'info' | 'warn' | 'error';

const PREFIX = '[1ZWonglao]';

function write(level: LogLevel, label: string, message: string, context?: LogContext): void {
  if (!import.meta.env.DEV) return;

  const output = `${PREFIX} [${label}] ${message}`;
  if (context) {
    console[level](output, context);
    return;
  }
  console[level](output);
}

export const devLog = {
  info(message: string, context?: LogContext): void {
    write('info', 'ข้อมูล', message, context);
  },
  warn(message: string, context?: LogContext): void {
    write('warn', 'คำเตือน', message, context);
  },
  error(message: string, context?: LogContext): void {
    write('error', 'ข้อผิดพลาด', message, context);
  },
};

export function logJsonParseError(fileName: string, error: unknown): void {
  devLog.error(`อ่านไฟล์ ${fileName} ไม่สำเร็จ: รูปแบบ JSON ไม่ถูกต้อง`, {
    fileName,
    error,
  });
}

export function logCardNotFound(cardId: string, gameId?: string): void {
  devLog.warn('ไม่พบการ์ดที่ร้องขอในคลังเนื้อหา', { cardId, gameId });
}

export function logNoPlayableCards(context: LogContext): void {
  devLog.warn('ไม่พบการ์ดที่เล่นได้หลังกรองโหมด จำนวนผู้เล่น และอุปกรณ์', context);
}