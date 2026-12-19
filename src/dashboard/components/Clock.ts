import { formatDuration } from '../utils';


interface ClockProps {
  value: number;
  partLength?: number;
}


export const Clock = ( { value, partLength }: ClockProps ) => {
  const id = `clock-${ crypto.randomUUID() }`;

  queueMicrotask( () => {
    const clock = document.getElementById( id );
    if ( ! clock ) return;

    const start = Date.now();
    const update = () => clock.textContent = formatDuration( value + Date.now() - start, partLength );
    update();

    const timer = setInterval( () => {
      if ( ! clock.isConnected ) return clearInterval( timer );
      update();
    }, 1000 );
  } );

  return `<time id="${ id }">${ formatDuration( value, partLength ) }</time>`;
};
