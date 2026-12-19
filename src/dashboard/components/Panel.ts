import { t } from '../utils';


interface PanelProps {
  content: string;
  title?: string;
  actions?: string;
  tag?: string;
  props?: string;
}


export const Panel = ( { content, title, actions = '', tag = 'section', props = '' }: PanelProps ) => `
  <${ tag } class="panel" ${ props }>
    ${ title || actions ? `
      <header class="flex items-center justify-between gap-4">
        ${ title ? `<h2>${ t( title ) }</h2>` : '<span></span>' }
        ${ actions }
      </header>
    ` : '' }
    ${ content }
  </${ tag }>
`;
