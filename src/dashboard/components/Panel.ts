import { t } from '../utils';


interface PanelProps {
  title: string;
  content: string;
  tag?: string;
  props?: string;
}


export const Panel = ( { title, content, tag = 'section', props = '' }: PanelProps ) => `
  <${ tag } class="panel" ${ props }><h2>${ t( title ) }</h2>${ content }</${ tag }>
`;
