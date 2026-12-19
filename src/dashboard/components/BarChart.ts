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


  queueMicrotask( () => {
    const chart = document.getElementById( id );
    const canvas = chart?.querySelector< HTMLCanvasElement >( 'canvas' );
    const context = canvas?.getContext( '2d' );
    if ( ! chart || ! canvas || ! context ) return;

    let mode = 'watchTime';

    const draw = () => {
      const { width, height } = canvas.getBoundingClientRect(), ratio = window.devicePixelRatio || 1;
      canvas.width = width * ratio, canvas.height = height * ratio;
      context.setTransform( ratio, 0, 0, ratio, 0, 0 );
      context.clearRect( 0, 0, width, height );
      context.fillStyle = '#6441a5';

      const values = daily.map( day => day[ mode as keyof ChartDay ] as number );
      const max = Math.max( 1, ...values ), gap = 1, barWidth = width / values.length;

      values.forEach( ( value, i ) => {
        const barHeight = value / max * height;
        context.fillRect( i * barWidth, height - barHeight, Math.max( 1, barWidth - gap ), barHeight );
      } );
    };

    chart.querySelectorAll< HTMLButtonElement >( '[data-mode]' ).forEach( btn => {
      btn.addEventListener( 'click', () => {
        mode = btn.dataset.mode!;

        chart.querySelectorAll( '[data-mode]' ).forEach( item => {
          item.classList.toggle( 'bg-accent', item === btn );
          item.classList.toggle( 'text-white', item === btn );
          item.classList.toggle( 'bg-zinc-100', item !== btn );
          item.classList.toggle( 'dark:bg-zinc-800', item !== btn );
        } );

        draw();
      } );
    } );

    new ResizeObserver( draw ).observe( canvas );
    draw();
  } );
};
