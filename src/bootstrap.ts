// Separate entry surfaces keep map viewing independent of flight input and Phaser.
import { siteRoute } from './site-route';

window.addEventListener('hashchange', () => window.location.reload());
const hash = window.location.hash;
const sites = import.meta.env.MODE === 'sites';

switch (siteRoute(hash, window.location.search, sites)) {
  case 'map':
    if (hash.startsWith('#/map/room/')) {
      document.querySelector('#app')!.textContent = 'Watch the DM’s shared screen for the galaxy map.';
    } else {
      import('./galaxy/view').then(module => module.showGalaxyMap()).catch(showLoadError);
    }
    break;
  case 'galactiquarium':
    import('./galactiquarium/view').catch(showLoadError);
    break;
  case 'games':
    import('./games/view').catch(showLoadError);
    break;
  case 'roulette':
    import('./roulette/view').catch(showLoadError);
    break;
  case 'holdem':
    import('./holdem/view').catch(showLoadError);
    break;
  case 'blackjack':
    import('./blackjack/view').catch(showLoadError);
    break;
  case 'casino-coolio':
    import('./slots/view').catch(showLoadError);
    break;
  case 'tanks':
    import('./tanks/view').catch(showLoadError);
    break;
  case 'shop':
    import('./shops/player').then(module => module.openShop(hash.slice('#/shop/room/'.length))).catch(showLoadError);
    break;
  case 'rooms':
    import('./rooms/view').catch(showLoadError);
    break;
  case 'flight':
    import('./main').catch(showLoadError);
    break;
  case 'home':
    import('./home/view').catch(showLoadError);
    break;
}
function showLoadError(error: unknown) {
  console.error(error);
  document.querySelector('#app')!.textContent = 'The app could not load. Reload to try again.';
}
