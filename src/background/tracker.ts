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
