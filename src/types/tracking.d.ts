import type { StreamerIdentity, TwitchPageType } from './twitch';


export interface TwitchTrackingState {
  type: TwitchPageType;
  streamer: StreamerIdentity | null;
  isLive: boolean;
  isPlaying: boolean;
  isBuffering: boolean;
  hasVideo: boolean;
}

export interface TwitchStateMessage {
  type: 'twitch-state';
  state: TwitchTrackingState;
}

export interface TwitchNavigationMessage {
  type: 'twitch-navigation' | 'twitch-sync';
}

export interface Streamer {
  id: string;
  twitchId: string | null;
  login: string;
  displayName: string | null;
}

export interface StreamerAlias {
  streamerId: string;
  login: string;
  displayName: string | null;
  firstSeenAt: number;
  lastSeenAt: number;
}

export interface WatchSession {
  id: string;
  streamerId: string;
  startedAt: number;
  endedAt: number;
  duration: number;
}

export interface ActiveWatchSession {
  streamerId: string;
  startedAt: number;
  lastSeenAt: number;
  tabIds: number[];
}

export interface ActiveTab {
  tabId: number;
  streamerId: string;
  updatedAt: number;
}
