'use strict';
// Original worked examples. Reference links are shown separately from the exercises.
const lessons={
 listening:{
  title:'听清最后的决定',focus:['先扫选项','听转折','核对问题'],
  steps:[
   ['把选项变成问题','如果选项都是时间，先在心里问“哪个时间发生了什么”。如果是地点，就准备记原地点和新地点。'],
   ['跟住说话的人','长对话用两列记两个人的意见。听到 but、actually、instead，给后面的新安排画圈。提议和最后决定分开记。'],
   ['按提问筛选笔记','问 why 就找原因，问 what will happen 就找下一步。原词出现只能帮你定位，最后还要核对是谁、何时、做了什么。']
  ],
  levels:{
   4:['短篇新闻先听首句中的人物和事件。短文里碰到两个时间，给每个时间标上动作。','音乐会最终几点开始？','The concert was due to start at eight, but the organizers have moved it to eight thirty.','At eight.','At eight thirty.',1,'was due to 是原计划，but 后的 moved it to 给出改动。问最终时间，应该选 8:30。若问原计划，才选 8:00。'],
   6:['讲座先记研究问题，再听发现和局限。判断说话人有多确定，别把可能性改写成定论。','说话人认可哪种判断？','Attendance rose after the campaign. Yet we cannot rule out the effect of lower ticket prices.','Cheaper tickets may have helped.','The campaign alone caused the increase.',0,'cannot rule out 表示“无法排除”。票价下降可能也起了作用。alone 把其他原因全部排除了，语气过强。']
  },
  trap:'没听清一句就先留空，继续跟下一段。回听时只补那个信息点。'
 },
 banked:{
  title:'先看空位缺什么',focus:['分词性','找结构','代回去'],
  steps:[
   ['给词库做标记','名词标 n.，动词标 v.，形容词标 adj.，副词标 adv.。像 record 这样的兼类词可以标两次。'],
   ['看空格两边','情态动词后通常用动词原形。冠词和名词之间常填形容词。还要看句子是否已经有谓语。'],
   ['代入后读完整句','词性相同就比搭配和意思。最后检查单复数、时态和用过的选项，卡住的空留到最后。']
  ],
  levels:{
   4:['先做语法线索明确的空，再回头看意思。','哪个词能填进空格？','The band gave a surprisingly ___ performance.','powerful','powerfully',0,'performance 是名词，前面缺形容词。surprisingly 修饰 powerful，合起来是“出乎意料地精彩”。'],
   6:['一个词可能承担多种语法功能，判断时要看主语和整句时态。','哪个词符合上下文？','Researchers must ___ the possibility that the sample was biased.','account','consider',1,'must 后两项都能用原形。consider 可直接接宾语，account 表示“解释”时通常要接 for，此处没有 for。']
  },
  trap:'看到 to 先判断它是不是介词。look forward to 后接名词或动名词。'
 },
 matching:{
  title:'用两个线索找段落',focus:['挑特征','扫段落','核对关系'],
  steps:[
   ['先读陈述句','圈出一个醒目的特征，比如年份、地名、专有名词，再圈一个动作。标题里的高频词单独使用很难定位。'],
   ['先找最有辨识度的线索','扫读段首和段中，找到数字或专名后，再读前后一句。找不到原词，就找意思相同的改写。'],
   ['确认关系相同','把陈述还原成“谁做了什么，造成什么结果”。核对主语、否定、比较方向，别因为数字相同就定答案。']
  ],
  levels:{
   4:['先用年份缩小范围，再核对动作。','哪段支持“2019 年图书馆延长了开放时间”？','A　In 2019 the library added more desks.\n\nB　From 2019 onward, the library stayed open two hours later.','段落 A','段落 B',1,'两段都有 2019 和 library。B 的 stayed open two hours later 对应“延长开放时间”，A 只说增加座位。'],
   6:['句子可能把主动改成被动，或用相反角度表达同一变化。','匹配陈述 “The cost of commuting was reduced by remote work.”','A　Working from home cut travel expenses for staff.\n\nB　High travel costs persuaded staff to work from home.','段落 A','段落 B',0,'A 中居家办公使交通支出下降。B 也有两个关键词，却倒置了因果关系。']
  },
  trap:'同一段可以对应多条陈述。每条都独立找证据，不要随手划掉整段。'
 },
 careful:{
  title:'定位以后，再看前后句',focus:['辨题型','找证据','排干扰'],
  steps:[
   ['看题干要什么','mainly 问主旨，according to 指向细节，imply 要求从证据推断。先给全文概括一个短标题。'],
   ['读定位句的上下文','用题干中的名词或同义表达找原句，补读它前后各一句。遇到 however 或 yet 要确认作者真正强调了什么。'],
   ['逐项比范围和态度','核对人群、时间、数量与语气。把 some 换成 all、把 may 换成 must，都会改变意思。']
  ],
  levels:{
   4:['细节题先复述定位句，再找意思相同的选项。','研究发现了什么？','Some students found music helpful when doing simple tasks. It distracted them during difficult reading.','Music helped some students with easy tasks.','Music improved all students’ reading.',0,'A 保留了 some 和 simple tasks 的范围。B 把部分人扩大到所有人，还把阅读时的干扰说成改善。'],
   6:['推断题只多走一步。尝试用原文解释选项中的每一个判断。','作者会同意哪一项？','Students who chose the optional workshop scored higher. They had also performed better before it began.','The workshop clearly raised test scores.','Prior differences may help explain the results.',1,'参加者在开始前成绩就更好，原有差异可能解释结果。仅凭两组成绩不同，无法确定是课程造成的。']
  },
  trap:'主旨选项要覆盖全文。只概括一个精彩案例的选项通常过窄。'
 },
 writing:{
  title:'把观点写成一段论证',focus:['审任务','说理由','给细节'],
  steps:[
   ['先确认写给谁','圈出对象、文体和任务动词。题目要求建议时要写具体措施，要求表态时先写清自己的判断。'],
   ['用因果串起段落','写一个观点，再回答“为什么”，最后拿一个具体场景说明。把例子和观点之间的关系明说出来。'],
   ['留时间读一遍','核对题目要求的开头和字数，检查主谓、时态、冠词、名词单复数。优先把主干写对，再补细节。']
  ],
  levels:{
   4:['可以先写短句，再用 because、so 把原因和结果接起来。','哪句更能支撑下面的主张？','The library should stay open later.','Libraries are important in modern society.','Students with evening classes need a quiet place to study afterward.',1,'B 给出人群、时间和具体需求，解释了为什么要延长开放时间。A 只说明图书馆重要。'],
   6:['先承认一个合理限制，再说明自己的主张在哪些条件下成立。','哪种续写更有说服力？','Online lectures give students more control over their schedules.','Yet without deadlines, some fall behind. Weekly check-ins can help them stay on track.','Therefore, every university should immediately replace all classroom courses.',0,'A 从时间自由推到可能拖延，再提出每周检查的办法。B 从一项优点直接跳到了全面替代，缺少论证。']
  },
  trap:'举例不需要编造研究或百分比。把熟悉的校园场景讲具体就足够了。'
 },
 translation:{
  title:'先译主干，再补细节',focus:['拆分句子','找主谓','补信息'],
  steps:[
   ['先划意群','标出时间、地点、主语和主要动作。遇到中文长句，先按意思分成两到三小段。'],
   ['用会写的英语表达','主语省略时从上文补足。生词想不起来，可以用短语解释用途或特征，保留原文的重要信息。'],
   ['从中文反查译文','逐项看时间、数量、程度和因果有没有遗漏。再读英文，检查时态、单复数和连接词。']
  ],
  levels:{
   4:['先找“谁做什么”。时间状语放句首或句尾都可以。','哪一句保留了原文的时间信息？','这座博物馆每周五免费向学生开放。','The museum offers students free admission every Friday.','The museum offered students free admission last Friday.',0,'每周五表示习惯性安排，选一般现在时和 every Friday。B 说的是上周五发生的一件事。'],
   6:['把长定语放到名词后面，留意修饰范围。','哪个译法保留了“部分”这个限定？','一些建于上世纪的工厂已被改造成文化中心。','All factories built in the last century have become cultural centers.','Some factories built in the last century have been converted into cultural centers.',1,'Some 保留数量限定，built in the last century 修饰 factories，have been converted into 表达“已被改造成”。']
  },
  trap:'中文连续出现几个动作时，英语可拆句，也可用 and 连接。别只用一个逗号连接两个完整句子。'
 }
};
