import { BookUser, createElement, TvMinimalPlay } from 'lucide';

import type { ViewContext } from '../../types/dashboard';
import type { ActiveTab, Streamer, WatchInterval } from '../../types/database';
import { Empty } from '../components/Empty';
import { Heading } from '../components/Heading';
import { Panel } from '../components/Panel';
import { t } from '../utils';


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


  const html = `
    ${ Heading( page ) }

    <div id="live-streams" class="grid grid-cols-1 xl:grid-cols-2 gap-4">
      ${ streams.length
        ? streams.map( ( [ streamerId, { streamer, tabs, intervals } ] ) => {
          const login = streamer?.login ?? String( streamerId ), name = streamer?.displayName ?? login;
          const interval = intervals[ 0 ], age = interval ? now - interval.checkpoint : Infinity;
          const status = age <= checkpointInterval ? 'ok' : age <= checkpointInterval + checkpointTolerance ? 'delayed' : 'stale';

          return Panel( { content: `
            <div class="flex justify-between gap-4">
              <div class="min-w-0">
                <h3 class="text-lg font-semibold">${ name }</h3>
                <p class="text-sm text-zinc-500">@${ login }</p>
              </div>

              <div class="shrink-0 flex items-center gap-3">
                <span role="status" class="size-3 mr-3 rounded-full animate-pulse ring-4 ${
                  status === 'ok' ? 'bg-emerald-500 ring-emerald-500/20' :
                  status === 'delayed' ? 'bg-amber-500 ring-amber-500/20' :
                  'bg-red-500 ring-red-500/20'
                }"></span>

                <a href="#streamer/${ streamerId }" class="size-9 p-1.5 bg-zinc-600/20 dark:bg-zinc-100/20 rounded">
                  ${ createElement( BookUser, { size: 18 } ).outerHTML }
                </a>
                <a
                  href="https://www.twitch.tv/${ encodeURIComponent( login ) }" target="_blank" rel="noreferrer"
                  class="size-9 p-1.5 bg-zinc-600/20 dark:bg-zinc-100/20 rounded"
                >
                  ${ createElement( TvMinimalPlay, { size: 18 } ).outerHTML }
                </a>
              </div>
            </div>
          ` } );
        } ).join( '' )
        : `<div class="xl:col-span-2">${ Empty( { text: t( 'liveEmpty' ) } ) }</div>`
      }
    </div>
  `;


  return html;
};
