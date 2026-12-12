browser.webNavigation.onHistoryStateUpdated.addListener( ( { frameId, tabId } ) => {
  if ( frameId !== 0 ) return;
  browser.tabs.sendMessage( tabId, { type: 'twitch-navigation' } ).catch( () => {} );
}, { url: [ { hostSuffix: 'twitch.tv' } ] } );
