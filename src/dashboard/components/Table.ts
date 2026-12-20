import { ChevronDown, ChevronUp, ChevronsUpDown, Filter, createElement } from 'lucide';

import { t } from '../utils';
import { Panel } from './Panel';


export interface TableColumn< T > {
  id: string;
  label: string;
  className?: string;
  sortable?: boolean;
  value: ( row: T ) => string | number;
  render?: ( row: T ) => string;
}

interface TableProps< T > {
  rows: T[];
  columns: TableColumn< T >[];
  sortBy: string;
  sortDirection?: 'asc' | 'desc';
  title?: string;
}


export const Table = < T, > ( { rows, columns, sortBy, sortDirection = 'desc', title = '&nbsp;' }: TableProps< T > ) => {
  const id = `table-${ crypto.randomUUID() }`; let currSort = sortBy, currDir = sortDirection;

  const renderRows = ( data: T[] ) => data.map( row => `
    <tr class="border-t border-zinc-200 dark:border-zinc-800 *:not-first:pl-4 *:not-last:pr-4">
      ${ columns.map( ( { className, value, render } ) => `<td class="py-3 text-sm ${ className }">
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

        btn.querySelector( 'svg' )?.replaceWith( createElement( icon, { class: 'size-5' } ) );
        btn.closest( 'th' )?.setAttribute( 'aria-sort', active ? currDir === 'asc' ? 'ascending' : 'descending' : 'none' );
        btn.classList.toggle( 'text-purple-700', active ), btn.classList.toggle( 'dark:text-purple-400', active );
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


  return Panel( { title, props: `id="${ id }"`, actions: `
    <div class="relative w-full max-w-sm">
      <input data-filter type="search" placeholder="${ t( 'tableSearch' ) }" class="
        w-full pr-10 pl-3 py-2 text-sm bg-white dark:bg-zinc-900 border
        border-zinc-300 dark:border-zinc-700 rounded-md
      " />

      <span class="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none">
        ${ createElement( Filter, { class: 'size-4' } ).outerHTML }
      </span>
    </div>
  `, content: `
    <div class="overflow-x-auto">
      <table class="w-full text-left whitespace-nowrap">
        <thead>
          <tr class="text-[11px] select-none *:not-first:pl-4 *:not-last:pr-4">
            ${ columns.map( ( { id, label, className, sortable } ) => `
              <th scope="col" class="py-3 font-semibold ${ className }" aria-sort="${
                id === sortBy ? sortDirection === 'asc' ? 'ascending' : 'descending' : 'none'
              }">
                ${ sortable === false ? label : `
                  <button data-sort="${ id }" class="inline-flex items-center gap-1.5 uppercase ${
                    id === sortBy ? 'text-purple-700 dark:text-purple-400' : ''
                  }">
                    ${ label }
                    ${ createElement( id === sortBy
                      ? sortDirection === 'asc' ? ChevronUp : ChevronDown
                      : ChevronsUpDown, { class: 'size-5' } ).outerHTML }
                  </button>
                ` }
              </th>
            ` ).join( '' ) }
          </tr>
        </thead>
        <tbody>${ renderRows( rows ) }</tbody>
      </table>
    </div>
  ` } );
};
