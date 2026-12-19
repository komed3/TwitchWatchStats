import { aggregate } from '../../core/Aggregator';
import { tx } from '../../core/Database';
import { getOptions, setOptions } from '../../core/Options';
import { DEFAULT_OPTIONS } from '../../core/const';
import type { Dashboard, DashboardData } from '../../types/dashboard';
import type { Streamer } from '../../types/database';
import type { TrackerOptionUpdates } from '../../types/options';
import { useStats } from './useStats';


export const useDashboard = ( site: HTMLElement ) => {
  const stats = useStats();

  const button = site.querySelector< HTMLButtonElement >( '[data-action="refresh"]' )!;
  const listeners = new Set< () => void >(), streamerMap = new Map< number, Streamer >();
  let refreshing: Promise< void > | undefined;

  const onUpdate = ( callback: () => void ) => {
    listeners.add( callback );
    return () => listeners.delete( callback );
  };

  const update = () => listeners.forEach( callback => callback() );

  const dashboard: Dashboard = {
    refresh, updateOptions, onUpdate, stats,
    streamers: [], intervals: [], activeTabs: [], dailyStats: [],
    options: { ...DEFAULT_OPTIONS },
    getStreamer: id => streamerMap.get( id )
  };

  async function updateOptions ( updates: TrackerOptionUpdates ) : Promise< void > {
    dashboard.options = await setOptions( updates );
    update();
  }

  function refresh () : Promise< void > {
    if ( refreshing ) return refreshing;
    button.disabled = true;

    const task = ( async () => {
      try {
        await aggregate();

        const [ data, options ] = await Promise.all( [
          tx< DashboardData >( [ 'streamers', 'intervals', 'activeTabs', 'dailyStats' ], 'readonly', ( tx, done ) => {
            const result: DashboardData = { streamers: [], intervals: [], activeTabs: [], dailyStats: [] };

            let count = 0;
            const finish = () => { if ( ++count === 4 ) done( result ) };

            const streamers = tx.objectStore( 'streamers' ).getAll();
            const intervals = tx.objectStore( 'intervals' ).getAll();
            const activeTabs = tx.objectStore( 'activeTabs' ).getAll();
            const dailyStats = tx.objectStore( 'dailyStats' ).getAll();

            streamers.onsuccess = () => { result.streamers = streamers.result; finish() };
            intervals.onsuccess = () => { result.intervals = intervals.result; finish() };
            activeTabs.onsuccess = () => { result.activeTabs = activeTabs.result; finish() };
            dailyStats.onsuccess = () => { result.dailyStats = dailyStats.result; finish() };
          } ),
          getOptions()
        ] );

        Object.assign( dashboard, data, { options } );
        stats.update( data );

        streamerMap.clear();
        data.streamers.forEach( streamer => streamerMap.set( streamer.id, streamer ) );

        update();
      } finally {
        button.disabled = false;
        refreshing = undefined;
      }
    } )();

    refreshing = task;
    return task;
  }

  const refreshDashboard = () => void refresh().catch(
    err => console.error( 'Twitch Watch Stats: Could not refresh dashboard.', err )
  );

  button.addEventListener( 'click', refreshDashboard );
  window.setInterval( refreshDashboard, 5 * 60 * 1000 );

  return dashboard;
};
