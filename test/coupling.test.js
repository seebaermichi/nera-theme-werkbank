// "No unlisted plugin coupling" from the shared suite: every class selector
// in theme.css is a public class or a listed plugin class, plugin-navigation
// is styled only under .site-header__nav, social-media-links only under
// .site-footer, and the contact form's hidden parts are left alone. With it
// what the theme demands of its stylesheet: motion and focus, its own
// custom properties, the Werkbank headings (§S19.7).
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { couplingSuite } from '@nera-static/test-utils/theme'
import { PLUGIN_CLASSES, PUBLIC_CLASSES, UNSTYLED_PLUGIN_CLASSES } from './contract.js'
import { ROOT } from './variants.js'

couplingSuite({
    root: ROOT,
    classes: PUBLIC_CLASSES,
    plugins: PLUGIN_CLASSES,
    minClasses: 60,
    scopes: { 'nav': '.site-header__nav', 'social-media-links': '.site-footer' },
    unstyled: UNSTYLED_PLUGIN_CLASSES,
})

const css = fs.readFileSync(path.join(ROOT, 'assets', 'css', 'theme.css'), 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '')

// The declarations of the rule in `source` whose prelude is exactly `selector`.
const ruleOf = (selector, source = css) => {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/,\s*/g, ',\\s*')
    return new RegExp(`(^|\\n)${escaped}\\s*\\{([^}]*)\\}`).exec(source)?.[2] ?? ''
}

// The index of the `}` that closes the block whose `{` is at `open`.
const closingBrace = (source, open) => {
    let depth = 0
    let end = open
    for (; end < source.length; end++) {
        if (source[end] === '{') depth++
        else if (source[end] === '}' && --depth === 0) break
    }
    return end
}

// The body of the first `@media <query>` block, its rules unindented.
const mediaBody = (query) => {
    const head = `@media ${query} {`
    const start = css.indexOf(head)
    if (start === -1) return ''
    const open = start + head.length - 1
    return css.slice(open + 1, closingBrace(css, open)).replace(/\n {4}/g, '\n')
}

// `css` without the body of every `@media (prefers-reduced-motion: no-preference)`.
const outsideNoPreference = () => {
    let out = css
    for (;;) {
        const start = out.search(/@media\s*\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)\s*\{/)
        if (start === -1) return out
        out = out.slice(0, start) + out.slice(closingBrace(out, out.indexOf('{', start)) + 1)
    }
}

describe('Motion', () => {
    it('has no animation and no smooth scrolling', () => {
        expect(css).not.toMatch(/(^|[\s;{])animation(-name)?\s*:/m)
        expect(css).not.toMatch(/scroll-behavior\s*:\s*smooth/)
    })

    it('has transitions only inside @media (prefers-reduced-motion: no-preference)', () => {
        expect(css).toMatch(/@media\s*\(\s*prefers-reduced-motion\s*:\s*no-preference\s*\)/)
        expect(css).toMatch(/transition\s*:/)
        expect(outsideNoPreference()).not.toMatch(/transition(-[\w-]+)?\s*:/)
    })
})

describe('Focus', () => {
    it('gives :focus-visible a 3px outline in the focus token', () => {
        expect(ruleOf(':focus-visible')).toMatch(/outline:\s*3px solid var\(--werkbank-focus\);/)
        expect(css).toMatch(/--werkbank-focus:\s*var\(--theme-color-focus, #b3261e\);/)
    })

    it('switches the outline to bg on the graphite footer', () => {
        expect(ruleOf('.site-footer :focus-visible')).toMatch(/outline-color:\s*var\(--werkbank-bg\);/)
    })

    it('shows the skip link when it has focus', () => {
        expect(ruleOf('.skip-link')).toMatch(/left:\s*-999rem;/)
        expect(ruleOf('.skip-link:focus')).toMatch(/left:\s*0;/)
    })
})

describe('Custom properties', () => {
    it('declares only --werkbank-* properties (the --theme-* tokens come from the page)', () => {
        const declared = [...css.matchAll(/(?:^|[\s;{])(--[\w-]+)\s*:/g)].map((m) => m[1])
        expect(declared.length).toBeGreaterThan(15)
        for (const name of declared) expect(name).toMatch(/^--werkbank-[a-z]+(-[a-z]+)*$/)
    })

    it('reads every --werkbank-* property it uses from a declaration', () => {
        const declared = new Set([...css.matchAll(/(?:^|[\s;{])(--werkbank-[\w-]+)\s*:/g)].map((m) => m[1]))
        for (const [, name] of css.matchAll(/var\((--werkbank-[\w-]+)\)/g)) expect(declared.has(name), name).toBe(true)
    })
})

describe('The Werkbank look (§S19.7, §S20)', () => {
    it('sets headings, brand, phone and fact values in Archivo at font-stretch 68%, weight 800', () => {
        const rule = ruleOf('h1, h2, h3, .site-header__brand, .site-header__phone, .facts__value')
        expect(rule).toMatch(/font-stretch:\s*68%;/)
        expect(rule).toMatch(/font-weight:\s*800;/)
        expect(ruleOf('h1, h2, h3')).toMatch(/font-family:\s*var\(--werkbank-font-heading\);/)
    })

    it('draws the 3px graphite rule with the text colour and has no rounded corner', () => {
        expect(css).toMatch(/--werkbank-rule:\s*3px solid var\(--werkbank-text\);/)
        expect(css).toMatch(/--werkbank-radius:\s*var\(--theme-size-radius, 0\);/)
        expect(css).not.toMatch(/border-radius:(?!\s*var\(--werkbank-radius\);)/)
    })

    it('gives the hero a picture column only while the seam holds a picture', () => {
        expect(ruleOf('.hero__inner')).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\);/)
        expect(ruleOf('.hero__inner:has(> .hero__media:not(:empty))', mediaBody('(min-width: 48em)')))
            .toMatch(/grid-template-columns:\s*minmax\(0, 1\.1fr\) minmax\(0, 1fr\);/)
        expect(ruleOf('.hero__inner', mediaBody('(max-width: 47.99em)'))).toMatch(/grid-template-columns:\s*1fr;/)
    })

    it('sets a one-page section off with the 3px rule, its first and last child flush', () => {
        const section = ruleOf('.page__body > section')
        expect(section).toMatch(/border-top:\s*var\(--werkbank-rule\);/)
        expect(section).toMatch(/margin-top:\s*calc\(var\(--werkbank-space\) \* 3\);/)
        expect(section).toMatch(/padding-top:\s*calc\(var\(--werkbank-space\) \* 1\.5\);/)
        expect(ruleOf('.page__body > section > :first-child, .page__body > section > a:empty:first-child + *')).toMatch(/margin-top:\s*0;/)
        expect(ruleOf('.page__body > section > :last-child')).toMatch(/margin-bottom:\s*0;/)
        expect(ruleOf('.page__body > section', mediaBody('(max-width: 47.99em)'))).toMatch(/margin-top:\s*calc\(var\(--werkbank-space\) \* 2\);/)
    })

    it('hides every unfilled seam wrapper', () => {
        expect(ruleOf('.hero__media:empty, .card__media:empty, .contact__form:empty, .site-footer__col:empty')).toMatch(/display:\s*none;/)
    })
})
