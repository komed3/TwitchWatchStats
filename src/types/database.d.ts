export type DatabaseStore = 'streamers' | 'aliases' | 'sessions' | 'activeSessions' | 'activeTabs';
export type DatabaseTransactionMode = 'readonly' | 'readwrite';

export interface Streamer {
  readonly id: string;
  readonly twitchId: string;
  readonly login: string;
  readonly displayName: string;
  readonly createdAt: number;
  readonly updatedAt: number;
}

export interface Alias {
  readonly streamerId: string;
  readonly login: string;
  readonly createdAt: number;
  readonly lastSeenAt: number;
}

export interface Session {
  readonly id: string;
  readonly streamerId: string;
  readonly startedAt: number;
  readonly endedAt: number | null;
  readonly watchTime: number;
}

export interface ActiveSession {
  readonly streamerId: string;
  readonly sessionId: string;
  readonly startedAt: number;
}

export interface ActiveTab {
  readonly tabId: number;
  readonly streamerId: string;
  readonly sessionId: string;
  readonly joinedAt: number;
}
