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
}


export const Streamers = ( { dashboard, page }: ViewContext ) => {
  const stats = new Map< number, StreamerStats >();
  const columns: TableColumn< StreamerStats >[] = [];

  dashboard.streamers.forEach( streamer => stats.set( streamer.id, {
    streamer, watchTime: 0, intervals: 0, days: 0, average: 0, maxInterval: 0
  } ) );

  dashboard.intervals.forEach( ( { streamerId, start, end, checkpoint } ) => {
    const stat = stats.get( streamerId );
    if ( ! stat ) return;

    const duration = Math.max( 0, ( end ?? checkpoint ) - start );
    stat.watchTime += duration, stat.intervals++;
    stat.maxInterval = Math.max( stat.maxInterval, duration );
  } );

  dashboard.dailyStats.forEach( ( { streamerId, watchTime } ) => {
    const stat = stats.get( streamerId );
    if ( stat && watchTime > 0 ) stat.days++;
  } );

  const rows = [ ...stats.values() ].map( stat => ( {
    ...stat, average: stat.intervals ? stat.watchTime / stat.intervals : 0
  } ) );


  return `
    ${ Heading( page ) }

    ${ rows.length
      ? Table( { rows, columns, sortBy: 'watchTime' } )
      : Empty( { text: t( 'streamersEmpty' ) } )
    }
  `;
};
