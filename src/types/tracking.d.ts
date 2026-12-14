import type { TwitchPageState } from './twitch';


export interface TabStats {
  streamerId: string;
  watching: boolean;
}

export interface TwitchStateMessage {
  type: 'twitch-state';
  state: TwitchPageState;
}
