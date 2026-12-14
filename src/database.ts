import type { Alias, DatabaseExport, DatabaseStore, DirtyStats, IDatabase } from './types/database';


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


export const db: IDatabase = {
  transaction,

  getStreamer: id => read( 'streamers', store => store.get( id ) ),
  getStreamerByTwitchId: twitchId => read( 'streamers', store => store.index( 'twitchId' ).get( twitchId ) ),
  getStreamersByLogin: login => read( 'aliases', store => store.index( 'login' ).getAll( login ) ),
  getStreamers: () => read( 'streamers', store => store.getAll() ),

  putStreamer: streamer => {
    if ( ! /^\d+$/.test( streamer.twitchId ) || ! streamer.login || ! streamer.displayName )
      return Promise.reject( new Error( 'Invalid streamer identity.' ) );

    return write( 'streamers', store => store.put( streamer ) );
  },

  putAlias: alias => write( 'aliases', store => store.put( alias ) ),

  getActiveTab: tabId => read( 'activeTabs', store => store.get( tabId ) ),
  getActiveTabs: () => read( 'activeTabs', store => store.getAll() ),
  getActiveTabsByStreamer: streamerId => read( 'activeTabs', store => store.index( 'streamerId' ).getAll( streamerId ) ),
  putActiveTab: tab => write( 'activeTabs', store => store.put( tab ) ),
  deleteActiveTab: tabId => write( 'activeTabs', store => store.delete( tabId ) ),

  getActiveSession: streamerId => read( 'activeSessions', store => store.get( streamerId ) ),
  getActiveSessions: () => read( 'activeSessions', store => store.getAll() ),
  putActiveSession: session => write( 'activeSessions', store => store.put( session ) ),
  deleteActiveSession: streamerId => write( 'activeSessions', store => store.delete( streamerId ) ),

  putSession: session => write( 'sessions', store => store.put( session ) ),
  getSessions: () => read( 'sessions', store => store.getAll() ),
  getSessionsByStreamer: streamerId => read( 'sessions', store => store.index( 'streamerId' ).getAll( streamerId ) ),

  putWatchInterval: interval => write( 'watchIntervals', store => store.put( interval ) ),
  getWatchIntervals: () => read( 'watchIntervals', store => store.getAll() ),
  getWatchIntervalsByStreamer: streamerId => read( 'watchIntervals', store => store.index( 'streamerId' ).getAll( streamerId ) ),

  putPeriodStats: stats => write( 'periodStats', store => store.put( stats ) ),
  getPeriodStats: () => read( 'periodStats', store => store.getAll() ),

  putStreamerStats: stats => write( 'streamerStats', store => store.put( stats ) ),
  getStreamerStats: () => read( 'streamerStats', store => store.getAll() ),

  putDirtyStats: stats => transaction( [ 'dirtyStats' ], 'readwrite', tx => {
    const store = tx.objectStore( 'dirtyStats' );
    let last: IDBRequest = store.getAll();

    for ( const item of stats ) last = store.put( item );
    return last;
  } ).then( () => undefined ),

  getDirtyStats: () => read( 'dirtyStats', store => store.getAll() ),

  deleteDirtyStats: ids => transaction( [ 'dirtyStats' ], 'readwrite', tx => {
    const store = tx.objectStore( 'dirtyStats' );
    let last: IDBRequest = store.getAll();

    for ( const id of ids ) last = store.delete( id );
    return last;
  } ).then( () => undefined )
};


export async function initDatabase () : Promise< void > {
  await openDatabase();
}


export async function closeDatabase () : Promise< void > {
  const opening = database;
  if ( ! opening ) return;

  const db = await opening;
  db.close();

  if ( database === opening ) database = null;
}


export async function exportDatabase () : Promise< DatabaseExport > {
  const [ streamers, aliases, sessions, watchIntervals ] = await Promise.all( [
    db.getStreamers(), read< Alias[] >( 'aliases', store => store.getAll() ),
    db.getSessions(), db.getWatchIntervals()
  ] );

  return {
    formatVersion: DB_VERSION, exportedAt: Date.now(), database: DB_NAME,
    stores: { streamers, aliases, sessions, watchIntervals }
  };
}


export async function importDatabase ( data: DatabaseExport ) : Promise< void > {
  if ( ! data || data.formatVersion !== DB_VERSION || ! data.stores )
    throw new Error( 'Unsupported database export.' );

  const streamers = data.stores.streamers ?? [];
  const aliases = data.stores.aliases ?? [];
  const sessions = data.stores.sessions ?? [];
  const watchIntervals = data.stores.watchIntervals ?? [];

  if ( ! Array.isArray( streamers ) || ! Array.isArray( aliases ) || ! Array.isArray( sessions ) ||
       ! Array.isArray( watchIntervals ) ) throw new Error( 'Invalid database export.' );

  const stores: DatabaseStore[] = [
    'streamers', 'aliases', 'sessions', 'activeSessions', 'activeTabs',
    'watchIntervals', 'periodStats', 'streamerStats', 'dirtyStats'
  ];

  await transaction( stores, 'readwrite', tx => {
    for ( const name of stores ) tx.objectStore( name ).clear();

    for ( const item of streamers ) tx.objectStore( 'streamers' ).put( item );
    for ( const item of aliases ) tx.objectStore( 'aliases' ).put( item );
    for ( const item of sessions ) tx.objectStore( 'sessions' ).put( item );
    for ( const item of watchIntervals ) tx.objectStore( 'watchIntervals' ).put( item );

    return tx.objectStore( 'dirtyStats' ).put( {
      id: '*', period: 'all', periodKey: 'all', streamerId: null
    } satisfies DirtyStats );
  } );
}
