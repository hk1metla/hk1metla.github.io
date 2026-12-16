# hk1metla.github.io

Research portfolio of Shahzaib Naeem, served by GitHub Pages at https://hk1metla.github.io/.

A static site with no build step and no framework.

## Structure

```
index.html                 All page content. Works without JavaScript.
assets/css/tokens.css      Colours (dark and light), type scale, spacing, motion timings
assets/css/base.css        Reset, typography, container
assets/css/components.css  Navigation, hero, research, projects, timeline, contact
assets/css/animations.css  Entrance and reveal motion, reduced-motion overrides
assets/css/responsive.css  Tablet, mobile and print rules
assets/js/theme.js         Dark and light theme switch, saved in localStorage
assets/js/main.js          Sticky navigation, mobile menu, active section, scroll progress
assets/js/motion.js        Section reveals
assets/js/visualisations.js Hero nearest-neighbour graph and result dot grids
assets/fonts/              Space Grotesk, Geist, JetBrains Mono (subset WOFF2, SIL Open Font Licence)
assets/images/             Portrait (WebP) and social preview image
profile.jpg                Original portrait, used as fallback and in structured data
Shahzaib-Naeem-CV.pdf      Academic CV
```

## Editing

- Colours, fonts and spacing: `assets/css/tokens.css`.
- Text, research results and project details: `index.html`. Every number on the page comes from the linked repositories and preprints. Update the figure captions if a result changes.
- Preview locally with `python3 -m http.server` and open http://localhost:8000.
