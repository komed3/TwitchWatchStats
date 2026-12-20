import { ArrowLeft, ExternalLink, createElement } from 'lucide';

import type { ViewContext } from '../../types/dashboard';
import type { Streamer } from '../../types/database';
import { BigNumbers } from '../components/BigNumbers';
import { Calendar } from '../components/Calendar';
import { escapeHTML, formatDuration, formatNumber, t } from '../utils';


export const StreamerDetail = ( { id, login, displayName }: Streamer, { dashboard }: ViewContext ) => {
  const stats = dashboard.stats.streamers().find( ( { streamer } ) => streamer.id === id );
  const dailyStats = dashboard.dailyStats.filter( ( { streamerId } ) => streamerId === id );

  return `
    <div class="flex flex-wrap items-center gap-5">
      <a href="#streamers" class="shrink-0 flex items-center justify-center size-10" title="${ t( 'streamerBack' ) }">
        ${ createElement( ArrowLeft, { class: 'size-6' } ).outerHTML }
      </a>

      <div class="min-w-0 flex-1">
        <h1 class="text-2xl font-semibold truncate">${ escapeHTML( displayName ) }</h1>
        <div class="text-sm text-zinc-500">@${ escapeHTML( login ) }</div>
      </div>

      <a href="https://www.twitch.tv/${ encodeURIComponent( login ) }" target="_blank" rel="noopener noreferrer" class="
        flex items-center gap-2 text-sm font-medium text-purple-700 dark:text-purple-400 hover:underline
      ">
        ${ t( 'streamerTwitch' ) }
        ${ createElement( ExternalLink, { class: 'size-4' } ).outerHTML }
      </a>
    </div>

    ${ BigNumbers( { items: [
      { label: t( 'streamerWatchtime' ), value: formatDuration( stats?.watchTime ?? 0 ) },
      { label: t( 'streamerDays' ), value: formatNumber( stats?.days ?? 0 ) },
      { label: t( 'streamerAverageDay' ), value: formatDuration( stats?.averagePerDay ?? 0, 1 ) },
      { label: t( 'streamerMaxDay' ), value: formatDuration( stats?.maxDay ?? 0, 1 ) }
    ] } ) }

    ${ Calendar( { dailyStats } ) }
  `;
};
