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
      ${ columns.map( ( { value, render } ) => `<td class="px-4 py-3 text-sm">${ render ? render( row ) : value( row ) }</td>` ).join( '' ) }
    </tr>
  ` ).join( '' );


  queueMicrotask( () => {
    const table = document.getElementById( id );
    const body = table?.querySelector< HTMLTableSectionElement >( 'tbody' );
    const filter = table?.querySelector< HTMLInputElement >( '[data-filter]' );
    if ( ! table || ! body ) return;
  } );
};
