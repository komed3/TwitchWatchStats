import type { DailyStats } from '../types/database';
import { useDb } from './Database';


export class Aggregator {
  private static getDateKey ( ts: number ) : string {
    const date = new Date( ts );

    return [
      date.getFullYear(), String( date.getMonth() + 1 ).padStart( 2, '0' ),
      String( date.getDate() ).padStart( 2, '0' )
    ].join( '-' );
  }

  public static async aggregate () : Promise< void > {
    const db = await useDb();

    return db.tx( [ 'intervals', 'dailyStats' ], 'readwrite', ( tx, done ) => {
      const intervals = tx.objectStore( 'intervals' ).getAll();
      const stats = tx.objectStore( 'dailyStats' );

      intervals.onsuccess = () => {
        const totals = new Map< string, DailyStats >();

        intervals.result.forEach( ( { streamerId, start, end, checkpoint } ) => {
          const stop = end ?? checkpoint;

          while ( start < stop ) {
            const d = new Date( start ), date = this.getDateKey( start ), key = `${ date }:${ streamerId }`;
            d.setHours( 24, 0, 0, 0 );

            const next = Math.min( stop, d.getTime() );
            const stat = totals.get( key ) ?? { date, streamerId, watchTime: 0, intervalCount: 0 };
            stat.watchTime += next - start, stat.intervalCount++;

            totals.set( key, stat );
            start = next;
          }
        } );

        stats.clear();
        totals.forEach( stat => stats.put( stat ) );
        done( undefined );
      };
    } );
  }
}


export const aggregate = () => Aggregator.aggregate();
