import type {
  ActiveTab, DatabaseExport, DatabaseMeta, DatabaseStores, DailyStats, IDatabase,
  NewStreamer, NewWatchInterval, StoreName, Streamer, WatchInterval
} from '../types/database';


const DB_NAME = 'twitch-watch-stats@komed3';
const DB_VERSION = 1;


export class Database implements IDatabase {
  private db?: IDBDatabase;

  public init () : Promise< void > {
    return this.open();
  }

  public open () : Promise< void > {}

  public close () : Promise< void > {
    this.db?.close();
    this.db = undefined;

    return Promise.resolve();
  }
}
