export type DatabaseStore = 'streamers' | 'aliases' | 'sessions' | 'activeSessions' | 'activeTabs';
export type DatabaseTransactionMode = 'readonly' | 'readwrite';

export interface Streamer {
  readonly id: string;
  readonly twitchId: string;
  readonly login: string;
  readonly displayName: string;
  readonly createdAt: number;
  readonly updatedAt: number;
}

export interface Alias {
  readonly streamerId: string;
  readonly login: string;
  readonly createdAt: number;
  readonly lastSeenAt: number;
}

export interface Session {
  readonly id: string;
  readonly streamerId: string;
  readonly startedAt: number;
  readonly endedAt: number | null;
  readonly watchTime: number;
}

export interface ActiveSession {
  readonly streamerId: string;
  readonly sessionId: string;
  readonly startedAt: number;
}

export interface ActiveTab {
  readonly tabId: number;
  readonly streamerId: string;
  readonly sessionId: string;
  readonly joinedAt: number;
}

export interface IDatabase {
  transaction < T > (
    stores: readonly DatabaseStore[], mode: DatabaseTransactionMode,
    operation: ( tx: IDBTransaction ) => IDBRequest< T >
  ) : Promise< T >;

  getStreamer ( id: string ) : Promise< Streamer | undefined >;
  getStreamerByTwitchId ( twitchId: string ) : Promise< Streamer | undefined >;
  getStreamersByLogin ( login: string ) : Promise< Alias[] >;
  getStreamers () : Promise< Streamer[] >;

  putStreamer ( streamer: Streamer ) : Promise< void >;
  putAlias ( alias: Alias ) : Promise< void >;

  getActiveTab ( tabId: number ) : Promise< ActiveTab | undefined >;
  getActiveTabs () : Promise< ActiveTab[] >;
  getActiveTabsByStreamer ( streamerId: string ) : Promise< ActiveTab[] >;
  putActiveTab ( tab: ActiveTab ) : Promise< void >;
  deleteActiveTab ( tabId: number ) : Promise< void >;

  getActiveSession ( streamerId: string ) : Promise< ActiveSession | undefined >;
  getActiveSessions () : Promise< ActiveSession[] >;
  putActiveSession ( session: ActiveSession ) : Promise< void >;
  deleteActiveSession ( streamerId: string ) : Promise< void >;

  putSession ( session: Session ) : Promise< void >;
  getSessions () : Promise< Session[] >;
  getSessionsByStreamer ( streamerId: string ) : Promise< Session[] >;
}
