import { db } from './database';
import type { Range, Totals } from './types/aggregation';
import type { PeriodStats, Session, StatsPeriod, StreamerStats, WatchInterval } from './types/database';


const periods: StatsPeriod[] = [ 'day', 'week', 'month', 'year' ];


const dateKey = ( date: Date ) : string => [
  date.getFullYear(), String( date.getMonth() + 1 ).padStart( 2, '0' ), String( date.getDate() ).padStart( 2, '0' )
].join( '-' );


function getRange ( date: Date, period: StatsPeriod ) : Range {
  const year = date.getFullYear(), month = date.getMonth(), day = date.getDate();
  let start: Date, end: Date, key: string;

  if ( period === 'day' ) {
    start = new Date( year, month, day );
    end = new Date( year, month, day + 1 );
    key = dateKey( start );
  } else if ( period === 'week' ) {
    const monday = day - ( date.getDay() + 6 ) % 7;
    start = new Date( year, month, monday );
    end = new Date( year, month, monday + 7 );
    key = dateKey( start );
  } else if ( period === 'month' ) {
    start = new Date( year, month, 1 );
    end = new Date( year, month + 1, 1 );
    key = `${ year }-${ String( month + 1 ).padStart( 2, '0' ) }`;
  } else {
    start = new Date( year, 0, 1 );
    end = new Date( year + 1, 0, 1 );
    key = String( year );
  }

  return { key, start: start.getTime(), end: end.getTime() };
}
