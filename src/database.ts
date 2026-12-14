import type {
  Alias, ActiveSession, ActiveTab, DatabaseExport, DatabaseStore, DirtyStats,
  IDatabase, PeriodStats, Session, Streamer, StreamerStats, WatchInterval
} from './types/database';


const DB_NAME = 'twitch-watch-stats@komed3';
const DB_VERSION = 1;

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


function openDatabase () : Promise< IDBDatabase > {
  if ( database ) return database;

  const opening = new Promise< IDBDatabase >( ( resolve, reject ) => {
    let request: IDBOpenDBRequest;

    try { request = indexedDB.open( DB_NAME, DB_VERSION ) }
    catch ( err ) { reject( err ); return }

    request.onupgradeneeded = () => {
      const db = request.result;

      const streamers = db.createObjectStore( 'streamers', { keyPath: 'id' } );
      streamers.createIndex( 'twitchId', 'twitchId', { unique: true } );

      const aliases = db.createObjectStore( 'aliases', { keyPath: [ 'streamerId', 'login' ] } );
      aliases.createIndex( 'login', 'login' );
      aliases.createIndex( 'streamerId', 'streamerId' );

      const sessions = db.createObjectStore( 'sessions', { keyPath: 'id' } );
      sessions.createIndex( 'streamerId', 'streamerId' );
      sessions.createIndex( 'startedAt', 'startedAt' );

      db.createObjectStore( 'activeSessions', { keyPath: 'streamerId' } );

      const activeTabs = db.createObjectStore( 'activeTabs', { keyPath: 'tabId' } );
      activeTabs.createIndex( 'streamerId', 'streamerId' );

      const intervals = db.createObjectStore( 'watchIntervals', { keyPath: 'id' } );
      intervals.createIndex( 'streamerId', 'streamerId' );
      intervals.createIndex( 'sessionId', 'sessionId' );
      intervals.createIndex( 'startedAt', 'startedAt' );

      const periodStats = db.createObjectStore( 'periodStats', { keyPath: 'id' } );
      periodStats.createIndex( 'period', 'period' );
      periodStats.createIndex( 'periodKey', 'periodKey' );
      periodStats.createIndex( 'streamerId', 'streamerId' );
      periodStats.createIndex( 'period_periodKey', [ 'period', 'periodKey' ] );

      db.createObjectStore( 'streamerStats', { keyPath: 'id' } );
      db.createObjectStore( 'dirtyStats', { keyPath: 'id' } );
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); if ( database === opening ) database = null };
      resolve( db );
    };

    request.onerror = () => reject( request.error );
  } );

  database = opening;
  opening.catch( () => { if ( database === opening ) database = null } );

  return opening;
}


async function transaction < T > (
  stores: DatabaseStore[], mode: IDBTransactionMode, operation: ( tx: IDBTransaction ) => IDBRequest< T >
) : Promise< T > {
  const db = await openDatabase(), tx = db.transaction( stores, mode ), done = transactionDone( tx );
  let result: Promise< T >;

  try { result = request( operation( tx ) ) }
  catch ( err ) {
    tx.abort();
    await done.catch( () => undefined );
    throw err;
  }

  const [ value ] = await Promise.all( [ result, done ] );
  return value;
}


function read < T > ( store: DatabaseStore, operation: ( objectStore: IDBObjectStore ) => IDBRequest< T > ) : Promise< T > {
  return transaction( [ store ], 'readonly', tx => operation( tx.objectStore( store ) ) );
}


async function write ( store: DatabaseStore, operation: ( objectStore: IDBObjectStore ) => IDBRequest ) : Promise< void > {
  await transaction( [ store ], 'readwrite', tx => operation( tx.objectStore( store ) ) );
}
