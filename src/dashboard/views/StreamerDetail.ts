import type { ViewContext } from '../../types/dashboard';
import type { Streamer } from '../../types/database';


export const StreamerDetail = ( { id }: Streamer, { dashboard }: ViewContext ) => {
  const stats = dashboard.stats.streamers().find( ( { streamer } ) => streamer.id === id );
  const dailyStats = dashboard.dailyStats.filter( ( { streamerId } ) => streamerId === id );

  return ``;
};
