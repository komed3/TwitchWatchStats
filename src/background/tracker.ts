import { db } from '../database';
import type { StreamerIdentity } from '../types/twitch';
import type { ActiveWatchSession, Streamer, StreamerAlias, TwitchTrackingState, WatchSession } from '../types/tracking';


function isActive ( state: TwitchTrackingState | null ) : state is TwitchTrackingState {
  return !! state && state.type === 'channel' && state.isLive && state.hasVideo &&
    ( state.isPlaying || state.isBuffering ) && !! state.streamer;
}


async function resolveStreamer ( { twitchId, login, displayName }: StreamerIdentity ) : Promise< Streamer > {
  let streamer: Streamer | undefined;

  if ( twitchId ) streamer = await db.getStreamerByTwitchId( twitchId );

  if ( ! streamer ) for ( const { streamerId } of await db.getStreamersByLogin( login ) ) {
    const candidate = await db.getStreamer( streamerId );

    if ( candidate && ( ! candidate.twitchId || ! twitchId || candidate.twitchId === twitchId ) ) {
      streamer = candidate;
      break;
    }
  }

  const now = Date.now();

  if ( ! streamer ) streamer = { id: crypto.randomUUID(), twitchId, login, displayName };
  else {
    streamer.twitchId = twitchId ?? streamer.twitchId;
    streamer.login = login;
    streamer.displayName = displayName ?? streamer.displayName;
  }

  await db.putStreamer( streamer );

  const prev = ( await db.getStreamersByLogin( login ) ).find( ( { streamerId } ) => streamerId === streamer!.id );
  const alias: StreamerAlias = { streamerId: streamer.id, login, displayName, firstSeenAt: prev?.firstSeenAt ?? now, lastSeenAt: now };

  await db.putAlias( alias );
  return streamer;
}


async function startTab ( tabId: number, streamer: Streamer, now: number ) : Promise< void > {
  let session = await db.getActiveSession( streamer.id );

  if ( ! session ) session = { streamerId: streamer.id, startedAt: now, lastSeenAt: now, tabIds: [] };
  if ( ! session.tabIds.includes( tabId ) ) session.tabIds.push( tabId );

  session.lastSeenAt = now;

  await db.putActiveSession( session );
  await db.putActiveTab( { tabId, streamerId: streamer.id, updatedAt: now } );
}


async function stopTab ( tabId: number, now: number ) : Promise< void > {
  const tab = await db.getActiveTab( tabId );
  if ( ! tab ) return;

  await db.deleteActiveTab( tabId );

  const session = await db.getActiveSession( tab.streamerId );
  if ( ! session ) return;

  session.tabIds = session.tabIds.filter( id => id !== tabId );
  if ( session.tabIds.length ) { await db.putActiveSession( session ); return }

  await db.deleteActiveSession( session.streamerId );

  const endedAt = Math.max( session.startedAt, session.lastSeenAt, now );
  const completed: WatchSession = {
    id: crypto.randomUUID(), streamerId: session.streamerId, startedAt: session.startedAt,
    endedAt, duration: endedAt - session.startedAt
  };

  await db.putSession( completed );
}


export async function recordTwitchState ( tabId: number, state: TwitchTrackingState | null ) : Promise< void > {
  const now = Date.now(), prev = await db.getActiveTab( tabId );
  const streamer = isActive( state ) && state?.streamer ? await resolveStreamer( state.streamer ) : null;

  if ( prev && ( ! streamer || prev.streamerId !== streamer.id ) ) await stopTab( tabId, now );
  if ( streamer ) await startTab( tabId, streamer, now );
}


export async function recoverTracking () : Promise< void > {
  const sessions = await db.getActiveSessions();
  const tabs = await db.getActiveTabs();

  for ( const { streamerId, startedAt, lastSeenAt } of sessions ) {
    const endedAt = Math.max( startedAt, lastSeenAt );

    await db.putSession( { id: crypto.randomUUID(), streamerId, startedAt, endedAt, duration: endedAt - startedAt } );
    await db.deleteActiveSession( streamerId );
  }

  for ( const { tabId } of tabs ) await db.deleteActiveTab( tabId );
}
