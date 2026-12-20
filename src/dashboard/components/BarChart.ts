import { formatDate, t } from '../utils';
import { Panel } from './Panel';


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


  return Panel( { title: 'overviewChart', props: `id="${ id }"`, actions: `
    <div class="flex flex-wrap gap-2 select-none">
      ${ modes.map( ( { id: mode, label }, index ) => `
        <button data-mode="${ mode }" class="px-3 py-1.5 text-xs font-medium rounded-md ${
          index === 0 ? 'bg-accent text-white' : 'bg-zinc-100 dark:bg-zinc-800'
        }">${ label }</button>
      ` ).join( '' ) }
    </div>
  `, content: `
    <canvas class="w-full aspect-3/1"></canvas>

    <div class="flex justify-between mt-2 text-xs text-zinc-500">
      <span>${ formatDate( new Date( `${ daily[ 0 ].date }T12:00:00` ).getTime() ) }</span>
      <span>${ formatDate( new Date( `${ daily.at( -1 )!.date }T12:00:00` ).getTime() ) }</span>
    </div>
  ` } );
};
