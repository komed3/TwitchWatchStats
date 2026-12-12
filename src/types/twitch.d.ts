export type TwitchPageType = 'channel' | 'vod' | 'other';
export type TwitchPageStateListener = ( state: TwitchPageState ) => void;

export interface StreamerIdentity {
  twitchId: string | null;
  login: string;
  displayName: string | null;
}

export interface TwitchPageState {
  type: TwitchPageType;
  streamer: StreamerIdentity | null;
  isLive: boolean;
  isPlaying: boolean;
  isBuffering: boolean;
  video: HTMLVideoElement | null;
}

export interface TwitchElement extends HTMLElement {
  wrappedJSObject?: HTMLElement;
}

export interface ReactFiber {
  return?: ReactFiber | null;
  pendingProps?: unknown;
  memoizedProps?: unknown;
}

export interface IdentityCandidate {
  login?: string;
  userLogin?: string;
  channelLogin?: string;
  userID?: string | number;
  channelID?: string | number;
  id?: string | number;
  displayName?: string;
  formattedDisplayName?: string;
}
