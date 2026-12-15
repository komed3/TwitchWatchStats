import { aggregateStats } from '../aggregation';
import { db, exportDatabase, importDatabase } from '../database';
import type { DatabaseExport, PeriodStats, StatsPeriod, Streamer, StreamerStats } from '../types/database';
import type { ChartType, Column, Page } from '../types/dashboard';
import { number, duration, numberFormat, escape } from './formatter';
import { chart, chartType } from './chart';
import { table } from './table';


const app = document.querySelector< HTMLElement >( '#app' )!;
const dateFormat = new Intl.DateTimeFormat( 'en-US', { year: 'numeric', month: 'short', day: 'numeric' } );
const manifest = browser.runtime.getManifest();

let periods: PeriodStats[] = [];
let streamerStats: StreamerStats[] = [];
let streamers: Streamer[] = [];
let page: Page = 'overview';
let selectedStreamer = '';
let period: StatsPeriod = 'day';
let selectedYear = new Date().getFullYear();
let periodFrom = '';
let periodTo = '';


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

function shell ( content: string ) : void {
  app.innerHTML = `<aside class="sidebar">
    <a class="brand" href="#" data-page="overview"><img src="./assets/tws.png" /><span>Twitch Watch Stats</span></a>
    <nav>${ ( [ 'overview', 'streamers', 'periods', 'settings' ] as Page[] ).map( item =>
      `<button class="${ page === item ? 'active' : '' }" data-page="${ item }">${ item[ 0 ].toUpperCase() + item.slice( 1 ) }</button>`
    ).join( '' ) }</nav>
    <div class="sidebar-footer">Version ${ escape( manifest.version ) }</div>
  </aside>
  <main class="main">
    <header class="topbar"><div>
      <h1>${ page[ 0 ].toUpperCase() + page.slice( 1 ) }</h1>
      <p>Personal Twitch watch-time statistics</p>
    </div></header>
    ${ kpis() }
    <section class="page-content">${ content }</section>
  </main>`;

  app.querySelectorAll< HTMLElement >( '[data-page]' ).forEach( btn => {
    btn.addEventListener( 'click', e => {
      e.preventDefault();
      page = btn.dataset.page as Page;

      render();
    } );
  } );
}

function render () {}


// --- page views ---


function overviewPage () : string {
  const dailyRows = ( year: number, streamerId: string | null = null ) : { label: string; value: number }[] => {
    const values = new Map( periods
      .filter( row => row.period === 'day' && row.streamerId === streamerId && row.periodKey.startsWith( `${ year }-` ) )
      .map( ( { periodKey, watchTime } ) => [ periodKey, watchTime ] ) );

    const today = new Date(), end = year === today.getFullYear() ? today : new Date( year, 11, 31 );
    const result = [];

    for ( let day = new Date( year, 0, 1 ); day <= end; day.setDate( day.getDate() + 1 ) ) {
      const key = `${ day.getFullYear() }-${ String( day.getMonth() + 1 ).padStart( 2, '0' ) }-${ String( day.getDate() ).padStart( 2, '0' ) }`;
      result.push( { label: key, value: values.get( key ) ?? 0 } );
    }

    return result;
  }

  const yearOptions = ( selected: number ) : string => {
    const years = [ ...new Set( periods.filter( ( { period, streamerId } ) => period === 'year' && streamerId === null )
      .map( ( { periodKey } ) => Number( periodKey ) ) ) ];

    if ( ! years.includes( selected ) ) years.push( selected );
    return years.sort( ( a, b ) => b - a ).map(
      year => `<option value="${ year }" ${ year === selected ? 'selected' : '' }>${ year }</option>`
    ).join( '' );
  }


  const yearRows = dailyRows( selectedYear );
  const leaders = streamerStats.filter( ( { streamerId, watchTime } ) => streamerId !== null && watchTime > 0 )
    .sort( ( a, b ) => b.watchTime - a.watchTime ).slice( 0, 20 ).map( row => ( {
      id: row.streamerId!, name: streamerName( row.streamerId ), watchTime: row.watchTime,
      sessionCount: row.sessionCount, activeDays: row.activeDays, averageWatchTime: row.averageWatchTime
    } ) );


  return `<section class="panel">
    <div class="panel-heading"><div><h2>Watch time</h2><p>Daily activity in ${ selectedYear }</p></div>
      <select id="overview-year">${ yearOptions( selectedYear ) }</select>
      <select id="chart-type">
        <option value="area" ${ chartType === 'area' ? 'selected' : '' }>Area</option>
        <option value="bar" ${ chartType === 'bar' ? 'selected' : '' }>Bar</option>
      </select>
    </div>
    ${ chart( yearRows ) }
  </section>
  <section class="panel">
    <div class="panel-heading">
      <div><h2>Most watched streamers</h2><p>Ranked by total watch time</p></div>
      <button class="text-button" data-page="streamers">View all</button>
    </div>
    ${ table( leaders, [
      { label: 'Streamer', value: row => row.name as string },
      { key: 'watchTime', label: 'Watch time', value: row => row.watchTime as number, display: row => duration( row.watchTime as number ) },
      { label: 'Sessions', value: row => row.sessionCount as number, display: row => number( row.sessionCount as number ) },
      { label: 'Active days', value: row => row.activeDays as number, display: row => number( row.activeDays as number ) }
    ] ) }
  </section>`;
}

