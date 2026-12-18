import { aggregate } from '../../core/Aggregator';
import { tx } from '../../core/Database';
import type { DashboardData } from '../../types/dashboard';
import type { DailyStats, Streamer, WatchInterval } from '../../types/database';


export const useDashboard = ( site: HTMLElement ) => {
  const button = site.querySelector< HTMLButtonElement >( '[data-action="refresh"]' )!;
  const listeners = new Set< () => void >();

  let streamers: Streamer[] = [], intervals: WatchInterval[] = [], dailyStats: DailyStats[] = [];
  let refreshing: Promise< void > | undefined;

  const refresh = () : Promise< void > => {
    if ( refreshing ) return refreshing;
    button.disabled = true;

    const task = ( async () => {
      try {
        await aggregate();

        const data = await tx< DashboardData >( [ 'streamers', 'intervals', 'dailyStats' ], 'readonly', ( tx, done ) => {
          const result: DashboardData = { streamers: [], intervals: [], dailyStats: [] };

          let count = 0;
          const finish = () => { if ( ++count === 3 ) done( result ) };

          const streamers = tx.objectStore( 'streamers' ).getAll();
          const intervals = tx.objectStore( 'intervals' ).getAll();
          const dailyStats = tx.objectStore( 'dailyStats' ).getAll();

          streamers.onsuccess = () => { result.streamers = streamers.result; finish() };
          intervals.onsuccess = () => { result.intervals = intervals.result; finish() };
          dailyStats.onsuccess = () => { result.dailyStats = dailyStats.result; finish() };
        } );

        streamers = data.streamers;
        intervals = data.intervals;
        dailyStats = data.dailyStats;

        listeners.forEach( callback => callback() );
      } finally {
        button.disabled = false;
        refreshing = undefined;
      }
    } )();

    refreshing = task;
    return task;
  };

  const onUpdate = ( callback: () => void ) => {
    listeners.add( callback );
    return () => listeners.delete( callback );
  };

  const update = () => void refresh().catch( err => console.error( 'Twitch Watch Stats: Could not refresh dashboard.', err ) );
  button.addEventListener( 'click', update );
  window.setInterval( update, 30 * 60 * 1000 );

  return { refresh, onUpdate, streamers, intervals, dailyStats };
};
