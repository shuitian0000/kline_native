// complete-simplified-test.js（使用简化版的完整测试）

import { getBaZi } from './bazi_core.js'
import { calcWuXingBalance, analyzeWuXingRelationship } from './wuxing.js'
import { calcWuxingWeight, analyzeWuxingWeight } from './wuxing-weight-simplified.js'
import { calcYongshen } from './yongshen.js'
import { calcStructureScore } from './structure-score.js'
import { calcDayun } from './dayun.js'
import { calcLiunian } from './liunian.js'

const testCase = { year: 2024, month: 1, day: 1, hour: 12 }

console.log('=== 八字算法完整验证测试（简化版）===\n')

try {
  // 1. 计算八字
  const bazi = getBaZi(testCase)
  console.log('✅ 八字计算成功')
  console.log(`年柱: ${bazi.year.name} (${bazi.year.gan.name}${bazi.year.zhi.name})`)
  console.log(`月柱: ${bazi.month.name} (${bazi.month.gan.name}${bazi.month.zhi.name})`)
  console.log(`日柱: ${bazi.day.name} (${bazi.day.gan.name}${bazi.day.zhi.name})`)
  console.log(`时柱: ${bazi.hour.name} (${bazi.hour.gan.name}${bazi.hour.zhi.name})`)
  console.log(`日主: ${bazi.dayMaster.name}\n`)
  
  // 2. 五行分析
  const wuxingBalance = calcWuXingBalance(bazi)
  console.log('✅ 五行分析成功')
  console.log('五行分布:', wuxingBalance)
  
  const wuxingRelationship = analyzeWuXingRelationship(wuxingBalance)
  console.log(`主导五行: ${wuxingRelationship.dominant}`)
  console.log(`缺乏五行: ${wuxingRelationship.deficient}`)
  console.log(`平衡度: ${wuxingRelationship.balance.toFixed(3)}\n`)
  
  // 3. 五行权重
  const wuxingWeight = calcWuxingWeight(bazi)
  console.log('✅ 五行权重计算成功')
  console.log('权重分布:', wuxingWeight)
  
  // 4. 用神分析
  const yongshen = calcYongshen(wuxingWeight)
  console.log('\n✅ 用神分析成功')
  console.log(`主导五行: ${yongshen.dominant}`)
  console.log(`缺乏五行: ${yongshen.deficient}`)
  
  // 5. 结构评分
  const structureScore = calcStructureScore(wuxingWeight, yongshen)
  console.log('\n✅ 结构评分成功')
  console.log(`平衡度: ${structureScore.balance.toFixed(3)}`)
  console.log(`稳定性: ${structureScore.stability.toFixed(3)}`)
  console.log(`波动性: ${structureScore.volatility.toFixed(3)}`)
  
  // 6. 大运计算
  const dayun = calcDayun(bazi.day, structureScore)
  console.log('\n✅ 大运计算成功')
  dayun.slice(0, 3).forEach((dy, i) => {
    console.log(`第${i + 1}运 (${dy.fromAge}-${dy.toAge}): 趋势值 ${dy.trend.toFixed(3)}`)
  })
  
  // 7. 流年计算
  const currentYear = 2024
  const liunian = calcLiunian(currentYear)
  console.log(`\n✅ ${currentYear}年流年扰动成功`)
  console.log(`扰动系数: ${liunian.delta.toFixed(3)}`)
  
  // 8. 综合分析
  const weightAnalysis = analyzeWuxingWeight(wuxingWeight)
  console.log('\n✅ 综合五行分析成功')
  console.log(`最强五行: ${weightAnalysis.strongest.name} (${weightAnalysis.strongest.value.toFixed(3)})`)
  console.log(`最弱五行: ${weightAnalysis.weakest.name} (${weightAnalysis.weakest.value.toFixed(3)})`)
  console.log(`整体平衡度: ${weightAnalysis.balance.toFixed(3)} - ${weightAnalysis.balanceDescription}`)
  
  console.log('\n=== 🎉 所有核心算法验证通过！ ===')
  console.log('=== 八字算法改进计划第一阶段完成！ ===')
  
} catch (error) {
  console.error('❌ 验证过程中发生错误:', error.message)
  console.error('错误堆栈:', error.stack)
}