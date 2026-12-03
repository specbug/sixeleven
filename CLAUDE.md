# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a personal blog website ("sixeleven") for Rishit Vora, built with Next.js 15, React 19, TypeScript, and Tailwind CSS. The blog supports MDX content with enhanced features including LaTeX math rendering, syntax highlighting, and custom markdown components.

## Core Commands

### Development
- `bun dev` - Start the Next.js development server (fetches the licensed font first)
- `bun run build` - Build the production application (fetches the licensed font first)
- `bun run fonts` - Fetch the licensed body face on its own (`scripts/fetch-fonts.mjs`)
- `bun start` - Start the production server
- `bun lint` - Run ESLint on the codebase

## Architecture

### Content System

The blog uses a file-based content system with MDX files stored in `content/`:

- **Blog posts**: `content/posts/*.mdx` - Each post has frontmatter with `title`, `date`, `excerpt`, `readingTime`, and `tags`
- **Projects**: `content/projects/*.mdx` - Project descriptions with `title`, `excerpt`, `technologies`, and optional `link`
- **About page**: `content/about.mdx` - Static about page content

Content is loaded via helper functions in `lib/mdx.ts`:
- `getAllPosts()` - Returns all blog posts sorted by date (newest first)
- `getPostBySlug(slug)` - Returns a single post by slug
- `getAllProjects()` - Returns all projects
- `getProjectBySlug(slug)` - Returns a single project
- `getAboutContent()` - Returns the about page content

### Routing Structure

The app uses Next.js 15 App Router:
- `/` - Homepage (app/page.tsx)
- `/blog` - Blog list page (app/blog/page.tsx)
- `/blog/[slug]` - Individual blog post pages (app/blog/[slug]/page.tsx)
- `/projects` - Projects listing page (app/projects/page.tsx)
- `/about` - About page (app/about/page.tsx)
- `/archive` - Blog archive page (app/archive/)
- `/api/og` - Open Graph image generation endpoint

### Component Architecture

**Key Components:**
- `enhanced-markdown.tsx` - Custom markdown renderer. A server component: a document's body (markdown, code highlighting, maths) is rendered when the site is built and reaches the reader as finished markup, with no markdown parser, highlighter or KaTeX in the browser. Keep it and what it imports free of `"use client"` and hooks; anything that must run in the browser goes in its own small client component (`MarginNotes.tsx`, `FakeBinary.tsx`, `ClaudeDisclaimer.tsx`). Supports:
  - Block and inline LaTeX math expressions
  - YouTube embeds via `{{youtube:VIDEO_ID}}`
  - Colored text via `{{color:COLOR|TEXT}}`
  - Info/warning callouts via `{{callout:TYPE|TEXT}}`
  - Creative Commons attribution
