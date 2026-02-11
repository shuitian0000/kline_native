# AGENTS.md - WeChat Mini Program Development Guide

Build/lint/test commands and code style guidelines for agentic coding agents.

## Project Overview

WeChat Mini Program "人生K线" - BaZi astrology visualization with K-line charts.
- Framework: WeChat Mini Program (ES6+ JavaScript, WXML, WXSS)
- Cloud functions: wx-server-sdk ~2.4.0
- Visualization: ECharts for K-line charts
- Target: WeChat client only (not web browsers)

## Build/Lint/Test Commands

```bash
# Run a single test script:
node test-[name].js

# All test scripts (run from project root):
node test-kline-display.js && node test-canvas-rendering.js && node test-final-landscape.js && \
node test-kline-zoom-drag-fix.js && node test-verify-kline-fix.js && node test-kline-scope-fix.js && \
node test-ctx-draw-fix.js && node test-canvas-2d-fix.js && node test-canvas-optimizations.js && \
node test-fullscreen-fix.js && node test-kline-fixed.js && node test-wxml-fix.js && \
node test-current-age-indicator.js && node test-kline-final.js && node test-syntax-fix.js && \
node test-simple-canvas.js && node test-kline-fixes.js && node test-kline-fix.js

# BaZi calculation tests:
node miniprogram/utils/bazi/bazi-test.js
node miniprogram/utils/bazi/simple-test.js && node miniprogram/utils/bazi/direct-test.js && \
node miniprogram/utils/bazi/fixed-test.js && node miniprogram/utils/bazi/final-test.js && \
node miniprogram/utils/bazi/complete-test.js && node miniprogram/utils/bazi/simplified-test.js && \
node miniprogram/utils/bazi/complete-simplified-test.js && node miniprogram/utils/bazi/validation-test.js

# Cloud functions setup:
cd cloudfunctions/quickstartFunctions && npm install
```

**Testing approach:** No automated test framework. Manual testing via WeChat DevTools simulator + console.log-based test scripts with ✅/❌ indicators.

## File Structure

```
miniprogram/
├── pages/[pageName]/           # .js, .wxml, .wxss, .json
├── components/[compName]/      # .js, .wxml, .wxss, .json
├── utils/[category]/[module].js # ES6 modules (bazi/, kline/, decision/)
├── app.js, app.json, app.wxss  # App entry files
└── envList.js                  # Environment configuration
cloudfunctions/[funcName]/
```

## Code Style Guidelines

### Naming Conventions

- **Files**: kebab-case (`kline-chart.js`, `bazi-core.js`, `ohlc-builder.js`)
- **Variables/Functions**: camelCase (`birthDate`, `onDateChange`, `generateLifeKline`)
- **Constants**: UPPER_SNAKE_CASE (`TIANGAN`, `DIZHI`, `GAN_WUXING`, `JIAZI_TABLE`)
- **Components**: PascalCase in JSON `component: true`, kebab-case filenames
- **CSS classes**: BEM-style (`kline-chart__container`, `kline-chart__title--active`)

### Imports/Exports

```javascript
// Utils modules: ES6 import/export
import { solarYearToIndex } from './calendar.js'
import { TIANGAN, DIZHI } from './ganzhi.js'
export function getYearGanZhi(year) { ... }
export const GAN_WUXING = { ... }

// Pages/Components: Relative imports from utils
import { buildBaziProfile } from '../../utils/bazi/index'
import { generateLifeKline } from '../../utils/kline/index'

// Default exports for barrel files
export { default } from './bazi_core'
```

### Formatting

- 2-space indentation (no tabs), no trailing whitespace
- Line length: 100 characters maximum
- Opening braces on same line (`function foo() {`)
- Use semicolons consistently, spaces around operators

### Page/Component Structure

```javascript
Page({
  data: { /* state variables */ },
  onLoad(options) { /* initialization */ },
  onShow() { /* shown */ },
  onEventName(e) { /* event handlers */ },
  helperMethod() { /* private methods */ }
})

Component({
  properties: { /* props */ },
  data: { /* state */ },
  lifetimes: { ready() { /* init */ }, attached() { /* attached */ } },
  observers: { 'propA, propB'() { /* react to changes */ } },
  methods: { /* public methods */ },
  pageLifetimes: { show() { /* page show */ } }
})
```

## Error Handling

```javascript
try {
  const result = await wx.cloud.callFunction({ name: 'func', data: params })
  this.setData({ result })
} catch (error) {
  console.error('Function failed:', error)
  wx.showToast({ title: '操作失败', icon: 'none' })
}

const birthDate = params.birthDate ? new Date(params.birthDate) : new Date()
```

- Always wrap async in try/catch, show Chinese errors via `wx.showToast`
- Validate user inputs, provide fallback data
- Use `wx.getStorageSync` with try-catch for local storage access
- Handle canvas initialization errors gracefully

## WeChat API Patterns

```javascript
wx.cloud.callFunction({ name: 'funcName', data: params })
wx.navigateTo({ url: `/pages/target/target?params=${encodeURIComponent(JSON.stringify(params))}` })
wx.setStorageSync(cacheKey, data), wx.getStorageSync(cacheKey)
wx.showToast({ title: '成功', icon: 'success' })
```

## WXML/WXSS

- WXML: kebab-case tags, 2-space indentation, rpx units in WXSS
- Use `wx:if`/`wx:elif`/`wx:else`, `wx:for` with `wx:key`
- BEM methodology for CSS classes, avoid complex template expressions

## Constants Reference

- `TIANGAN`: 10 Heavenly Stems (甲, 乙, 丙, 丁, 戊, 己, 庚, 辛, 壬, 癸)
- `DIZHI`: 12 Earthly Branches (子, 丑, 寅, 卯, 辰, 巳, 午, 未, 申, 酉, 戌, 亥)
- `GAN_WUXING`, `ZHI_WUXING`: Five Elements mapping
- `JIAZI_TABLE`: 60 Jiazi cycle, `SOLAR_TERMS`: 24 solar terms

## Common Tasks

- **Add new BaZi feature**: Create in `utils/bazi/`, export from `utils/bazi/index.js`
- **Add new K-line feature**: Create in `utils/kline/`, export from `utils/kline/index.js`
- **Add new page**: Create `pages/[name]/` with .js, .wxml, .wxss, .json
- **Add new component**: Create `components/[name]/` with required files
- **Modify K-line chart**: Update `pages/kline/kline.js` and `components/kline-chart/`
- **Modify cloud function**: Update in `cloudfunctions/[funcName]/index.js`

## Important Notes

- **WeChat Mini Program only** - Test in WeChat DevTools, not browsers
- Cloud functions run in Node.js environment
- Canvas uses WeChat's Canvas 2D API
- No linting/type checking configured - manual code review essential
- Use `console.log()` for debugging, test canvas in simulator
- Use `project.private.config.json` for local settings
- Use `encodeURIComponent(JSON.stringify(params))` for URL parameter passing
