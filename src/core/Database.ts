import type {
  ActiveTab, DailyStats, DatabaseExport, DatabaseMeta, DatabaseRequest,
  DatabaseStores, DatabaseTransaction, DatabaseTransactionAction, IDatabase, NewStreamer,
  NewWatchInterval, StoreName, Streamer, WatchInterval
} from '../types/database';


const DB_NAME = 'twitch-watch-stats@komed3';
const DB_VERSION = 1;


export class Database implements IDatabase {
  private opening?: Promise< void >;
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

  private async request < T > ( store: StoreName, mode: IDBTransactionMode, action: DatabaseRequest< T > ) : Promise< T > {
    return this.tx( [ store ], mode, ( tx, done ) => {
      const request = action( tx.objectStore( store ) );
      request.onsuccess = () => done( request.result );
    } );
  }

  private async getAll < K extends StoreName > ( store: K, index?: string, query?: IDBValidKey | IDBKeyRange ) : Promise< DatabaseStores[ K ][] > {
    return this.request< DatabaseStores[ K ][] >( store, 'readonly', objectStore =>
      ( index ? objectStore.index( index ) : objectStore ).getAll( query ) );
  }


  // --- Lifecycle ---

  public open () : Promise< void > {
    if ( this.db ) return Promise.resolve();
    if ( this.opening ) return this.opening;

    this.opening = new Promise( ( resolve, reject ) => {
      const request = indexedDB.open( DB_NAME, DB_VERSION );

      request.onsuccess = () => {
        this.db = request.result;
        this.db.onversionchange = () => this.close();
        this.opening = undefined;
        resolve();
      };

      request.onerror = () => { this.opening = undefined; reject( request.error ) };
      request.onupgradeneeded = () => this.createStores( request.result );
    } );

    return this.opening;
  }

  public async close () : Promise< void > {
    this.db?.close(), this.db = undefined;
    return Promise.resolve();
  }


  // --- Transactions ---

  public async tx < T > ( stores: StoreName[], mode: IDBTransactionMode, action: DatabaseTransactionAction< T > ) : Promise< T > {
    return new Promise( ( resolve, reject ) => {
      if ( ! this.db ) { reject( new Error( 'Database is not open' ) ); return }

      const tx = this.db.transaction( stores, mode );
      let result: { value: T } | undefined;

      tx.oncomplete = () => {
        if ( result ) resolve( result.value );
        else reject( new Error( 'Transaction completed without result' ) );
      };

      tx.onabort = () => reject( tx.error ?? new Error( 'Transaction aborted' ) );

      try { action( tx as DatabaseTransaction, value => result = { value } ) }
      catch ( err ) { tx.abort(); reject( err ) }
    } );
  }


  // --- Import / Export ---

  public async import ( data: DatabaseExport ) : Promise< void > {
    if ( data.schemaVersion !== DB_VERSION ) throw new Error( 'Unsupported database schema version' );

    return this.tx( [ 'streamers', 'intervals', 'activeTabs', 'dailyStats', 'meta' ], 'readwrite', ( tx, done ) => {
      const stores = Object.fromEntries( [ 'streamers', 'intervals', 'activeTabs', 'dailyStats', 'meta' ]
        .map( s => [ s, tx.objectStore( s as StoreName ) ] ) );

      Object.values( stores ).forEach( store => store.clear() );
      data.streamers.forEach( item => stores.streamers.put( item ) );
      data.intervals.forEach( item => stores.intervals.put( item ) );
      data.dailyStats.forEach( item => stores.dailyStats.put( item ) );
      data.meta.forEach( item => stores.meta.put( item ) );

      done( undefined );
    } );
  }

  public async export () : Promise< DatabaseExport > {
    return this.tx( [ 'streamers', 'intervals', 'dailyStats', 'meta' ], 'readonly', ( tx, done ) => {
      const data: DatabaseExport = {
        schemaVersion: DB_VERSION, exportedAt: Date.now(),
        streamers: [], intervals: [], dailyStats: [], meta: []
      };

      let count = 0;
      const finish = () => { if ( ++count === 4 ) done( data ) };

      const streamers = tx.objectStore( 'streamers' ).getAll();
      const intervals = tx.objectStore( 'intervals' ).getAll();
      const stats = tx.objectStore( 'dailyStats' ).getAll();
      const meta = tx.objectStore( 'meta' ).getAll();

      streamers.onsuccess = () => { data.streamers = streamers.result; finish() };
      intervals.onsuccess = () => { data.intervals = intervals.result; finish() };
      stats.onsuccess = () => { data.dailyStats = stats.result; finish() };
      meta.onsuccess = () => { data.meta = meta.result; finish() };
    } );
  }
}


export const db: IDatabase = new Database();
export const useDb = async () => { await db.open(); return db }

export const tx = < T > ( stores: StoreName[], mode: IDBTransactionMode, action: DatabaseTransactionAction< T > ) =>
  useDb().then( db => db.tx( stores, mode, action ) );

export const importDb = ( data: DatabaseExport ) => useDb().then( db => db.import( data ) );
export const exportDb = () => useDb().then( db => db.export() );
