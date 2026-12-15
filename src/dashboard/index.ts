import { aggregateStats } from '../aggregation';
import { db, exportDatabase, importDatabase } from '../database';
import type { DatabaseExport, PeriodStats, StatsPeriod, Streamer, StreamerStats } from '../types/database';
import type { ChartType, Column, Page } from '../types/dashboard';


const app = document.querySelector< HTMLElement >( '#app' )!;
const numberFormat = new Intl.NumberFormat( 'en-US' );
const dateFormat = new Intl.DateTimeFormat( 'en-US', { year: 'numeric', month: 'short', day: 'numeric' } );
const manifest = browser.runtime.getManifest();

let periods: PeriodStats[] = [];
let streamerStats: StreamerStats[] = [];
let streamers: Streamer[] = [];
let page: Page = 'overview';
let selectedStreamer = '';
let period: StatsPeriod = 'day';
let chartType: ChartType = 'area';
let selectedYear = new Date().getFullYear();
let periodFrom = '';
let periodTo = '';
let tableCounter = 0;


const number = ( value: number ) : string => numberFormat.format( Math.round( value ) );

const duration = ( value: number ) : string => {
  const m = Math.round( value / 60000 ), h = Math.floor( m / 60 ), rest = m % 60;

  if ( h >= 48 ) return `${ number( Math.floor( h / 24 ) ) } d ${ h % 24 } h`;
  if ( h ) return `${ number( h ) } h ${ rest } min`;
  return `${ number( m ) } min`;
}
