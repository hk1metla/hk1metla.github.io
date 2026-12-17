# hk1metla.github.io

Research portfolio of Shahzaib Naeem, served by GitHub Pages at https://hk1metla.github.io/.

A static site with no build step and no framework. All content renders without JavaScript; scripts only add motion, the hero visualisation, filters and the theme switch.

## Structure

```
index.html                     Home page
research/skillens/             Skillens research summary (ScholarlyArticle metadata)
research/quantmind/            QuantMind research summary (ScholarlyArticle metadata)
assets/css/tokens.css          Colours (dark and light), type scale, spacing, motion timings
assets/css/base.css            Reset, typography, container, background system
assets/css/components.css      Navigation, hero, research showcases, gallery, map, timeline, articles
assets/css/animations.css      Hero entrance, scroll reveals, chart transitions, reduced-motion rules
assets/css/responsive.css      Laptop, tablet, phone and narrow-phone layouts, print
assets/js/theme.js             Dark and light theme, saved in localStorage, circular view transition
assets/js/main.js              Navigation, mobile menu, active section, project filters, chart toggle
assets/js/motion.js            Scroll reveals with failsafes, magnetic buttons, pointer lighting
assets/js/visualisations.js    Hero loss-surface landscape and the Skillens dot field (Canvas 2D)
assets/fonts/                  Instrument Sans, Geist, IBM Plex Mono (subset WOFF2, SIL Open Font Licence)
assets/images/                 Portrait, project images, contour pattern, social preview
profile.jpg                    Original portrait
Shahzaib-Naeem-CV.pdf          Academic CV
```

## Accuracy

Every number on the site comes from the linked preprints, repositories or official documents. The hero landscape and the cards marked "Schematic" are illustrations, not results. If a result changes, update the figure, its caption and the research page together.

## Preview locally

```
python3 -m http.server
```

Then open http://localhost:8000.
