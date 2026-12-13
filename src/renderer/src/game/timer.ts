export class GameTimer {
  private timeLeft: number;
  private readonly totalDuration: number;
  private isRunning: boolean = false;

  constructor(durationSeconds: number = 600) {
    this.totalDuration = durationSeconds;
    this.timeLeft = durationSeconds;
  }

  public start(): void {
    this.isRunning = true;
  }

  public pause(): void {
    this.isRunning = false;
  }

  public reset(): void {
    this.timeLeft = this.totalDuration;
    this.isRunning = false;
  }

  public update(deltaTime: number): void {
    if (!this.isRunning || this.timeLeft <= 0) return;
    this.timeLeft = Math.max(0, this.timeLeft - deltaTime);
  }

  public getTimeLeft(): number {
    return this.timeLeft;
  }

  public isUrgentPhase(): boolean {
    return this.timeLeft > 0 && this.timeLeft <= 60;
  }

  public isFinished(): boolean {
    return this.timeLeft <= 0;
  }

  public getFormattedTime(): string {
    const minutes = Math.floor(this.timeLeft / 60);
    const seconds = Math.floor(this.timeLeft % 60);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
}
