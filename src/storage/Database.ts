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

  public open () : Promise< void > {
    if ( this.db ) return Promise.resolve();

    return new Promise( ( resolve, reject ) => {
      const request = indexedDB.open( DB_NAME, DB_VERSION );

      request.onsuccess = () => {
        this.db = request.result;
        this.db.onversionchange = () => this.close();
        resolve();
      };

      request.onerror = () => reject( request.error );
      request.onblocked = () => reject( new Error( 'Database upgrade blocked' ) );
      request.onupgradeneeded = () => this.createStores( request.result );
    } );
  }

  public close () : Promise< void > {
    this.db?.close();
    this.db = undefined;

    return Promise.resolve();
  }
}
