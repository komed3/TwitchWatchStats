import { db, initDatabase } from '../database';
import type { Session, Streamer, WatchInterval } from '../types/database';
import type { TabStats } from '../types/tracking';
import type { TwitchPageState } from '../types/twitch';


const CHECKPOINT_INTERVAL = 10;

const tabStates = new Map< number, TabStats >();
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


async function saveWatchInterval ( streamerId: string, now: number ) : Promise< void > {
  const startedAt = watchingSince.get( streamerId );
  if ( startedAt === undefined ) return;

  const active = await db.getActiveSession( streamerId );
  if ( ! active ) { watchingSince.delete( streamerId ); return }

  const sessions = await db.getSessionsByStreamer( streamerId );
  const session = sessions.find( item => item.id === active.sessionId );
  if ( ! session ) { watchingSince.delete( streamerId ); return }

  const endedAt = Math.max( startedAt, now );
  if ( endedAt === startedAt ) return;

  const interval: WatchInterval = { id: crypto.randomUUID(), sessionId: session.id, streamerId, startedAt, endedAt };

  await db.transaction( [ 'watchIntervals', 'sessions' ], 'readwrite', tx => {
    tx.objectStore( 'watchIntervals' ).put( interval );
    return tx.objectStore( 'sessions' ).put( { ...session, watchTime: session.watchTime + endedAt - startedAt } );
  } );

  if ( watchingSince.get( streamerId ) === startedAt ) watchingSince.delete( streamerId );
}


async function checkpoint () : Promise< void > {
  const now = Date.now();

  for ( const streamerId of [ ...watchingSince.keys() ] ) {
    await saveWatchInterval( streamerId, now );

    if ( [ ...tabStates.values() ].some( item => item.streamerId === streamerId && item.watching ) )
      watchingSince.set( streamerId, now );
  }
}


async function setWatching ( tabId: number, streamerId: string, watching: boolean ) : Promise< void > {
  const wasWatching = [ ...tabStates.values() ].some( item => item.streamerId === streamerId && item.watching );
  tabStates.set( tabId, { streamerId, watching } );

  const isNowWatching = [ ...tabStates.values() ].some( item => item.streamerId === streamerId && item.watching );
  const now = Date.now();

  if ( ! wasWatching && isNowWatching ) watchingSince.set( streamerId, now );
  else if ( wasWatching && ! isNowWatching ) await saveWatchInterval( streamerId, now );
}


async function closeSessionIfEmpty ( streamerId: string ) : Promise< void > {
  if ( ( await db.getActiveTabsByStreamer( streamerId ) ).length ) return;

  const active = await db.getActiveSession( streamerId );
  if ( ! active ) return;

  const now = Date.now();
  await saveWatchInterval( streamerId, now );

  const sessions = await db.getSessionsByStreamer( streamerId );
  const session = sessions.find( item => item.id === active.sessionId );
  if ( session ) await db.putSession( { ...session, endedAt: now } );

  await db.deleteActiveSession( streamerId );
}


async function leaveTab ( tabId: number ) : Promise< void > {
  const active = await db.getActiveTab( tabId ), state = tabStates.get( tabId );
  const streamerId = active?.streamerId ?? state?.streamerId;

  if ( streamerId ) await setWatching( tabId, streamerId, false );
  tabStates.delete( tabId );

  if ( active ) {
    await db.deleteActiveTab( tabId );
    await closeSessionIfEmpty( active.streamerId );
  }
}


async function joinTab ( tabId: number, streamerId: string ) : Promise< void > {
  const now = Date.now();
  let active = await db.getActiveSession( streamerId );

  if ( active ) {
    const sessions = await db.getSessionsByStreamer( streamerId );
    if ( ! sessions.some( item => item.id === active!.sessionId ) ) active = undefined;
  }

  if ( ! active ) {
    const session: Session = { id: crypto.randomUUID(), streamerId, startedAt: now, endedAt: null, watchTime: 0 };
    active = { streamerId, sessionId: session.id, startedAt: now };

    await db.putSession( session );
    await db.putActiveSession( active );
  }

  await db.putActiveTab( { tabId, streamerId, sessionId: active.sessionId, joinedAt: now } );
  tabStates.set( tabId, { streamerId, watching: false } );
}


