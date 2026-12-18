import { createElement, type IconNode, LoaderCircle } from 'lucide';


interface ButtonProps {
  action: string;
  text: string;
  type?: string;
  icon?: IconNode;
}


export const Button = ( { action, text, type = 'button', icon }: ButtonProps ) => `
  <button type="${ type }" data-action="${ action }" class="
    group flex justify-center items-center min-w-30 h-11 px-3 py-2.5 text-sm font-medium text-white
    bg-accent hover:opacity-90 rounded-lg disabled:pointer-events-none disabled:opacity-60
  ">
    ${ createElement( LoaderCircle, { size: 20, class: 'hidden group-disabled:block animate-spin' } ).outerHTML }
    <span class="flex justify-center items-center gap-3 group-disabled:hidden">
      ${ icon ? createElement( icon, { size: 20 } ).outerHTML : '' }
      <span>${ text }</span>
    </span>
  </button>
`;
