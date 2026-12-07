// §S7 "Same origin only" and §S22 "Fonts": every src, srcset and stylesheet
// href of the built pages is root-absolute or a fragment; every url() in the
// built CSS is root-absolute, a fragment, or — the theme's font — relative,
// resolving to a file the build wrote inside /fonts/werkbank/; Archivo is the
// latin wdth file of @fontsource-variable/archivo 5.3.0 with its licence; no
// http(s):// outside comments, no @import; a foreign extra_css entry is not
// linked.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, inject, it } from 'vitest'
import { attr, listFiles, pages, tags } from '@nera-static/test-utils'
import { ROOT } from './variants.js'

const builds = inject('builds')
const ASSETS = path.join(ROOT, 'assets')
const FONTS = path.join(ASSETS, 'fonts', 'werkbank')
const FONT_FILE = 'archivo-latin-wdth-normal.woff2'
// sha256 of files/archivo-latin-wdth-normal.woff2 in the npm tarball of
// @fontsource-variable/archivo@5.3.0 (npm pack, 2026-12-07).
const FONT_SHA256 = 'e3a28eade21a900c7155a247757f4b2834c07bb7ef07ad7efa55cebaac1e8f5e'
const FONT_URL = /^\.\.\/fonts\/werkbank\/[a-z0-9-]+\.woff2$/

const sameOrigin = (url) => /^\/(?![/\\])/.test(url) || url.startsWith('#')
const stylesheetsOf = (html) => tags(html, 'link').filter((a) => attr(a, 'rel') === 'stylesheet').map((a) => attr(a, 'href'))
const withoutComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '')
const urlsOf = (css) => [...css.matchAll(/url\(\s*(['"]?)([^'")]*)\1\s*\)/g)].map((m) => m[2])

const resourceUrls = (html) => {
    const urls = []
    for (const name of ['img', 'source', 'script', 'iframe', 'video', 'audio']) {
        for (const attrs of tags(html, name)) {
            const src = attr(attrs, 'src')
            if (src !== undefined) urls.push(src)
            const srcset = attr(attrs, 'srcset')
            if (srcset !== undefined) urls.push(...srcset.split(',').map((part) => part.trim().split(/\s+/)[0]))
        }
    }
    for (const attrs of tags(html, 'link')) {
        if (/stylesheet|preload|icon|manifest/.test(attr(attrs, 'rel') || '')) urls.push(attr(attrs, 'href'))
    }
    return urls
}

describe('Same origin only', () => {
    for (const name of ['default', 'overrides', 'noplugins', 'sub']) {
        it(`${name}: every src, srcset and stylesheet href is root-absolute or a fragment`, () => {
            let count = 0
            for (const { file, html } of pages(builds[name].public)) {
                for (const url of resourceUrls(html)) {
                    count++
                    expect(sameOrigin(url), `${file}: ${url}`).toBe(true)
                }
            }
            expect(count).toBeGreaterThan(22)
        })

        it(`${name}: every url() in the built CSS is root-absolute, a fragment or the theme's font`, () => {
            const files = listFiles(builds[name].public, ['.css'])
            expect(files).toContain(path.join('css', 'theme.css'))
            for (const file of files) {
                const css = withoutComments(fs.readFileSync(path.join(builds[name].public, file), 'utf-8'))
                for (const url of urlsOf(css)) {
                    if (file === path.join('css', 'theme.css')) {
                        // relative, so it survives base_path; inside /fonts/werkbank/
                        expect(url).toMatch(FONT_URL)
                        const target = path.resolve(builds[name].public, 'css', url)
                        expect(target.startsWith(path.join(builds[name].public, 'fonts', 'werkbank') + path.sep), url).toBe(true)
                        expect(fs.existsSync(target), url).toBe(true)
                    } else {
                        expect(sameOrigin(url) || url.startsWith('data:'), `${file}: ${url}`).toBe(true)
                    }
                }
                expect(css, file).not.toMatch(/@import/)
                expect(css, file).not.toMatch(/https?:\/\//)
            }
        })
    }

    it('assets/ contains no http:// or https:// outside comments and licence texts, and only the theme\'s font', () => {
        const files = listFiles(ASSETS, ['.css', '.svg', '.json', '.webmanifest', '.html'])
        expect(files).toContain(path.join('css', 'theme.css'))
        for (const file of files) {
            expect(withoutComments(fs.readFileSync(path.join(ASSETS, file), 'utf-8')), file).not.toMatch(/https?:\/\//)
        }
        expect(listFiles(ASSETS, ['.woff', '.woff2', '.ttf', '.otf', '.eot'])).toEqual([path.join('fonts', 'werkbank', FONT_FILE)])
    })

    it('links root-absolute extra_css entries after the theme\'s stylesheet and drops every other one', () => {
        for (const { file, html } of pages(builds.overrides.public)) {
            expect(stylesheetsOf(html), file).toEqual(['/css/theme.css', '/css/site.css'])
            expect(html, file).not.toMatch(/example\.org\/[xyztrn]\.css/)
            expect(html, file).not.toContain('relative.css')
        }
        expect(fs.existsSync(path.join(builds.overrides.public, 'css', 'site.css'))).toBe(true)
    })

    it('links only the theme\'s stylesheet when extra_css is the default []', () => {
        for (const { file, html } of pages(builds.default.public)) expect(stylesheetsOf(html), file).toEqual(['/css/theme.css'])
    })
})

describe('Fonts (§S19.7, §S22)', () => {
    const css = withoutComments(fs.readFileSync(path.join(ASSETS, 'css', 'theme.css'), 'utf-8'))
    const faces = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1])

    it('declares Archivo once, first, swapping, with its width and weight axes', () => {
        expect(css.trim().startsWith('@font-face')).toBe(true)
        expect(faces).toHaveLength(1)
        const [face] = faces
        expect(face).toMatch(/font-family:\s*'Archivo Variable';/)
        expect(face).toMatch(/font-style:\s*normal;/)
        expect(face).toMatch(/font-display:\s*swap;/)
        expect(face).toMatch(/font-weight:\s*100 900;/)
        // the wdth axis, which font-stretch: 68% needs
        expect(face).toMatch(/font-stretch:\s*62% 125%;/)
        expect(face).toMatch(/unicode-range:\s*U\+0000-00FF,/)
        expect(face).toContain(`src: url('../fonts/werkbank/${FONT_FILE}') format('woff2-variations');`)
    })

    it('has no url() outside the @font-face, and every url() resolves to a shipped file', () => {
        const urls = urlsOf(css)
        expect(urls).toHaveLength(faces.length)
        for (const url of urls) {
            expect(url).toMatch(FONT_URL)
            expect(fs.existsSync(path.resolve(ASSETS, 'css', url)), url).toBe(true)
        }
    })

    it('ships the latin wdth file of @fontsource-variable/archivo 5.3.0, unchanged', () => {
        const bytes = fs.readFileSync(path.join(FONTS, FONT_FILE))
        expect(bytes.subarray(0, 4).toString('latin1')).toBe('wOF2')
        expect(crypto.createHash('sha256').update(bytes).digest('hex')).toBe(FONT_SHA256)
    })

    it('ships Archivo\'s licence, the SIL Open Font License 1.1, next to the font', () => {
        const licence = fs.readFileSync(path.join(FONTS, 'LICENSE-archivo.txt'), 'utf-8')
        expect(licence).toMatch(/The Archivo Project Authors/)
        expect(licence).toMatch(/SIL Open Font License, Version 1\.1/)
    })
})
