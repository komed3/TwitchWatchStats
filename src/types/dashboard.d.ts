export type Page = 'overview' | 'streamers' | 'periods' | 'settings';
export type ChartType = 'area' | 'bar';

export interface Column {
  key?: string;
  label: string;
  value: ( row: Record< string, unknown > ) => string | number;
  display?: ( row: Record< string, unknown > ) => string;
}
