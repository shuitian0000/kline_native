// structure-score.js（稳定性评分，冻结）

export function calcStructureScore(weight, yongshen) {
  try {
    // 确保权重对象有有效的数值
    const values = Object.values(weight).filter(v => typeof v === 'number' && !isNaN(v))
    
    if (values.length === 0) {
      return {
        balance: 0.5,
        stability: 0.5,
        volatility: 0.5
      }
    }
    
    const max = Math.max(...values)
    const min = Math.min(...values)
    const range = max - min
    
    // 计算平衡度（范围越小越平衡）
    const balance = Math.max(0, Math.min(1, 1 - range))
    
    // 稳定性与平衡度正相关
    const stability = Math.max(0.1, Math.min(0.9, balance))
    
    // 波动性与稳定性成反比
    const volatility = 1 - stability

    return {
      balance: Math.round(balance * 1000) / 1000,
      stability: Math.round(stability * 1000) / 1000,
      volatility: Math.round(volatility * 1000) / 1000
    }
  } catch (error) {
    console.error('结构评分计算错误:', error)
    return {
      balance: 0.5,
      stability: 0.5,
      volatility: 0.5
    }
  }
}
