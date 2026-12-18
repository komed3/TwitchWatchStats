import type { ActiveTab, Streamer, WatchInterval } from '../../types/database';
import type { ViewContext } from '../../types/dashboard';
import { Heading } from '../components/Heading';
import { formatDuration, t } from '../utils';
import { Panel } from '../components/Panel';
import { Empty } from '../components/Empty';


export const Live = ( { dashboard, page }: ViewContext ) => {
  const { checkpointInterval, checkpointTolerance } = dashboard.options, now = Date.now();
  const groups = new Map< number, { streamer?: Streamer, tabs: ActiveTab[], intervals: WatchInterval[] } >();

  const getGroup = ( streamerId: number ) => groups.get( streamerId ) || groups.set(
    streamerId, { streamer: dashboard.getStreamer( streamerId ), tabs: [], intervals: [] }
  ).get( streamerId )!;

  dashboard.activeTabs.forEach( tab => getGroup( tab.streamerId ).tabs.push( tab ) );
  dashboard.intervals.filter( ( { end } ) => end === undefined ).forEach( i => getGroup( i.streamerId ).intervals.push( i ) );

  const streams = [ ...groups.entries() ].sort( ( [ , a ], [ , b ] ) =>
    ( a.streamer?.displayName ?? '' ).localeCompare( b.streamer?.displayName ?? '' )
  );

  return `
    ${ Heading( page ) }

    <div id="live-streams" class="grid grid-cols-1 xl:grid-cols-2 gap-4">
      ${ streams.length
        ? streams.map( ( [ streamerId, { streamer, tabs, intervals } ] ) => {
          const login = streamer?.login ?? String( streamerId ), name = streamer?.displayName ?? login;

          return Panel( { content: `
            <div class="flex justify-between gap-4">
              <div class="min-w-0">
                <h3 class="text-lg font-semibold">${ name }</h3>
                <p class="text-sm text-zinc-500">@${ login }</p>
              </div>
            </div>
          ` } );
        } ).join( '' )
        : `<div class="xl:col-span-2">${ Empty( { text: t( 'liveEmpty' ) } ) }</div>`
      }
    </div>
  `;
};
