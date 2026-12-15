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


function streamerName ( id: string | null ) : string {
  if ( ! id ) return 'All streamers';

  const streamer = streamers.find( item => item.id === id );
  return streamer?.displayName ?? streamer?.login ?? 'Unknown streamer';
}


function kpis () : string {
  const stats = streamerStats.find( ( { streamerId } ) => streamerId === null ) ?? {
    id: '*', streamerId: null, watchTime: 0, sessionCount: 0, averageWatchTime: 0,  minWatchTime: 0, maxWatchTime: 0,
    totalSessionDuration: 0, averageSessionDuration: 0, activeDays: 0, firstWatchedAt: null, lastWatchedAt: null
  };

  return `<section class="kpis">
    <article><span>Total watch time</span><strong>${ duration( stats.watchTime ) }</strong></article>
    <article><span>Sessions</span><strong>${ number( stats.sessionCount ) }</strong></article>
    <article><span>Active days</span><strong>${ number( stats.activeDays ) }</strong></article>
    <article><span>Average per session</span><strong>${ duration( stats.averageWatchTime ) }</strong></article>
  </section>`;
}
