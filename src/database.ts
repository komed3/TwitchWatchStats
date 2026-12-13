import type { ActiveSession, ActiveTab, Alias, DatabaseStore, DatabaseTransactionMode, IDatabase, Session, Streamer } from './types/database';


const DB_NAME = 'twitch-watch-stats@komed3';
const DB_VERSION = 3;

const STORES: readonly DatabaseStore[] = [ 'streamers', 'aliases', 'sessions', 'activeSessions', 'activeTabs' ];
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
    tx.onabort = () => reject( tx.error ?? new Error( 'Database transaction aborted.' ) );
    tx.onerror = () => reject( tx.error ?? new Error( 'Database transaction failed.' ) );
  } );
}
