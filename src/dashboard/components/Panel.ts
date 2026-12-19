import { t } from '../utils';


interface PanelProps {
  content: string;
  title?: string;
  tag?: string;
  props?: string;
}


export const Panel = ( { content, title, tag = 'section', props = '' }: PanelProps ) => `
  <${ tag } class="w-full p-5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg" ${ props }>
    ${ title ? `<h2 class="-mt-1 mb-5 text-xl font-semibold">${ t( title ) }</h2>` : '' }
    ${ content }
  </${ tag }>
`;
