import { useDb } from './Database';


const TIME_ZONE_KEY = 'aggregationTimeZone';
const LAST_RUN_KEY = 'aggregationLastRun';


export class Aggregator {
  private static getDateKey ( ts: number ) : string {
    const date = new Date( ts );

    return [
      date.getFullYear(), String( date.getMonth() + 1 ).padStart( 2, '0' ),
      String( date.getDate() ).padStart( 2, '0' )
    ].join( '-' );
  }

  private static getDates ( start: number, end: number ) : string[] {
    const dates = [];
    let cursor = new Date( start );

    while ( cursor.getTime() < end ) {
      dates.push( this.getDateKey( cursor.getTime() ) );
      cursor = new Date( cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1 );
    }

    return dates;
  }

  public static async aggregate ( rebuild: boolean = false ) : Promise< void > {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone, now = Date.now();
    const db = await useDb();

    return db.tx( [ 'intervals', 'dailyStats', 'meta' ], 'readwrite', ( tx, done ) => {
      const intervals = tx.objectStore( 'intervals' ).getAll();
      const stats = tx.objectStore( 'dailyStats' );
      const meta = tx.objectStore( 'meta' ).getAll();
    } );
  }
}


export const aggregate = async ( rebuild?: boolean ) => Aggregator.aggregate( rebuild );
