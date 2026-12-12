import type { IDatabase } from './types/database';
import type { ActiveTab, ActiveWatchSession, Streamer, StreamerAlias, WatchSession } from './types/tracking';


const DB_NAME = 'twitch-watch-stats@komed3';
const DB_VERSION = 2;

let database: Promise< IDBDatabase > | null = null;
