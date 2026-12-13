/* 荨情记 —— 中英文双语支持（English UI layer）
 * 做法：中文为源码主语言，切换到英文时在渲染后统一替换可见文本，
 * 不改动数据结构和业务逻辑，保证已有记录不受影响。
 */
(function () {
  var LANG = 'zh';

  var MAP = {
    /* 通用 */
    '荨情记': 'XunQingJi',
    '荨情记（预览）': 'XunQingJi (preview)',
    '今天': 'Today',
    '记录': 'Log',
    '用药': 'Meds',
    '提醒': 'Reminders',
    '统计': 'Stats',
    '设置': 'Settings',
    '保存': 'Save',
    '保存修改': 'Save changes',
    '保存记录': 'Save',
    '保存提醒': 'Save reminder',
    '删除': 'Delete',
    '编辑': 'Edit',
    '取消': 'Cancel',
    '确定': 'OK',
    '新增': 'Add',
    '管理': 'Manage',
    '开启': 'Enable',
    '已开启': 'On',
    '未开启': 'Off',
    '已删除': 'Deleted',
    '已保存': 'Saved',
    '已清空': 'Cleared',
    '已记录': 'Logged',
    '已记录服用': 'Dose logged',
    '导出失败': 'Export failed',
    '天': 'd',
    '条': ' logs',
    '次': '',
    '分': '',
    '无': 'None',

    /* 首页 */
    '凌晨好': 'Hello',
    '早上好': 'Good morning',
    '中午好': 'Good noon',
    '下午好': 'Good afternoon',
    '晚上好': 'Good evening',
    '今日已记录': 'Logged today',
    '今日未记录': 'Not logged yet',
    '点选下方风团与瘙痒程度': 'Tap wheals and itch below',
    '即可快速记录今日状态': 'to log how you feel today',
    '记录发作': 'Log attack',
    '查看记录': 'View log',
    '每日一句 · 心情放轻松，症状也会轻一点': 'Daily note · a calmer mind, milder symptoms',
    '换一句': 'Next',
    '今日快速评分': "Today's quick score",
    '点击可更新': 'Tap to update',
    '点击即记录': 'Tap to log',
    '风团数量': 'Wheals',
    '瘙痒程度': 'Itch',
    '胃痛 / 烧心': 'Stomach pain / heartburn',
    '今日饮食': "Today's food",
    '记录易致敏食物': 'Log trigger foods',
    '海鲜、牛肉、豆类、花生等是常见诱因，吃过就点一下，方便回看规律':
      'Seafood, beef, beans, peanuts and others are common triggers. Tap what you ate to spot patterns.',
    '今日用药': "Today's meds",
    '管理提醒': 'Manage reminders',
    '今日已服用': 'Taken today',
    '待服用': 'Due',
    '已完成': 'Done',
    '记录服用': 'Log dose',
    '今天还没有用药计划': 'No medication scheduled today',
    '添加服药提醒后，这里会显示待服药物': 'Add a reminder and your due meds will show here',
    '生物制剂': 'Biologics',
    '下次注射': 'Next injection',
    '就是今天': 'Due today',
    '记录注射': 'Log injection',
    '还没有注射记录': 'No injections yet',
    '记录注射后自动推算下次日期并提醒': 'Log an injection to auto-schedule the next one',
    '记录第一次注射': 'Log first injection',
    '近 7 天': 'Last 7 days',
    '近 30 天趋势': 'Last 30 days',
    '按时用药，减少复发': 'Stay on schedule, fewer flares',
    '服药': 'Doses',
    '浏览器预览模式': 'Browser preview mode',
    '浏览器环境无需通知权限': 'Notifications are not needed in the browser',

    /* 记录页 */
    '发作记录': 'Attack log',
    '近 30 天': 'Last 30 days',
    '全部': 'All',
    '近7天发作': 'Attacks, 7 days',
    '平均评分': 'Avg score',
    '累计记录': 'Total logs',
    '暂无记录': 'No records yet',
    '点击右下角 + 记录一次发作情况': 'Tap + below to log an attack',
    '新增记录': 'New entry',
    '暂无数据': 'No data yet',

    /* 用药页 */
    '服药记录': 'Doses',
    '还没有服药记录': 'No doses logged',
    '记录每天服用的抗组胺药、激素等': 'Log daily antihistamines, steroids and more',
    '记录服药': 'Log dose',
    '记录本次注射': 'Log this injection',
    '适合奥马珠单抗等生物制剂，自动按周期提醒':
      'For biologics such as omalizumab, with automatic cycle reminders',
    '最近一次': 'latest',
    '常用用药方案': 'Medication plans',
    '把常吃的药和剂量存成方案，记录时一键套用，不用每次手填':
      'Save your usual medications and doses as a plan and log them in one tap.',
    '常用方案': 'Plans',
    '还没有方案': 'No plans yet',
    '例如「早间：西替利嗪 1片 + 复方甘草酸苷 2片」':
      'e.g. "Morning: cetirizine 1 tablet + glycyrrhizin 2 tablets"',
    '新增方案': 'New plan',
    '编辑方案': 'Edit plan',
    '方案名称': 'Plan name',
    '如：早间方案': 'e.g. Morning plan',
    '包含药物': 'Medications',
    '药名': 'Drug name',
    '剂量': 'Dose',
    '添加一种药': 'Add medication',
    '删除方案': 'Delete plan',
    '请填写方案名称': 'Please enter a plan name',
    '请至少填写一种药物': 'Please add at least one medication',
    '方案已保存': 'Plan saved',
    '一键记录': 'Log all',
    '将按上面的时间为今天': 'Doses will be logged for today',
    '生成服药记录。': '',

    /* 提醒页 */
    '通知权限未开启，提醒可能收不到。请在系统设置中允许「荨情记」发送通知。':
      'Notifications are off, so reminders may not appear. Please allow XunQingJi to send notifications in system settings.',
    '去开启': 'Open settings',
    '每日服药提醒': 'Daily medication reminders',
    '还没有服药提醒': 'No medication reminders',
    '例如「早上 西替利嗪 1片」，到点自动通知':
      'e.g. "Morning cetirizine 1 tablet" — you will be notified on time',
    '每天': 'Every day',
    '工作日': 'Weekdays',
    '生物制剂提醒': 'Biologic reminders',
    '注射当天 9:00 提醒，前一天 20:00 预告':
      'Reminder at 9:00 on injection day, heads-up at 20:00 the day before',
    '暂无注射计划': 'No injection plan',
    '在「用药 - 生物制剂」中记录后自动生成':
      'Created automatically after logging under Meds - Biologics',
    '提示：部分手机（小米、华为、OPPO 等）需在系统设置中允许「自启动 / 后台运行」并关闭省电限制，提醒才能稳定送达。':
      'Tip: on some phones (Xiaomi, Huawei, OPPO, etc.) allow autostart / background running and disable battery limits so reminders arrive reliably.',

    /* 统计页 */
    '控制良好': 'Well controlled',
    '轻度活动': 'Mild activity',
    '中度活动': 'Moderate activity',
    '重度活动': 'Severe activity',
    'UAS7 周评分': 'UAS7 weekly score',
    '/ 42 分（近 7 天每日评分之和）': '/ 42 (sum of daily scores over 7 days)',
    '0 分：无风团无瘙痒 · ≤15：轻度 · 16-27：中度 · ≥28：重度':
      '0: no wheals or itch · ≤15: mild · 16-27: moderate · ≥28: severe',
    '近30天发作': 'Attacks, 30 days',
    '平均评分 /6': 'Avg score /6',
    '最重一天 /6': 'Worst day /6',
    '近30天服药': 'Doses, 30 days',
    '周期报告': 'Period report',
    '本周': 'This week',
    '本月': 'This month',
    '发作天数': 'Attack days',
    '日均 UAS /6': 'Daily UAS /6',
    '较上期发作': 'vs previous',
    '本期暂无发作记录': 'No attacks in this period',
    '导出本期报告': 'Export this report',
    '近 14 天趋势': 'Last 14 days',
    '每日 UAS': 'Daily UAS',
    '常见诱因': 'Common triggers',
    '常见部位': 'Common areas',
    '用药频次': 'Medication frequency',
    '导出记录（CSV 表格）': 'Export records (CSV)',
    '导出文件保存在手机「下载」目录，可直接发给医生查看。':
      'The file is saved to Downloads and can be sent straight to your doctor.',

    /* 发作表单 */
    '编辑发作记录': 'Edit attack',
    '记录一次发作': 'Log an attack',
    '发生时间': 'Time',
    '发生部位（可多选）': 'Areas (multi-select)',
    '可能诱因（可多选）': 'Possible triggers (multi-select)',
    '伴随症状': 'Other symptoms',
    '若出现胸闷、呼吸困难、喉头水肿，请立即就医。':
      'Seek emergency care if you have chest tightness, breathing difficulty or throat swelling.',
    '当时的用药情况（选填）': 'Medication taken (optional)',
    '如：已服西替利嗪 1 片': 'e.g. took cetirizine 1 tablet',
    '备注（选填）': 'Notes (optional)',
    '症状变化、持续时间、可疑食物等': 'Changes, duration, suspected foods…',
    '皮疹照片': 'Photos',
    '拍照': 'Camera',
    '相册': 'Gallery',
    '请选择日期': 'Please choose a date',

    /* 详情 */
    '风团': 'Wheals',
    '瘙痒': 'Itch',
    '胃部': 'Stomach',
    '部位': 'Areas',
    '诱因': 'Triggers',
    '伴随': 'Symptoms',
    '备注': 'Notes',

    /* 服药表单 */
    '编辑服药记录': 'Edit dose',
    '药物名称': 'Medication',
    '如：西替利嗪': 'e.g. cetirizine',
    '如：10mg / 1片': 'e.g. 10mg / 1 tablet',
    '服用时间': 'Time taken',
    '效果': 'Effect',
    '如：睡前服用': 'e.g. before bed',
    '请填写药物名称': 'Please enter a medication name',

    /* 生物制剂表单 */
    '记录生物制剂注射': 'Log biologic injection',
    '药物': 'Medication',
    '如：奥马珠单抗': 'e.g. omalizumab',
    '如：300mg': 'e.g. 300mg',
    '注射日期': 'Injection date',
    '注射部位（选填）': 'Injection site (optional)',
    '如：左上臂 / 腹部': 'e.g. left upper arm / abdomen',
    '下次注射日期': 'Next injection date',
    '默认按 28 天周期推算，可手动调整': 'Defaults to a 28-day cycle; adjust as needed',
    '请选择注射日期': 'Please choose an injection date',

    /* 提醒表单 */
    '编辑提醒': 'Edit reminder',
    '新增服药提醒': 'New medication reminder',
    '提醒名称': 'Reminder name',
    '如：早上 西替利嗪 1片': 'e.g. Morning cetirizine 1 tablet',
    '提醒时间（可添加多个）': 'Times (multiple allowed)',
    '添加时间': 'Add time',
    '重复': 'Repeat',
    '请填写提醒名称': 'Please enter a reminder name',
    '请添加提醒时间': 'Please add a time',
    '提醒已保存': 'Reminder saved',

    /* 设置 */
    '通知权限': 'Notifications',
    '语言 / Language': '语言 / Language',
    '导出记录（CSV）': 'Export records (CSV)',
    '给医生看': 'for your doctor',
    '导出数据备份': 'Export backup',
    '从备份文本恢复': 'Restore from backup',
    '粘贴导入': 'paste import',
    '清空全部数据': 'Clear all data',
    '所有记录仅保存在本机，不上传网络。建议定期导出备份，换机或重装前先备份。':
      'All data stays on this device and is never uploaded. Export a backup regularly, especially before switching or reinstalling.',
    '从备份恢复': 'Restore from backup',
    '粘贴备份内容（JSON）': 'Paste backup (JSON)',
    '粘贴导出的 .json 备份内容': 'Paste the exported .json backup',
    '恢复数据': 'Restore',
    '恢复会覆盖当前全部记录，请谨慎操作。': 'This replaces all current records. Please be careful.',
    '请粘贴备份内容': 'Please paste the backup text',
    '格式不正确': 'Invalid format',
    '备份内容解析失败': 'Could not parse the backup',
    '清空全部数据？': 'Clear all data?',
    '所有发作、用药、提醒记录都会被删除，且无法恢复。建议先导出备份。':
      'All attacks, medications and reminders will be deleted permanently. Export a backup first.',
    '通知权限已开启': 'Notifications enabled',

    /* 删除确认 */
    '删除这条记录？': 'Delete this entry?',
    '照片和记录将一并删除，无法恢复。': 'Photos and the record will be deleted permanently.',
    '删除这个方案？': 'Delete this plan?',
    '已记录的服药数据不受影响。': 'Logged doses are not affected.',
    '删除这条服药记录？': 'Delete this dose?',
    '删除后无法恢复。': 'This cannot be undone.',
    '删除这条注射记录？': 'Delete this injection?',
    '下次注射提醒会相应更新。': 'The next injection reminder will be updated.',
    '删除这个提醒？': 'Delete this reminder?',
    '删除后不再收到此提醒。': 'You will no longer receive this reminder.',
    '已开启提醒': 'Reminder on',
    '已关闭提醒': 'Reminder off',
    '已开启提前一天提醒': 'Day-before alert on',
    '已关闭提前提醒': 'Day-before alert off',
    '来自提醒': 'from reminder',

    /* 分类值 */
    '面部': 'Face',
    '头皮': 'Scalp',
    '颈部': 'Neck',
    '上肢': 'Arms',
    '手部': 'Hands',
    '躯干': 'Trunk',
    '背部': 'Back',
    '下肢': 'Legs',
    '足部': 'Feet',
    '全身': 'Whole body',
    '食物': 'Food',
    '药物': 'Medication',
    '冷热变化': 'Temperature change',
    '压力情绪': 'Stress / emotions',
    '运动出汗': 'Exercise / sweating',
    '感染': 'Infection',
    '酒精': 'Alcohol',
    '熬夜': 'Late nights',
    '不明': 'Unknown',
    '眼睑/口唇肿胀': 'Eyelid / lip swelling',
    '腹痛': 'Abdominal pain',
    '胸闷气短': 'Chest tightness',
    '头晕': 'Dizziness',
    '关节痛': 'Joint pain',
    '明显缓解': 'Clear relief',
    '部分缓解': 'Partial relief',
    '无效': 'No effect',
    '无风团': 'None',
    '<20个': '<20',
    '20-50个': '20-50',
    '>50个': '>50',
    '不痒': 'None',
    '轻微': 'Mild',
    '明显': 'Obvious',
    '剧烈': 'Severe',
    '无不适': 'None',
    '偶有': 'Occasional',
    '持续': 'Constant',
    '无症状': 'No symptoms',
    '轻度': 'Mild',
    '中度': 'Moderate',
    '重度': 'Severe',
    '今天没有明显症状': 'No obvious symptoms today',
    '轻微风团或瘙痒，不影响生活': 'Mild wheals or itch, daily life unaffected',
    '症状明显，影响日常活动': 'Noticeable symptoms affecting daily activities',
    '症状严重，明显影响睡眠或生活': 'Severe symptoms clearly affecting sleep or daily life',
    '海鲜': 'Seafood',
    '牛肉': 'Beef',
    '羊肉': 'Lamb',
    '鸡蛋': 'Eggs',
    '牛奶': 'Milk',
    '豆类': 'Beans',
    '花生': 'Peanuts',
    '坚果': 'Nuts',
    '小麦面食': 'Wheat',
    '辛辣': 'Spicy food',
    '咖啡浓茶': 'Coffee / strong tea',
    '加工食品': 'Processed food',
    '热带水果': 'Tropical fruit',
    '冷饮': 'Cold drinks',
    '西替利嗪': 'Cetirizine',
    '氯雷他定': 'Loratadine',
    '依巴斯汀': 'Ebastine',
    '左西替利嗪': 'Levocetirizine',
    '非索非那定': 'Fexofenadine',
    '奥马珠单抗': 'Omalizumab',
    '泼尼松': 'Prednisone',

    /* 每日一句 */
    '情绪平稳了，皮肤也会慢慢安静下来。': 'When your emotions settle, your skin settles too.',
    '荨麻疹会反复，但它不是治不好的病。': 'Hives may recur, but they are not beyond help.',
    '今天不必完美，按时吃药、好好睡觉就已经很好。': 'Today does not have to be perfect — take your meds and sleep well.',
    '焦虑会放大痒感，深呼吸，把注意力放回当下。': 'Anxiety amplifies itch. Breathe deeply and come back to the present.',
    '慢性荨麻疹是可控的，很多人都在一点点好转。': 'Chronic hives can be controlled, and many people improve step by step.',
    '记录是为了看清规律，不是给自己打分。': 'Logging is for finding patterns, not for grading yourself.',
    '发作时别急着责怪自己，情绪和免疫都需要被照顾。': 'Do not blame yourself during a flare — both mood and immunity need care.',
    '每天散步二十分钟，比反复查资料更有用。': 'A twenty-minute walk helps more than endless searching.',
    '睡个好觉，是最便宜的抗过敏药。': 'A good night’s sleep is the cheapest anti-allergy medicine.',
    '你已经在认真对待它了，这本身就很重要。': 'You are already taking it seriously — that matters.',
    '痒是真的，难受也是真的，但它会过去。': 'The itch is real, the discomfort is real, and it will pass.',
    '少一点“我必须马上好”，多一点“我在慢慢好”。': 'Less “I must get better now”, more “I am getting better slowly”.',
    '把担心写下来交给医生判断，不必一个人扛。': 'Write your worries down for your doctor — you do not have to carry them alone.',
    '今天也要好好吃饭、好好呼吸、好好生活。': 'Eat well, breathe well, live well today.',
    '皮肤每天都在变，一天的不适不代表治疗无效。': 'Skin changes daily; one bad day does not mean treatment is failing.',
    '心情放松时，身体的“警报”也会少响几次。': 'When you relax, your body’s alarm rings less often.',

    /* UCT 控制评估 */
    '荨情记 · 就诊摘要': 'XunQingJi · Visit summary',
    '最重一天': 'Worst day',
    '日均 UAS': 'Avg daily UAS',
    '服药次数': 'Doses',
    '荨麻疹控制测试（UCT）': 'Urticaria Control Test (UCT)',
    '就诊摘要': 'Visit summary',
    '还没有做过控制评估': 'No control assessment yet',
    '4 个问题，回忆近 4 周的情况，约 1 分钟': 'Four questions about the last 4 weeks — about a minute',
    '开始评估': 'Start',
    '12 分及以上提示控制良好，11 分及以下建议复诊时与医生讨论调整方案。':
      '12 or more suggests good control; 11 or less is worth discussing with your doctor.',
    '近 6 次评估': 'Last 6 assessments',
    '重新评估': 'Assess again',
    'UCT 是自评量表，用来了解近 4 周的控制情况，不构成诊断。':
      'The UCT is a self-assessment of the last 4 weeks. It is not a diagnosis.',
    '控制欠佳': 'Not well controlled',
    '请回忆过去 4 周的情况，选择最符合的一项，共 4 题。':
      'Think about the past 4 weeks and pick the closest answer. Four questions.',
    '过去 4 周内，荨麻疹的症状（风团、瘙痒、肿胀）在多大程度上困扰您？':
      'In the past 4 weeks, how much were you bothered by urticaria symptoms (wheals, itch, swelling)?',
    '过去 4 周内，荨麻疹对您日常生活质量的影响有多大？':
      'In the past 4 weeks, how much did urticaria affect your daily quality of life?',
    '过去 4 周内，您觉得荨麻疹在多大程度上没有得到控制？':
      'In the past 4 weeks, how poorly controlled did your urticaria feel?',
    '过去 4 周内，您有多少次需要加用药物（加量或加用其他药）才能控制荨麻疹？':
      'In the past 4 weeks, how often did you need extra medication to control urticaria?',
    '完全没有': 'Not at all',
    '有一点': 'A little',
    '有一些': 'Somewhat',
    '比较多': 'Quite a lot',
    '非常多': 'Very much',
    '评估日期': 'Assessment date',
    '保存评估': 'Save assessment',
    '请完成全部 4 个问题': 'Please answer all four questions',
    '评估结果': 'Result',
    '近 4 周控制情况较好，继续按医嘱用药并保持记录。':
      'Your control over the last 4 weeks looks good. Keep taking your medication as prescribed and keep logging.',
    '建议下次复诊时把这份结果给医生看，讨论是否需要调整治疗方案。':
      'Show this result at your next visit and discuss whether the treatment plan needs adjusting.',
    '知道了': 'Got it',
    '查看就诊摘要': 'View visit summary',
    '本月控制评估': 'Monthly control check',
    '花 1 分钟做 4 道题，可以更清楚地看到近 4 周的控制情况，复诊时也方便给医生看。':
      'Four quick questions give a clearer picture of the last 4 weeks and are handy to show your doctor.',
    '以后再说': 'Later',
    '现在评估': 'Assess now',
    '把上次就诊以来的评分趋势、发作天数、用药、注射、UCT 评估和照片整理成一页，可导出图片发给医生。':
      'Puts the trend, attack days, medication, injections, UCT score and photos since your last visit on one page, exportable as an image.',
    '生成就诊摘要': 'Create visit summary',

    /* 就诊摘要 */
    '‹ 返回统计': '‹ Back to stats',
    '供就诊沟通使用': 'For doctor visits',
    '上次就诊以来': 'Since last visit',
    '近 4 周': 'Last 4 weeks',
    '近 3 个月': 'Last 3 months',
    '统计区间': 'Period',
    '上次就诊': 'Last visit',
    '未记录': 'Not recorded',
    '把今天标记为就诊日': 'Mark today as visit date',
    '已标记今天为就诊日': 'Today marked as visit date',
    'UAS7（近 7 天）': 'UAS7 (last 7 days)',
    '控制评估': 'Control score',
    '本区间还没有 UCT 评估': 'No UCT assessment in this period',
    '评分趋势': 'Score trend',
    '可疑诱因': 'Possible triggers',
    '出现次数': 'Occurrences',
    '本区间暂无数据': 'No data in this period',
    '用药情况': 'Medications',
    '本区间暂无服药记录': 'No doses in this period',
    '生物制剂注射': 'Biologic injections',
    '本区间暂无注射记录': 'No injections in this period',
    '照片': 'Photos',
    '本摘要由本人日常记录整理，仅用于就诊沟通，不作为诊断依据。':
      'This summary was compiled from my own logs for discussion at a visit. It is not a diagnosis.',
    '导出图片（发给医生）': 'Export image (send to doctor)',
    '导出文字报告': 'Export text report'
  };

  var LABELS = {
    '无风团': 'None', '<20个': '<20', '20-50个': '20-50', '>50个': '>50',
    '不痒': 'None', '轻微': 'Mild', '明显': 'Obvious', '剧烈': 'Severe',
    '无不适': 'None', '偶有': 'Occasional', '持续': 'Constant',
    '无症状': 'No symptoms', '轻度': 'Mild', '中度': 'Moderate', '重度': 'Severe',
    '明显缓解': 'Clear relief', '部分缓解': 'Partial relief', '无效': 'No effect'
  };

  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var WK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var WK_CN = { '一': 'Mon', '二': 'Tue', '三': 'Wed', '四': 'Thu', '五': 'Fri', '六': 'Sat', '日': 'Sun' };

  function list(s) {
    var parts = s.split('、');
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var k = parts[i];
      var v = MAP[k] || LABELS[k];
      if (!v) return null;
      out.push(v);
    }
    return out.join(', ');
  }

  function exportName(s) {
    return s.replace(/荨情记_记录_/g, 'XunQingJi_records_')
      .replace(/荨情记_备份_/g, 'XunQingJi_backup_')
      .replace(/荨情记_就诊摘要_/g, 'XunQingJi_visit_summary_')
      .replace(/荨情记月度报告_/g, 'XunQingJi_monthly_report_')
      .replace(/荨情记周报_/g, 'XunQingJi_weekly_report_');
  }

  var RULES = [
    [/^(凌晨好|早上好|中午好|下午好|晚上好)，记得记录今天的皮肤状况$/, function (m) {
      return MAP[m[1]] + ' — remember to log today’s skin';
    }],
    [/^(\d{1,2})月(\d{1,2})日 周([一二三四五六日])$/, function (m) {
      return MON[Number(m[1]) - 1] + ' ' + m[2] + ', ' + WK_CN[m[3]];
    }],
    [/^(\d{1,2})月(\d{1,2})日$/, function (m) { return MON[Number(m[1]) - 1] + ' ' + m[2]; }],
    [/^今日症状评分：(.+)$/, function (m) { return 'Today’s score: ' + (MAP[m[1]] || m[1]); }],
    [/^已记录 (\d+) 类$/, function (m) { return m[1] + ' logged'; }],
    [/^已记录 (\d+) 条服药$/, function (m) { return m[1] + ' doses logged'; }],
    [/^已恢复 (\d+) 条记录$/, function (m) { return m[1] + ' records restored'; }],
    [/^已记录今日评分 (\d+)\/6$/, function (m) { return 'Today’s score ' + m[1] + '/6 logged'; }],
    [/^还有 (\d+) 天$/, function (m) { return m[1] + ' days left'; }],
    [/^已过期 (\d+) 天$/, function (m) { return m[1] + ' days overdue'; }],
    [/^剂量 (.+)$/, function (m) { return 'Dose ' + m[1]; }],
    [/^下次注射 (.+)$/, function (m) { return 'Next injection ' + m[1]; }],
    [/^下次 (.+)$/, function (m) { return 'Next ' + m[1]; }],
    [/^当日最高 (\d+)\/6$/, function (m) { return 'Day max ' + m[1] + '/6'; }],
    [/^(\d+) 分 · (.+)$/, function (m) { return m[1] + ' · ' + (LABELS[m[2]] || MAP[m[2]] || m[2]); }],
    [/^(\d+) 种药$/, function (m) { return m[1] + ' meds'; }],
    [/^套用「(.+)」$/, function (m) { return 'Apply “' + m[1] + '”'; }],
    [/^(\d+) 条记录$/, function (m) { return m[1] + ' records'; }],
    [/^（(\d+) 天）$/, function (m) { return '(' + m[1] + ' days)'; }],
    [/^(\d+) 至 (\d+)$/, function (m) { return m[1] + ' to ' + m[2]; }],
    [/^([\d-]+) 至 ([\d-]+)$/, function (m) { return m[1] + ' to ' + m[2]; }],
    [/^最重一天：(.+)$/, function (m) { return 'Worst day: ' + m[1]; }],
    [/^已导出到 (.+)$/, function (m) {
      var p = m[1].replace(/^已下载\s*/, '').replace(/^下载\//, 'Downloads/');
      return 'Exported to ' + exportName(p);
    }],
    [/^已记录，下次注射 (.+)$/, function (m) { return 'Logged. Next injection ' + m[1]; }],
    [/^周([一二三四五六日])$/, function (m) { return WK_CN[m[1]]; }],
    [/^饮食：(.+)$/, function (m) { var l = list(m[1]); return l ? 'Food: ' + l : null; }],
    [/^胃部 (.+)$/, function (m) { return 'Stomach ' + (LABELS[m[1]] || m[1]); }],
    [/^将按上面的时间为今天（(.+)）生成服药记录。$/, function (m) {
      return 'Doses will be logged for today (' + m[1] + ') at the times above.';
    }],
    [/^(\d+) 天$/, function (m) { return m[1] + ' days'; }],
    [/^\/(\d+)天$/, function (m) { return '/' + m[1] + ' days'; }],
    [/^(\d+) 次服药 · (\d+) 次注射$/, function (m) {
      return m[1] + ' doses · ' + m[2] + ' injections';
    }],
    [/^· 注射 (\d+) 次$/, function (m) { return '· ' + m[1] + ' injections'; }],
    [/^· 胃痛\/烧心 (\d+) 天$/, function (m) { return '· stomach/heartburn ' + m[1] + ' days'; }],
    [/^(\d+) 次$/, function (m) { return m[1]; }],
    [/^(\d+) 分$/, function (m) { return m[1]; }],
    [/^评估于 (.+)$/, function (m) {
      return 'Assessed ' + (translateOne(m[1]) || m[1]);
    }],
    [/^×(\d+) 次$/, function (m) { return '× ' + m[1]; }],
    [/^共 (\d+) 张$/, function (m) { return m[1] + ' photos'; }],
    [/^服药 (\d+) 次$/, function (m) { return 'Doses: ' + m[1]; }],
    [/^([\d-]+) 至 ([\d-]+)（(\d+) 天）$/, function (m) {
      return m[1] + ' to ' + m[2] + ' (' + m[3] + ' days)';
    }],
    [/^(.+)：(\d+) 次$/, function (m) {
      return (translateOne(m[1]) || m[1]) + ': ' + m[2];
    }]
  ];

  function translateOne(raw) {
    var key = raw.trim();
    if (!key) return null;
    if (MAP.hasOwnProperty(key)) return MAP[key];
    for (var i = 0; i < RULES.length; i++) {
      var m = key.match(RULES[i][0]);
      if (m) {
        var out = RULES[i][1](m);
        if (out !== null && out !== undefined) return out;
      }
    }
    if (key.indexOf('、') > 0) {
      var l = list(key);
      if (l) return l;
    }
    return null;
  }

  function skip(node) {
    var p = node.parentNode;
    while (p && p.nodeType === 1) {
      var tag = p.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SCRIPT' || tag === 'STYLE') return true;
      p = p.parentNode;
    }
    return false;
  }

  function apply(root) {
    if (LANG !== 'en' || !root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var nodes = [], n;
    while ((n = walker.nextNode())) {
      if (n.nodeValue && /[\u4e00-\u9fa5]/.test(n.nodeValue) && !skip(n)) nodes.push(n);
    }
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var v = node.nodeValue;
      var t = translateOne(v);
      if (t !== null) node.nodeValue = v.replace(v.trim(), t);
    }
    var els = root.querySelectorAll ? root.querySelectorAll('[placeholder],[title],[aria-label]') : [];
    for (var j = 0; j < els.length; j++) {
      ['placeholder', 'title', 'aria-label'].forEach(function (attr) {
        var val = els[j].getAttribute(attr);
        if (val && /[\u4e00-\u9fa5]/.test(val)) {
          var tt = translateOne(val);
          if (tt !== null) els[j].setAttribute(attr, tt);
        }
      });
    }
  }

  function applyTitle() {
    if (LANG !== 'en') return;
    var tt = translateOne(document.title);
    if (tt) document.title = tt;
  }

  var timer = null;
  function observe() {
    if (typeof MutationObserver === 'undefined') return;
    new MutationObserver(function () {
      if (LANG !== 'en' || timer) return;
      timer = setTimeout(function () {
        timer = null;
        apply(document.body);
        applyTitle();
      }, 0);
    }).observe(document.body, {
      subtree: true, childList: true, characterData: true,
      attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label']
    });
  }

  window.I18N = {
    get lang() { return LANG; },
    setLang: function (v) {
      LANG = v === 'en' ? 'en' : 'zh';
      document.documentElement.setAttribute('lang', LANG === 'en' ? 'en' : 'zh-CN');
      if (LANG === 'en') {
        apply(document.body);
        applyTitle();
        observe();
      }
    },
    t: translateOne,
    apply: apply,
    observe: observe,
    fileName: function (name) {
      return LANG === 'en' ? exportName(name) : name;
    },
    exportText: function (text) {
      if (LANG !== 'en') return text;
      var out = text;
      var lines = out.split('\n');
      for (var i = 0; i < lines.length; i++) {
        lines[i] = exportLine(lines[i]);
      }
      return lines.join('\n');
    }
  };

  var CSV_HEADERS = {
    '日期,时间,风团评分,瘙痒评分,UAS总分,胃痛/烧心(0-3),部位,诱因,伴随症状,用药,备注,照片数':
      'Date,Time,Wheals,Itch,UAS total,Stomach/heartburn (0-3),Areas,Triggers,Symptoms,Medication,Notes,Photos',
    '日期,时间,药物,剂量,效果,备注': 'Date,Time,Medication,Dose,Effect,Notes',
    '注射日期,药物,剂量,部位,下次日期,备注': 'Injection date,Medication,Dose,Site,Next date,Notes',
    '日期,食物种类': 'Date,Foods',
    '评估日期,题目1,题目2,题目3,题目4,总分(0-16),控制情况':
      'Date,Item 1,Item 2,Item 3,Item 4,Total (0-16),Control',
    '【发作记录】': '[Attacks]',
    '【服药记录】': '[Doses]',
    '【生物制剂注射】': '[Biologic injections]',
    '【UCT 控制评估】': '[UCT control assessment]',
    '【饮食记录】': '[Food log]',
    '【每日记录】': '[Daily log]',
    '【用药记录】': '[Medications]'
  };

  var LINE_RULES = [
    [/^荨情记 · (月度报告|本周报告)$/, function (m) {
      return 'XunQingJi · ' + (m[1] === '月度报告' ? 'Monthly report' : 'Weekly report');
    }],
    [/^统计区间：(.+) 至 (.+)（(\d+) 天）$/, function (m) {
      return 'Period: ' + m[1] + ' to ' + m[2] + ' (' + m[3] + ' days)';
    }],
    [/^发作天数：(\d+) 天$/, function (m) { return 'Attack days: ' + m[1]; }],
    [/^UAS 累计：(\d+) 分，日均 ([\d.]+) 分（0-6）$/, function (m) {
      return 'UAS total: ' + m[1] + ', daily average ' + m[2] + ' (0-6)';
    }],
    [/^最重一天：(.+) (\d+\/6)$/, function (m) { return 'Worst day: ' + m[1] + ' ' + m[2]; }],
    [/^服药次数：(\d+) 次$/, function (m) { return 'Doses: ' + m[1]; }],
    [/^生物制剂注射：(\d+) 次$/, function (m) { return 'Biologic injections: ' + m[1]; }],
    [/^伴胃痛\/烧心：(\d+) 天$/, function (m) { return 'Stomach pain/heartburn: ' + m[1] + ' days'; }],
    [/^与上期对比：发作天数 (.*)$/, function (m) { return 'vs previous period: attack days ' + m[1]; }],
    [/^荨情记 导出时间,(.*)$/, function (m) { return 'XunQingJi exported at,' + m[1]; }],
    [/^说明,(.*)$/, function (m) {
      return 'Notes,Scoring: wheals 0=none 1=<20 2=20-50 3=>50; itch 0=none 1=mild 2=obvious 3=severe; UAS=wheals+itch (0-6); stomach/heartburn 0=none 1=occasional 2=obvious 3=constant';
    }],
    [/^（本期无发作记录）$/, function () { return '(no attacks in this period)'; }],
    [/^（本期无服药记录）$/, function () { return '(no doses in this period)'; }],
    [/^（本期未记录饮食）$/, function () { return '(no food logged in this period)'; }],
    [/^荨情记 · 就诊摘要$/, function () { return 'XunQingJi · Visit summary'; }],
    [/^上次就诊：(.*)$/, function (m) { return 'Last visit: ' + m[1]; }],
    [/^UAS7（近 7 天）：(\d+)\/42$/, function (m) { return 'UAS7 (last 7 days): ' + m[1] + '/42'; }],
    [/^UCT 控制评估：(\d+)\/16（(.+)，(.+)）$/, function (m) {
      return 'UCT: ' + m[1] + '/16 (' + (MAP[m[2]] || m[2]) + ', ' + m[3] + ')';
    }],
    [/^UCT 控制评估：未评估$/, function () { return 'UCT: not assessed'; }],
    [/^【可疑诱因】$/, function () { return '[Possible triggers]'; }],
    [/^【用药情况】$/, function () { return '[Medications]'; }],
    [/^【生物制剂】$/, function () { return '[Biologics]'; }],
    [/^（本区间暂无记录）$/, function () { return '(no records in this period)'; }],
    [/^说明：本摘要由本人记录整理，仅用于就诊沟通，不作为诊断依据。$/, function () {
      return 'Note: compiled from my own logs for discussion at a visit. Not a diagnosis.';
    }],
    [/^(.+)：(\d+) 次$/, function (m) { return (MAP[m[1]] || m[1]) + ': ' + m[2]; }]
  ];

  function exportLine(line) {
    var key = line.trim();
    if (!key) return line;
    if (CSV_HEADERS[key]) return line.replace(key, CSV_HEADERS[key]);
    for (var i = 0; i < LINE_RULES.length; i++) {
      var m = key.match(LINE_RULES[i][0]);
      if (m) {
        var out = LINE_RULES[i][1](m);
        if (out) return line.replace(key, out);
      }
    }
    return line;
  }
})();
