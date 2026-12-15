import { aggregateStats } from '../aggregation';
import { db, exportDatabase, importDatabase } from '../database';
import type { DatabaseExport, PeriodStats, StatsPeriod, Streamer, StreamerStats } from '../types/database';
import type { ChartType, Column, Page } from '../types/dashboard';
import { number, duration, numberFormat, escape, periodDate } from './formatter';
import { chart, chartType, setChartType } from './chart';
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


function render () {
  const content = page === 'overview' ? overviewPage() : page === 'streamers' ? streamersPage() :
    page === 'periods' ? periodsPage() : settingsPage();

  shell( content );
  bindPage();
}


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
  const rows = streamerStats.filter( ( { streamerId } ) => streamerId !== null ).map( row => ( {
    id: row.streamerId!, name: streamerName( row.streamerId ), watchTime: row.watchTime,
    sessionCount: row.sessionCount, activeDays: row.activeDays, averageWatchTime: row.averageWatchTime,
    firstWatchedAt: row.firstWatchedAt, lastWatchedAt: row.lastWatchedAt
  } ) );

  return `<section class="panel">
    <div class="panel-heading"><div>
      <h2>Streamers</h2>
      <p>Lifetime statistics, ranked by watch time</p>
    </div></div>
    ${ table( rows, [
      { label: 'Streamer', value: row => row.name as string },
      { key: 'watchTime', label: 'Watch time', value: row => row.watchTime as number, display: row => duration( row.watchTime as number ) },
      { label: 'Sessions', value: row => row.sessionCount as number, display: row => number( row.sessionCount as number ) },
      { label: 'Active days', value: row => row.activeDays as number, display: row => number( row.activeDays as number ) },
      { label: 'Average session', value: row => row.averageWatchTime as number, display: row => duration( row.averageWatchTime as number ) }
    ], 'watchTime' ) }
  </section>`;
}


function periodsPage () : string {
  const rows = periods.filter( row => row.period === period && row.streamerId === null ).filter( row => {
    const from = ( document.querySelector< HTMLInputElement >( '#period-from' )?.value ?? '' );
    const to = ( document.querySelector< HTMLInputElement >( '#period-to' )?.value ?? '' );
    const ts = periodDate( row.periodKey, period );

    return ( ! from || ts >= new Date( `${ from }T00:00:00` ).getTime() ) && ( ! to || ts <= new Date( `${ to }T23:59:59` ).getTime() );
  } ).map( row => ( {
    id: row.id, periodKey: row.periodKey, watchTime: row.watchTime, sessionCount: row.sessionCount,
    activeDays: row.activeDays, averageWatchTime: row.averageWatchTime
  } ) );

  return `<section class="panel">
    <div class="panel-heading">
      <div><h2>Periods</h2><p>Aggregated watch time by time range</p></div>
      <select id="period-type">${ ( [ 'day', 'week', 'month', 'year' ] as StatsPeriod[] ).map(
        v => `<option value="${ v }" ${ v === period ? 'selected' : '' }>${ v }</option>`
      ).join( '' ) }</select>
    </div>
    <div class="filters"><label>From <input id="period-from" type="date"></label><label>To <input id="period-to" type="date"></label></div>
    ${ table( rows, [
      { label: 'Period', value: row => row.periodKey as string },
      { key: 'watchTime', label: 'Watch time', value: row => row.watchTime as number, display: row => duration( row.watchTime as number ) },
      { label: 'Sessions', value: row => row.sessionCount as number, display: row => number( row.sessionCount as number ) },
      { label: 'Active days', value: row => row.activeDays as number, display: row => number( row.activeDays as number ) },
      { label: 'Average watch time', value: row => row.averageWatchTime as number, display: row => duration( row.averageWatchTime as number ) }
    ] ) }
  </section>`;
}


function settingsPage () : string {
  return `<section class="panel settings">
    <div>
      <h2>Data</h2>
      <p>Export or restore your local watch-time database.</p>
      <button id="export">Export database</button>
      <label class="button" for="import-file">Import database</label>
      <input id="import-file" type="file" accept="application/json">
    </div>
    <div>
      <h2>Aggregation</h2>
      <p>Rebuild all statistics from the recorded watch intervals.</p>
      <button id="aggregate">Rebuild statistics</button>
    </div>
    <div
      <h2>About</h2>
      <p>Twitch Watch Stats ${ escape( manifest.version ) }</p>
      <a href="https://github.com/komed3/TwitchWatchStats" target="_blank" rel="noreferrer">GitHub repository</a>
    </div>
  </section>`;
}


// --- handlers ---


