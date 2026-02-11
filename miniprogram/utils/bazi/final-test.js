// final-test.js（最终验证测试）

import { getBaZi } from './bazi_core.js'
import { calcWuXingBalance } from './wuxing.js'

const testCase = { year: 2024, month: 1, day: 1, hour: 12 }

console.log('=== 最终算法验证 ===\n')

try {
  // 1. 计算八字
  const bazi = getBaZi(testCase)
  console.log('✅ 八字计算成功')
  console.log(`年柱: ${bazi.year.name}`)
  console.log(`月柱: ${bazi.month.name}`)
  console.log(`日柱: ${bazi.day.name}`)
  console.log(`时柱: ${bazi.hour.name}`)
  console.log(`日主: ${bazi.dayMaster.name}\n`)
  
  // 2. 测试五行平衡
  const wuxingBalance = calcWuXingBalance(bazi)
  console.log('✅ 五行分析成功')
  console.log('五行分布:', wuxingBalance)
  
  // 3. 计算五行权重
  const { calcWuxingWeight } = await import('./wuxing-weight.js')
  const wuxingWeight = calcWuxingWeight(bazi)
  console.log('\n✅ 五行权重计算成功')
  console.log('权重分布:', wuxingWeight)
  
  // 4. 其他分析
  const { calcYongshen } = await import('./yongshen.js')
  const { calcStructureScore } = await import('./structure-score.js')
  
  const yongshen = calcYongshen(wuxingWeight)
  const structureScore = calcStructureScore(wuxingWeight, yongshen)
  
  console.log('\n✅ 用神分析成功')
  console.log(`主导五行: ${yongshen.dominant}`)
  console.log(`缺乏五行: ${yongshen.deficient}`)
  
  console.log('\n✅ 结构评分成功')
  console.log(`平衡度: ${structureScore.balance.toFixed(3)}`)
  console.log(`稳定性: ${structureScore.stability.toFixed(3)}`)
  
  console.log('\n=== 🎉 所有核心算法验证通过！ ===')
  
} catch (error) {
  console.error('❌ 验证过程中发生错误:', error.message)
  console.error('错误堆栈:', error.stack)
}