import type { ActiveTab, DatabaseTransaction, Streamer, WatchInterval } from '../types/database';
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

  private static getOpenInterval ( intervals: WatchInterval[], streamerId: number ) : WatchInterval | undefined {
    return intervals.filter( item => item.streamerId === streamerId && item.end === undefined )
      .sort( ( a, b ) => b.start - a.start )[ 0 ];
  }

  private static getRecentInterval (
    intervals: WatchInterval[], streamerId: number, ts: number
  ) : WatchInterval | undefined {
    return intervals.filter( item =>
      item.streamerId === streamerId && item.end !== undefined &&
      ts >= item.end && ts - item.end <= INTERVAL_REUSE_WINDOW
    ).sort( ( a, b ) => ( b.end ?? 0 ) - ( a.end ?? 0 ) )[ 0 ];
  }

  private static async t (
    action: (
      data: { streamers: Streamer[]; intervals: WatchInterval[]; tabs: ActiveTab[] },
      tx: DatabaseTransaction, done: () => void
    ) => void
  ) : Promise< void > {
    const db = await useDb();

    return db.tx( [ 'streamers', 'intervals', 'activeTabs' ], 'readwrite', ( tx, done ) => {
      const streamers = tx.objectStore( 'streamers' ).getAll();
      const intervals = tx.objectStore( 'intervals' ).getAll();
      const tabs = tx.objectStore( 'activeTabs' ).getAll();
      let count = 0;

      const finish = () => {
        if ( ++count !== 3 ) return;

        action( {
          streamers: streamers.result,
          intervals: intervals.result,
          tabs: tabs.result
        }, tx, () => done( undefined ) );
      };

      streamers.onsuccess = finish;
      intervals.onsuccess = finish;
      tabs.onsuccess = finish;
    } );
  }

  public static async update ( tabId: number, state: TwitchPageState | null ) : Promise< void > {
    const ts = Date.now(), online = this.isOnline( state );

    return this.t( ( { streamers, intervals, tabs }, tx, done ) => {
      const streamerStore = tx.objectStore( 'streamers' );
      const intervalStore = tx.objectStore( 'intervals' );
      const tabStore = tx.objectStore( 'activeTabs' );

      const apply = ( streamerId?: number ) => {
        const current = tabs.find( tab => tab.tabId === tabId ), closeIds = new Set< number >();

        if ( current && ( ! online || current.streamerId !== streamerId ) )
          tabStore.delete( tabId ), closeIds.add( current.streamerId );

        if ( ! online && streamerId !== undefined ) closeIds.add( streamerId );

        closeIds.forEach( id => {
          if ( tabs.some( tab => tab.tabId !== tabId && tab.streamerId === id ) ) return;

          const interval = this.getOpenInterval( intervals, id );

          if ( interval ) {
            this.closeInterval( interval, ts );
            intervalStore.put( interval );
          }
        } );

        if ( ! online || streamerId === undefined ) { done(); return }

        tabStore.put( { tabId, streamerId } );

        let interval = this.getOpenInterval( intervals, streamerId );

        if ( interval && ts - interval.checkpoint > CHECKPOINT_MAX_AGE ) {
          this.closeInterval( interval, ts );
          intervalStore.put( interval );
          interval = undefined;
        }

        if ( interval ) {
          interval.checkpoint = ts;
          intervalStore.put( interval );
          done();

          return;
        }

        const recent = this.getRecentInterval( intervals, streamerId, ts );

        if ( recent ) recent.end = undefined, recent.checkpoint = ts, intervalStore.put( recent );
        else intervalStore.add( { streamerId, start: ts, checkpoint: ts } );

        done();
      };

      const identity = state?.type === 'channel' ? state.streamer : null;
      const streamer = identity ? streamers.find( ( { twitchId } ) => twitchId === identity.twitchId ) : undefined;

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

      request.onsuccess = () => apply( Number( request.result ) );
    } );
  }

  public static async cleanup () : Promise< void > {
    const ts = Date.now(), browserTabs = await browser.tabs.query( {} );
    const tabLogins = new Map< number, string >();

    browserTabs.forEach( ( { id, url } ) => {
      if ( id === undefined ) return;

      const login = this.getChannelLogin( url );
      if ( login ) tabLogins.set( id, login );
    } );

    return this.t( ( { streamers, intervals, tabs }, tx, done ) => {
      const intervalStore = tx.objectStore( 'intervals' );
      const tabStore = tx.objectStore( 'activeTabs' );

      const streamerLogins = new Map< number, string[] >();

      streamers.forEach( ( { id, login, aliases } ) =>
        streamerLogins.set( id, [ login, ...( aliases ?? [] ) ].map( login => login.toLowerCase() ) ) );

      const activeTabs = tabs.filter( ( { tabId, streamerId } ) => {
        const login = tabLogins.get( tabId );
        return login !== undefined && streamerLogins.get( streamerId )?.includes( login ) === true;
      } );

      const activeTabIds = new Set( activeTabs.map( ( { tabId } ) => tabId ) );
      const activeStreamers = new Set( activeTabs.map( ( { streamerId } ) => streamerId ) );

      tabs.forEach( ( { tabId } ) => {
        if ( ! activeTabIds.has( tabId ) ) tabStore.delete( tabId );
      } );

      intervals.forEach( interval => {
        if ( interval.end !== undefined ) return;

        if ( ts - interval.checkpoint > CHECKPOINT_MAX_AGE || ! activeStreamers.has( interval.streamerId ) )
          intervalStore.put( { ...interval, end: interval.checkpoint } );
      } );

      done();
    } );
  }
}


export const cleanup = async () => Tracker.cleanup();
