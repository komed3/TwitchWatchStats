export type TwitchPageType = 'channel' | 'vod' | 'other';
export type ChannelStatus = 'live' | 'offline' | 'unknown';
export type PlayerStatus = 'playing' | 'waiting' | 'seeking' | 'paused' | 'ended' | 'absent' | 'unknown';
export type ConnectionStatus = 'stable' | 'disrupted' | 'unknown';

export interface TwitchElement extends HTMLElement {
  wrappedJSObject?: HTMLElement;
}

export interface ReactFiber {
  return?: ReactFiber | null;
  pendingProps?: unknown;
  memoizedProps?: unknown;
}

export type TwitchPageStateListener = ( state: TwitchPageState ) => void;
