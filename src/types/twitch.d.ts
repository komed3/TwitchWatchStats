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

export interface ReactFiber {
  child?: ReactFiber | null;
  sibling?: ReactFiber | null;
  pendingProps?: unknown;
  memoizedProps?: unknown;
}

export interface ReactFiberNode {
  fiber: ReactFiber;
  depth: number;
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
  user?: IdentityCandidate;
}
