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
