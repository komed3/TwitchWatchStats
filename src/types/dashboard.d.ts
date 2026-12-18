import type { IconNode } from 'lucide';
import type { DailyStats, Streamer, WatchInterval } from './database';


export interface DashboardData {
  streamers: Streamer[];
  intervals: WatchInterval[];
  dailyStats: DailyStats[];
}

export interface Dashboard {
  refresh: () => Promise< void >;
  onUpdate: ( callback: () => void ) => () => void;
  getStreamer: ( id: number ) => Streamer | undefined;
  streamers: Streamer[];
  intervals: WatchInterval[];
  dailyStats: DailyStats[];
}

export interface PageContext {
  id: string;
  label: string;
  icon: IconNode;
}

export interface ViewContext {
  hash: string;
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