- `code-block.tsx` - Code blocks, tokenised with Prism at build time (`lib/highlight.ts`); syntax tinted from the four pigments (`--code-*` tokens)
- `lib/math.ts` - Maths at build time: KaTeX to MathML, bold and double-struck runs rewritten as Unicode alphanumerics, table alignment copied onto cells for Chrome. `components/ui/LaTeX-alt.tsx` places the result
- `MarginNotes.tsx` - The one script a document's body needs: lines each margin note up with the line that cites it (≥1280px). Mounted only where a document has notes
- `Navigation.tsx` - Site navigation header
- `Footer.tsx` - Site footer
- `PostListItem.tsx` - One post entry, shared by home, blog and archive
- `Rule.tsx` - The reading instrument in the left margin of posts (≥1280px): minute and section ticks, distance read, current position, minutes left. Full strength at the top of the page, 55% once scrolled, full again on hover or focus
- `TableOfContents.tsx` - Collapsed "Contents" toggle below 1280px
- `RunningHead.tsx` - Below 1280px, a slim strip at the top once past the title: current section and minutes left (the Rule's readout), over a hairline that fills with the distance read
- `plate.ts` - Classes for figure plates and their captions (captions move to the notes margin at ≥1280px), and the widths media is drawn at (`PLATE_WIDTH`, `PLATE_SIZES`) for an image's `sizes`
- `YouTube.tsx` - `{{youtube:ID}}` as a still and a play button in the player's 16:9 box; the YouTube player loads only when play is pressed. `lib/youtube.ts` picks the still at build time (the 1280px one where the video has it)
- `lib/image-meta.ts` - Reads a figure's real size (and whether it is animated) from its file at build time, so figures hold their place before they load
- `lib/reading-position.ts` - `useReading`: the reader's position in a post for the Rule and the running head. Only the one on screen tracks, and the page is measured on layout changes, never during scroll
- `StaleTabGuard.tsx`, `lib/stale-tab.ts`, `app/error.tsx` - A tab left open across a deploy asks for scripts that no longer exist; that failure becomes a normal page load of the link the reader clicked
- `icons.tsx` - 20×20 line icons, 1.5px stroke
- Margin notes (≥1280px) light up with the numeral that cites them: pointing at either marks both numerals in ultramarine and brings the note's text to full ink (CSS only, in `app/globals.css` after `.note-num`)
- `Doodle.tsx` - Line drawings in the notes margin (≥1280px), in red pencil; `{{doodle:NAME}}` on its own line puts one beside the next paragraph
- `FakeBinary.tsx` - The exoplanet post's interactive figure: the planet's fitted transit against the best eclipsing-binary fake for a companion size the reader picks, over the four TESS transits; fits precomputed in `content/data/tic402710280-binary.json`. Placed with `{{interactive:fake-binary|caption}}`, which `enhanced-markdown.tsx` lifts out before parsing (so the caption can hold links) and sets on a plate with its caption in the margin
- `AboutPortrait.tsx` - The About page portrait: a tilted cushion (superellipse clip), broken red-pencil marks drawn from a seed, the tagline as its caption

**UI Components:**
Located in `components/ui/` - Radix UI-based components styled with Tailwind CSS (accordion, alert-dialog, avatar, button, card, dialog, dropdown-menu, etc.)

### Styling System

The design follows the rishit-design skill: a clean proof (paper and ink tokens), four pigments with one meaning each, five faces with one job each.

- **Tokens** in `app/globals.css` (neutral greys: the paper is `#f7f7f7`, with no warm or cool tint): `--ground`, `--sheet`, `--ink`, `--ink-2`, `--ink-3`, `--rule`, `--grid`, and the pigments `--cinnabar` (the red pencil: links, note numerals, callout edges, quote rules), `--viridian` (data), `--ultramarine` (you: position, selection, focus). Light and dark (class-based) values.
- **Type sizes** are rem tokens in `app/globals.css`: `--text-body` (19px on phones, 18px from 768px; Fern has a small x-height, so 18px reads like a 15.5px sans), `--text-lede` (20px), `--text-lede-list` (17.5px). Body line height is `--leading`: 1.414 on phones, 1.4 from 768px. Phones take the leading and margins of Fern's own specimen at djr.com/fern, a 1.414 line in a column 16px from each edge of the screen, at 19px (the specimen's 20px read too large) (`px-4` on the page, navigation, running head and footer; plates and code blocks bleed the same 16px), and are left-aligned and unhyphenated, where the specimen is justified. From 768px, prose (`main p`, `li`, `blockquote`) is justified and lightly hyphenated; ledes, meta, tags, margin notes, captions and link lists stay left-aligned, as does anything inside `[data-ragged]` (the About page, whose text wraps the portrait). Only text scales with them: never change the root font size, which would move the rem-based spacing, plates and the notes-margin caption offset. Notes (13.5px) and meta (13px) are fixed; inline code, maths and footnote marks are sized in em and follow the body.
- **Fonts** in `lib/fonts.ts`: Fern Text (`--font-text`, read through `--font-body`: running text, ledes and excerpts, with lining figures), R Sans (`--font-rsans`, notes and captions), Google Sans Text (`--font-heading`, titles and headings), Google Sans Flex (`--font-flex`, meta, labels, numbers), Menlo where installed, else self-hosted JetBrains Mono (`--font-mono`, code), TeX Gyre Pagella Math (`--font-math`, KaTeX output as MathML), Et Book (`--font-logo`, the wordmark). Tailwind families: `font-serif`, `font-sans`, `font-display`, `font-flex`, `font-mono`, `font-logo`.
- **Font loading**: only the faces that draw a first screen are preloaded (Fern, Google Sans Text, Google Sans Flex, the wordmark). R Sans, the code, symbol and maths faces load where a page first uses them (`preload: false`). The wordmark file holds only the letters of "sixeleven" and the symbols file only U+2600-27BF; `scripts/subset-fonts.sh` rebuilds both from their sources in `public/fonts`.
- **Fern is a licensed font and is never committed.** `scripts/fetch-fonts.mjs` downloads four subset WOFF2 files from a private Cloudflare R2 bucket into `fonts-private/` (git-ignored) and writes `lib/fern-font.generated.ts` (also ignored). It needs `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` (and optionally `R2_BUCKET`, default `sixeleven-fonts`) in the environment or `.env.local`. Without them the site builds with Source Serif 4 in Fern's place (OFL, in `public/fonts`, scaled 93% to match Fern's x-height) and hides the fern leaf; a Vercel production build fails instead of shipping the fallback. Mediaeval Caps (`--font-dropcap`) is free to use but may not be altered or republished, so the same script fetches `MediaevalCaps.ttf`, the file as its author distributes it, from the same bucket; without it posts simply open without a drop cap, and no build fails. Do not add these font files, or any other commercial or restricted font, to the repository.
- **A post's opening paragraph** starts with a line of small capitals (`rehypeOpening` in `lib/typography.ts` marks the first top-level paragraph of 120 characters or more). When it begins with a capital A to Z it also takes a drop cap three lines deep, in Mediaeval Caps (Dieter Steffmann's Lombardic initials): the cap is the paragraph's own `::first-letter`, so the text stays whole, and its size and offsets in `app/globals.css` are worked out from the font's metrics to sit on the text lines. A link laid over the cap (`.dropcap-key`, pointer devices only) shows the letter in plain type and the typeface on hover or focus; `lib/dropcap.ts` holds the name, the link and the letter widths. A link to `https://djr.com/fern` is followed by Fern's leaf glyph in cinnabar; the leaf is used nowhere else. A link to `https://abnormal.ai` is set as Abnormal's wordmark (`components/AbnormalMark.tsx`, traced from the logo abnormal.ai serves), at the body's cap height in the text's colour, with the name in visually hidden text for screen readers and copying.
- **Links** carry a hand-drawn cinnabar stroke (`.pen`). The strokes are generated by `node scripts/pencil.mjs` into `app/pencil.css`; `lib/pencil.ts` picks a variant per URL.
- Radius 0, no shadows, 8px grid.

