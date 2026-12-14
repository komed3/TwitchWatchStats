import { db } from './database';
import type { Range, Totals } from './types/aggregation';
import type { PeriodStats, Session, StatsPeriod, StreamerStats, WatchInterval } from './types/database';


const periods: StatsPeriod[] = [ 'day', 'week', 'month', 'year' ];


const dateKey = ( date: Date ) : string => [
  date.getFullYear(), String( date.getMonth() + 1 ).padStart( 2, '0' ), String( date.getDate() ).padStart( 2, '0' )
].join( '-' );
