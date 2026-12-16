import type {
  ActiveTab, DatabaseExport, DatabaseMeta, DatabaseRequest, DatabaseStores, DatabaseTransactionAction,
  DailyStats, IDatabase, NewStreamer, NewWatchInterval, StoreName, Streamer, WatchInterval
} from '../types/database';


const DB_NAME = 'twitch-watch-stats@komed3';
const DB_VERSION = 1;


export class Database implements IDatabase {
  private db?: IDBDatabase;

  private createStores ( db: IDBDatabase ) : void {
    const streamers = db.createObjectStore( 'streamers', { keyPath: 'id', autoIncrement: true } );
    streamers.createIndex( 'twitchId', 'twitchId', { unique: true } );

    const intervals = db.createObjectStore( 'intervals', { keyPath: 'id', autoIncrement: true } );
    intervals.createIndex( 'streamerId', 'streamerId' );
    intervals.createIndex( 'start', 'start' );
    intervals.createIndex( 'end', 'end' );

    const tabs = db.createObjectStore( 'activeTabs', { keyPath: 'tabId' } );
    tabs.createIndex( 'streamerId', 'streamerId' );

    const stats = db.createObjectStore( 'dailyStats', { keyPath: [ 'date', 'streamerId' ] } );
    stats.createIndex( 'date', 'date' );
    stats.createIndex( 'streamerId', 'streamerId' );

    db.createObjectStore( 'meta', { keyPath: 'key' } );
  }

  private request < T > ( store: StoreName, mode: IDBTransactionMode, action: DatabaseRequest< T > ) : Promise< T > {
    return this.tx( [ store ], mode, ( tx, done ) => {
      const request = action( tx.objectStore( store ) );
      request.onsuccess = () => done( request.result );
    } );
  }

  private getAll < K extends StoreName > ( store: K, index?: string, query?: IDBValidKey | IDBKeyRange ) : Promise< DatabaseStores[ K ][] > {
    return this.request< DatabaseStores[ K ][] >( store, 'readonly', objectStore =>
      ( index ? objectStore.index( index ) : objectStore ).getAll( query ) );
  }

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

  public tx < T > ( stores: StoreName[], mode: IDBTransactionMode, action: DatabaseTransactionAction< T > ) : Promise< T > {
    return new Promise( ( resolve, reject ) => {
      if ( ! this.db ) { reject( new Error( 'Database is not open' ) ); return }

      const tx = this.db.transaction( stores, mode );
      let result: { value: T } | undefined;

      tx.oncomplete = () => {
        if ( result ) resolve( result.value );
        else reject( new Error( 'Transaction completed without result' ) );
      };

      tx.onabort = () => reject( tx.error ?? new Error( 'Transaction aborted' ) );

      try { action( tx, value => result = { value } ) }
      catch ( err ) { tx.abort(); reject( err ) }
    } );
  }
}


export const db: IDatabase = new Database();
