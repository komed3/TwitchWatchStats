import type { ActiveTab, Streamer, WatchInterval } from '../types/database';
import type { TwitchPageState } from '../types/twitch';
import { CHECKPOINT_MAX_AGE, INTERVAL_REUSE_WINDOW } from './const';
import { useDb } from './Database';


export class Tracker {
  private static isOnline ( state: TwitchPageState | null ) : boolean {
    return !! state && state.type === 'channel' && !! state.streamer?.twitchId && state.channelStatus === 'live' &&
      [ 'playing', 'waiting', 'seeking' ].includes( state.playerStatus );
  }

  private static closeInterval ( interval: WatchInterval, ts: number ) : void {
    const end = ts - interval.checkpoint > CHECKPOINT_MAX_AGE ? interval.checkpoint : ts;
    interval.end = end, interval.checkpoint = end;
  }
}
