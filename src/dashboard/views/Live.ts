import { BookUser, createElement, TvMinimalPlay } from 'lucide';

import type { ViewContext } from '../../types/dashboard';
import type { ActiveTab, Streamer, WatchInterval } from '../../types/database';
import { Empty } from '../components/Empty';
import { Heading } from '../components/Heading';
import { Panel } from '../components/Panel';
import { formatDuration, t } from '../utils';


export const Live = ( { dashboard, page, content }: ViewContext ) => {
  const { checkpointInterval, checkpointTolerance } = dashboard.options;
  const groups = new Map< number, { streamer?: Streamer, tabs: ActiveTab[], interval: WatchInterval } >();
  const maxAge = checkpointInterval + checkpointTolerance, now = Date.now();

  const getGroup = ( id: number ) => groups.get( id ) ?? groups.set( id, {
    streamer: dashboard.getStreamer( id ), tabs: [],
    interval: dashboard.intervals.find( ( { streamerId, end } ) => streamerId === id && ! end )!
  } ).get( id )!;

  dashboard.activeTabs.forEach( tab => getGroup( tab.streamerId ).tabs.push( tab ) );

  const streams = [ ...groups.entries() ].sort( ( [ , a ], [ , b ] ) =>
    ( a.streamer?.displayName ?? '' ).localeCompare( b.streamer?.displayName ?? '' )
  );


  return `
    ${ Heading( page ) }

    <div id="live-streams" class="grid grid-cols-1 xl:grid-cols-2 gap-4">
      ${ streams.length
        ? streams.map( ( [ streamerId, { streamer, tabs, interval } ] ) => {
          const login = streamer?.login ?? String( streamerId ), name = streamer?.displayName ?? login;
          const age = interval ? now - interval.checkpoint : Infinity;
          const status = age <= checkpointInterval ? 'ok' : age <= maxAge ? 'delayed' : 'stale';

          return Panel( { content: `
            <div class="flex justify-between gap-4">
              <div class="min-w-0">
                <h3 class="text-lg font-semibold">${ name }</h3>
                <p class="text-sm text-zinc-500">@${ login }</p>
              </div>

              <div class="shrink-0 flex items-center gap-3">
                <span role="status" class="mr-3 size-3 rounded-full animate-pulse ring-4 ${
                  status === 'ok' ? 'bg-emerald-500 ring-emerald-500/20' :
                  status === 'delayed' ? 'bg-amber-500 ring-amber-500/20' :
                  'bg-red-500 ring-red-500/20'
                }"></span>

                <a href="#streamer/${ streamerId }" class="size-9 p-1.5 bg-zinc-100 dark:bg-zinc-800/60 rounded">
                  ${ createElement( BookUser, { size: 16 } ).outerHTML }
                </a>
                <a
                  href="https://www.twitch.tv/${ encodeURIComponent( login ) }" target="_blank" rel="noreferrer"
                  class="size-9 p-1.5 bg-zinc-100 dark:bg-zinc-800/60 rounded"
                >
                  ${ createElement( TvMinimalPlay, { size: 16 } ).outerHTML }
                </a>
              </div>
            </div>

            <div class="mt-5 grid grid-cols-2 gap-3">
              <div class="p-3 bg-zinc-100 dark:bg-zinc-800/60 rounded-lg">
                <span class="block text-xs text-zinc-500">${ t( 'liveTabs' ) }</span>
                <span class="block text-xl font-semibold tabular-nums">${ tabs.length }</span>
              </div>

              <div class="p-3 bg-zinc-100 dark:bg-zinc-800/60 rounded-lg">
                <span class="block text-xs text-zinc-500">${ t( 'liveWatchtime' ) }</span>
                <span class="block text-xl font-semibold tabular-nums">${ formatDuration( now - interval.start, 1 ) }</span>
              </div>
            </div>
          ` } );
        } ).join( '' )
        : `<div class="xl:col-span-2">${ Empty( { text: t( 'liveEmpty' ) } ) }</div>`
      }
    </div>
  `;
};
