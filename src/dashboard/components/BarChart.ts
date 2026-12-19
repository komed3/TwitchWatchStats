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


export const BarChart = ( { daily }: BarChartProps ) => {
  const id = `chart-${ crypto.randomUUID() }`, modes = [
    { id: 'watchTime', label: t( 'overviewChartWatchtime' ) },
    { id: 'streamers', label: t( 'overviewChartStreamers' ) },
    { id: 'averagePerStreamer', label: t( 'overviewChartAverage' ) }
  ] as const;
};
