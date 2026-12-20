import { createElement, type IconNode, LoaderCircle } from 'lucide';


interface ButtonProps {
  action: string;
  text: string;
  type?: string;
  icon?: IconNode;
}


export const Button = ( { action, text, type = 'button', icon }: ButtonProps ) => `
  <button type="${ type }" data-action="${ action }" class="
    group flex justify-center items-center min-w-30 h-11 px-4 text-sm font-medium text-white bg-accent
    hover:opacity-90 rounded-lg select-none disabled:pointer-events-none disabled:opacity-60
  ">
    ${ createElement( LoaderCircle, { class: 'hidden group-disabled:block size-5 animate-spin' } ).outerHTML }
    <span class="flex justify-center items-center gap-3 group-disabled:hidden">
      ${ icon ? createElement( icon, { class: 'size-5' } ).outerHTML : '' }
      <span>${ text }</span>
    </span>
  </button>
`;
