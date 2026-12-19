import type { ViewContext } from '../../types/dashboard';
import type { Streamer } from '../../types/database';
import { Empty } from '../components/Empty';
import { Heading } from '../components/Heading';
import { Table, type TableColumn } from '../components/Table';
import { formatDuration, formatNumber, t } from '../utils';


interface StreamerStats {
  streamer: Streamer;
  watchTime: number;
  intervals: number;
  days: number;
  average: number;
  maxInterval: number;
  percentage: number;
}


export const Streamers = ( { dashboard, page }: ViewContext ) => {
  const stats = new Map< number, StreamerStats >(); let totalWatchTime = 0;

  dashboard.streamers.forEach( streamer => stats.set( streamer.id, {
    streamer, watchTime: 0, intervals: 0, days: 0, average: 0, maxInterval: 0, percentage: 0
  } ) );

  dashboard.intervals.forEach( ( { streamerId, start, end, checkpoint } ) => {
    const stat = stats.get( streamerId );
    if ( ! stat ) return;

    const duration = Math.max( 0, ( end ?? checkpoint ) - start );
    stat.watchTime += duration, totalWatchTime += duration, stat.intervals++;
    stat.maxInterval = Math.max( stat.maxInterval, duration );
  } );

  dashboard.dailyStats.forEach( ( { streamerId, watchTime } ) => {
    const stat = stats.get( streamerId );
    if ( stat && watchTime > 0 ) stat.days++;
  } );

  const rows = [ ...stats.values() ].map( stat => ( {
    ...stat, average: stat.intervals ? stat.watchTime / stat.intervals : 0,
    percentage: totalWatchTime ? stat.watchTime / totalWatchTime * 100 : 0
  } ) );


  const columns: TableColumn< StreamerStats >[] = [ {
    id: 'streamer',
    label: t( 'streamerName' ),
    className: 'min-w-0 truncate',
    value: ( { streamer: { displayName } } ) => displayName,
    render: ( { streamer: { id, displayName, login } } ) => `
      <a href="#streamers/${ id }" class="group">
        <span class="group-hover:text-purple-700 dark:group-hover:text-purple-400">${ displayName }</span>
        <span class="ml-1 text-xs text-zinc-500">@${ login }</span>
      </a>
    `
  }, {
    id: 'watchTime',
    label: t( 'streamerWatchtime' ),
    className: 'text-right',
    value: ( { watchTime } ) => watchTime,
    render: ( { watchTime } ) => formatDuration( watchTime )
  }, {
    id: 'intervals',
    label: t( 'streamerIntervals' ),
    className: 'text-right',
    value: ( { intervals } ) => intervals,
    render: ( { intervals } ) => formatNumber( intervals )
  }, {
    id: 'days',
    label: t( 'streamerDays' ),
    className: 'text-right',
    value: ( { days } ) => days,
    render: ( { days } ) => formatNumber( days )
  }, {
    id: 'average',
    label: t( 'streamerAverage' ),
    className: 'text-right',
    value: ( { average } ) => average,
    render: ( { average } ) => formatDuration( average, 1 )
  }, {
    id: 'maxInterval',
    label: t( 'streamerMaxInterval' ),
    className: 'text-right',
    value: ( { maxInterval } ) => maxInterval,
    render: ( { maxInterval } ) => formatDuration( maxInterval, 1 )
  }, {
    id: 'percentage',
    label: t( 'streamerPercentage' ),
    className: 'text-right',
    value: ( { percentage } ) => percentage,
    render: ( { percentage } ) => `${ formatNumber( percentage, 3 ) }%`
  } ];


  return `
    ${ Heading( page ) }

    ${ rows.length
      ? Table( { rows, columns, sortBy: 'watchTime' } )
      : Empty( { text: t( 'streamersEmpty' ) } )
    }
  `;
};
