export interface Streamer {
  readonly id: number;
  readonly twitchId: string;
  readonly login: string;
  readonly displayName: string;
  readonly aliases?: readonly string[];
  readonly createdAt: number;
  readonly lastSeen: number;
}
