export type TwitchPageType = 'channel' | 'vod' | 'other';

export interface StreamerIdentity {
  twitchId: string | null;
  login: string;
  displayName: string | null;
}

export interface TwitchPageState {
  type: TwitchPageType;
  streamer: StreamerIdentity | null;
  isLive: boolean;
  video: HTMLVideoElement | null;
}
