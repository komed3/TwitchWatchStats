import type { ActiveTab, DatabaseTransaction, Streamer, WatchInterval } from './database';


export type TrackerAction = (
  data: {
    streamers: Streamer[];
    intervals: WatchInterval[];
    tabs: ActiveTab[];
    streamerStore: IDBObjectStore;
    intervalStore: IDBObjectStore;
    tabStore: IDBObjectStore;
  },
  done: () => void,
  tx: DatabaseTransaction
) => void;
