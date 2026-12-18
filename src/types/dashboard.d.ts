import type { IconNode } from 'lucide';
import type { DailyStats, Streamer, WatchInterval } from './database';


export interface DashboardData {
  streamers: Streamer[];
  intervals: WatchInterval[];
  dailyStats: DailyStats[];
}

export interface Dashboard {
  refresh: () => Promise< void >;
  streamers: () => Streamer[];
  intervals: () => WatchInterval[];
  dailyStats: () => DailyStats[];
  onUpdate: ( callback: () => void ) => () => void;
}

export interface DashboardViewProps {
  manifest: browser._manifest.WebExtensionManifest;
  site: HTMLElement;
  content: HTMLElement;
  aside: HTMLElement;
  hash: string;
  dashboard: Dashboard;
}

export type DashboardView = ( props: DashboardViewProps ) => string;

export interface DashboardPage {
  id: string;
  label: string;
  icon: IconNode;
  view: DashboardView;
}
