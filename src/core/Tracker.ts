import type { WatchInterval } from '../types/database';
import type { TrackerAction } from '../types/tracker';
import type { TwitchPageState } from '../types/twitch';
import { tx } from './Database';
import { getOptions } from './Options';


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

  private static closeInterval ( interval: WatchInterval, ts: number, maxAge: number ) : void {
    const end = ts - interval.checkpoint > maxAge ? interval.checkpoint : ts;
    interval.end = end, interval.checkpoint = end;
  }

  private static getOpenInterval ( intervals: WatchInterval[], streamerId: number ) : WatchInterval | undefined {
    return intervals.filter( item => item.streamerId === streamerId && item.end === undefined )
      .sort( ( a, b ) => b.start - a.start )[ 0 ];
  }

  private static getRecentInterval ( intervals: WatchInterval[], streamerId: number, ts: number, reuseWindow: number ) : WatchInterval | undefined {
    return intervals.filter( item => item.streamerId === streamerId && item.end !== undefined && ts >= item.end &&
      ts - item.end <= reuseWindow ).sort( ( a, b ) => ( b.end ?? 0 ) - ( a.end ?? 0 ) )[ 0 ];
  }

  private static async transaction ( action: TrackerAction ) : Promise< void > {
    return tx( [ 'streamers', 'intervals', 'activeTabs' ], 'readwrite', ( tx, done ) => {
      const streamerStore = tx.objectStore( 'streamers' ), streamers = streamerStore.getAll();
      const intervalStore = tx.objectStore( 'intervals' ), intervals = intervalStore.getAll();
      const tabStore = tx.objectStore( 'activeTabs' ), tabs = tabStore.getAll();
      let count = 0;

      const finish = () => ++count === 3 && action( {
        streamers: streamers.result, intervals: intervals.result,
        tabs: tabs.result, streamerStore, intervalStore, tabStore
      }, () => done( undefined ), tx );

      streamers.onsuccess = finish;
      intervals.onsuccess = finish;
      tabs.onsuccess = finish;
    } );
  }

  public static async update ( tabId: number, state: TwitchPageState | null ) : Promise< void > {
    const { checkpointInterval, checkpointTolerance, intervalReuseWindow } = await getOptions();
    const maxAge = checkpointInterval + checkpointTolerance, ts = Date.now(), online = this.isOnline( state );

    return this.transaction( ( { streamers, intervals, tabs, streamerStore, intervalStore, tabStore }, done ) => {
      const apply = ( streamerId?: number ) => {
        const c = tabs.find( tab => tab.tabId === tabId ), closeIds = new Set< number >();
        if ( c && ( ! online || c.streamerId !== streamerId ) ) tabStore.delete( tabId ), closeIds.add( c.streamerId );
        if ( ! online && streamerId !== undefined ) closeIds.add( streamerId );

        closeIds.forEach( id => {
          if ( tabs.some( tab => tab.tabId !== tabId && tab.streamerId === id ) ) return;

          const interval = this.getOpenInterval( intervals, id );
          if ( interval ) this.closeInterval( interval, ts, maxAge ), intervalStore.put( interval );
        } );

        if ( ! online || streamerId === undefined ) { done(); return }
        tabStore.put( { tabId, streamerId } );
        let interval = this.getOpenInterval( intervals, streamerId );

        if ( interval && ts - interval.checkpoint > maxAge ) {
          this.closeInterval( interval, ts, maxAge );
          intervalStore.put( interval );
          interval = undefined;
        }

        if ( interval ) {
          interval.checkpoint = ts;
          intervalStore.put( interval );
          done();

          return;
        }

        const recent = this.getRecentInterval( intervals, streamerId, ts, intervalReuseWindow );
        if ( recent ) recent.end = undefined, recent.checkpoint = ts, intervalStore.put( recent );
        else intervalStore.add( { streamerId, start: ts, checkpoint: ts } );

        done();
      };

      const identity = state?.type === 'channel' ? state.streamer : null;
      const streamer = identity ? streamers.find( ( { twitchId } ) => twitchId === identity.twitchId ) : undefined;
      if ( ! identity ) { apply(); return }

      if ( streamer ) {
        const updated = { ...streamer, ...identity, lastSeen: ts };

        if ( streamer.login !== identity.login ) updated.aliases = [
          ...new Set( [ ...( streamer.aliases ?? [] ), streamer.login ] )
        ].filter( login => login !== identity.login );

        streamerStore.put( updated );
        apply( streamer.id );

        return;
      }

      if ( ! online ) { apply(); return }

      const request = streamerStore.add( { ...identity, createdAt: ts, lastSeen: ts } );
      request.onsuccess = () => apply( Number( request.result ) );
    } );
  }

  public static async cleanup () : Promise< void > {
    const { checkpointInterval, checkpointTolerance } = await getOptions();
    const maxAge = checkpointInterval + checkpointTolerance, ts = Date.now();
    const browserTabs = await browser.tabs.query( {} );
    const tabLogins = new Map< number, string >();

    browserTabs.forEach( ( { id, url } ) => {
      if ( id === undefined ) return;

      const login = this.getChannelLogin( url );
      if ( login ) tabLogins.set( id, login );
    } );

    return this.transaction( ( { streamers, intervals, tabs, intervalStore, tabStore }, done ) => {
      const streamerLogins = new Map< number, string[] >();
      let login: string | undefined;

      streamers.forEach( ( { id, login, aliases } ) => streamerLogins.set( id, [ login, ...( aliases ?? [] ) ]
        .map( login => login.toLowerCase() ) ) );

      const activeTabs = tabs.filter( ( { tabId, streamerId } ) => ( login = tabLogins.get( tabId ) ) !== undefined &&
        streamerLogins.get( streamerId )?.includes( login ) === true );

      const activeTabIds = new Set( activeTabs.map( ( { tabId } ) => tabId ) );
      const activeStreamers = new Set( activeTabs.map( ( { streamerId } ) => streamerId ) );

      tabs.forEach( ( { tabId } ) => ! activeTabIds.has( tabId ) && tabStore.delete( tabId ) );
      intervals.forEach( i => i.end === undefined && ( ts - i.checkpoint > maxAge ||
        ! activeStreamers.has( i.streamerId ) ) && intervalStore.put( { ...i, end: i.checkpoint } ) );

      done();
    } );
  }
}


export const cleanup = () => Tracker.cleanup();
