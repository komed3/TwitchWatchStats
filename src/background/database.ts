import type { StreamerIdentity } from '../types/twitch';
import type { ActiveTab, ActiveWatchSession, Streamer, StreamerAlias, TwitchTrackingState, WatchSession } from '../types/tracking';


const DB_NAME = 'twitch-watch-stats@komed3';
const DB_VERSION = 1;

let database: Promise< IDBDatabase > | null = null;


function request < T > ( source: IDBRequest< T > ) : Promise< T > {
  return new Promise( ( resolve, reject ) => {
    source.onsuccess = () => resolve( source.result );
    source.onerror = () => reject( source.error );
  } );
}
