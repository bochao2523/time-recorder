const builtins = ['study', 'meditation', 'exercise', 'reading', 'gaming'] as const
type Builtin = typeof builtins[number]
export type TaskIconKind = Builtin | 'music' | 'film' | 'writing' | 'audio' | 'language' | 'other'

// 自定义分类使用本地生成的 ID，按当前名称匹配，改名时也会随之更新。
export function taskIconKind(category: string, label: string): TaskIconKind {
  const builtin = builtins.find(id => id === category)
  if (builtin) return builtin

  const name = label.trim().toLowerCase()
  if (/看剧|追剧|电视剧|电影|观影|看番|影视|看视频|movie|netflix/.test(name)) return 'film'
  if (/码字|写作|写文|写小说|写稿|写日记|写代码|编程|coding|writing/.test(name)) return 'writing'
  if (/音频|播客|听力|听书|听歌|听音乐|耳机|podcast|audio/.test(name)) return 'audio'
  if (/英语|英文|外语|单词|背词|口语|雅思|托福|english|ielts|toefl/.test(name)) return 'language'
  if (/[琴歌唱鼓笛]|音乐|乐器|吉他|piano|music/.test(name)) return 'music'
  return 'other'
}

const puppyTasks = new Map<TaskIconKind, string>([
  ['study', 'cafe'], ['meditation', 'nap'], ['exercise', 'run'], ['reading', 'book'], ['gaming', 'star'],
  ['music', 'piano'], ['film', 'cinema'], ['writing', 'laptop'], ['audio', 'headphones'], ['language', 'book'],
])

export function puppyTaskPose(category: string, label: string) {
  return puppyTasks.get(taskIconKind(category, label))
}
