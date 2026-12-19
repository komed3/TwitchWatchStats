import type { DailyStats } from '../../types/database';
import { Empty } from './Empty';
import { Panel } from './Panel';
import { formatDate, formatDuration, t } from '../utils';


interface CalendarProps {
  dailyStats: DailyStats[];
}


export const Calendar = ( { dailyStats }: CalendarProps ) => {
  const years = new Map< number, Map< string, number > >();
};
