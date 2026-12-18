interface EmptyProps {
  text: string;
}


export const Empty = ( { text }: EmptyProps ) => `
  <div class="px-8 py-12 text-center">
    <span class="text-sm text-zinc-500">${ text }</span>
  </div>
`;
