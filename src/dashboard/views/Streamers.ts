import type { ViewContext } from '../../types/dashboard';
import type { Streamer, WatchInterval } from '../../types/database';
import { Empty } from '../components/Empty';
import { Heading } from '../components/Heading';
import { Table, type TableColumn } from '../components/Table';
import { formatDuration, formatNumber, t } from '../utils';


interface StreamerStats {
  streamer: Streamer;
  watchTime: number;
  intervals: number;
  days: number;
  average: number;
  maxInterval: number;
}


export const Streamers = () => {
  return '';
};