### Path Aliases

The project uses `@/*` path alias (configured in tsconfig.json) that maps to the root directory:
```typescript
import { getAllPosts } from "@/lib/mdx"
import Navigation from "@/components/Navigation"
```

### MDX Frontmatter Format

Blog posts require the following frontmatter:
```yaml
---
title: "Post Title"
date: "Month DD, YYYY"
excerpt: "Brief description"
readingTime: "5"
tags: ["tag1", "tag2"]
---
```

### Build Configuration

The Next.js config (`next.config.mjs`) has:
- ESLint and TypeScript errors ignored during builds (`ignoreDuringBuilds: true`, `ignoreBuildErrors: true`)
- Image optimisation on, with 720 and 1440 added to the size list (a figure on its plate at 1x and 2x) and qualities 75 and 90
- `/images` cached for a day in the browser, then stale-while-revalidate
- Experimental features: parallel builds and webpack worker enabled
- Merges with `v0-user-next.config.mjs` if present

### Static Generation

Blog posts and projects use static site generation (SSG):
- `generateStaticParams()` in blog/[slug]/page.tsx generates all blog post routes at build time
- Metadata (title, description, OG images) is generated per-post using `generateMetadata()`

## Working with Content

When adding new blog posts:
1. Create a new `.mdx` file in `content/posts/`
2. Add proper frontmatter with all required fields
3. The slug is automatically derived from the filename
4. Posts are automatically sorted by date (newest first)

Figures:
- Images are resized by Next to the width they are drawn at (`sizes` from `plate.ts`, quality 90). The cover and a figure in a post's first lines load with the page; the rest load as the reader nears them.
- Animations are lossless animated WebP, not GIF: `python3 scripts/gif-to-webp.py public/images/x.gif` converts one and checks it frame by frame against the original. Do not convert animations to video: 4:2:0 video measurably softens coloured text and line art.

Custom markdown features available in posts:
- LaTeX: `$$...$$` for block math, `$...$` for inline math
- YouTube: `{{youtube:VIDEO_ID}}`
- Callouts: `{{callout:info|Your message}}` or `{{callout:warning|Your message}}`
- Colored text: `{{color:#FF0000|Red text}}`
- Margin doodle: `{{doodle:triceratops}}` on its own line, before the paragraph it belongs to
- Interactive figure: `{{interactive:fake-binary|caption}}` on its own line (the caption may contain markdown links)
