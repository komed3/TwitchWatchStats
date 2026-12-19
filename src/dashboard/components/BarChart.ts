import { Panel } from './Panel';
import { formatDate, formatDuration, formatNumber, t } from '../utils';


interface ChartDay {
  date: string;
  watchTime: number;
  streamers: number;
  averagePerStreamer: number;
}

interface BarChartProps {
  daily: ChartDay[];
}


export const BarChart = () => {};
