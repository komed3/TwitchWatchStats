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
      const stats = tx.objectStore( 'dailyStats' ), meta = tx.objectStore( 'meta' ).getAll();
      const intervals = tx.objectStore( 'intervals' ).getAll();
      let count = 0;

      const finish = () => {
        if ( ++count !== 2 ) return;

        const metadata = meta.result, lastRun = Number( metadata.find( ( { key } ) => key === LAST_RUN_KEY )?.value );
        rebuild = rebuild || ! Number.isFinite( lastRun ) || metadata.find( ( { key } ) => key === TIME_ZONE_KEY )?.value !== tz;
        const affected = new Set< string >(), totals = new Map();

        intervals.result.forEach( ( { start, end, checkpoint } ) => {
          if ( rebuild || ( end ?? checkpoint ) > lastRun )
            this.getDates( start, end ?? checkpoint ).forEach( d => affected.add( d ) );
        } );

        [ ...affected ].sort().forEach( date => {
          const [ year, month, day ] = date.split( '-' ).map( Number );
          const s = new Date( year, month - 1, day ).getTime();
          const e = new Date( year, month - 1, day + 1 ).getTime();

          intervals.result.forEach( ( { streamerId, start, end, checkpoint } ) => {
            const from = Math.max( start, s );
            const to = Math.min( end ?? checkpoint, e );
            if ( to <= from ) return;

            const key = `${ date }:${ streamerId }`;
            const stat = totals.get( key ) ?? { date, streamerId: streamerId, watchTime: 0, intervalCount: 0 };
            stat.watchTime += to - from, stat.intervalCount++;
            totals.set( key, stat );
          } );
        } );

        done( undefined );
      };

      intervals.onsuccess = finish;
      meta.onsuccess = finish;
    } );
  }
}


export const aggregate = async ( rebuild?: boolean ) => Aggregator.aggregate( rebuild );
