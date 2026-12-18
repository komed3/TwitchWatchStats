import type { ActiveTab, Streamer, WatchInterval } from '../../types/database';
import type { ViewContext } from '../../types/dashboard';
import { Heading } from '../components/Heading';
import { formatDuration, t } from '../utils';


export const Live = ( { dashboard }: ViewContext ) => {
  const groups = new Map< number, { streamer?: Streamer, tabs: ActiveTab[], intervals: WatchInterval[] } >();

  const getGroup = ( streamerId: number ) => {
    let group = groups.get( streamerId );

    if ( ! group ) {
      group = {
        streamer: dashboard.getStreamer( streamerId ),
        tabs: [],
        intervals: []
      };

      groups.set( streamerId, group );
    }

    return group;
  };

  return ``;
};
