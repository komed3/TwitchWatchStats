import type { ViewContext } from '../../types/dashboard';
import type { DailyStats } from '../../types/database';
import { Empty } from '../components/Empty';
import { Heading } from '../components/Heading';
import { Panel } from '../components/Panel';
import { Table, type TableColumn } from '../components/Table';
import { formatDate, formatDuration, formatNumber, t } from '../utils';


interface PeriodStats {
  date: number;
  watchTime: number;
  intervals: number;
  days: number;
  streamers: Set< number >;
}


export const Periods = ( { dashboard, page, content }: ViewContext ) => {
  let from = '', to = '', type = 'day';

  return ``;
};
