import type { IconNode } from 'lucide';
import type { ActiveTab, DailyStats, Streamer, WatchInterval } from './database';
import type { TrackerOptions, TrackerOptionUpdates } from './options';


export type PeriodType = 'day' | 'week' | 'month' | 'year';

export interface DashboardData {
  streamers: Streamer[];
  intervals: WatchInterval[];
  activeTabs: ActiveTab[];
  dailyStats: DailyStats[];
}

export interface StreamerStats {
  streamer: Streamer;
  watchTime: number;
  days: number;
  averagePerDay: number;
  maxDay: number;
  percentage: number;
}

export interface PeriodStats {
  period: string;
  watchTime: number;
  days: number;
  averagePerDay: number;
  maxDay: number;
  streamers: number;
  averagePerStreamer: number;
}

export interface OverviewStats {
  watchTime: number;
  days: number;
  averagePerDay: number;
  maxDay: number;
  streamers: StreamerStats[];
  daily: Array< {
    date: string;
    watchTime: number;
    streamers: number;
    averagePerStreamer: number;
  } >;
}

export interface Stats {
  update ( data: DashboardData ) : void;
  streamers () : StreamerStats[];
  periods ( type: PeriodType, from?: string, to?: string ) : PeriodStats[];
  overview ( year: number ) : OverviewStats;
}

export interface Dashboard extends DashboardData {
  stats: Stats;
  options: TrackerOptions;
  refresh: () => Promise< void >;
  updateOptions: ( updates: TrackerOptionUpdates ) => Promise< void >;
  onUpdate: ( callback: () => void ) => () => void;
  getStreamer: ( id: number ) => Streamer | undefined;
}

export interface PageContext {
  id: string;
  label: string;
  icon: IconNode;
}

export interface ViewContext {
  hash: {
    uri: string;
    parts: string[];
  };
  manifest: browser._manifest.WebExtensionManifest;
  dashboard: Dashboard;
  page: PageContext;
  site: HTMLElement;
  content: HTMLElement;
  aside: HTMLElement;
}

export type DashboardView = ( props: ViewContext ) => string;

export interface DashboardPage extends PageContext {
  view: DashboardView;
}
