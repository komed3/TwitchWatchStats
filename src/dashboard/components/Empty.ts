interface EmptyProps {
  text: string;
}


export const Empty = ( { text }: EmptyProps ) => `
  <div class="">
    <p class="">${ text }</p>
  </div>
`;
