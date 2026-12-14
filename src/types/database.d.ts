export type DatabaseStore =
  | 'streamers' | 'aliases' | 'sessions' | 'activeSessions' | 'activeTabs'
  | 'watchIntervals' | 'periodStats' | 'streamerStats' | 'dirtyStats';

export type StatsPeriod = 'day' | 'week' | 'month' | 'year';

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

export interface WatchInterval {
  readonly id: string;
  readonly sessionId: string;
  readonly streamerId: string;
  readonly startedAt: number;
  readonly endedAt: number;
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

export interface PeriodStats {
  readonly id: string;
  readonly period: StatsPeriod;
  readonly periodKey: string;
  readonly streamerId: string | null;

  readonly watchTime: number;
  readonly sessionCount: number;
  readonly sessionWatchTimeSum: number;
  readonly averageWatchTime: number;
  readonly minWatchTime: number;
  readonly maxWatchTime: number;

  readonly totalSessionDuration: number;
  readonly averageSessionDuration: number;
  readonly activeDays: number;

  readonly firstWatchedAt: number | null;
  readonly lastWatchedAt: number | null;
}

export interface StreamerStats {
  readonly id: string;
  readonly streamerId: string | null;

  readonly watchTime: number;
  readonly sessionCount: number;
  readonly averageWatchTime: number;
  readonly minWatchTime: number;
  readonly maxWatchTime: number;

  readonly totalSessionDuration: number;
  readonly averageSessionDuration: number;
  readonly activeDays: number;

  readonly firstWatchedAt: number | null;
  readonly lastWatchedAt: number | null;
}

export interface DirtyStats {
  readonly id: string;
  readonly period: StatsPeriod | 'all';
  readonly periodKey: string;
  readonly streamerId: string | null;
}

export interface DatabaseExport {
  readonly formatVersion: number;
  readonly exportedAt: number;
  readonly database?: string;
  readonly stores: {
    readonly streamers?: Streamer[];
    readonly aliases?: Alias[];
    readonly sessions?: Session[];
    readonly watchIntervals?: WatchInterval[];
    readonly activeSessions?: ActiveSession[];
    readonly activeTabs?: ActiveTab[];
  };
}

export interface IDatabase {
  transaction < T > (
    stores: DatabaseStore[], mode: IDBTransactionMode,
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

  putWatchInterval ( interval: WatchInterval ) : Promise< void >;
  getWatchIntervals () : Promise< WatchInterval[] >;
  getWatchIntervalsByStreamer ( streamerId: string ) : Promise< WatchInterval[] >;

  putPeriodStats ( stats: PeriodStats ) : Promise< void >;
  getPeriodStats () : Promise< PeriodStats[] >;

  putStreamerStats ( stats: StreamerStats ) : Promise< void >;
  getStreamerStats () : Promise< StreamerStats[] >;

  putDirtyStats ( stats: DirtyStats[] ) : Promise< void >;
  getDirtyStats () : Promise< DirtyStats[] >;
  deleteDirtyStats ( ids: string[] ) : Promise< void >;
}
