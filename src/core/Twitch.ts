import type { TwitchPageStateListener } from '../types/twitch';


export class Twitch {
  public constructor ( private readonly action: TwitchPageStateListener ) {}
}
