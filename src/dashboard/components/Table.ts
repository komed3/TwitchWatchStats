import { ChevronDown, ChevronUp, ChevronsUpDown, createElement } from 'lucide';


export interface TableColumn< T > {
  id: string;
  label: string;
  sortable?: boolean;
  value: ( row: T ) => string | number;
  render?: ( row: T ) => string;
}
