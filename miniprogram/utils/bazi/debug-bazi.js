// debug-bazi.js（调试八字对象结构）

import { getBaZi } from './bazi_core.js'

const testCase = { year: 2024, month: 1, day: 1, hour: 12 }
const bazi = getBaZi(testCase)

console.log('=== 八字对象结构调试 ===\n')
console.log('完整八字对象:', JSON.stringify(bazi, null, 2))

// 检查每个柱子的结构
['year', 'month', 'day', 'hour'].forEach(pillar => {
  console.log(`\n${pillar}柱结构:`)
  console.log('完整对象:', bazi[pillar])
  console.log('gan:', bazi[pillar].gan)
  console.log('zhi:', bazi[pillar].zhi)
  console.log('gan.wuxing:', bazi[pillar].gan.wuxing)
  console.log('zhi.wuxing:', bazi[pillar].zhi.wuxing)
})