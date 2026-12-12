import { db } from '../database';
import type { StreamerIdentity } from '../types/twitch';
import type { ActiveWatchSession, Streamer, StreamerAlias, TwitchTrackingState, WatchSession } from '../types/tracking';


function isActive ( state: TwitchTrackingState | null ) : state is TwitchTrackingState {
  return !! state && state.type === 'channel' && state.isLive && state.hasVideo &&
    ( state.isPlaying || state.isBuffering ) && !! state.streamer;
}


async function resolveStreamer ( identity: StreamerIdentity ) : Promise< Streamer > {
  let streamer: Streamer | undefined;

  if ( identity.twitchId ) streamer = await db.getStreamerByTwitchId( identity.twitchId );

  if ( ! streamer ) for ( const { streamerId } of await db.getStreamersByLogin( identity.login ) ) {
    const candidate = await db.getStreamer( streamerId );

    if ( candidate && ( ! candidate.twitchId || ! identity.twitchId || candidate.twitchId === identity.twitchId ) ) {
      streamer = candidate;
      break;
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

  await db.putStreamer( streamer );

  const prev = await db.getStreamersByLogin( identity.login );
  const prevAlias = prev.find( ( { streamerId } ) => streamerId === streamer!.id );

  const alias: StreamerAlias = {
    streamerId: streamer.id, login: identity.login, displayName: identity.displayName,
    firstSeenAt: prevAlias?.firstSeenAt ?? now, lastSeenAt: now
  };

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