function streamersPage () : string {
  const streamerCalendar = ( streamerId: string ) : string => {
    const today = new Date(), end = new Date( today.getFullYear(), today.getMonth(), today.getDate() );
    const start = new Date( end );
    start.setDate( start.getDate() - 363 );
    start.setDate( start.getDate() - ( start.getDay() + 6 ) % 7 );

    const days: { key: string; value: number; date: Date }[] = [];
    const values = new Map( periods
      .filter( row => row.period === 'day' && row.streamerId === streamerId )
      .map( ( { periodKey, watchTime } ) => [ periodKey, watchTime ] ) );

    for ( const day = new Date( start ); day <= end; day.setDate( day.getDate() + 1 ) ) {
      const copy = new Date( day );
      const key = `${ copy.getFullYear() }-${ String( copy.getMonth() + 1 ).padStart( 2, '0' ) }-${ String( copy.getDate() ).padStart( 2, '0' ) }`;
      days.push( { key, value: values.get( key ) ?? 0, date: copy } );
    }

    const max = Math.max( 1, ...days.map( ( { value } ) => value ) ), cells = days.map( ( { date, value } ) =>
      `<span class="contribution level-${ value === 0 ? 0 : Math.min( 4, Math.ceil( value / max * 4 ) ) }" ` +
      `title="${ escape( dateFormat.format( date ) ) }: ${ escape( duration( value ) ) }"></span>`
    ).join( '' );

    return `<div class="calendar-shell">
      <div class="weekday-labels"><span>Mon</span><span>Wed</span><span>Fri</span></div>
      <div class="calendar">${ cells }</div>
    </div>
    <div class="calendar-legend"><span>Less</span>${ [ 0, 1, 2, 3, 4 ].map(
      level => `<i class="level-${ level }"></i>` ).join( '' )
    }<span>More</span></div>`;
  }


  const rows = streamerStats.filter( ( { streamerId } ) => streamerId !== null ).map( row => ( {
    id: row.streamerId!, name: streamerName( row.streamerId ), watchTime: row.watchTime,
    sessionCount: row.sessionCount, activeDays: row.activeDays, averageWatchTime: row.averageWatchTime,
    firstWatchedAt: row.firstWatchedAt, lastWatchedAt: row.lastWatchedAt
  } ) );

  const selected = rows.find( row => row.id === selectedStreamer ) ?? rows[ 0 ];
  if ( selected ) selectedStreamer = selected.id;


  return `<section class="panel"><div class="panel-heading"><div><h2>Streamers</h2><p>Lifetime statistics, ranked by watch time</p></div></div>
    ${ table( rows, [
      { label: 'Streamer', value: row => row.name as string },
      { key: 'watchTime', label: 'Watch time', value: row => row.watchTime as number, display: row => duration( row.watchTime as number ) },
      { label: 'Sessions', value: row => row.sessionCount as number, display: row => number( row.sessionCount as number ) },
      { label: 'Active days', value: row => row.activeDays as number, display: row => number( row.activeDays as number ) },
      { label: 'Average session', value: row => row.averageWatchTime as number, display: row => duration( row.averageWatchTime as number ) }
    ], 'watchTime' ) }
  </section>
  ${ selected ? `<section class="panel"><div class="panel-heading"><div><h2>${ escape( selected.name ) }</h2><p>Daily watch activity over the last 52 weeks</p></div></div>${ streamerCalendar( selected.id ) }</section>` : '' }`;
}
