import type { TwitchPageState } from './twitch';


export interface TwitchStateMessage {
  type: 'twitch-state';
  state: TwitchPageState;
}
