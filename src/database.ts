import type { IDatabase } from './types/database';
import type { ActiveTab, ActiveWatchSession, Streamer, StreamerAlias, WatchSession } from './types/tracking';


const DB_NAME = 'twitch-watch-stats@komed3';
const DB_VERSION = 2;

let database: Promise< IDBDatabase > | null = null;


function request < T > ( source: IDBRequest< T > ) : Promise< T > {
  return new Promise( ( resolve, reject ) => {
    source.onsuccess = () => resolve( source.result );
    source.onerror = () => reject( source.error );
  } );
}


function transactionDone ( tx: IDBTransaction ) : Promise< void > {
  return new Promise( ( resolve, reject ) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject( tx.error );
    tx.onerror = () => reject( tx.error );
  } );
}
