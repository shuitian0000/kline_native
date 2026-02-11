// bazi-test.js（八字算法测试文件）
// 用于验证新的八字计算算法的准确性

import { getBaZi, validateBaZi } from './bazi_core.js'
import { calcDayPillar, validateDayPillar } from './day-pillar.js'
import { calcWuXingBalance, calcWuXingShengKe } from './wuxing.js'
import { calcWuxingWeight, analyzeWuxingWeight } from './wuxing-weight.js'

// 测试数据：已知的八字结果
const TEST_CASES = [
  {
    name: '测试案例1 - 1990年1月1日 12:00',
    input: { year: 1990, month: 1, day: 1, hour: 12 },
    expected: {
      yearGan: '己',
      yearZhi: '巳',
      dayGan: '戊',
      dayZhi: '午'
    }
  },
  {
    name: '测试案例2 - 1985年5月15日 8:30',
    input: { year: 1985, month: 5, day: 15, hour: 8 },
    expected: {
      yearGan: '乙',
      yearZhi: '丑',
      dayGan: '己',
      dayZhi: '巳'
    }
  },
  {
    name: '测试案例3 - 2000年10月1日 0:00',
    input: { year: 2000, month: 10, day: 1, hour: 0 },
    expected: {
      yearGan: '庚',
      yearZhi: '辰',
      dayGan: '甲',
      dayZhi: '申'
    }
  },
  {
    name: '测试案例4 - 1970年3月20日 18:00',
    input: { year: 1970, month: 3, day: 20, hour: 18 },
    expected: {
      yearGan: '戌',
      yearZhi: '戌',
      dayGan: '庚',
      dayZhi: '辰'
    }
  }
]

/**
 * 运行单个测试案例
 */
export function runTestCase(testCase) {
  console.log(`\n=== ${testCase.name} ===`)
  console.log(`输入: ${JSON.stringify(testCase.input)}`)
  
  try {
    // 计算八字
    const bazi = getBaZi(testCase.input)
    console.log('计算结果:')
    console.log(`  年柱: ${bazi.year.name} (${bazi.year.gan.name}${bazi.year.zhi.name})`)
    console.log(`  月柱: ${bazi.month.name} (${bazi.month.gan.name}${bazi.month.zhi.name})`)
    console.log(`  日柱: ${bazi.day.name} (${bazi.day.gan.name}${bazi.day.zhi.name})`)
    console.log(`  时柱: ${bazi.hour.name} (${bazi.hour.gan.name}${bazi.hour.zhi.name})`)
    console.log(`  日主: ${bazi.dayMaster.name}`)
    
    // 验证结果
    const validation = validateBaZi(bazi)
    if (!validation.valid) {
      console.log('❌ 验证失败:', validation.errors)
      return { ...testCase, result: 'failed', errors: validation.errors }
    }
    
    // 检查预期结果
    const results = []
    if (testCase.expected.yearGan && bazi.year.gan.name !== testCase.expected.yearGan) {
      results.push(`年柱天干期望${testCase.expected.yearGan}，实际${bazi.year.gan.name}`)
    }
    if (testCase.expected.yearZhi && bazi.year.zhi.name !== testCase.expected.yearZhi) {
      results.push(`年柱地支期望${testCase.expected.yearZhi}，实际${bazi.year.zhi.name}`)
    }
    if (testCase.expected.dayGan && bazi.day.gan.name !== testCase.expected.dayGan) {
      results.push(`日柱天干期望${testCase.expected.dayGan}，实际${bazi.day.gan.name}`)
    }
    if (testCase.expected.dayZhi && bazi.day.zhi.name !== testCase.expected.dayZhi) {
      results.push(`日柱地支期望${testCase.expected.dayZhi}，实际${bazi.day.zhi.name}`)
    }
    
    if (results.length === 0) {
      console.log('✅ 测试通过')
      return { ...testCase, result: 'passed' }
    } else {
      console.log('❌ 测试失败:')
      results.forEach(error => console.log(`  - ${error}`))
      return { ...testCase, result: 'failed', errors: results }
    }
    
  } catch (error) {
    console.log('❌ 计算错误:', error.message)
    return { ...testCase, result: 'error', errors: [error.message] }
  }
}

/**
 * 运行五行分析测试
 */
export function runWuxingTest(testCase) {
  console.log(`\n=== ${testCase.name} - 五行分析 ===`)
  
  try {
    const bazi = getBaZi(testCase.input)
    
    // 计算五行分布
    const wuxingBalance = calcWuXingBalance(bazi)
    console.log('五行分布:', wuxingBalance)
    
    // 计算五行生克关系
    const wuxingAnalysis = calcWuXingShengKe(bazi)
    console.log('五行关系分析:')
    console.log(`  主导五行: ${wuxingAnalysis.relationship.dominant}`)
    console.log(`  缺乏五行: ${wuxingAnalysis.relationship.deficient}`)
    console.log(`  平衡度: ${wuxingAnalysis.relationship.balance.toFixed(3)}`)
    
    // 计算五行权重
    const wuxingWeight = calcWuxingWeight(bazi)
    console.log('五行权重:', wuxingWeight)
    
    // 分析权重
    const weightAnalysis = analyzeWuxingWeight(wuxingWeight)
    console.log('权重分析:')
    console.log(`  最强: ${weightAnalysis.strongest.name} (${weightAnalysis.strongest.value.toFixed(3)})`)
    console.log(`  最弱: ${weightAnalysis.weakest.name} (${weightAnalysis.weakest.value.toFixed(3)})`)
    console.log(`  平衡度: ${weightAnalysis.balance.toFixed(3)} - ${weightAnalysis.balanceDescription}`)
    
    return { ...testCase, wuxingTest: 'passed', analysis: weightAnalysis }
    
  } catch (error) {
    console.log('❌ 五行分析错误:', error.message)
    return { ...testCase, wuxingTest: 'error', errors: [error.message] }
  }
}

/**
 * 运行所有测试
 */
export function runAllTests() {
  console.log('开始八字算法测试...\n')
  
  const testResults = TEST_CASES.map(testCase => {
    const basicTest = runTestCase(testCase)
    const wuxingTest = runWuxingTest(testCase)
    return { ...basicTest, ...wuxingTest }
  })
  
  // 统计结果
  const passed = testResults.filter(t => t.result === 'passed').length
  const failed = testResults.filter(t => t.result === 'failed').length
  const errors = testResults.filter(t => t.result === 'error').length
  const total = testResults.length
  
  console.log(`\n=== 测试结果汇总 ===`)
  console.log(`总计: ${total}`)
  console.log(`通过: ${passed}`)
  console.log(`失败: ${failed}`)
  console.log(`错误: ${errors}`)
  console.log(`准确率: ${total > 0 ? ((passed / total) * 100).toFixed(1) : 0}%`)
  
  if (failed > 0 || errors > 0) {
    console.log('\n=== 失败案例 ===')
    testResults
      .filter(t => t.result !== 'passed')
      .forEach(t => {
        console.log(`${t.name}: ${t.errors?.join(', ') || '未知错误'}`)
      })
  }
  
  return {
    total,
    passed,
    failed,
    errors,
    accuracy: total > 0 ? (passed / total) * 100 : 0,
    results: testResults
  }
}

// 如果直接运行此文件，执行测试
if (typeof window === 'undefined' && typeof process !== 'undefined') {
  // Node.js环境
  runAllTests()
} else if (typeof wx === 'undefined') {
  // 浏览器环境或其他环境
  console.log('请在微信小程序环境中运行此测试')
}

export default { runAllTests, runTestCase, runWuxingTest }