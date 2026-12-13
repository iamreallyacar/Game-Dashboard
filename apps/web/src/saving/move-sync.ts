import { ApiError, describeError, NetworkError } from '../api/api-request.js';
import type { SaveMoveOptions } from '../games/browser-game.js';

export type SaveStatus =
  | { readonly kind: 'saved' }
  | { readonly kind: 'saving' }
  | { readonly kind: 'retrying'; readonly message: string }
  | { readonly kind: 'opened-elsewhere' }
  | { readonly kind: 'save-gone' }
  | { readonly kind: 'out-of-sync'; readonly message: string };

export type SendMove = (move: unknown, moveNumber: number) => Promise<unknown>;
export type SaveStatusListener = (status: SaveStatus) => void;

export const RETRY_DELAYS_MS = [1000, 2000, 5000, 10000] as const;
const LAST_RETRY_DELAY_MS = RETRY_DELAYS_MS[RETRY_DELAYS_MS.length - 1] ?? 10000;

function isWorthRetrying(error: unknown): boolean {
  return error instanceof NetworkError || (error instanceof ApiError && error.status >= 500);
}

interface PendingMove {
  readonly move: unknown;
  readonly endsGame: boolean;
}

export class MoveSync {
  private readonly pendingMoves: PendingMove[] = [];
  private isSending = false;
  private isStopped = false;
  private isFinishingUnwatched = false;
  private failedAttempts = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private status: SaveStatus = { kind: 'saved' };

  constructor(
    private readonly sendMove: SendMove,
    private nextMoveNumber: number,
    private readonly onStatusChange: SaveStatusListener,
  ) {}

  get hasUnsavedMoves(): boolean {
    return this.pendingMoves.length > 0;
  }

  saveMove(move: unknown, options?: SaveMoveOptions): void {
    if (this.isStopped || this.isFinishingUnwatched) {
      return;
    }
    this.pendingMoves.push({ move, endsGame: options?.endsGame === true });
    if (!this.isSending && this.retryTimer === null) {
      void this.sendNextMove();
    }
  }

  finishPendingMoves(): void {
    this.isFinishingUnwatched = true;
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
      void this.sendNextMove();
    }
  }

  stop(): void {
    this.isStopped = true;
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  private hasStopped(): boolean {
    return this.isStopped;
  }

  private setStatus(status: SaveStatus): void {
    const isRepeat =
      status.kind === this.status.kind && (status.kind === 'saving' || status.kind === 'saved');
    this.status = status;
    if (!isRepeat && !this.isFinishingUnwatched) {
      this.onStatusChange(status);
    }
  }

  private async sendNextMove(): Promise<void> {
    const [pending] = this.pendingMoves;
    if (this.isStopped || pending === undefined) {
      return;
    }
    this.isSending = true;
    if (this.failedAttempts === 0) {
      this.setStatus({ kind: 'saving' });
    }
    try {
      await this.sendMove(pending.move, this.nextMoveNumber);
    } catch (error) {
      this.isSending = false;
      this.handleFailedSave(error, pending);
      return;
    }
    this.isSending = false;
    this.failedAttempts = 0;
    this.pendingMoves.shift();
    this.nextMoveNumber++;
    if (this.hasStopped()) {
      return;
    }
    if (this.pendingMoves.length === 0) {
      this.setStatus({ kind: 'saved' });
      return;
    }
    await this.sendNextMove();
  }

  private handleFailedSave(error: unknown, pending: PendingMove): void {
    if (this.isStopped) {
      return;
    }
    if (this.isFinishingUnwatched) {
      this.stop();
      return;
    }
    if (isWorthRetrying(error)) {
      const delay = RETRY_DELAYS_MS[this.failedAttempts] ?? LAST_RETRY_DELAY_MS;
      this.failedAttempts++;
      this.setStatus({ kind: 'retrying', message: describeError(error) });
      this.retryTimer = setTimeout(() => {
        this.retryTimer = null;
        void this.sendNextMove();
      }, delay);
      return;
    }
    if (error instanceof ApiError && error.errorCode === 'save-gone') {
      if (pending.endsGame && this.failedAttempts > 0) {
        this.failedAttempts = 0;
        this.pendingMoves.shift();
        this.nextMoveNumber++;
        if (this.hasStopped()) {
          return;
        }
        if (this.pendingMoves.length === 0) {
          this.setStatus({ kind: 'saved' });
          return;
        }
        void this.sendNextMove();
        return;
      }
      this.stop();
      this.setStatus({ kind: 'save-gone' });
      return;
    }
    this.stop();
    if (error instanceof ApiError && error.errorCode === 'opened-elsewhere') {
      this.setStatus({ kind: 'opened-elsewhere' });
    } else {
      this.setStatus({ kind: 'out-of-sync', message: describeError(error) });
    }
  }
}
