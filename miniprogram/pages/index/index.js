Page({
  data: {
    birthDate: '',
    birthTime: '',
    gender: 'male',
    canSubmit: false
  },

  onDateChange(e) {
    this.setData({
      birthDate: e.detail.value
    });
    this.updateCanSubmit();
  },

  onTimeChange(e) {
    this.setData({
      birthTime: e.detail.value
    });
    this.updateCanSubmit();
  },

  onGenderChange(e) {
    this.setData({
      gender: e.detail.value
    });
  },

  updateCanSubmit() {
    const { birthDate, birthTime } = this.data;
    this.setData({
      canSubmit: Boolean(birthDate && birthTime)
    });
  },

  onGenerate() {
    const { birthDate, birthTime, gender } = this.data;

    const params = {
      birthDate,
      birthTime,
      gender
    };

    // 全系统统一入口跳转
    wx.navigateTo({
      url: `/pages/kline/kline?params=${encodeURIComponent(JSON.stringify(params))}`
    });
  }
});
