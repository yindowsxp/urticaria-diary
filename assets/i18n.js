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
    '注射当天 9:00 提醒，前一天 20:00 预告；错过后开机补提醒一次':
      'Reminder at 9:00 on injection day, heads-up at 20:00 the day before; one catch-up after reboot if missed',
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
    '出现胸闷、气短、喉头水肿，请立即急诊或拨打 120。':
      'Seek emergency care or call 120 for chest tightness, shortness of breath, or throat swelling.',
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

    /* 关于与版本更新 */
    '关于': 'About',
    '检查更新': 'Check for updates',
    '问题反馈与建议': 'Feedback & suggestions',
    '使用说明与安装帮助': 'Help & installation guide',
    '查看源码仓库': 'View source repository',
    '已是最新版本': 'You are on the latest version',
    '检查更新失败，请稍后再试': 'Could not check for updates. Please try again later.',
    '暂无稳定更新': 'No stable update available',
    '当前环境不支持检查更新': 'Update checking is unavailable in this environment',
    '更新日志': 'Release notes',
    '（无更新说明）': '(no release notes)',
    '立即更新': 'Update now',
    '下次再说': 'Maybe later',
    '由独立开发者维护，开源免费，专为慢性荨麻疹病友记录与复诊设计。所有记录仅保存在本机。':
      'Maintained by an independent developer, free and open source, made for people tracking chronic urticaria for visits. All records stay on this device.',
    '本应用仅用于个人症状记录与就医参考，不构成医疗建议。出现胸闷、呼吸困难、舌或喉头肿胀等情况，请立即急诊或拨打 120。':
      'This app is for personal symptom tracking and reference only, not medical advice. Seek emergency care or call 120 for chest tightness, breathing difficulty, or tongue / throat swelling.',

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
    '导出文字报告': 'Export text report',

    /* 每日记录提醒与首页打卡 */
    '每日记录提醒': 'Daily log reminder',
    '当天已记录不再提醒；未记录会稍晚补提醒一次（可跨到次日）。':
      'No reminder once today is logged. If not, one gentle follow-up later (may cross midnight).',
    '与同一时间的服药提醒合并为一条通知，点开即可评分。':
      'Combined with medication reminders at the same time. Tap the notification to score today.',
    '本周 UAS7': 'This week’s UAS7',
    '与上期同期发作': 'vs same period previously',
    '计分说明：当日多次记录取最高分；UAS7 缺日不计为 0，未满 7 天标记为不完整。':
      'Scoring: the highest score per day is used; missing UAS7 days are not counted as 0; fewer than 7 days is marked incomplete.',
    '每天记一次，周评分更完整': 'One entry a day makes the weekly score more complete',
    '今日无症状': 'No symptoms today',
    '没有风团和瘙痒，也可以一键打卡': 'No wheals or itch? Log it with one tap',
    '今日无症状已打卡': 'Logged: no symptoms today',
    '今日无症状已记录': 'Logged: no symptoms today',
    '今天已有记录': 'Today is already logged',
    '已开启记录提醒': 'Daily log reminder on',
    '已关闭记录提醒': 'Daily log reminder off',
    '记录提醒时间已保存': 'Reminder time saved',

    /* 提醒可靠性、应用锁与完整备份 */
    '提醒可靠性': 'Reminder reliability',
    '未知厂商': 'Unknown manufacturer',
    '正常': 'OK',
    '需检查': 'Check',
    '通知': 'Notifications',
    '精确闹钟': 'Exact alarms',
    '电池优化': 'Battery optimization',
    '已解除限制': 'Unrestricted',
    '仍有限制': 'Restricted',
    '已注册提醒': 'Scheduled reminders',
    '自启动状态无法由应用直接检测，请在厂商系统设置中手动确认允许自启动与后台运行。':
      'Autostart cannot be detected by the app. Please manually allow autostart and background running in the manufacturer settings.',
    '自启动设置': 'Autostart settings',
    '电池设置': 'Battery settings',
    '精确闹钟设置': 'Exact alarm settings',
    '发送测试通知': 'Send test notification',
    '自检将在 10 秒后发测试通知，请留意系统通知栏。':
      'The self-test sends a notification after 10 seconds. Please check the notification shade.',
    '10 秒后发测试通知': 'A test notification will be sent in 10 seconds',
    '浏览器预览无系统自启动设置': 'No system autostart settings in browser preview',
    '浏览器预览无系统电池设置': 'No system battery settings in browser preview',
    '浏览器预览无精确闹钟设置': 'No exact alarm settings in browser preview',
    '浏览器预览不发送系统通知': 'Browser preview does not send system notifications',
    '应用锁': 'App lock',
    '使用设备生物识别或锁屏凭据保护本机记录。':
      'Protect local records with device biometrics or screen-lock credentials.',
    '应用锁已开启': 'App lock enabled',
    '应用锁已关闭': 'App lock disabled',
    '应用锁设置失败': 'Could not change app lock',
    '完整备份与迁移': 'Full backup & transfer',
    '含照片': 'Includes photos',
    '以下为纯 JSON 文本备份，不含照片；完整备份与迁移才可包含照片。':
      'The options below use plain JSON text and do not include photos. Use Full backup & transfer to include photos.',
    '将记录与照片保存到你选择的系统目录，可用于换机迁移。数据不会上传网络。':
      'Save records and photos to a system directory you choose for device transfer. Nothing is uploaded.',
    '浏览器预览仅模拟设置，不执行真实加密、备份或恢复。':
      'Browser preview only simulates settings; it does not perform real encryption, backup or restore.',
    '备份目录': 'Backup directory',
    '未选择备份目录': 'No backup directory selected',
    '上次备份': 'Last backup',
    '尚未备份': 'Not backed up yet',
    '选择备份目录': 'Choose backup directory',
    '立即备份': 'Back up now',
    '从完整备份恢复': 'Restore full backup',
    '每日自动备份': 'Daily automatic backup',
    '自动备份时间': 'Automatic backup time',
    '加密备份': 'Encrypted backup',
    '开启时需设置至少 6 位密码；恢复加密备份时需要同一密码。密码只交给系统备份模块，不写入记录数据。':
      'Set a password of at least 6 characters when enabling. The same password is needed to restore. It goes only to the system backup module and is not stored in record data.',
    '恢复会替换当前记录，并合并备份中的照片；备份未包含的现有照片不会删除。建议先备份当前数据。':
      'Restoring replaces current records and merges photos from the backup. Existing photos not included in the backup are kept. Back up current data first.',
    '请先选择备份目录': 'Please choose a backup directory first',
    '开启加密备份': 'Enable encrypted backup',
    '请妥善记住密码，遗忘后可能无法恢复加密备份。':
      'Keep the password safe. An encrypted backup may be impossible to restore without it.',
    '备份密码': 'Backup password',
    '备份密码（加密备份必填）': 'Backup password (required for encrypted backups)',
    '未加密的备份可留空。选择文件后，恢复会替换当前记录并合并照片，不会删除其他现有照片。':
      'Leave blank for an unencrypted backup. After you choose a file, restoring replaces current records and merges photos without deleting other existing photos.',
    '确认密码': 'Confirm password',
    '确认开启': 'Confirm & enable',
    '密码至少 6 位': 'Password must be at least 6 characters',
    '两次输入的密码不一致': 'Passwords do not match',
    '浏览器仅模拟开关，未执行真实加密': 'Browser only simulated the switch; no real encryption was performed',
    '加密备份已开启': 'Encrypted backup enabled',
    '加密备份已关闭': 'Encrypted backup disabled',
    '恢复加密备份': 'Restore encrypted backup',
    '选择备份文件并恢复': 'Choose backup file & restore',
    '请输入备份密码': 'Enter the backup password',
    '正在备份，请稍候': 'Backing up, please wait',
    '每日自动备份已开启': 'Daily automatic backup enabled',
    '每日自动备份已关闭': 'Daily automatic backup disabled',
    '自动备份时间已保存': 'Automatic backup time saved',
    '备份目录已选择': 'Backup directory selected',
    '备份完成': 'Backup complete',
    '备份失败': 'Backup failed',
    '恢复成功，即将重新载入': 'Restore complete; reloading now',
    '浏览器预览不生成真实备份文件': 'Browser preview does not create real backup files',
    '浏览器预览不执行真实恢复': 'Browser preview does not perform real restores',
    '导出 PDF（含趋势图）': 'Export PDF (with trend chart)',
    '浏览器预览已保存 PDF 参数，未生成 PDF 文件':
      'Browser preview saved the PDF parameters but did not create a PDF file',
    '把上次就诊以来的评分趋势、发作天数、用药、注射、UCT、DLQI、AECT、血管性水肿和照片整理成一页，可导出 PDF 或图片发给医生。':
      'Puts trends, attack days, medication, injections, UCT, DLQI, AECT, angioedema and photos since your last visit on one page, exportable as PDF or image.',

    /* 可选关联因素与关联统计 */
    '可选关联因素': 'Optional related factors',
    '天气': 'Weather',
    '天气：未填写': 'Weather: not provided',
    '睡眠质量：未填写': 'Sleep quality: not provided',
    '睡眠小时（选填）': 'Sleep hours (optional)',
    '经期状态：未填写': 'Menstrual status: not provided',
    '天气、睡眠与经期信息均为选填，用于个人记录内关联观察。':
      'Weather, sleep and menstrual details are optional and used only for patterns within your own logs.',
    '晴': 'Sunny', '阴': 'Cloudy', '雨': 'Rainy', '潮湿': 'Humid',
    '干冷': 'Cold & dry', '炎热': 'Hot',
    '好': 'Good', '一般': 'Fair', '差': 'Poor',
    '不适用': 'Not applicable', '经期': 'Menstruation', '经期前': 'Premenstrual', '排卵期': 'Ovulation',
    '睡眠': 'Sleep', '睡眠质量': 'Sleep quality', '经期状态': 'Menstrual status',
    '诱因与发作关联': 'Triggers & attack associations',
    '暂无可分析的已记录因素': 'No logged factors available for analysis',
    '因素': 'Factor', '有记录与对比': 'Logged days & comparison',
    '无对比记录': 'No comparison records',
    '少于 6 小时': 'Under 6 hours', '6-8 小时': '6-8 hours', '多于 8 小时': 'Over 8 hours',
    '仅为个人记录内共现，不代表因果；记录越少越不稳定。仅统计有记录日期，未填写因素不作为未出现，无记录日期不当作无症状。':
      'These are only co-occurrences in your own logs, not causes; fewer records are less stable. Only logged dates are included. Missing factors are not treated as absent, and unlogged dates are not treated as symptom-free.',

    /* 血管性水肿 */
    '血管性水肿': 'Angioedema',
    '记录水肿': 'Log swelling',
    '单独记录眼睑、口唇、舌、喉头等深部肿胀。':
      'Log deeper swelling of eyelids, lips, tongue, throat and other areas separately.',
    '暂无血管性水肿记录': 'No angioedema records',
    '编辑血管性水肿记录': 'Edit angioedema record',
    '记录血管性水肿': 'Log angioedema',
    '肿胀部位（可多选）': 'Swelling areas (multi-select)',
    '严重度': 'Severity',
    '持续小时（选填）': 'Duration in hours (optional)',
    '处理 / 用药（选填）': 'Treatment / medication (optional)',
    '如：急诊处理、已用药物': 'e.g. emergency treatment or medication taken',
    '症状变化、诱因或就医情况': 'Changes, triggers or care received',
    '眼睑': 'Eyelids', '口唇': 'Lips', '舌': 'Tongue', '喉头': 'Throat',
    '手足': 'Hands / feet', '生殖器': 'Genitals', '腹部': 'Abdomen', '其他': 'Other',
    '紧急': 'Emergency',
    '气道警示': 'Airway warning',
    '可能气道受累。': 'The airway may be involved.',
    '可能气道受累，请立即急诊或拨打120':
      'The airway may be involved. Go to an emergency department or call 120 now',
    '请选择肿胀部位': 'Please choose at least one swelling area',
    '请输入有效的持续小时数': 'Please enter a valid duration in hours',
    '删除这条血管性水肿记录？': 'Delete this angioedema record?',
    '本区间暂无血管性水肿记录': 'No angioedema records in this period',
    '部位与严重度': 'Areas & severity',
    '最近一次血管性水肿': 'Latest angioedema',

    /* DLQI / AECT */
    '皮肤病生活质量指数（DLQI）': 'Dermatology Life Quality Index (DLQI)',
    '血管性水肿控制测试（AECT）': 'Angioedema Control Test (AECT)',
    '10 个问题，回忆近 7 天皮肤症状对生活的影响':
      'Ten questions about how skin symptoms affected your life over the last 7 days',
    '请回忆过去 7 天，选择最符合的一项。每题 0-3 分，总分越高表示影响越大。':
      'Think about the past 7 days and choose the closest answer. Each item scores 0-3; higher totals mean greater impact.',
    'DLQI 是生活质量自评工具，不构成诊断；不适用项按 0 分计。':
      'DLQI is a quality-of-life self-assessment, not a diagnosis. Not-applicable items score 0.',
    '4 个问题，回忆近 4 周血管性水肿的控制情况':
      'Four questions about angioedema control over the last 4 weeks',
    '请回忆过去 4 周，选择最符合的一项。每题 0-4 分，总分越高表示控制越好。':
      'Think about the past 4 weeks and choose the closest answer. Each item scores 0-4; higher totals mean better control.',
    'AECT 是血管性水肿自评工具，不构成诊断；10 分及以上提示控制良好。':
      'AECT is an angioedema self-assessment, not a diagnosis. A score of 10 or more suggests good control.',
    '过去 7 天内，您的皮肤有多痒、酸痛、疼痛或刺痛？':
      'Over the last 7 days, how itchy, sore, painful or stinging has your skin been?',
    '过去 7 天内，您因皮肤问题感到有多尴尬或不自在？':
      'Over the last 7 days, how embarrassed or self-conscious have you been because of your skin?',
    '过去 7 天内，皮肤问题对购物、做家务或园艺的影响有多大？':
      'Over the last 7 days, how much has your skin affected shopping, housework or gardening?',
    '过去 7 天内，皮肤问题对您选择衣服的影响有多大？':
      'Over the last 7 days, how much has your skin affected the clothes you choose?',
    '过去 7 天内，皮肤问题对社交或休闲活动的影响有多大？':
      'Over the last 7 days, how much has your skin affected social or leisure activities?',
    '过去 7 天内，皮肤问题对运动的影响有多大？':
      'Over the last 7 days, how much has your skin affected sport?',
    '过去 7 天内，皮肤问题对工作或学习的影响有多大？':
      'Over the last 7 days, how much has your skin affected work or study?',
    '过去 7 天内，皮肤问题对与伴侣、亲密朋友或亲属关系的影响有多大？':
      'Over the last 7 days, how much has your skin affected relationships with a partner, close friends or relatives?',
    '过去 7 天内，皮肤问题对性生活的影响有多大？':
      'Over the last 7 days, how much has your skin affected your sex life?',
    '过去 7 天内，治疗或护理皮肤带来的困扰有多大？':
      'Over the last 7 days, how much trouble has treating or caring for your skin caused?',
    '过去 4 周内，您的血管性水肿发作有多频繁？':
      'Over the last 4 weeks, how often did you have angioedema episodes?',
    '过去 4 周内，血管性水肿对您生活质量的影响有多大？':
      'Over the last 4 weeks, how much did angioedema affect your quality of life?',
    '过去 4 周内，发作的不可预测性让您有多困扰？':
      'Over the last 4 weeks, how much were you bothered by unpredictable episodes?',
    '过去 4 周内，您认为治疗对血管性水肿的控制程度如何？':
      'Over the last 4 weeks, how well did treatment control your angioedema?',
    '没有': 'None', '比较大': 'Quite a lot',
    '无法工作学习': 'Unable to work or study', '影响很大': 'A great deal',
    '每天都有': 'Every day', '每周多次': 'Several times a week',
    '每周约 1 次': 'About once a week', '少于每周 1 次': 'Less than once a week', '没有发作': 'No episodes',
    '极大': 'Extreme', '较大': 'Great', '中等': 'Moderate',
    '非常困扰': 'Extremely bothered', '比较困扰': 'Quite bothered', '有些困扰': 'Somewhat bothered',
    '很少困扰': 'Rarely bothered', '完全不困扰': 'Not bothered at all',
    '完全未控制': 'Not controlled at all', '控制较少': 'Little control', '部分控制': 'Partly controlled',
    '控制较好': 'Well controlled', '完全控制': 'Completely controlled',
    '无影响': 'No impact', '轻度影响': 'Mild impact', '中度影响': 'Moderate impact',
    '非常明显': 'Very marked impact', '极大影响': 'Extremely large impact',
    '还没有评估记录': 'No assessments yet',
    '请完成全部问题': 'Please answer all questions',
    '评估已保存': 'Assessment saved',
    '本区间未评估': 'Not assessed in this period',
    '未填写': 'Not provided',
    '请先解锁应用': 'Please unlock the app first',
    '无法保存应用锁设置': 'Could not save app lock settings',
    '身份验证已取消': 'Authentication cancelled'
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
    [/^(\d+) 项$/, function (m) { return m[1]; }],
    [/^([\d.]+) 小时$/, function (m) { return m[1] + ' hours'; }],
    [/^持续 ([\d.]+) 小时$/, function (m) { return 'Duration ' + m[1] + ' hours'; }],
    [/^([\d-]+) ([\d:]*) · 持续 ([\d.]+) 小时$/, function (m) {
      return m[1] + ' ' + m[2] + ' · duration ' + m[3] + ' hours';
    }],
    [/^天气：(.+)$/, function (m) { return 'Weather: ' + (MAP[m[1]] || m[1]); }],
    [/^睡眠：(.+)$/, function (m) { return 'Sleep: ' + (MAP[m[1]] || m[1]); }],
    [/^睡眠质量：(.+)$/, function (m) { return 'Sleep quality: ' + (MAP[m[1]] || m[1]); }],
    [/^经期状态：(.+)$/, function (m) { return 'Menstrual status: ' + (MAP[m[1]] || m[1]); }],
    [/^有记录 (\d+) 天$/, function (m) { return m[1] + ' logged days'; }],
    [/^平均 UAS ([\d.]+)$/, function (m) { return 'Average UAS ' + m[1]; }],
    [/^未出现该因素：平均 UAS ([\d.]+)$/, function (m) { return 'Without factor: average UAS ' + m[1]; }],
    [/^(\d+)\/(30|16) · (.+?)(?: · (\d{4}-\d{2}-\d{2}))?$/, function (m) {
      return m[1] + '/' + m[2] + ' · ' + (translateOne(m[3]) || m[3]) + (m[4] ? ' · ' + m[4] : '');
    }],
    [/^(.+) · (轻度|中度|重度|紧急)$/, function (m) {
      var areas = list(m[1]);
      return (areas || m[1]) + ' · ' + (MAP[m[2]] || m[2]);
    }],
    [/^已保存 (.+)$/, function (m) { return 'Saved ' + m[1]; }],
    [/^共 (\d+) 张$/, function (m) { return m[1] + ' photos'; }],
    [/^已记录 (\d+)\/7 天$/, function (m) { return m[1] + '/7 days logged'; }],
    [/^服药 (\d+) 次$/, function (m) { return 'Doses: ' + m[1]; }],
    [/^([\d-]+) 至 ([\d-]+)（(\d+) 天）$/, function (m) {
      return m[1] + ' to ' + m[2] + ' (' + m[3] + ' days)';
    }],
    [/^(.+)：(\d+) 次$/, function (m) {
      return (translateOne(m[1]) || m[1]) + ': ' + m[2];
    }],
    [/^不完整 (\d+)\/(\d+)（缺日不计为 0）$/, function (m) {
      return 'Incomplete ' + m[1] + '/' + m[2] + ' (missing days not counted as 0)';
    }],
    [/^不完整 (\d+)\/(\d+)$/, function (m) {
      return 'Incomplete ' + m[1] + '/' + m[2];
    }],
    [/^已记录 (\d+) \/ 7 天，缺日不计为 0$/, function (m) {
      return 'Logged ' + m[1] + ' / 7 days; missing days are not counted as 0';
    }],
    [/^与上期同期对比：发作天数 ([+-]?\d+) 天$/, function (m) {
      return 'vs same period previously: attack days ' + m[1];
    }],
    [/^版本 v(.+)$/, function (m) { return 'Version v' + m[1]; }],
    [/^发现新版本 (.+)$/, function (m) { return 'New version ' + m[1]; }]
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
    '日期,时间,风团评分,瘙痒评分,UAS总分,胃痛/烧心(0-3),部位,诱因,伴随症状,用药,天气,睡眠小时,睡眠质量,经期状态,备注,照片数':
      'Date,Time,Wheals,Itch,UAS total,Stomach/heartburn (0-3),Areas,Triggers,Symptoms,Medication,Weather,Sleep hours,Sleep quality,Menstrual status,Notes,Photos',
    '日期,时间,药物,剂量,效果,备注': 'Date,Time,Medication,Dose,Effect,Notes',
    '注射日期,药物,剂量,部位,下次日期,备注': 'Injection date,Medication,Dose,Site,Next date,Notes',
    '日期,食物种类': 'Date,Foods',
    '评估日期,题目1,题目2,题目3,题目4,总分(0-16),控制情况':
      'Date,Item 1,Item 2,Item 3,Item 4,Total (0-16),Control',
    '评估日期,题目1,题目2,题目3,题目4,题目5,题目6,题目7,题目8,题目9,题目10,总分(0-30),影响程度':
      'Date,Item 1,Item 2,Item 3,Item 4,Item 5,Item 6,Item 7,Item 8,Item 9,Item 10,Total (0-30),Impact',
    '日期,时间,部位,严重度,持续小时,处理/用药,备注':
      'Date,Time,Areas,Severity,Duration hours,Treatment/medication,Notes',
    '【发作记录】': '[Attacks]',
    '【服药记录】': '[Doses]',
    '【生物制剂注射】': '[Biologic injections]',
    '【UCT 控制评估】': '[UCT control assessment]',
    '【DLQI 生活质量评估】': '[DLQI quality-of-life assessment]',
    '【AECT 控制评估】': '[AECT control assessment]',
    '【血管性水肿记录】': '[Angioedema records]',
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
    [/^UAS7（近 7 天）：不完整 (\d+)\/(\d+)（缺日不计为 0）$/, function (m) {
      return 'UAS7 (last 7 days): incomplete ' + m[1] + '/' + m[2] + ' (missing days not counted as 0)';
    }],
    [/^UCT 控制评估：(\d+)\/16（(.+)，(.+)）$/, function (m) {
      return 'UCT: ' + m[1] + '/16 (' + (MAP[m[2]] || m[2]) + ', ' + m[3] + ')';
    }],
    [/^UCT 控制评估：未评估$/, function () { return 'UCT: not assessed'; }],
    [/^DLQI 生活质量评估：(\d+)\/30（(.+)，(.+)）$/, function (m) {
      return 'DLQI: ' + m[1] + '/30 (' + (MAP[m[2]] || m[2]) + ', ' + m[3] + ')';
    }],
    [/^DLQI 生活质量评估：未评估$/, function () { return 'DLQI: not assessed'; }],
    [/^AECT 控制评估：(\d+)\/16（(.+)，(.+)）$/, function (m) {
      return 'AECT: ' + m[1] + '/16 (' + (MAP[m[2]] || m[2]) + ', ' + m[3] + ')';
    }],
    [/^AECT 控制评估：未评估$/, function () { return 'AECT: not assessed'; }],
    [/^血管性水肿：(\d+) 次$/, function (m) { return 'Angioedema episodes: ' + m[1]; }],
    [/^最近一次血管性水肿：([\d-]+) ([\d:]*)（(.+)，(.+)）$/, function (m) {
      var areas = list(m[3]);
      return 'Latest angioedema: ' + m[1] + ' ' + m[2] + ' (' + (areas || m[3]) + ', ' + (MAP[m[4]] || m[4]) + ')';
    }],
    [/^【可疑诱因】$/, function () { return '[Possible triggers]'; }],
    [/^【急诊提示】$/, function () { return '[Emergency]'; }],
    [/^【用药情况】$/, function () { return '[Medications]'; }],
    [/^【生物制剂】$/, function () { return '[Biologics]'; }],
    [/^（本区间暂无记录）$/, function () { return '(no records in this period)'; }],
    [/^说明：本摘要由本人记录整理，仅用于就诊沟通，不作为诊断依据。$/, function () {
      return 'Note: compiled from my own logs for discussion at a visit. Not a diagnosis.';
    }],
    [/^不完整 (\d+)\/(\d+)（缺日不计为 0）$/, function (m) {
      return 'Incomplete ' + m[1] + '/' + m[2] + ' (missing days not counted as 0)';
    }],
    [/^计分说明：当日多次记录取最高分；UAS7 缺日不计为 0，未满 7 天标记为不完整。$/, function () {
      return 'Scoring: highest score per day; missing UAS7 days are not counted as 0; fewer than 7 days is incomplete.';
    }],
    [/^与上期同期对比：发作天数 ([+-]?\d+) 天$/, function (m) {
      return 'vs same period previously: attack days ' + m[1];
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
