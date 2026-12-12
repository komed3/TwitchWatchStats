import type { StreamerIdentity } from '../types/twitch';
import type { ActiveTab, ActiveWatchSession, Streamer, StreamerAlias, TwitchTrackingState, WatchSession } from '../types/tracking';


const DB_NAME = 'twitch-watch-stats';
const DB_VERSION = 1;

let database: Promise< IDBDatabase > | null = null;
