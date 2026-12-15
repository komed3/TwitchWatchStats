import type { ChartType } from '../types/dashboard';
import { duration, escape } from './formatter';


export let chartType: ChartType = 'area';
export const setChartType = ( type: ChartType ) => chartType = type;


export function chart ( rows: { label: string; value: number }[], type = chartType ) : string {
  const width = 900, height = 250, left = 42, right = 12, top = 14, bottom = 34;
  const innerWidth = width - left - right, innerHeight = height - top - bottom;
  const max = Math.max( 1, ...rows.map( row => row.value ) );

  const points = rows.map( ( { value }, index ) => ( {
    x: left + ( rows.length < 2 ? innerWidth / 2 : index * innerWidth / ( rows.length - 1 ) ),
    y: top + innerHeight - value / max * innerHeight, value
  } ) );

  const path = type === 'area' ? points.map(
    ( { x, y }, i ) => `${ i ? 'L' : 'M' } ${ x.toFixed( 2 ) } ${ y.toFixed( 2 ) }`
  ).join( ' ' ) : '';

  const bars = type === 'bar' ? points.map( ( { x, y, value }, i ) => {
    const step = innerWidth / Math.max( 1, rows.length ), barWidth = Math.max( 1, step * 0.72 );

    return `<rect x="${ x - barWidth / 2 }" y="${ y }" width="${ barWidth }" height="${ top + innerHeight - y }">
      <title>${ escape( rows[ i ].label ) }: ${ duration( value ) }</title>
    </rect>`;
  } ).join( '' ) : '';

  const labels = [ 0, Math.floor( ( rows.length - 1 ) / 2 ), rows.length - 1 ]
    .filter( ( value, index, array ) => rows.length && array.indexOf( value ) === index )
    .map( index => `<text x="${ points[ index ].x }" y="${ height - 8 }" text-anchor="middle">${ escape( rows[ index ].label ) }</text>` ).join( '' );

  return `<div class="chart-wrap"><svg class="chart" viewBox="0 0 ${ width } ${ height }" role="img" aria-label="Daily watch time chart">
    <line x1="${ left }" y1="${ top + innerHeight }" x2="${ width - right }" y2="${ top + innerHeight }" class="axis"/>
    ${ type === 'bar' ? `<g class="bars">${ bars }</g>` :
      `<path class="area" d="${ path } L ${ points.length ? points[ points.length - 1 ].x : left } ${ top + innerHeight } L ${ left } ${ top + innerHeight } Z"/>` +
      `<path class="line" d="${ path }"/>`
    }
    ${ labels }
  </svg></div>`;
}
