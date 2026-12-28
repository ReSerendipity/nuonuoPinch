/* 捏捏糯糯 · 静态数据与文案（无外部依赖，可在 Node 中直接 require） */
(function (global) {
  'use strict';

  var DATA = {
    TITLE: '捏捏糯糯',
    SUBTITLE: '冬日暖手小团子',
    STORAGE_KEY: 'nuonuo_pinch_state_v1',
    STATE_VERSION: 1,
    IDLE_MS: 15000,
    FULLNESS_MAX: 3,
    POKE_COMBO: 6,
    POKE_WINDOW_MS: 2600,
    LEVELS: [0, 20, 50, 95, 150, 215, 290],
    LEVEL_NAMES: ['软团新手', '捏捏学徒', '贴贴小能手', '暖手搭档', '软乎乎挚友', '团子守护者', '满级糯糯'],

    ACCESSORIES: [
      { id: 'sprout', name: '小嫩芽', level: 1, desc: '自带的小芽，风一吹就会晃。' },
      { id: 'scarf', name: '红围巾', level: 2, desc: '围上就暖到心里。' },
      { id: 'bow', name: '姜饼蝴蝶结', level: 3, desc: '像刚出炉的姜饼一样甜。' },
      { id: 'beanie', name: '毛线帽', level: 4, desc: '帽檐软软，头顶还有小绒球。' },
      { id: 'bell', name: '小雪铃', level: 5, desc: '一动就叮铃响。' },
      { id: 'star', name: '星星发卡', level: 6, desc: '把今晚的星光别在耳边。' },
      { id: 'cape', name: '云朵披风', level: 7, desc: '披上就像一朵会走路的小云。' }
    ],

    EXPRESSIONS: [
      { id: 'calm', name: '软乎乎', desc: '安安静静坐着，像一颗刚揉好的糯米团。', hint: '初次见面就拥有' },
      { id: 'happy', name: '笑眯眯', desc: '眼睛弯成两道小月牙。', hint: '摸摸头 1 次解锁' },
      { id: 'squish', name: '扁扁饼', desc: '被捏得扁扁的，还在偷偷笑。', hint: '捏一捏 1 次解锁' },
      { id: 'stretch', name: '长条条', desc: '一拉就变长，弹回去还会晃三下。', hint: '拉一拉 1 次解锁' },
      { id: 'surprised', name: '惊一下', desc: '突然被戳到，眼睛瞪得圆圆的。', hint: '戳一戳 1 次解锁' },
      { id: 'shy', name: '羞答答', desc: '脸颊红扑扑，连小芽都在害羞地抖。', hint: '累计摸头 5 次解锁' },
      { id: 'pout', name: '气鼓鼓', desc: '再戳就要鼓成一只小河豚啦。', hint: '连续戳 6 下解锁' },
      { id: 'yum', name: '好满足', desc: '吃到好吃的，嘴角都是甜甜的。', hint: '喂一口小食解锁' },
      { id: 'stuffed', name: '圆滚滚', desc: '今天吃得饱饱的，动一下都懒洋洋。', hint: '一天喂满 3 口解锁' },
      { id: 'sleepy', name: '打瞌睡', desc: '安静一会儿，它就会抱着云朵打盹。', hint: '静置 15 秒解锁' },
      { id: 'sparkle', name: '亮晶晶', desc: '换上喜欢的装扮，眼里全是小星星。', hint: '换上新装扮解锁' },
      { id: 'cozy', name: '暖融融', desc: '完成今日小任务后的安心模样。', hint: '完成 1 次今日小任务解锁' }
    ],

    FOODS: [
      { id: 'strawberry', name: '草莓', tag: '甜', face: 'yum', line: '好甜呀，像冬天的第一颗草莓！' },
      { id: 'tanghulu', name: '糖葫芦', tag: '脆', face: 'surprised', line: '嘎嘣脆！酸酸甜甜最开胃。' },
      { id: 'cocoa', name: '热可可', tag: '暖', face: 'cozy', line: '咕嘟咕嘟，从手心暖到心里。' },
      { id: 'sweetpotato', name: '烤红薯', tag: '香', face: 'yum', line: '呼——好烫好香，软糯糯的！' },
      { id: 'tangyuan', name: '小汤圆', tag: '糯', face: 'happy', line: '糯叽叽的，和我一样软乎乎！' },
      { id: 'honeycake', name: '蜂蜜松饼', tag: '软', face: 'shy', line: '甜甜的，像在做一场暖冬的梦。' }
    ],

    DAILY_LINES: [
      '今天想被多摸几下头。',
      '窗外的风凉凉的，好想窝进围巾里。',
      '偷偷藏了一颗糖，想分你一半。',
      '今天的心情是草莓味的。',
      '想听你讲一件今天发生的小事。',
      '正在练习把云朵叠成小被子。',
      '今天适合慢慢来，不着急。',
      '你一伸手，我就想蹭过去。',
      '今天想变成一颗会呼吸的糯米团。',
      '如果开心有形状，大概是圆圆的。',
      '把最软的那一部分留给你。',
      '今天也要好好吃饭、好好睡觉呀。',
      '想把冬天的第一缕暖阳装进口袋。',
      '发呆的时候，其实在偷偷想你。',
      '今天的我，比昨天又软了一点点。',
      '要是累了，就来捏捏我吧。'
    ],

    DAILY_TASKS: [
      { key: 'pet', action: 'pet', target: 3, text: '摸摸头 3 次' },
      { key: 'squish', action: 'squish', target: 5, text: '捏一捏 5 次' },
      { key: 'pull', action: 'pull', target: 2, text: '拉一拉 2 次' },
      { key: 'poke', action: 'poke', target: 3, text: '戳一戳 3 次' },
      { key: 'feed', action: 'feed', target: 1, text: '喂一口小食' },
      { key: 'dress', action: 'dress', target: 1, text: '换一次装扮' }
    ],

    LINES: {
      pet: ['嘿嘿，再摸一下嘛。', '呼噜呼噜，好舒服。', '头顶的小芽都在晃啦。', '你今天的手好暖。'],
      squish: ['咕叽——', '扁啦扁啦，快松手！', '软乎乎的吧？', '噗，变成小饼干了。'],
      pull: ['唔——要变成长条条啦！', '弹回去咯，啵！', '再拉就要打结啦。', '嘿咻，弹性十足！'],
      poke: ['呀，被戳到了！', '嗯？叫我吗？', '轻一点啦。', '咕噜，转个圈。'],
      pout: ['哼，再戳就生气啦！', '鼓起脸不理你了。', '要摸摸头才肯消气。'],
      dress: ['哇，新装扮真好看！', '转一圈给你看。', '这个好适合我呀。'],
      idle: ['呼……有点困困。', '打个盹，就一小会儿。'],
      feedFull: ['今天吃饱啦，明天再喂我吧。', '肚子圆滚滚，装不下啦。'],
      taskDone: ['今日小任务完成！给你一个暖暖的拥抱。'],
      shareWelcome: ['好友派糯糯来给你抱抱啦！']
    }
  };

  global.NuonuoData = DATA;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DATA;
  }
})(typeof window !== 'undefined' ? window : globalThis);