import colors from 'colors/safe';

export class ProgressBar {
  private total = 100;

  private current = 0;

  private get enabled(): boolean {
    return Boolean(process.stdout.isTTY);
  }

  private get barLength(): number {
    const columns = process.stdout.columns ?? 80;
    // NOTE: 좁은 터미널에서 음수 길이로 RangeError가 나지 않도록 범위를 고정한다.
    return Math.max(10, Math.min(40, columns - 30));
  }

  init(): void {
    this.current = 0;
    this.update(0);
  }

  update(current: number): void {
    this.current = Math.max(0, Math.min(this.total, current));
    if (this.enabled) this.draw(this.current / this.total);
  }

  done(): void {
    this.update(this.total);
    if (this.enabled) process.stdout.write('\n');
  }

  private draw(progress: number): void {
    const filled = Math.round(progress * this.barLength);
    const bar = colors.green('█'.repeat(filled)) + colors.gray('░'.repeat(this.barLength - filled));
    process.stdout.clearLine(0);
    process.stdout.cursorTo(0);
    process.stdout.write(`진행률: [${bar}] ${(progress * 100).toFixed(0).padStart(3)}%`);
  }
}
