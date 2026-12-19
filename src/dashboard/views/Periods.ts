import type { PeriodStats, PeriodType, ViewContext } from '../../types/dashboard';
import { Empty } from '../components/Empty';
import { Heading } from '../components/Heading';
import { Panel } from '../components/Panel';
import { Table, type TableColumn } from '../components/Table';
import { formatDuration, formatNumber, formatPeriod, t } from '../utils';


export const Periods = ( { dashboard, page, content }: ViewContext ) => {
  let type: PeriodType = 'day', from = '', to = '';


  const columns: TableColumn< PeriodStats >[] = [ {
    id: 'period',
    label: t( 'period' ),
    value: ( { period } ) => period,
    render: ( { period } ) => formatPeriod( period, type )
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
  }, {
    id: 'maxDay',
    label: t( 'streamerMaxDay' ),
    className: 'text-right',
    value: ( { maxDay } ) => maxDay,
    render: ( { maxDay } ) => formatDuration( maxDay, 1 )
  }, {
    id: 'streamers',
    label: t( 'streamers' ),
    className: 'text-right',
    value: ( { streamers } ) => streamers,
    render: ( { streamers } ) => formatNumber( streamers )
  }, {
    id: 'averagePerStreamer',
    label: t( 'periodAveragePerStreamer' ),
    className: 'text-right',
    value: ( { averagePerStreamer } ) => averagePerStreamer,
    render: ( { averagePerStreamer } ) => formatDuration( averagePerStreamer, 1 )
  } ];


  const render = () => {
    const rows = dashboard.stats.periods( type, from, to );
    return rows.length ? Table( { rows, columns, sortBy: 'period' } ) : Empty( { text: t( 'periodsEmpty' ) } );
  };

  content.onchange = e => {
    const target = e.target as HTMLSelectElement | HTMLInputElement;

    if ( target.name === 'type' ) type = target.value as PeriodType;
    if ( target.name === 'from' ) from = target.value;
    if ( target.name === 'to' ) to = target.value;

    const res = content.querySelector< HTMLElement >( '#period-results' );
    if ( res ) res.innerHTML = render();
  };


  return `
    ${ Heading( page ) }

    ${ Panel( { title: 'periodsFilter', content: `
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <label class="block space-y-2">
          <span class="block text-sm font-medium">${ t( 'periodType' ) }</span>
          <select name="type" class="
            w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border
            border-zinc-300 dark:border-zinc-700 rounded-md
          ">
            <option value="day" selected>${ t( 'periodDay' ) }</option>
            <option value="week">${ t( 'periodWeek' ) }</option>
            <option value="month">${ t( 'periodMonth' ) }</option>
            <option value="year">${ t( 'periodYear' ) }</option>
          </select>
        </label>

        <label class="block space-y-2">
          <span class="block text-sm font-medium">${ t( 'periodFrom' ) }</span>
          <input name="from" type="date" class="
            w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border
            border-zinc-300 dark:border-zinc-700 rounded-md
          " />
        </label>

        <label class="block space-y-2">
          <span class="block text-sm font-medium">${ t( 'periodTo' ) }</span>
          <input name="to" type="date" class="
            w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border
            border-zinc-300 dark:border-zinc-700 rounded-md
          " />
        </label>
      </div>
    ` } ) }

    <div id="period-results">${ render() }</div>
  `;
};
