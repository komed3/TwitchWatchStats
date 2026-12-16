export interface Streamer {
  id: number;
  twitchId: string;
  login: string;
  displayName: string;
  aliases?: string[];
  createdAt: number;
  lastSeen: number;
}

export interface WatchInterval {
  id: number;
  streamerId: number;
  start: number;
  end?: number;
  checkpoint: number;
}

export interface ActiveTab {
  tabId: number;
  streamerId: number;
}

export interface DailyStats {
  date: string;
  streamerId: number;
  watchTime: number;
  intervalCount: number;
}

export interface DatabaseMeta {
  key: string;
  value: string;
}

export type NewStreamer = Omit< Streamer, 'id' >;
export type NewWatchInterval = Omit< WatchInterval, 'id' >;

export interface DatabaseStores {
  streamers: Streamer;
  intervals: WatchInterval;
  activeTabs: ActiveTab;
  dailyStats: DailyStats;
  meta: DatabaseMeta;
}

export interface DatabaseExport {
  schemaVersion: number;
  exportedAt: number;
  streamers: Streamer[];
  intervals: WatchInterval[];
  dailyStats: DailyStats[];
  meta: DatabaseMeta[];
}

export interface IDatabase {
  // Lifecycle
  init () : Promise< void >;
  open () : Promise< void >;
  close () : Promise< void >;

  // Import / Export
  import ( data: DatabaseExport ) : Promise< void >;
  export () : Promise< DatabaseExport >;

  // Streamers
  getStreamers () : Promise< Streamer[] >;
  getStreamer ( id: number ) : Promise< Streamer | undefined >;
  getStreamerByTwitchId ( twitchId: string ) : Promise< Streamer | undefined >;
  addStreamer ( streamer: NewStreamer ) : Promise< number >;
  updateStreamer ( streamer: Streamer ) : Promise< void >;
  deleteStreamer ( id: number ) : Promise< void >;

  // Intervals
  getIntervals () : Promise< WatchInterval[] >;
  getIntervalsByStreamer ( streamerId: number ) : Promise< WatchInterval[] >;
  getOpenIntervals () : Promise< WatchInterval[] >;
  getInterval ( id: number ) : Promise< WatchInterval | undefined >;
  addInterval ( interval: NewWatchInterval ) : Promise< number >;
  updateInterval ( interval: WatchInterval ) : Promise< void >;
  deleteInterval ( id: number ) : Promise< void >;

  // Active Tabs
  getActiveTabs () : Promise< ActiveTab[] >;
  getActiveTabsByStreamer ( streamerId: number ) : Promise< ActiveTab[] >;
  setActiveTab ( tab: ActiveTab ) : Promise< void >;
  removeActiveTab ( tabId: number ) : Promise< void >;
  clearActiveTabs () : Promise< void >;

  // Daily Stats
  getDailyStats () : Promise< DailyStats[] >;
  getDailyStatsByDate ( date: string ) : Promise< DailyStats[] >;
  getDailyStatsByStreamer ( streamerId: number ) : Promise< DailyStats[] >;
  getDailyStatsByRange ( from: string, to: string ) : Promise< DailyStats[] >;
  putDailyStats ( stats: DailyStats[] ) : Promise< void >;
  clearDailyStats () : Promise< void >;

  // Metadata
  getMeta ( key: string ) : Promise< string | undefined >;
  setMeta ( key: string, value: string ) : Promise< void >;
}
