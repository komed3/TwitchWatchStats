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

  public async init () : Promise< void > {
    return this.open();
  }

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


  // --- Streamers ---

  public async getStreamers () : Promise< Streamer[] > {
    return this.getAll( 'streamers' );
  }

  public async getStreamer ( id: number ) : Promise< Streamer | undefined > {
    return this.request( 'streamers', 'readonly', store => store.get( id ) );
  }

  public async getStreamerByTwitchId ( twitchId: string ) : Promise< Streamer | undefined > {
    return this.request( 'streamers', 'readonly', store => store.index( 'twitchId' ).get( twitchId ) );
  }

  public async addStreamer ( streamer: NewStreamer ) : Promise< number > {
    return this.request< IDBValidKey >( 'streamers', 'readwrite', store => store.add( streamer ) ).then( id => id as number );
  }

  public async updateStreamer ( streamer: Streamer ) : Promise< void > {
    return this.request( 'streamers', 'readwrite', store => store.put( streamer ) ).then( () => undefined );
  }


  // --- Intervals ---

  public async getIntervals () : Promise< WatchInterval[] > {
    return this.getAll( 'intervals' );
  }

  public async getIntervalsByStreamer ( streamerId: number ) : Promise< WatchInterval[] > {
    return this.getAll( 'intervals', 'streamerId', streamerId );
  }

  public async getInterval ( id: number ) : Promise< WatchInterval | undefined > {
    return this.request( 'intervals', 'readonly', store => store.get( id ) );
  }

  public async addInterval ( interval: NewWatchInterval ) : Promise< number > {
    return this.request< IDBValidKey >( 'intervals', 'readwrite', store => store.add( interval ) ).then( id => id as number );
  }

  public async updateInterval ( interval: WatchInterval ) : Promise< void > {
    return this.request( 'intervals', 'readwrite', store => store.put( interval ) ).then( () => undefined );
  }


  // --- Active Tabs ---

  public async getActiveTabs () : Promise< ActiveTab[] > {
    return this.getAll( 'activeTabs' );
  }

  public async getActiveTabsByStreamer ( streamerId: number ) : Promise< ActiveTab[] > {
    return this.getAll( 'activeTabs', 'streamerId', streamerId );
  }

  public async setActiveTab ( tab: ActiveTab ) : Promise< void > {
    return this.request( 'activeTabs', 'readwrite', store => store.put( tab ) ).then( () => undefined );
  }

  public async removeActiveTab ( tabId: number ) : Promise< void > {
    return this.request( 'activeTabs', 'readwrite', store => store.delete( tabId ) );
  }

  public async clearActiveTabs () : Promise< void > {
    return this.request( 'activeTabs', 'readwrite', store => store.clear() );
  }


  // --- Daily Stats ---

  public async getDailyStats () : Promise< DailyStats[] > {
    return this.getAll( 'dailyStats' );
  }

  public async getDailyStatsByDate ( date: string ) : Promise< DailyStats[] > {
    return this.getAll( 'dailyStats', 'date', date );
  }

  public async getDailyStatsByStreamer ( streamerId: number ) : Promise< DailyStats[] > {
    return this.getAll( 'dailyStats', 'streamerId', streamerId );
  }

  public async getDailyStatsByRange ( from: string, to: string ) : Promise< DailyStats[] > {
    return this.getAll( 'dailyStats', 'date', IDBKeyRange.bound( from, to ) );
  }

  public async putDailyStats ( stats: DailyStats[] ) : Promise< void > {
    return this.tx( [ 'dailyStats' ], 'readwrite', ( tx, done ) => {
      const store = tx.objectStore( 'dailyStats' );
      stats.forEach( stat => store.put( stat ) );
      done( undefined );
    } );
  }

  public async clearDailyStats () : Promise< void > {
    return this.request( 'dailyStats', 'readwrite', store => store.clear() );
  }


  // --- Metadata ---

  public async getMeta ( key: string ) : Promise< string | undefined > {
    return this.request< DatabaseMeta | undefined >( 'meta', 'readonly', store => store.get( key ) ).then( meta => meta?.value );
  }

  public async setMeta ( key: string, value: string ) : Promise< void > {
    return this.request( 'meta', 'readwrite', store => store.put( { key, value } ) ).then( () => undefined );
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

export const tx = async < T > ( stores: StoreName[], mode: IDBTransactionMode, action: DatabaseTransactionAction< T > ) =>
  useDb().then( db => db.tx( stores, mode, action ) );

export const importDb = async ( data: DatabaseExport ) => useDb().then( db => db.import( data ) );
export const exportDb = async () => useDb().then( db => db.export() );
