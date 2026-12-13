import type { IDatabase } from './types/database';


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
    opening.onerror = () => {
      database = null;
      reject( opening.error );
    };
  } );

  return database;
}


async function read < T > ( store: string, operation: ( objectStore: IDBObjectStore ) => IDBRequest< T > ) : Promise< T > {
  const db = await openDatabase(), tx = db.transaction( store, 'readonly' ), done = transactionDone( tx );
  const result = request( operation( tx.objectStore( store ) ) );

  const [ value ] = await Promise.all( [ result, done ] );
  return value;
}


async function write ( store: string, operation: ( objectStore: IDBObjectStore ) => IDBRequest ) : Promise< void > {
  const db = await openDatabase(), tx = db.transaction( store, 'readwrite' );
  const done = transactionDone( tx );

  operation( tx.objectStore( store ) );
  await done;
}


export const db: IDatabase = {
  getStreamer: id => read( 'streamers', store => store.get( id ) ),
  getStreamerByTwitchId: twitchId => read( 'streamers', store => store.index( 'twitchId' ).get( twitchId ) ),
  getStreamersByLogin: login => read( 'aliases', store => store.index( 'login' ).getAll( login ) ),
  getStreamers: () => read( 'streamers', store => store.getAll() ),

  putStreamer: streamer => write( 'streamers', store => store.put( streamer ) ),
  putAlias: alias => write( 'aliases', store => store.put( alias ) ),

  getActiveTab: tabId => read( 'activeTabs', store => store.get( tabId ) ),
  getActiveTabs: () => read( 'activeTabs', store => store.getAll() ),
  putActiveTab: tab => write( 'activeTabs', store => store.put( tab ) ),
  deleteActiveTab: tabId => write( 'activeTabs', store => store.delete( tabId ) ),

  getActiveSession: streamerId => read( 'activeSessions', store => store.get( streamerId ) ),
  getActiveSessions: () => read( 'activeSessions', store => store.getAll() ),
  putActiveSession: session => write( 'activeSessions', store => store.put( session ) ),
  deleteActiveSession: streamerId => write( 'activeSessions', store => store.delete( streamerId ) ),

  putSession: session => write( 'sessions', store => store.put( session ) ),
  getSessions: () => read( 'sessions', store => store.getAll() )
};


export async function initDatabase () : Promise< void > {
  await openDatabase();
}


export async function closeDatabase () : Promise< void > {
  const db = await openDatabase();
  db.close();
  database = null;
}
