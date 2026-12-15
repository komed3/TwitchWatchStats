import type { Column } from '../types/dashboard';
import { escape } from './formatter';


let tableCounter = 0;


export function table ( rows: Record< string, unknown >[], columns: Column[], initialSort = 'watchTime' ) : string {
  const id = `table-${ ++tableCounter }`;
  const sortIndex = Math.max( 0, columns.findIndex( ( { key } ) => key === initialSort ) );
  const sorted = [ ...rows ].sort( ( a, b ) => Number( b[ initialSort ] ?? 0 ) - Number( a[ initialSort ] ?? 0 ) );

  const head = columns.map( ( { label }, i ) =>
    `<th class="sortable ${ i === sortIndex ? 'sorted' : '' }" data-column="${ i }" aria-sort="${ i === sortIndex ? 'descending' : 'none' }">
      ${ escape( label ) } <span class="sort-arrow">${ i === sortIndex ? '↓' : '↕' }</span>
    </th>`
  ).join( '' );

  const body = sorted.map( row =>
    `<tr data-row="${ escape( String( row.id ?? '' ) ) }">${ columns.map( col => {
      const value = col.value( row );
      return `<td data-value="${ escape( value ) }">${ escape( col.display ? col.display( row ) : value ) }</td>`;
    } ).join( '' ) }</tr>`
  ).join( '' );

  return `<div class="table-tools"><input type="search" placeholder="Filter..." aria-label="Filter table"></div>
    <div class="table-wrap"><table data-id="${ id }" data-sort-column="${ sortIndex }" data-sort-direction="desc">
      <thead><tr>${ head }</tr></thead>
      <tbody>${ body || `<tr><td colspan="${ columns.length }" class="empty">No data available</td></tr>` }</tbody>
    </table></div>`;
}
