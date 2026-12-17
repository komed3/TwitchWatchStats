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

export type StoreName = keyof DatabaseStores;

export type DatabaseTransaction = Omit< IDBTransaction, 'objectStore' > & {
  objectStore < K extends StoreName > ( name: K ) : Omit< IDBObjectStore, 'getAll' > & {
    getAll () : IDBRequest< DatabaseStores[ K ][] >;
  };
};

export type DatabaseRequest< T > = ( store: IDBObjectStore ) => IDBRequest< T >;
export type DatabaseTransactionAction< T > = ( tx: DatabaseTransaction, done: ( value: T ) => void ) => void;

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
  open () : Promise< void >;
  close () : Promise< void >;

  // Transactions
  tx < T > (
    stores: StoreName[], mode: IDBTransactionMode,
    action: DatabaseTransactionAction< T >
  ) : Promise< T >;

  // Import / Export
  import ( data: DatabaseExport ) : Promise< void >;
  export () : Promise< DatabaseExport >;
}
