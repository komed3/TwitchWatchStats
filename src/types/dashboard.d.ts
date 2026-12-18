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
  streamers: Streamer[];
  intervals: WatchInterval[];
  dailyStats: DailyStats[];
}

export interface DashboardPageProps {
  id: string;
  label: string;
  icon: IconNode;
}

export interface DashboardViewProps {
  manifest: browser._manifest.WebExtensionManifest;
  site: HTMLElement;
  content: HTMLElement;
  aside: HTMLElement;
  hash: string;
  dashboard: Dashboard;
  page: DashboardPageProps;
}

export type DashboardView = ( props: DashboardViewProps ) => string;

export interface DashboardPage extends DashboardPageProps {
  view: DashboardView;
}
