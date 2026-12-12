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


function openDatabase () : Promise< IDBDatabase > {
  if ( database ) return database;

  database = new Promise( ( resolve, reject ) => {
    const opening = indexedDB.open( DB_NAME, DB_VERSION );

    opening.onupgradeneeded = () => {
      const db = opening.result;

      if ( ! db.objectStoreNames.contains( 'streamers' ) )
        db.createObjectStore( 'streamers', { keyPath: 'id' } ).createIndex( 'twitchId', 'twitchId' );

      if ( ! db.objectStoreNames.contains( 'aliases' ) ) {
        const store = db.createObjectStore( 'aliases', { keyPath: [ 'streamerId', 'login' ] } );
        store.createIndex( 'login', 'login' );
        store.createIndex( 'streamerId', 'streamerId' );
      }

      if ( ! db.objectStoreNames.contains( 'sessions' ) ) {
        const store = db.createObjectStore( 'sessions', { keyPath: 'id' } );
        store.createIndex( 'streamerId', 'streamerId' );
        store.createIndex( 'startedAt', 'startedAt' );
      }

      if ( ! db.objectStoreNames.contains( 'activeSessions' ) )
        db.createObjectStore( 'activeSessions', { keyPath: 'streamerId' } );

      if ( ! db.objectStoreNames.contains( 'activeTabs' ) )
        db.createObjectStore( 'activeTabs', { keyPath: 'tabId' } );
    };

    opening.onsuccess = () => resolve( opening.result );
    opening.onerror = () => database = null, reject( opening.error );
  } );

  return database;
}


async function read < T > ( store: string, operation: ( objectStore: IDBObjectStore ) => IDBRequest< T > ) : Promise< T > {
  const db = await openDatabase(), tx = db.transaction( store, 'readonly' );
  const done = transactionDone( tx );
  const result = await request( operation( tx.objectStore( store ) ) );

  await done;
  return result;
}


async function write ( store: string, operation: ( objectStore: IDBObjectStore ) => IDBRequest ) : Promise< void > {
  const db = await openDatabase(), tx = db.transaction( store, 'readwrite' );
  const done = transactionDone( tx );

  operation( tx.objectStore( store ) );
  await done;
}