async function processState ( tabId: number, state: TwitchPageState ) : Promise< void > {
  const current = await db.getActiveTab( tabId );

  if ( state.type !== 'channel' || ! state.login ) {
    if ( current ) await leaveTab( tabId );
    return;
  }

  const identity = state.streamer, valid = identity && /^\d+$/.test( identity.twitchId ) &&
    identity.login.toLowerCase() === state.login.toLowerCase() && !! identity.displayName.trim();

  if ( ! valid ) {
    if ( ! current ) return;

    const streamer = await db.getStreamer( current.streamerId );
    const aliases = await db.getStreamersByLogin( state.login.toLowerCase() );

    if ( streamer?.login.toLowerCase() === state.login.toLowerCase() || aliases.some( a => a.streamerId === current.streamerId ) )
      await setWatching( tabId, current.streamerId, false );
    else await leaveTab( tabId );

    return;
  }

  if ( state.channelStatus !== 'live' ) {
    if ( ! current ) return;

    const existing = await db.getStreamerByTwitchId( identity.twitchId );
    if ( existing?.id === current.streamerId ) await setWatching( tabId, current.streamerId, false );
    else await leaveTab( tabId );

    return;
  }

  const now = Date.now(), login = identity.login.toLowerCase(), displayName = identity.displayName.trim();
  const existing = await db.getStreamerByTwitchId( identity.twitchId );
  const streamer: Streamer = existing ? { ...existing, login, displayName, updatedAt: existing.login !== login ||
    existing.displayName !== displayName ? now : existing.updatedAt
  } : {
    id: crypto.randomUUID(), twitchId: identity.twitchId, login, displayName,
    createdAt: now, updatedAt: now
  };

  if ( ! existing || existing.login !== login || existing.displayName !== displayName ) await db.putStreamer( streamer );

  const aliases = await db.getStreamersByLogin( login );
  const alias = aliases.find( item => item.streamerId === streamer.id );
  await db.putAlias( { streamerId: streamer.id, login, createdAt: alias?.createdAt ?? now, lastSeenAt: now } );

  if ( current && current.streamerId !== streamer.id ) await leaveTab( tabId );
  if ( ! await db.getActiveTab( tabId ) ) await joinTab( tabId, streamer.id );

  await setWatching( tabId, streamer.id, isWatching( state ) );
}


function isTwitchUrl ( url?: string ) : boolean {
  if ( ! url ) return false;

  try { return /^(www\.)?twitch\.tv$/i.test( new URL( url ).hostname ) }
  catch { return false }
}


async function initialize () : Promise< void > {
  await initDatabase();
  await browser.alarms.create( 'watch-checkpoint', { periodInMinutes: CHECKPOINT_INTERVAL } );

  const [ tabs, activeTabs ] = await Promise.all( [ browser.tabs.query( {} ), db.getActiveTabs() ] );
  const openTabs = new Map< number, string | undefined >();
  for ( const { id, url } of tabs ) if ( id !== undefined ) openTabs.set( id, url );

  for ( const active of activeTabs ) {
    const url = openTabs.get( active.tabId );

    if ( ! openTabs.has( active.tabId ) || ( url && ! isTwitchUrl( url ) ) ) await leaveTab( active.tabId );
    else tabStates.set( active.tabId, { streamerId: active.streamerId, watching: false } );
  }

  for ( const { id, url } of tabs ) if ( id !== undefined && isTwitchUrl( url ) )
    browser.tabs.sendMessage( id, { type: 'twitch-sync' } ).catch( () => undefined );
}


export function initTracker () : Promise< void > {
  return enqueue( initialize );
}


export function handleTwitchState ( tabId: number, state: TwitchPageState ) : Promise< void > {
  return enqueue( () => processState( tabId, state ) );
}


export function removeTab ( tabId: number ) : Promise< void > {
  return enqueue( () => leaveTab( tabId ) );
}


export function checkpointTracker () : Promise< void > {
  return enqueue( checkpoint );
}
