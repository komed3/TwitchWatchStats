import type { ActiveTab, ActiveWatchSession, Streamer, StreamerAlias, WatchSession } from './tracking';


export interface IDatabase {
  getStreamer ( id: string ) : Promise< Streamer | undefined >;
  getStreamerByTwitchId ( twitchId: string ) : Promise< Streamer | undefined >;
  getStreamersByLogin ( login: string ) : Promise< StreamerAlias[] >;
  getStreamers () : Promise< Streamer[] >;

  putStreamer ( streamer: Streamer ) : Promise< void >;
  putAlias ( alias: StreamerAlias ) : Promise< void >;

  getActiveTab ( tabId: number ) : Promise< ActiveTab | undefined >;
  getActiveTabs () : Promise< ActiveTab[] >;
  putActiveTab ( tab: ActiveTab ) : Promise< void >;
  deleteActiveTab ( tabId: number ) : Promise< void >;

  getActiveSession ( streamerId: string ) : Promise< ActiveWatchSession | undefined >;
  getActiveSessions () : Promise< ActiveWatchSession[] >;
  putActiveSession ( session: ActiveWatchSession ) : Promise< void >;
  deleteActiveSession ( streamerId: string ) : Promise< void >;

  putSession ( session: WatchSession ) : Promise< void >;
  getSessions () : Promise< WatchSession[] >;
}
