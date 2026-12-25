---
version: alpha
name: Heritage
description: Architectural minimalism meets journalistic gravitas.
colors:
  primary: "#232323"
  secondary: "#7B6E5B"
  tertiary: "#FF9300"
  tertiary-top: "#F2A469"
  tertiary-bottom: "#E78345"
  neutral: "#F8F7F7"
  surface: "#FFFFFF"
  on-tertiary: "#180E06"
  border: "#E8E6E3"
typography:
  h1:
    fontFamily: Golos Text
    fontSize: 3rem
    fontWeight: 700
  body-md:
    fontFamily: Golos Text
    fontSize: 1rem
    fontWeight: 400
  label-caps:
    fontFamily: Onest
    fontSize: 0.75rem
    fontWeight: 600
rounded:
  sm: 4px
  md: 8px
spacing:
  sm: 8px
  md: 16px
  lg: 24px
components:
  button-primary:
    backgroundColor: linear-gradient(180deg, {colors.tertiary-top} 0%, {colors.tertiary-bottom} 100%)
    textColor: "{colors.on-tertiary}"
    rounded: "{rounded.md}"
    padding: "14px 22px"
  button-secondary:
    backgroundColor: transparent
    textColor: "{colors.primary}"
    borderColor: "{colors.border}"
    rounded: "{rounded.md}"
    padding: "13px 20px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    padding: 20px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
    padding: "10px 14px"
---

# Heritage

## Overview

Architectural minimalism meets journalistic gravitas. The UI evokes a premium matte finish — a high-end broadsheet or contemporary gallery.

## Colors

The palette is rooted in semantic tokens. Use the role (e.g. `{colors.primary}`) — never the hex literal — when authoring components.

- **primary (#232323)** — основной текст на светлом фоне
- **secondary (#7B6E5B)** — бронзовый: вторичный текст, подписи, метаданные
- **tertiary (#FF9300)** — оранжевый акцент: линии, подчёркивания, индикаторы, маркеры (плоская заливка)
- **tertiary-top (#F2A469)** — верх градиента главной кнопки
- **tertiary-bottom (#E78345)** — низ градиента главной кнопки
- **neutral (#F8F7F7)** — тёплый нейтральный фон страниц
- **surface (#FFFFFF)** — белые поверхности: карточки, поля ввода, «лист» статьи
- **on-tertiary (#180E06)** — почти чёрный текст на оранжевой кнопке (контраст 7.0–9.3:1 на градиенте)
- **border (#E8E6E3)** — hairline-бордеры и разделители

### Градиент главной кнопки

Единственный градиент в системе. Применяется только к `button-primary`: вертикальный, `linear-gradient(180deg, #F2A469 0%, #E78345 100%)`. На других элементах градиенты не используются; для плоских акцентов (линии, подчёркивания, активные табы) остаётся `tertiary (#FF9300)`.

## Typography

Пара подобрана с поддержкой кириллицы (Public Sans и Space Grotesk её не содержат, поэтому заменены на аналоги, близкие по характеру). Шрифты лежат локально в `public/fonts/`.

| Token | Font | Size | Weight |
| --- | --- | --- | --- |
| `h1` | Golos Text | 3rem | 700 |
| `body-md` | Golos Text | 1rem | 400 |
| `label-caps` | Onest | 0.75rem | 600 |

- **Golos Text** — тексты и заголовки
- **Onest** — `label-caps`, кнопки, навигация

## Layout

Spacing scale (use the named scale; avoid arbitrary values):

- `spacing.sm` — 8px
- `spacing.md` — 16px
- `spacing.lg` — 24px

## Elevation & Depth

Depth is conveyed through tonal layering and subtle borders rather than drop shadows. Cards lift from the warm neutral background through pure-white surfaces and a single hairline border.

## Shapes

Corner radius scale:

- `rounded.sm` — 4px
- `rounded.md` — 8px

## Components

### button-primary
- background: `linear-gradient(180deg, {colors.tertiary-top} 0%, {colors.tertiary-bottom} 100%)`
- textColor: `{colors.on-tertiary}`
- rounded: `{rounded.md}`
- padding: `14px 22px`

### button-secondary
- backgroundColor: `transparent`
- borderColor: `{colors.border}`
- textColor: `{colors.primary}`
- rounded: `{rounded.md}`
- padding: `13px 20px` (min-height 42px, как у primary)

### card
- backgroundColor: `{colors.surface}`
- textColor: `{colors.primary}`
- rounded: `{rounded.md}`
- padding: `20px`

### input
- backgroundColor: `{colors.surface}`
- textColor: `{colors.primary}`
- rounded: `{rounded.sm}`
- padding: `10px 14px`

## Do's and Don'ts

- Do use the tertiary color sparingly — only for the highest-emphasis action or a thin accent line.
- Do use the gradient only on `button-primary`; everywhere else tertiary stays flat.
- Don't use drop shadows; separate layers with tone and a hairline border.
- Don't combine more than two type families on a single screen.
- Don't use full-width images without a generous bottom margin.
- Do default to the warm neutral background; reserve pure white for cards.
- Don't put white text on the orange gradient — use `on-tertiary` (#180E06).