function bindTableFilters () : void {
  app.querySelectorAll< HTMLInputElement >( '.table-tools input' ).forEach( input => {
    input.addEventListener( 'input', () => {
      const query = input.value.toLocaleLowerCase();
      const body = input.parentElement?.nextElementSibling?.querySelector( 'tbody' );

      body?.querySelectorAll( 'tr' ).forEach( ( { classList, textContent } ) => {
        classList.toggle( 'hidden', ! textContent?.toLocaleLowerCase().includes( query ) );
      } );
    } );
  } );

  app.querySelectorAll< HTMLTableCellElement >( 'th.sortable' ).forEach( header => {
    header.addEventListener( 'click', () => {
      const table = header.closest( 'table' ), body = table?.querySelector( 'tbody' );
      if ( ! table || ! body ) return;

      const col = Number( header.dataset.column ), prev = Number( table.dataset.sortColumn );
      const dir = prev === col && table.dataset.sortDirection === 'desc' ? 'asc' : 'desc';
      table.dataset.sortColumn = String( col );
      table.dataset.sortDirection = dir;

      const headers = [ ...table.querySelectorAll< HTMLTableCellElement >( 'th.sortable' ) ];

      headers.forEach( item => {
        const active = item === header;
        item.classList.toggle( 'sorted', active );
        item.setAttribute( 'aria-sort', active ? dir === 'asc' ? 'ascending' : 'descending' : 'none' );
        item.querySelector( '.sort-arrow' )!.textContent = active ? dir === 'asc' ? '↑' : '↓' : '↕';
      } );

      const rows = [ ...body.querySelectorAll( 'tr' ) ];

      rows.sort( ( a, b ) => {
        const first = a.children[ col ]?.getAttribute( 'data-value' ) ?? '';
        const second = b.children[ col ]?.getAttribute( 'data-value' ) ?? '';
        const numeric = first !== '' && second !== '' && Number.isFinite( Number( first ) ) && Number.isFinite( Number( second ) );
        const result = numeric ? Number( first ) - Number( second ) : first.localeCompare( second );

        return dir === 'asc' ? result : -result;
      } );

      rows.forEach( row => body.append( row ) );
    } );
  } );
}


function bindPage () : void {
  bindTableFilters();

  app.querySelector< HTMLSelectElement >( '#overview-year' )?.addEventListener( 'change', e => {
    selectedYear = Number( ( e.target as HTMLSelectElement ).value );
    render();
  } );

  app.querySelector< HTMLSelectElement >( '#period-type' )?.addEventListener( 'change', e => {
    period = ( e.target as HTMLSelectElement ).value as StatsPeriod;
    render();
  } );

  app.querySelector< HTMLSelectElement >( '#chart-type' )?.addEventListener( 'change', e => {
    setChartType( ( e.target as HTMLSelectElement ).value as ChartType );
    render();
  } );

  app.querySelectorAll< HTMLInputElement >( '#period-from, #period-to' ).forEach( input => {
    input.addEventListener( 'change', () => {
      const body = app.querySelector( 'tbody' );
      const from = app.querySelector< HTMLInputElement >( '#period-from' )?.value ?? '';
      const to = app.querySelector< HTMLInputElement >( '#period-to' )?.value ?? '';

      const rows = periods.filter( row => row.period === period && row.streamerId === null ).filter( row => {
        const value = periodDate( row.periodKey, period );

        return ( ! from || value >= new Date( `${ from }T00:00:00` ).getTime() ) &&
          ( ! to || value <= new Date( `${ to }T23:59:59` ).getTime() );
      } );

      if ( body ) body.innerHTML = rows.sort( ( a, b ) => b.watchTime - a.watchTime ).map( row =>
        `<tr>
          <td>${ escape( row.periodKey ) }</td><td>${ duration( row.watchTime ) }</td>
          <td>${ number( row.sessionCount ) }</td><td>${ number( row.activeDays ) }</td>
          <td>${ duration( row.averageWatchTime ) }</td>
        </tr>`
      ).join( '' );
    } );
  } );

  app.querySelector< HTMLButtonElement >( '#export' )?.addEventListener( 'click', async () => {
    const data = await exportDatabase(), link = document.createElement( 'a' );
    const url = URL.createObjectURL( new Blob( [ JSON.stringify( data, null, 2 ) ], { type: 'application/json' } ) );
    link.href = url;
    link.download = `twitch-watch-stats-${ new Date().toISOString().slice( 0, 10 ) }.json`;
    link.click();
    URL.revokeObjectURL( url );
  } );

  app.querySelector< HTMLInputElement >( '#import-file' )?.addEventListener( 'change', async e => {
    const file = ( e.target as HTMLInputElement ).files?.[ 0 ];
    if ( ! file || ! confirm( 'Importing replaces the current database. Continue?' ) ) return;

    try {
      await importDatabase( JSON.parse( await file.text() ) as DatabaseExport );
      await aggregateStats();
      await load();

      alert( 'Database imported successfully.' );
    } catch ( err ) {
      alert( `Import failed: ${ String( err ) }` );
    }
  } );

  app.querySelector< HTMLButtonElement >( '#aggregate' )?.addEventListener( 'click', async btn => {
    const target = btn.currentTarget as HTMLButtonElement;
    target.disabled = true;

    try {
      await aggregateStats();
      await load();

      alert( 'Statistics rebuilt.' );
    } catch ( err ) {
      alert( `Aggregation failed: ${ String( err ) }` );
      target.disabled = false;
    }
  } );
}


// --- loader ---


async function load () : Promise< void > {
  [ periods, streamerStats, streamers ] = await Promise.all( [
    db.getPeriodStats(), db.getStreamerStats(), db.getStreamers()
  ] );

  render();
}


load().catch( err => { app.innerHTML = `<main class="error">
  <h1>Unable to load statistics</h1>
  <p>${ escape( err ) }</p>
</main>` } );
