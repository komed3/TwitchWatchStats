import { ChevronDown, ChevronUp, ChevronsUpDown, createElement } from 'lucide';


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
  const id = `table-${ crypto.randomUUID() }`;
  let currentSort = sortBy, direction = sortDirection;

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
      const column = columns.find( ( { id } ) => id === currentSort )!;
      const sorted = [ ...rows ].sort( ( a, b ) => {
        const A = column.value( a ), B = column.value( b );
        const res = typeof A === 'number' && typeof B === 'number' ? A - B : String( A ).localeCompare( String( B ) );
        return direction === 'asc' ? res : -res;
      } );

      body.innerHTML = renderRows( sorted );

      table.querySelectorAll< HTMLButtonElement >( '[data-sort]' ).forEach( btn => {
        const active = btn.dataset.sort === currentSort;
        const icon = active ? direction === 'asc' ? ChevronUp : ChevronDown : ChevronsUpDown;

        btn.querySelector( 'svg' )?.replaceWith( createElement( icon, { size: 14 } ) );
        btn.closest( 'th' )?.setAttribute( 'aria-sort', active ? direction === 'asc' ? 'ascending' : 'descending' : 'none' );
        btn.classList.toggle( 'text-accent', active );
      } );

      if ( filter ) filter.dispatchEvent( new Event( 'input' ) );
    };
  } );
};
