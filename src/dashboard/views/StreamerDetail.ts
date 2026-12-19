import { ArrowLeft, ExternalLink, createElement } from 'lucide';

import type { ViewContext } from '../../types/dashboard';
import type { Streamer } from '../../types/database';
import { BigNumbers } from '../components/BigNumbers';
import { formatDuration, formatNumber, t } from '../utils';


export const StreamerDetail = ( { id }: Streamer, { dashboard }: ViewContext ) => {
  const stats = dashboard.stats.streamers().find( ( { streamer } ) => streamer.id === id );
  const dailyStats = dashboard.dailyStats.filter( ( { streamerId } ) => streamerId === id );

  return `
    ${ BigNumbers( { items: [
      { label: t( 'streamerWatchtime' ), value: formatDuration( stats?.watchTime ?? 0 ) },
      { label: t( 'streamerDays' ), value: formatNumber( stats?.days ?? 0 ) },
      { label: t( 'streamerAverageDay' ), value: formatDuration( stats?.averagePerDay ?? 0, 1 ) },
      { label: t( 'streamerMaxDay' ), value: formatDuration( stats?.maxDay ?? 0, 1 ) }
    ] } ) }
  `;
};
