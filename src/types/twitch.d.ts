export type TwitchPageType = 'channel' | 'vod' | 'other';
export type ChannelStatus = 'live' | 'offline' | 'unknown';
export type PlayerStatus = 'playing' | 'waiting' | 'seeking' | 'paused' | 'ended' | 'absent' | 'unknown';
export type ConnectionStatus = 'stable' | 'disrupted' | 'unknown';

export interface TwitchPageInfo {
  type: TwitchPageType;
  login: string | null;
}

export interface StreamerIdentity {
  twitchId: string;
  login: string;
  displayName: string;
}

export interface TwitchUserState {
  identity: StreamerIdentity;
  channelStatus: ChannelStatus;
  streamId: string | null;
}

export interface TwitchChannelState {
  streamer: StreamerIdentity | null;
  channelStatus: ChannelStatus;
  streamId: string | null;
}

export interface TwitchPageState {
  type: TwitchPageType;
  login: string | null;
  streamer: StreamerIdentity | null;
  channelStatus: ChannelStatus;
  streamId: string | null;
  playerStatus: PlayerStatus;
  connectionStatus: ConnectionStatus;
  hasPlayer: boolean;
}

export type TwitchPageStateListener = ( state: TwitchPageState ) => void;

export interface TwitchElement extends HTMLElement {
  wrappedJSObject?: HTMLElement;
}

export interface ReactFiber {
  return?: ReactFiber | null;
  pendingProps?: unknown;
  memoizedProps?: unknown;
}
