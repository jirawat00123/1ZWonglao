export type FullscreenEnterResult = 'entered' | 'already-active' | 'unsupported' | 'rejected';
export type FullscreenExitResult = 'exited' | 'already-inactive' | 'unsupported' | 'rejected';

export interface FullscreenElementLike {
  requestFullscreen?: () => Promise<void>;
}

export interface FullscreenDocumentLike {
  readonly fullscreenEnabled: boolean;
  readonly fullscreenElement: unknown;
  readonly documentElement: FullscreenElementLike;
  exitFullscreen?: () => Promise<void>;
}

function getBrowserDocument(): FullscreenDocumentLike | undefined {
  return typeof document === 'undefined' ? undefined : document;
}

export class FullscreenController {
  constructor(
    private readonly getDocument: () => FullscreenDocumentLike | undefined = getBrowserDocument,
  ) {}

  async enter(): Promise<FullscreenEnterResult> {
    const doc = this.getDocument();
    if (!doc) return 'unsupported';
    if (doc.fullscreenElement) return 'already-active';
    if (!doc.fullscreenEnabled || typeof doc.documentElement.requestFullscreen !== 'function') {
      return 'unsupported';
    }

    try {
      await doc.documentElement.requestFullscreen();
      return 'entered';
    } catch {
      return 'rejected';
    }
  }

  async exit(): Promise<FullscreenExitResult> {
    const doc = this.getDocument();
    if (!doc || !doc.fullscreenElement) return 'already-inactive';
    if (typeof doc.exitFullscreen !== 'function') return 'unsupported';

    try {
      await doc.exitFullscreen();
      return 'exited';
    } catch {
      return 'rejected';
    }
  }
}

export const fullscreenController = new FullscreenController();
