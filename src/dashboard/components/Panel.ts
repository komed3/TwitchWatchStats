import { t } from '../utils';


interface PanelProps {
  content: string;
  title?: string;
  tag?: string;
  props?: string;
}


export const Panel = ( { content, title, tag = 'section', props = '' }: PanelProps ) => `
  <${ tag } class="panel" ${ props }>
    ${ title ? `<h2>${ t( title ) }</h2>` : '' }
    ${ content }
  </${ tag }>
`;
