import type { ActiveTab, Streamer, WatchInterval } from '../../types/database';
import type { ViewContext } from '../../types/dashboard';
import { Heading } from '../components/Heading';
import { formatDuration, t } from '../utils';


export const Live = ( { dashboard }: ViewContext ) => {
  const groups = new Map< number, { streamer?: Streamer, tabs: ActiveTab[], intervals: WatchInterval[] } >();

  const getGroup = ( streamerId: number ) => {
    let group = groups.get( streamerId );

    if ( ! group ) {
      group = { streamer: dashboard.getStreamer( streamerId ), tabs: [], intervals: [] };
      groups.set( streamerId, group );
    }

    return group;
  };

  dashboard.activeTabs.forEach( tab => getGroup( tab.streamerId ).tabs.push( tab ) );
  dashboard.intervals.filter( interval => interval.end === undefined ).forEach(
    interval => getGroup( interval.streamerId ).intervals.push( interval )
  );

  const streams = [ ...groups.entries() ].sort( ( [ , a ], [ , b ] ) =>
    ( a.streamer?.displayName ?? '' ).localeCompare( b.streamer?.displayName ?? '' )
  );

  const now = Date.now();
  const { checkpointInterval, checkpointTolerance } = dashboard.options;


  return ``;
};
