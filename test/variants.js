// The fixture variants the global setup builds once per run, and the values
// the tests read back from them.
import fs from 'node:fs'
import path from 'node:path'
import { listFiles, loadYaml, writeFiles } from '@nera-static/test-utils'
import { appendYaml } from '@nera-static/test-utils/theme'

export const ROOT = path.resolve(import.meta.dirname, '..')
export const SITE = path.join(ROOT, 'test', 'site')

export const OVERRIDE = { token: 'color.accent', value: '#006400' }

// A site token the theme does not define, with a value that would close the rule.
export const INJECTED = { token: 'color.injected', value: 'red}body{display:none' }

// What the fixture's footer-extra override prints.
export const MARKER = '<!-- fixture: footer-extra override-->'

export const BASE_PATH = '/sub'

// `extra_css` of the overrides variant: one same-origin entry, which the
// variant provides, then every form that points at another host or is not
// root-absolute.
export const EXTRA_CSS = [
    '/css/site.css',
    'https://example.org/x.css',
    '//example.org/y.css',
    '/\\example.org/z.css',
    '/\t/example.org/t.css',
    '/\r/example.org/r.css',
    '/\n/example.org/n.css',
    'css/relative.css',
]

// The address fields of `business` in config/app.yaml (§S3.1).
const ADDRESS_FIELDS = ['street', 'postal_code', 'city', 'country', 'phone', 'email']

// config/app.yaml without the `business` keys named, written back as JSON
// (which is YAML).
const withoutBusiness = (site, keys) => {
    const file = path.join(site, 'config', 'app.yaml')
    const app = loadYaml(file)
    for (const key of keys) delete app.business[key]
    fs.writeFileSync(file, `${JSON.stringify(app, null, 4)}\n`)
}

export const VARIANTS = {
    // The fixture as committed.
    default: null,
    // Tokens: a changed accent and a site token with `}`; same origin only:
    // `extra_css` entries pointing at other hosts. The fixture's own
    // footer_links stay. JSON is YAML, and it writes the tab, CR and LF of
    // EXTRA_CSS as escapes.
    overrides: (site) => writeFiles(site, {
        'config/theme.yaml': `${JSON.stringify({
            tokens: { color: { accent: OVERRIDE.value, injected: INJECTED.value } },
            extra_css: EXTRA_CSS,
            footer_links: loadYaml(path.join(SITE, 'config', 'theme.yaml')).footer_links,
        }, null, 4)}\n`,
        'theme/assets/css/site.css': '.site-main { outline: 0; }\n',
    }),
    // Without plugins: no plugin dependency, no vendor copies, no seam
    // overrides (every seam at the theme's default), and no .neraignore
    // (without plugin-images the originals are what the pages show).
    noplugins: (site) => {
        const pkgFile = path.join(site, 'package.json')
        const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf-8'))
        delete pkg.dependencies
        writeFiles(site, {
            'package.json': `${JSON.stringify(pkg, null, 4)}\n`,
            '.neraignore': null,
            'theme/views/vendor': null,
            'theme/views/partials': null,
        })
    },
    // No address and no contact details in `business`: the English home
    // page's div.visit holds the opening hours only. The German home page
    // loses `show_hours` and with it div.visit.
    noaddress: (site) => {
        withoutBusiness(site, ADDRESS_FIELDS)
        const home = path.join(site, 'pages', 'de', 'index.md')
        fs.writeFileSync(home, fs.readFileSync(home, 'utf-8').replace(/^show_hours: true\n/m, ''))
    },
    // No opening hours in `business`: div.visit holds the address only.
    nohours: (site) => withoutBusiness(site, ['hours', 'hours_note']),
    // No phone number in `business`, the rest kept: no phone link in the
    // header (§S19.6).
    nophone: (site) => withoutBusiness(site, ['phone']),
    // Subdirectory deploy.
    sub: (site) => appendYaml(site, 'app.yaml', `base_path: ${BASE_PATH}`),
    // No `lang` in config/app.yaml and none in the English pages: their
    // <html lang> falls back to `en`.
    lang: (site) => {
        const edit = (file, change) => fs.writeFileSync(file, change(fs.readFileSync(file, 'utf-8')))
        edit(path.join(site, 'config', 'app.yaml'), (text) => text.replace(/^lang: .*\n/m, ''))
        for (const file of listFiles(path.join(site, 'pages'), ['.md'])) {
            edit(path.join(site, 'pages', file), (text) => text.replace(/^lang: en\n/m, ''))
        }
    },
}
