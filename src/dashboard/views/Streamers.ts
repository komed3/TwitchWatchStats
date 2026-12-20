import type { StreamerStats, ViewContext } from '../../types/dashboard';
import { Empty } from '../components/Empty';
import { Heading } from '../components/Heading';
import { Table, type TableColumn } from '../components/Table';
import { escapeHTML, formatDuration, formatNumber, t } from '../utils';
import { StreamerDetail } from './StreamerDetail';


export const Streamers = ( ctx: ViewContext ) => {
  const { hash: { parts }, dashboard, page } = ctx, id = Number( parts[ 0 ] );

  if ( id ) {
    const streamer = dashboard.getStreamer( id );
    if ( streamer ) return StreamerDetail( streamer, ctx );
  }


  const rows = dashboard.stats.streamers();
  const columns: TableColumn< StreamerStats >[] = [ {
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
  }, {
    id: 'maxDay',
    label: t( 'streamerMaxDay' ),
    className: 'text-right',
    value: ( { maxDay } ) => maxDay,
    render: ( { maxDay } ) => formatDuration( maxDay, 1 )
  }, {
    id: 'percentage',
    label: t( 'streamerPercentage' ),
    className: 'text-right',
    value: ( { percentage } ) => percentage,
    render: ( { percentage } ) => `${ formatNumber( percentage, 2 ) }%`
  } ];


  return `
    ${ Heading( page ) }

    ${ rows.length
      ? Table( { rows, columns, sortBy: 'watchTime' } )
      : Empty( { text: t( 'streamersEmpty' ) } )
    }
  `;
};
