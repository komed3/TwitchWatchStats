import type { TwitchPageStateListener } from '../types/twitch';


export class Twitch {
  public static observe ( action: TwitchPageStateListener ) : () => void {
    return () => undefined;
  }
}
