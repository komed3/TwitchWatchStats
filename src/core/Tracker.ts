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

  public static async update ( tabId: number, state: TwitchPageState | null ) : Promise< void > {
    const ts = Date.now(), online = this.isOnline( state );
    const db = await useDb();

    return db.tx( [ 'streamers', 'intervals', 'activeTabs' ], 'readwrite', ( tx, done ) => {
      const streamerStore = tx.objectStore( 'streamers' ), streamers = streamerStore.getAll();
      const intervalStore = tx.objectStore( 'intervals' ), intervals = intervalStore.getAll();
      const tabStore = tx.objectStore( 'activeTabs' ), tabs = tabStore.getAll();
      let count = 0;

      const apply = ( streamerId?: number ) => {};

      const finish = () => {
        if ( ++count !== 3 ) return;
      };

      streamers.onsuccess = finish;
      intervals.onsuccess = finish;
      tabs.onsuccess = finish;
    } );
  }

  public static async cleanup () : Promise< void > {
    const ts = Date.now(), db = await useDb();
    const browserTabs = await browser.tabs.query( {} );
    const tabIds = new Set( browserTabs.map( ( { id } ) => id ) );

    return db.tx( [ 'intervals', 'activeTabs' ], 'readwrite', ( tx, done ) => {
      const intervalStore = tx.objectStore( 'intervals' ), intervals = intervalStore.getAll();
      const tabStore = tx.objectStore( 'activeTabs' ), tabs = tabStore.getAll();
      let count = 0;

      const finish = () => {
        if ( ++count !== 2 ) return;

        const activeTabs = tabs.result.filter( ( { tabId } ) => tabIds.has( tabId ) );
        const activeStreamers = new Set( activeTabs.map( ( { streamerId } ) => streamerId ) );

        tabs.result.forEach( ( { tabId } ) => { if ( ! tabIds.has( tabId ) ) tabStore.delete( tabId ) } );

        intervals.result.forEach( interval => {
          if ( interval.end !== undefined ) return;

          if ( ts - interval.checkpoint > CHECKPOINT_MAX_AGE || ! activeStreamers.has( interval.streamerId ) )
            intervalStore.put( { ...interval, end: interval.checkpoint } );
        } );

        done( undefined );
      };

      intervals.onsuccess = finish;
      tabs.onsuccess = finish;
    } );
  }
}


export const cleanup = async () => Tracker.cleanup();
