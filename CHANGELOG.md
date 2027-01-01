# Changelog

All notable changes to `@nera-static/theme-werkbank` are documented in this file. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and the theme follows [semantic versioning](https://semver.org/) over its contract (see the README).

## [1.2.0] - 2027-01-01

### Changed

-   The peer range of the optional `@nera-static/plugin-images` is `^1.1.1` (was `^1.0.2`), the first version without `cheerio`, whose current release depends on a vulnerable `domutils`. It requires Node.js 22.12 or later, like the theme. No change to views, styles, classes or `config/theme.yaml`.

## [1.1.0] - 2026-12-27

### Changed

-   The peer range of the optional `@nera-static/plugin-contact-form` is `^2.1.0` (was `^2.0.0`), so the theme is tested with the version whose `subject_field` lets a form field supply the email's subject. No change to views, styles, classes or tokens. `npm update` moves the theme and the plugin together; to use `subject_field`, publish the form's template again with `npx nera-contact-form --force`.

## [1.0.2] - 2026-12-08

### Changed

-   README: a live-demo badge under the title and a "Live demo" line before the documentation link, both pointing to [nera.js.org/themes/business/werkbank/](https://nera.js.org/themes/business/werkbank/): the demo nera.js.org builds from `@nera-static/starter-business` with `--variant werkbank`. No change to views, styles or tokens.

## [1.0.1] - 2026-12-07

### Changed

-   README: the hero without a picture (its texts run across the whole yellow panel) and the 3px rule that sets a one-page section off.

## [1.0.0] - 2026-12-07

### Added

-   The "Werkbank" business theme for trades (joiners, roofers, plumbers, fitters), a folding rule on a workshop floor: rule yellow, graphite text and 3px graphite lines, work-wear blue accent, no rounded corner. `views/`, `assets/css/theme.css`, `config/theme.yaml` and one self-hosted webfont, presentation only — no JavaScript, no third-party request.
-   The whole contract of `@nera-static/theme-business` 2.1.0, so a site switches between the two by changing `theme:` alone: the page types `pages/home.pug`, `default.pug`, `contact.pug`, `list.pug` and `gallery.pug`; the shell `layouts/layout.pug` with the blocks `head`, `header`, `main`, `footer` and `scripts`; the partials `head.pug`, `tokens.pug`, `helpers.pug`, `header.pug`, `lang-switch.pug`, `footer.pug`, `scripts.pug`, `page-header.pug`, `cards.pug`, `address.pug`, `opening-hours.pug` and `facts.pug`; the seams `head-extra.pug`, `nav-main.pug`, `footer-extra.pug`, `scripts-extra.pug`, `hero-media.pug`, `card-media.pug`, `contact-form.pug` and `stack-group.pug`; `facts` frontmatter, the visit block on the home page, `app.business` and styles for `@nera-static/plugin-one-page` sections.
-   The header's phone link `a.site-header__phone`, a `tel:` link to `app.business.phone` after the main navigation, only when a phone number is set. New public class `site-header__phone`, Werkbank's own.
-   Tokens: the sixteen of the Nera themes, with Werkbank's defaults; keys `label`, `tokens`, `extra_css`, `footer_links`, `footer.show_hours`.
-   `t()` keys: `Skip to content`, `Main navigation`, `Language`, `Legal`, `Opening hours`, `Closed`, `Contact details`, `Phone`, `Email`.
-   Font: Archivo (variable in weight and width, Latin) from `@fontsource-variable/archivo` 5.3.0, under the SIL Open Font License 1.1, in `assets/fonts/werkbank/` with its licence text; headings condensed at weight 800.
-   Optional peers, styled when present: `@nera-static/plugin-contact-form` `^2.0.0`, `plugin-images` `^1.0.2`, `plugin-navigation` `^3.1.0`, `plugin-social-media-links` `^3.0.0`.
