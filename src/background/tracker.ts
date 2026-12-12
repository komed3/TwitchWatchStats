import { db } from '../database';
import type { StreamerIdentity } from '../types/twitch';
import type { ActiveWatchSession, Streamer, StreamerAlias, TwitchTrackingState, WatchSession } from '../types/tracking';


function isActive ( state: TwitchTrackingState | null ) : state is TwitchTrackingState {
  return !! state && state.type === 'channel' && state.isLive && state.hasVideo &&
    ( state.isPlaying || state.isBuffering ) && !! state.streamer;
}
