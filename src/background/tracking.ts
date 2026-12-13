import { db, initDatabase } from '../database';
import type { ActiveTab, Session, Streamer } from '../types/database';
import type { TwitchPageState } from '../types/twitch';


const tabStates = new Map< number, { streamerId: string; watching: boolean } >();
const watchingSince = new Map< string, number >();

let queue = Promise.resolve();


function enqueue ( operation: () => Promise< void > ) : Promise< void > {
  const next = queue.then( operation, operation );
  queue = next.catch( err => console.error( 'Twitch Watch Stats:', err ) );
  return next;
}


function isWatching ( { channelStatus, playerStatus }: TwitchPageState ) : boolean {
  return channelStatus === 'live' && [ 'playing', 'waiting', 'seeking' ].includes( playerStatus );
}


async function saveWatchTime ( streamerId: string, now: number ) : Promise< void > {
  const startedAt = watchingSince.get( streamerId );
  if ( startedAt === undefined ) return;

  const active = await db.getActiveSession( streamerId );
  if ( ! active ) { watchingSince.delete( streamerId ); return }

  const sessions = await db.getSessionsByStreamer( streamerId );
  const session = sessions.find( item => item.id === active.sessionId );
  if ( ! session ) { watchingSince.delete( streamerId ); return }

  await db.putSession( { ...session, watchTime: session.watchTime + Math.max( 0, now - startedAt ) } );
  watchingSince.delete( streamerId );
}


async function setWatching ( tabId: number, streamerId: string, watching: boolean ) : Promise< void > {
  const wasWatching = [ ...tabStates.values() ].some( item => item.streamerId === streamerId && item.watching );
  tabStates.set( tabId, { streamerId, watching } );

  const isNowWatching = [ ...tabStates.values() ].some( item => item.streamerId === streamerId && item.watching );

  if ( ! wasWatching && isNowWatching ) watchingSince.set( streamerId, Date.now() );
  if ( wasWatching && ! isNowWatching ) await saveWatchTime( streamerId, Date.now() );
}


async function closeSessionIfEmpty ( streamerId: string ) : Promise< void > {
  if ( ( await db.getActiveTabsByStreamer( streamerId ) ).length ) return;

  const active = await db.getActiveSession( streamerId );
  if ( ! active ) return;

  const now = Date.now();
  await saveWatchTime( streamerId, now );

  const sessions = await db.getSessionsByStreamer( streamerId );
  const session = sessions.find( item => item.id === active.sessionId );
  if ( session ) await db.putSession( { ...session, endedAt: now } );

  await db.deleteActiveSession( streamerId );
}


async function leaveTab ( tabId: number ) : Promise< void > {
  const active = await db.getActiveTab( tabId );
  if ( ! active ) { tabStates.delete( tabId ); return }

  await setWatching( tabId, active.streamerId, false );
  tabStates.delete( tabId );

  await db.deleteActiveTab( tabId );
  await closeSessionIfEmpty( active.streamerId );
}


async function joinTab ( tabId: number, streamerId: string ) : Promise< void > {
  const now = Date.now();
  let active = await db.getActiveSession( streamerId );

  if ( ! active ) {
    const session: Session = { id: crypto.randomUUID(), streamerId, startedAt: now, endedAt: null, watchTime: 0 };
    active = { streamerId, sessionId: session.id, startedAt: now };

    await db.putSession( session );
    await db.putActiveSession( active );
  }

  await db.putActiveTab( { tabId, streamerId, sessionId: active.sessionId, joinedAt: now } );
  tabStates.set( tabId, { streamerId, watching: false } );
}
