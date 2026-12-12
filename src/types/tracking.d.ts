import type { StreamerIdentity, TwitchPageType } from './twitch';


export interface TwitchTrackingState {
  type: TwitchPageType;
  streamer: StreamerIdentity | null;
  isLive: boolean;
  isPlaying: boolean;
  isBuffering: boolean;
  hasVideo: boolean;
}
