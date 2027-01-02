// What the tools that every app shares (npm run common) have to know about this one. It has layers, preload links (register.mjs) and a
// server for the tests of its own.
import { LIST } from '../configurator/js/designs/list.js';

export default {
  repo: 'Buildplans', home: 'configurator', js: 'configurator/js',
  /** What belongs to the site, and so to the copy for offline use and to the package for Nextcloud. */
  folders: ['configurator', 'catalogue', 'gallery'],
  /** The code and the texts of every design, the pictures and the receipt scanner are too much to fetch for everybody: kept when they are used. */
  offline: { later: /^gallery\/|^configurator\/js\/(blocks|designs(?!\/(list|load|categories)\.js))\/?|^configurator\/i18n\/(?!(nl|sv)\/common\.json)|^configurator\/vendor\/tesseract\//, /** a design and its settings */ link: /#./ },
  nextcloud: {
    id: 'buildplans',
    /** The gallery stays on the public site; choosing a design has the same pictures. */
    page: (/** @type {string} */ html) => html.replace(/^\s*<a class="galleryLink" href="\.\.\/gallery\/".*\n/gm, ''),
    /** The project of + in the Nextcloud app of a phone (nextcloud/lib/Direct/Creator.php). */
    empty: () => ({ app: 'buildplans', version: 1, name: '', made: 0, saved: 0, link: `#${LIST[0].id}?v=2` }),
  },
};
