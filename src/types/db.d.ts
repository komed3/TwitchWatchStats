export interface Streamer {
  id: number;
  twitchId: string;
  login: string;
  displayName: string;
  aliases?: string[];
  createdAt: number;
  lastSeen: number;
}

export interface WatchInterval {
  id: number;
  streamerId: number;
  start: number;
  end?: number;
  checkpoint: number;
}
