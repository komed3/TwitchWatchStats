interface BigNumber {
  label: string;
  value: string;
}

interface BigNumbersProps {
  items: BigNumber[];
}


export const BigNumbers = ( { items }: BigNumbersProps ) => `
  <div class="grid grid-cols-2 xl:grid-cols-4 gap-4">
    ${ items.map( ( { label, value } ) => `
      <div class="p-5 bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg">
        <div class="text-sm text-zinc-500">${ label }</div>
        <div class="mt-1 text-2xl font-semibold tabular-nums">${ value }</div>
      </div>
    ` ).join( '' ) }
  </div>
`;
