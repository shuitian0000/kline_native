// tiangan-dizhi.js（基础常量，冻结）
// 导入更完整的干支定义，保持向后兼容

import { TIANGAN as TIANGAN_FULL, DIZHI as DIZHI_FULL } from './ganzhi'

// 保持原有的结构，但使用更完整的定义
export const TIANGAN = TIANGAN_FULL.map(item => ({
  name: item.name,
  wuxing: item.wuxing,
  yinYang: item.yinYang
}))

export const DIZHI = DIZHI_FULL.map(item => ({
  name: item.name,
  wuxing: item.wuxing
}))

// 重新导出完整的定义，供内部使用
export { TIANGAN as TIANGAN_FULL, DIZHI as DIZHI_FULL } from './ganzhi'
