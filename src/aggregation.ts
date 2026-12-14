import { db } from './database';
import type { Range, Totals } from './types/aggregation';
import type { PeriodStats, Session, StatsPeriod, StreamerStats, WatchInterval } from './types/database';


const periods: StatsPeriod[] = [ 'day', 'week', 'month', 'year' ];
