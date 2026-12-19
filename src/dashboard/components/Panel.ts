import { t } from '../utils';


interface PanelProps {
  content: string;
  title?: string;
  actions?: string;
  tag?: string;
  props?: string;
}


export const Panel = ( { content, title, actions = '', tag = 'section', props = '' }: PanelProps ) => `
  <${ tag } class="w-full p-5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg" ${ props }>
    ${ title || actions ? `
      <header class="flex items-center justify-between gap-4 -mt-1 mb-5">
        ${ title ? `<h2 class="text-xl font-semibold">${ t( title ) }</h2>` : '' }
        ${ actions }
      </header>
    ` : '' }
    ${ content }
  </${ tag }>
`;
