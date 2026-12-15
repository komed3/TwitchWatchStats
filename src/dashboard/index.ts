import { aggregateStats } from '../aggregation';
import { db, exportDatabase, importDatabase } from '../database';
import type { DatabaseExport, PeriodStats, StatsPeriod, Streamer, StreamerStats } from '../types/database';
import type { ChartType, Column, Page } from '../types/dashboard';
import { number, duration, numberFormat } from './formatter';


const app = document.querySelector< HTMLElement >( '#app' )!;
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


const streamerName = ( id: string | null ) : string => {
  if ( ! id ) return 'All streamers';

  const streamer = streamers.find( item => item.id === id );
  return streamer?.displayName ?? streamer?.login ?? 'Unknown streamer';
};
