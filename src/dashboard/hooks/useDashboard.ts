import { aggregate } from '../../core/Aggregator';
import { tx } from '../../core/Database';
import type { Dashboard, DashboardData } from '../../types/dashboard';
import type { Streamer } from '../../types/database';


export const useDashboard = ( site: HTMLElement ) => {
  const button = site.querySelector< HTMLButtonElement >( '[data-action="refresh"]' )!;
  const listeners = new Set< () => void >(), streamerMap = new Map< number, Streamer >();
  let refreshing: Promise< void > | undefined;

  const onUpdate = ( callback: () => void ) => {
    listeners.add( callback );
    return () => listeners.delete( callback );
  };

  const dashboard: Dashboard = {
    refresh, onUpdate, streamers: [], intervals: [], activeTabs: [], dailyStats: [],
    getStreamer: id => streamerMap.get( id )
  };

  function refresh () : Promise< void > {
    if ( refreshing ) return refreshing;
    button.disabled = true;

    const task = ( async () => {
      try {
        await aggregate();

        const data = await tx< DashboardData >( [ 'streamers', 'intervals', 'dailyStats' ], 'readonly', ( tx, done ) => {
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
        } );

        dashboard.streamers = data.streamers;
        dashboard.intervals = data.intervals;
        dashboard.activeTabs = data.activeTabs;
        dashboard.dailyStats = data.dailyStats;

        streamerMap.clear();
        data.streamers.forEach( streamer => streamerMap.set( streamer.id, streamer ) );

        listeners.forEach( callback => callback() );
      } finally {
        button.disabled = false;
        refreshing = undefined;
      }
    } )();

    refreshing = task;
    return task;
  }

  const update = () => void refresh().catch( err => console.error( 'Twitch Watch Stats: Could not refresh dashboard.', err ) );
  button.addEventListener( 'click', update );
  window.setInterval( update, 30 * 60 * 1000 );

  return dashboard;
};
