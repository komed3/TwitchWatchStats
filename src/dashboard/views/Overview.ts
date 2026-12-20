import type { ViewContext } from '../../types/dashboard';
import { BarChart } from '../components/BarChart';
import { BigNumbers } from '../components/BigNumbers';
import { Empty } from '../components/Empty';
import { Heading } from '../components/Heading';
import { Table, type TableColumn } from '../components/Table';
import { escapeHTML, formatDuration, formatNumber, t } from '../utils';


export const Overview = ( ctx: ViewContext, selectedYear?: number ) => {
  const { dashboard, page, content } = ctx, years = [ ...new Set( dashboard.dailyStats.map(
    ( { date } ) => Number( date.slice( 0, 4 ) ) ) ) ].sort( ( a, b ) => b - a );

  const year = selectedYear ?? years[ 0 ] ?? new Date().getFullYear();
  const { watchTime, days, averagePerDay, streamers, daily } = dashboard.stats.overview( year );

  const columns: TableColumn< typeof streamers[ number ] >[] = [ {
    id: 'streamer',
    label: t( 'streamerName' ),
    className: 'min-w-0 truncate',
    value: ( { streamer: { displayName } } ) => displayName,
    render: ( { streamer: { id, displayName, login } } ) => `
      <a href="#streamers/${ id }" class="group">
        <span class="group-hover:text-purple-700 dark:group-hover:text-purple-400">${ escapeHTML( displayName ) }</span>
        <span class="ml-1 text-xs text-zinc-500">@${ escapeHTML( login ) }</span>
      </a>
    `
  }, {
    id: 'watchTime',
    label: t( 'streamerWatchtime' ),
    className: 'text-right',
    value: ( { watchTime } ) => watchTime,
    render: ( { watchTime } ) => formatDuration( watchTime )
  }, {
    id: 'days',
    label: t( 'streamerDays' ),
    className: 'text-right',
    value: ( { days } ) => days,
    render: ( { days } ) => formatNumber( days )
  }, {
    id: 'averagePerDay',
    label: t( 'streamerAverageDay' ),
    className: 'text-right',
    value: ( { averagePerDay } ) => averagePerDay,
    render: ( { averagePerDay } ) => formatDuration( averagePerDay, 1 )
  } ];


  queueMicrotask( () => {
    const select = content.querySelector< HTMLSelectElement >( '[data-year]' );
    select?.addEventListener( 'change', () => content.innerHTML = Overview( ctx, Number( select.value ) ) );
  } );


  return `
    <div class="flex flex-wrap justify-between items-center gap-4">
      ${ Heading( page ) }

      <select data-year class="px-3 py-2 text-sm bg-white dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-700 rounded-md">
        ${ years.map( value => `
          <option value="${ value }" ${ value === year ? 'selected' : '' }>${ value }</option>
        ` ).join( '' ) }
      </select>
    </div>

    ${ BigNumbers( { items: [
      { label: t( 'streamerWatchtime' ), value: formatDuration( watchTime ) },
      { label: t( 'overviewDays' ), value: formatNumber( days ) },
      { label: t( 'streamerAverageDay' ), value: formatDuration( averagePerDay, 1 ) },
      { label: t( 'overviewStreamers' ), value: formatNumber( streamers.length ) }
    ] } ) }

    ${ daily.length ? BarChart( { daily } ) : Empty( { text: t( 'overviewEmpty' ) } ) }

    ${ streamers.length
      ? Table( { rows: streamers.slice( 0, 5 ), columns, sortBy: 'watchTime', title: t( 'overviewTopStreamers' ) } )
      : Empty( { text: t( 'streamersEmpty' ) } )
    }
  `;
};
