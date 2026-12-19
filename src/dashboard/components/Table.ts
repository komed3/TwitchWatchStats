import { ChevronDown, ChevronUp, ChevronsUpDown, Filter, createElement } from 'lucide';

import { t } from '../utils';
import { Panel } from './Panel';


export interface TableColumn< T > {
  id: string;
  label: string;
  sortable?: boolean;
  value: ( row: T ) => string | number;
  render?: ( row: T ) => string;
}

interface TableProps< T > {
  rows: T[];
  columns: TableColumn< T >[];
  sortBy: string;
  sortDirection?: 'asc' | 'desc';
}


export const Table = < T, > ( { rows, columns, sortBy, sortDirection = 'desc' }: TableProps< T > ) => {
  const id = `table-${ crypto.randomUUID() }`; let currSort = sortBy, currDir = sortDirection;

  const renderRows = ( data: T[] ) => data.map( row => `
    <tr class="border-t border-zinc-200 dark:border-zinc-800">
      ${ columns.map( ( { value, render } ) => `<td class="px-4 py-3 text-sm">
        ${ render ? render( row ) : value( row ) }
      </td>` ).join( '' ) }
    </tr>
  ` ).join( '' );


  queueMicrotask( () => {
    const table = document.getElementById( id );
    const body = table?.querySelector< HTMLTableSectionElement >( 'tbody' );
    const filter = table?.querySelector< HTMLInputElement >( '[data-filter]' );
    if ( ! table || ! body ) return;

    const sort = () => {
      const column = columns.find( ( { id } ) => id === currSort )!;
      const sorted = [ ...rows ].sort( ( a, b ) => {
        const A = column.value( a ), B = column.value( b );
        const res = typeof A === 'number' && typeof B === 'number' ? A - B : String( A ).localeCompare( String( B ) );
        return currDir === 'asc' ? res : -res;
      } );

      body.innerHTML = renderRows( sorted );

      table.querySelectorAll< HTMLButtonElement >( '[data-sort]' ).forEach( btn => {
        const active = btn.dataset.sort === currSort;
        const icon = active ? currDir === 'asc' ? ChevronUp : ChevronDown : ChevronsUpDown;

        btn.querySelector( 'svg' )?.replaceWith( createElement( icon, { size: 14 } ) );
        btn.closest( 'th' )?.setAttribute( 'aria-sort', active ? currDir === 'asc' ? 'ascending' : 'descending' : 'none' );
        btn.classList.toggle( 'text-accent', active );
      } );

      if ( filter ) filter.dispatchEvent( new Event( 'input' ) );
    };

    table.addEventListener( 'click', e => {
      const button = ( e.target as HTMLElement ).closest< HTMLButtonElement >( '[data-sort]' );
      if ( ! button ) return;

      if ( currSort === button.dataset.sort ) currDir = currDir === 'asc' ? 'desc' : 'asc';
      else currSort = button.dataset.sort!, currDir = 'desc';

      sort();
    } );

    filter?.addEventListener( 'input', () => {
      const query = filter.value.trim().toLocaleLowerCase();

      body.querySelectorAll( 'tr' ).forEach( row => row.classList.toggle(
        'hidden', ! row.textContent?.toLocaleLowerCase().includes( query )
      ) );
    } );

    sort();
  } );


  return Panel( { props: `id="${ id }"`, content: `
    <div class="flex justify-end mb-4">
      <div class="relative w-full max-w-sm">
        <input data-filter type="search" placeholder="${ t( 'tableSearch' ) }" class="
          w-full pr-10 pl-3 py-2 text-sm bg-white dark:bg-zinc-900 border
          border-zinc-300 dark:border-zinc-700 rounded-md
        " />

        <span class="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none">
          ${ createElement( Filter, { class: 'size-4' } ).outerHTML }
        </span>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left whitespace-nowrap">
          <thead>
            <tr class="text-xs text-zinc-500"></tr>
          </thead>
          <tbody>${ renderRows( rows ) }</tbody>
        </table>
      </div>
    </div>
  ` } );
};
