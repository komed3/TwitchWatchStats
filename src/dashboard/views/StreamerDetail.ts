import { ArrowLeft, ExternalLink, createElement } from 'lucide';

import type { ViewContext } from '../../types/dashboard';
import type { Streamer } from '../../types/database';
import { BigNumbers } from '../components/BigNumbers';
import { formatDuration, formatNumber, t } from '../utils';


export const StreamerDetail = ( { id }: Streamer, { dashboard }: ViewContext ) => {
  const stats = dashboard.stats.streamers().find( ( { streamer } ) => streamer.id === id );
  const dailyStats = dashboard.dailyStats.filter( ( { streamerId } ) => streamerId === id );

  return ``;
};
