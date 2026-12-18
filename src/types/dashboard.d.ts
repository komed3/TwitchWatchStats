import type { IconNode } from 'lucide';


export interface DashboardViewProps {
  site: HTMLElement;
  content: HTMLElement;
  aside: HTMLElement;
  hash: string;
}

export type DashboardView = ( props: DashboardViewProps ) => string;

export interface DashboardPage {
  id: string;
  label: string;
  icon: IconNode;
  view: View;
}
