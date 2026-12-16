export type TrackerAction = (
  data: {
    streamers: Streamer[];
    intervals: WatchInterval[];
    tabs: ActiveTab[];
    streamerStore: IDBObjectStore;
    intervalStore: IDBObjectStore;
    tabStore: IDBObjectStore;
  },
  tx: DatabaseTransaction,
  done: () => void
) => void;
