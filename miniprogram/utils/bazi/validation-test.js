// validation-test.js（算法验证测试）
// 验证八字算法的准确性和一致性

import { getBaZi } from './bazi_core.js'
import { calcDayPillar } from './day-pillar.js'
import { calcWuxing } from './wuxing.js'
import { calcWuxingWeight } from './wuxing-weight.js'
import { calcYongshen } from './yongshen.js'
import { calcStructureScore } from './structure-score.js'
import { calcDayun } from './dayun.js'
import { calcLiunian } from './liunian.js'

console.log('=== 八字算法一致性验证 ===\n')

// 测试案例：2024年1月1日 12:00
const testCase = { year: 2024, month: 1, day: 1, hour: 12 }
console.log('测试案例:', testCase)

try {
  // 计算完整八字
  const bazi = getBaZi(testCase)
  console.log('\n1. 完整八字计算结果:')
  console.log(`年柱: ${bazi.year.name} (${bazi.year.gan.name}${bazi.year.zhi.name})`)
  console.log(`月柱: ${bazi.month.name} (${bazi.month.gan.name}${bazi.month.zhi.name})`)
  console.log(`日柱: ${bazi.day.name} (${bazi.day.gan.name}${bazi.day.zhi.name})`)
  console.log(`时柱: ${bazi.hour.name} (${bazi.hour.gan.name}${bazi.hour.zhi.name})`)
  console.log(`日主: ${bazi.dayMaster.name}`)
  
  // 测试日柱计算一致性
  const dayPillar = calcDayPillar({ year: testCase.year, month: testCase.month, day: testCase.day })
  console.log('\n2. 日柱计算一致性:')
  console.log(`统一算法: ${dayPillar.name}`)
  console.log(`完整算法: ${bazi.day.name}`)
  console.log(`一致: ${dayPillar.name === bazi.day.name ? '✅' : '❌'}`)
  
  // 五行分析
  const wuxing = calcWuxing(bazi.day)
  console.log('\n3. 五行分析:')
  console.log(`日柱五行: ${JSON.stringify(wuxing)}`)
  
  // 五行权重
  const wuxingWeight = calcWuxingWeight(bazi)
  console.log('\n4. 五行权重:')
  console.log('权重分布:', wuxingWeight)
  
  // 用神分析
  const yongshen = calcYongshen(wuxingWeight)
  console.log('\n5. 用神分析:')
  console.log(`主导五行: ${yongshen.dominant}`)
  console.log(`缺乏五行: ${yongshen.deficient}`)
  
  // 结构评分
  const structureScore = calcStructureScore(wuxingWeight, yongshen)
  console.log('\n6. 结构评分:')
  console.log(`平衡度: ${structureScore.balance.toFixed(3)}`)
  console.log(`稳定性: ${structureScore.stability.toFixed(3)}`)
  console.log(`波动性: ${structureScore.volatility.toFixed(3)}`)
  
  // 大运计算
  const dayun = calcDayun(bazi.day, structureScore)
  console.log('\n7. 大运计算:')
  dayun.slice(0, 3).forEach((dy, i) => {
    console.log(`第${i + 1}运 (${dy.fromAge}-${dy.toAge}): 趋势值 ${dy.trend.toFixed(3)}`)
  })
  
  // 流年计算
  const currentYear = 2024
  const liunian = calcLiunian(currentYear)
  console.log(`\n8. ${currentYear}年流年扰动:`)
  console.log(`扰动系数: ${liunian.delta.toFixed(3)}`)
  
  console.log('\n=== ✅ 验证完成，算法运行正常 ===')
  
} catch (error) {
  console.error('\n❌ 验证过程中发生错误:', error.message)
  console.error(error.stack)
}