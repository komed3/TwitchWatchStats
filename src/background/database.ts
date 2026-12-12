import type { ActiveTab, ActiveWatchSession, Streamer, StreamerAlias, TwitchTrackingState, WatchSession } from '../types/tracking';
import type { StreamerIdentity } from '../types/twitch';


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
    tx.onabort = () => reject( tx.error);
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


async function resolveStreamer ( tx: IDBTransaction, identity: StreamerIdentity ) : Promise< Streamer > {
  const streamers = tx.objectStore( 'streamers' ), aliases = tx.objectStore( 'aliases' );
  let streamer: Streamer | undefined;

  if ( identity.twitchId ) streamer = await request< Streamer | undefined >( streamers.index( 'twitchId' ).get( identity.twitchId ) );

  if ( ! streamer ) {
    const matches = await request< StreamerAlias[] >( aliases.index( 'login' ).getAll( identity.login ) );

    for ( const { streamerId } of matches ) {
      const candidate = await request< Streamer | undefined >( streamers.get( streamerId ) );

      if ( candidate && ( ! candidate.twitchId || ! identity.twitchId || candidate.twitchId === identity.twitchId ) ) {
        streamer = candidate;
        break;
      }
    }
  }

  const now = Date.now();

  if ( ! streamer ) streamer = {
    id: crypto.randomUUID(), twitchId: identity.twitchId,
    login: identity.login, displayName: identity.displayName
  };

  else {
    streamer.twitchId = identity.twitchId ?? streamer.twitchId;
    streamer.login = identity.login;
    streamer.displayName = identity.displayName ?? streamer.displayName;
  }

  streamers.put( streamer );

  const previousAlias = await request< StreamerAlias | undefined >( aliases.get( [ streamer.id, identity.login ] ) );

  aliases.put( {
    streamerId: streamer.id, login: identity.login, displayName: identity.displayName,
    firstSeenAt: previousAlias?.firstSeenAt ?? now, lastSeenAt: now
  } );

  return streamer;
}


async function stopTab ( tx: IDBTransaction, tabId: number, now: number ) : Promise< void > {
  const activeTabs = tx.objectStore( 'activeTabs' );
  const activeSessions = tx.objectStore( 'activeSessions' );
  const sessions = tx.objectStore( 'sessions' );

  const tab = await request< ActiveTab | undefined >( activeTabs.get( tabId ) );
  if ( ! tab ) return;

  activeTabs.delete( tabId );

  const session = await request< ActiveWatchSession | undefined >( activeSessions.get( tab.streamerId ) );
  if ( ! session ) return;

  session.tabIds = session.tabIds.filter( id => id !== tabId );
  if ( session.tabIds.length ) { activeSessions.put( session ); return }

  activeSessions.delete( session.streamerId );

  const endedAt = Math.max( session.startedAt, now );

  sessions.put( {
    id: crypto.randomUUID(), streamerId: session.streamerId, startedAt: session.startedAt,
    endedAt, duration: endedAt - session.startedAt
  } );
}


export async function recordTwitchState ( tabId: number, state: TwitchTrackingState | null ) : Promise< void > {
  const db = await openDatabase();
  const tx = db.transaction( [ 'streamers', 'aliases', 'sessions', 'activeSessions', 'activeTabs' ], 'readwrite' );
  const done = transactionDone( tx );
  const activeTabs = tx.objectStore( 'activeTabs' );
  const activeSessions = tx.objectStore( 'activeSessions' );
  const now = Date.now();

  try {
    const prev = await request< ActiveTab | undefined >( activeTabs.get( tabId ) );
    const curr = !! state && state.type === 'channel' && state.isLive && state.hasVideo &&
      ( state.isPlaying || state.isBuffering ) && !! state.streamer;

    const streamer = curr ? await resolveStreamer( tx, state.streamer! ) : null;
    if ( prev && ( ! streamer || prev.streamerId !== streamer.id ) ) await stopTab( tx, tabId, now );

    if ( streamer ) {
      let session = await request< ActiveWatchSession | undefined >( activeSessions.get( streamer.id ) );

      if ( ! session ) session = { streamerId: streamer.id, startedAt: now, tabIds: [] };
      if ( ! session.tabIds.includes( tabId ) ) session.tabIds.push( tabId );

      activeSessions.put( session );
      activeTabs.put( { tabId, streamerId: streamer.id, updatedAt: now } satisfies ActiveTab );
    }

    await done;
  } catch ( err ) {
    try { tx.abort(); } catch {}
    await done.catch( () => {} );
    throw err;
  }
}


export async function getWatchSessions () : Promise< readonly WatchSession[] > {
  const db = await openDatabase(), tx = db.transaction( 'sessions', 'readonly' );
  const done = transactionDone( tx );
  const sessions = await request< WatchSession[] >( tx.objectStore( 'sessions' ).getAll() );

  await done;
  return sessions;
}


export async function getTotalWatchtime () : Promise< number > {
  return ( await getWatchSessions() ).reduce( ( total, { duration } ) => total + duration, 0 );
}
