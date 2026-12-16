import type { WatchInterval } from '../types/database';
import type { TwitchPageState } from '../types/twitch';
import { CHECKPOINT_MAX_AGE, INTERVAL_REUSE_WINDOW } from './const';
import { useDb } from './Database';


export class Tracker {
  private static isOnline ( state: TwitchPageState | null ) : boolean {
    return !! state && state.type === 'channel' && !! state.streamer?.twitchId && state.channelStatus === 'live' &&
      [ 'playing', 'waiting', 'seeking' ].includes( state.playerStatus );
  }

  private static getChannelLogin ( url?: string ) : string | undefined {
    if ( ! url ) return;

    try {
      const { hostname, pathname } = new URL( url );
      if ( hostname !== 'twitch.tv' && ! hostname.endsWith( '.twitch.tv' ) ) return;

      const login = pathname.split( '/' ).filter( Boolean )[ 0 ]?.toLowerCase();
      return login && /^[a-z0-9_]+$/.test( login ) ? login : undefined;
    } catch { return }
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

      const apply = ( streamerId?: number ) => {
        const c = tabs.result.find( tab => tab.tabId === tabId ), closeIds = new Set< number >();
        if ( c && ( ! online || c.streamerId !== streamerId ) ) tabStore.delete( tabId ), closeIds.add( c.streamerId );
        if ( ! online && streamerId !== undefined ) closeIds.add( streamerId );

        closeIds.forEach( id => {
          if ( tabs.result.some( tab => tab.tabId !== tabId && tab.streamerId === id ) ) return;

          const interval = intervals.result
            .filter( item => item.streamerId === id && item.end === undefined )
            .sort( ( a, b ) => b.start - a.start )[ 0 ];

          if ( interval ) {
            this.closeInterval( interval, ts );
            intervalStore.put( interval );
          }
        } );

        if ( ! online || streamerId === undefined ) { done( undefined ); return }
        tabStore.put( { tabId, streamerId } );

        let interval = intervals.result
          .filter( item => item.streamerId === streamerId && item.end === undefined )
          .sort( ( a, b ) => b.start - a.start )[ 0 ];

        if ( interval && ts - interval.checkpoint > CHECKPOINT_MAX_AGE ) {
          this.closeInterval( interval, ts );
          intervalStore.put( interval );
          interval = undefined;
        }

        if ( interval ) {
          interval.checkpoint = ts;
          intervalStore.put( interval );
          done( undefined );

          return;
        }

        const recent = intervals.result.filter( item =>
          item.streamerId === streamerId && item.end !== undefined &&
          ts >= item.end && ts - item.end <= INTERVAL_REUSE_WINDOW
        ).sort( ( a, b ) => b.end! - a.end! )[ 0 ];

        if ( recent ) recent.end = undefined, recent.checkpoint = ts, intervalStore.put( recent );
        else intervalStore.add( { streamerId, start: ts, checkpoint: ts } );

        done( undefined );
      };

      const finish = () => {
        if ( ++count !== 3 ) return;

        const identity = state?.type === 'channel' ? state.streamer : null;
        const streamer = identity ? streamers.result.find( ( { twitchId } ) => twitchId === identity.twitchId ) : undefined;
        if ( ! identity ) { apply(); return }

        if ( streamer ) {
          const updated = { ...streamer, login: identity.login, displayName: identity.displayName, lastSeen: ts };

          if ( streamer.login !== identity.login ) updated.aliases = [
            ...new Set( [ ...( streamer.aliases ?? [] ), streamer.login ] )
          ].filter( login => login !== identity.login );

          streamerStore.put( updated );
          apply( streamer.id );

          return;
        }

        if ( ! online ) { apply(); return }

        const request = streamerStore.add( {
          twitchId: identity.twitchId, login: identity.login, displayName: identity.displayName,
          createdAt: ts, lastSeen: ts
        } );

        request.onsuccess = () => apply( request.result as number );
      };

      streamers.onsuccess = finish;
      intervals.onsuccess = finish;
      tabs.onsuccess = finish;
    } );
  }

  public static async cleanup () : Promise< void > {
    const ts = Date.now(), db = await useDb();
    const browserTabs = await browser.tabs.query( {} );
    const tabLogins = new Map< number, string >();

    browserTabs.forEach( ( { id, url } ) => {
      if ( id === undefined ) return;

      const login = this.getChannelLogin( url );
      if ( login ) tabLogins.set( id, login );
    } );

    return db.tx( [ 'streamers', 'intervals', 'activeTabs' ], 'readwrite', ( tx, done ) => {
      const streamerStore = tx.objectStore( 'streamers' ), streamers = streamerStore.getAll();
      const intervalStore = tx.objectStore( 'intervals' ), intervals = intervalStore.getAll();
      const tabStore = tx.objectStore( 'activeTabs' ), tabs = tabStore.getAll();
      let count = 0;

      const finish = () => {
        if ( ++count !== 3 ) return;

        const streamerLogins = new Map< number, string[] >();
        streamers.result.forEach( ( { id, login, aliases } ) =>
          streamerLogins.set( id, [ login, ...( aliases ?? [] ) ].map( login => login.toLowerCase() ) ) );

        const activeTabs = tabs.result.filter( ( { tabId, streamerId } ) => {
          const login = tabLogins.get( tabId );
          return login !== undefined && streamerLogins.get( streamerId )?.includes( login ) === true;
        } );

        const activeTabIds = new Set( activeTabs.map( ( { tabId } ) => tabId ) );
        const activeStreamers = new Set( activeTabs.map( ( { streamerId } ) => streamerId ) );
        tabs.result.forEach( ( { tabId } ) => { if ( ! activeTabIds.has( tabId ) ) tabStore.delete( tabId ) } );

        intervals.result.forEach( interval => {
          if ( interval.end !== undefined ) return;

          if ( ts - interval.checkpoint > CHECKPOINT_MAX_AGE || ! activeStreamers.has( interval.streamerId ) )
            intervalStore.put( { ...interval, end: interval.checkpoint } );
        } );

        done( undefined );
      };

      streamers.onsuccess = finish;
      intervals.onsuccess = finish;
      tabs.onsuccess = finish;
    } );
  }
}


export const cleanup = async () => Tracker.cleanup();
