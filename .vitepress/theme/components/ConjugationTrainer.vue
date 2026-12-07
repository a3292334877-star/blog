<template>
  <section class="conj-trainer" aria-labelledby="conj-trainer-title">
    <header class="trainer-header">
      <div class="trainer-title-wrap">
        <h3 id="conj-trainer-title">🎯 互动变形练习器</h3>
        <p class="trainer-sub">覆盖五段音变、一段对照、「行く／いい／ある」特殊变化与「帰る／きれい」高频陷阱</p>
      </div>
      <div class="trainer-stats" aria-live="polite">
        <span class="stat-badge">已练 <strong>{{ totalAnswered }}</strong></span>
        <span class="stat-badge">正确率 <strong>{{ accuracyText }}</strong></span>
        <span class="stat-badge streak">连对 🔥 <strong>{{ streak }}</strong></span>
      </div>
    </header>

    <div class="trainer-toolbar">
      <div class="toolbar-group" role="group" aria-label="练习模式">
        <button
          type="button"
          class="mode-btn"
          :class="{ active: mode === 'choice' }"
          :aria-pressed="mode === 'choice'"
          @click="switchMode('choice')"
        >四选一快刷</button>
        <button
          type="button"
          class="mode-btn"
          :class="{ active: mode === 'input' }"
          :aria-pressed="mode === 'input'"
          @click="switchMode('input')"
        >假名/汉字拼写</button>
      </div>

      <div class="toolbar-filters">
        <label class="filter-label">
          <span>词类</span>
          <select v-model="categoryFilter" @change="nextQuestion()">
            <option value="all">全部词类</option>
            <option value="v1">动1（含る结尾例外）</option>
            <option value="v2">动2（一段动词）</option>
            <option value="v3">动3（する・来る）</option>
            <option value="adj">形1・形2（含いい・きれい）</option>
          </select>
        </label>

        <label class="filter-label">
          <span>题型</span>
          <select v-model="formFilter" @change="nextQuestion()">
            <option value="all">全部活用 + 词类判断</option>
            <option value="basic">基础四形（ます/ない/て/た）</option>
            <option value="advanced">进阶活用（可能/意向/ば/被动/使役）</option>
            <option value="classify">词类判断（动1/动2/形1/形2）</option>
          </select>
        </label>

        <button
          v-if="mistakes.length > 0"
          type="button"
          class="mistake-toggle"
          :class="{ active: mistakeOnly }"
          :aria-pressed="mistakeOnly"
          @click="toggleMistakeOnly"
        >错题本 ({{ mistakes.length }})</button>
      </div>
    </div>

    <div v-if="currentQ" class="question-card">
      <div class="question-meta">
        <span class="cat-pill" :class="{ hidden: currentQ.formKey === 'classify' && !answered }">
          {{ currentQ.formKey === 'classify' && !answered ? '请判断词类' : CATEGORY_LABELS[currentQ.word.cat] }}
        </span>
        <span class="target-pill">目标：<strong>{{ currentQ.promptLabel }}</strong></span>
      </div>

      <div class="word-showcase">
        <span class="word-kanji">{{ currentQ.word.dict }}</span>
        <span class="word-reading">（{{ currentQ.word.reading }} · {{ currentQ.word.meaning }}）</span>
      </div>

      <!-- 四选一模式 -->
      <div v-if="mode === 'choice' || currentQ.formKey === 'classify'" class="choices-grid">
        <button
          v-for="(opt, idx) in currentQ.options"
          :key="opt"
          type="button"
          class="choice-btn"
          :class="choiceClass(opt)"
          :disabled="answered"
          @click="submitChoice(opt)"
        >
          <span class="choice-index">{{ ['A', 'B', 'C', 'D'][idx] }}</span>
          <span class="choice-text">{{ opt }}</span>
        </button>
      </div>

      <!-- 拼写输入模式 -->
      <form v-else class="input-row" @submit.prevent="onInputSubmit">
        <input
          ref="answerInput"
          v-model="typedAnswer"
          type="text"
          class="spell-input"
          :readonly="answered"
          lang="ja"
          autocomplete="off"
          autocapitalize="off"
          spellcheck="false"
          :placeholder="`输入「${currentQ.word.dict}」的${currentQ.promptLabel}（汉字或纯平假名均可）`"
          aria-label="输入变形答案"
        />
        <button v-if="!answered" type="submit" class="primary-btn">判分</button>
        <button v-else type="button" class="primary-btn" @click="nextQuestion()">下一题 →</button>
      </form>

      <!-- 判分反馈与推导解析 -->
      <div v-if="answered" class="feedback-box" :class="isCorrect ? 'is-correct' : 'is-wrong'" role="status">
        <div class="feedback-head">
          <strong>{{ isCorrect ? '✓ 回答正确！' : '✕ 再记一下这条规则' }}</strong>
          <span class="correct-answer">
            标准答案：<code>{{ currentQ.answer }}</code>
            <template v-if="currentQ.readingAnswer && currentQ.readingAnswer !== currentQ.answer">
              （{{ currentQ.readingAnswer }}）
            </template>
          </span>
        </div>
        <p class="feedback-rule">{{ currentQ.explanation }}</p>
        <div v-if="mode === 'choice' || currentQ.formKey === 'classify'" class="feedback-actions">
          <button type="button" class="primary-btn" @click="nextQuestion()">下一题 →</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'

type WordCat = 'v1' | 'v2' | 'v3' | 'adj1' | 'adj2'
type FormKey =
  | 'classify'
  | 'masu'
  | 'nai'
  | 'te'
  | 'ta'
  | 'potential'
  | 'volitional'
  | 'ba'
  | 'passive'
  | 'causative'
  | 'adj_nai'
  | 'adj_ta'
  | 'adj_te'
  | 'adj_noun'

interface WordEntry {
  dict: string
  reading: string
  meaning: string
  cat: WordCat
  trapNote?: string
  forms: Partial<Record<FormKey, { kanji: string; kana: string; alt?: string[]; rule: string; distractors: string[] }>>
}

interface QuestionItem {
  id: string
  word: WordEntry
  formKey: FormKey
  promptLabel: string
  answer: string
  readingAnswer: string
  accepted: Set<string>
  options: string[]
  explanation: string
}

const CATEGORY_LABELS: Record<WordCat, string> = {
  v1: '动1（五段动词）',
  v2: '动2（一段动词）',
  v3: '动3（不规则动词）',
  adj1: '形1（い形容词）',
  adj2: '形2（な形容词）',
}

const FORM_LABELS: Record<FormKey, string> = {
  classify: '判断所属词类',
  masu: 'ます形（礼貌肯定）',
  nai: 'ない形（普通否定）',
  te: 'て形（连接/请求）',
  ta: 'た形（普通过去）',
  potential: '可能形（能做）',
  volitional: '意向形（打算/提议）',
  ba: 'ば形（假定条件）',
  passive: '被动形',
  causative: '使役形',
  adj_nai: '普通体否定',
  adj_ta: '普通体过去肯定',
  adj_te: 'て形（并列连接）',
  adj_noun: '修饰名词「町／山」',
}

const WORDS: WordEntry[] = [
  {
    dict: '書く',
    reading: 'かく',
    meaning: '写',
    cat: 'v1',
    forms: {
      masu: { kanji: '書きます', kana: 'かきます', rule: '动1「く」换到い段「き」+ ます。', distractors: ['書ます', '書けます', '書います'] },
      nai: { kanji: '書かない', kana: 'かかない', rule: '动1「く」换到あ段「か」+ ない（不能直接加ない写成書くない）。', distractors: ['書くない', '書きない', '書けない'] },
      te: { kanji: '書いて', kana: 'かいて', rule: '动1词尾「く」发生い音变 → いて。', distractors: ['書って', '書きて', '書いで'] },
      potential: { kanji: '書ける', kana: 'かける', rule: '动1「く」换到え段「け」+ る。', distractors: ['書かれる', '書られる', '書きれる'] },
      passive: { kanji: '書かれる', kana: 'かかれる', rule: '动1被动：あ段「か」+ れる。', distractors: ['書ける', '書られる', '書かせる'] },
      causative: { kanji: '書かせる', kana: 'かかせる', rule: '动1使役：あ段「か」+ せる。', distractors: ['書させる', '書かれる', '書きせる'] },
    },
  },
  {
    dict: '泳ぐ',
    reading: 'およぐ',
    meaning: '游泳',
    cat: 'v1',
    forms: {
      te: { kanji: '泳いで', kana: 'およいで', rule: '动1词尾「ぐ」发生浊音い音变 → いで（保留浊点）。', distractors: ['泳いて', '泳んで', '泳ぎて'] },
      ta: { kanji: '泳いだ', kana: 'およいだ', rule: '动1词尾「ぐ」过去式 → いだ（保留浊点）。', distractors: ['泳いた', '泳んだ', '泳ぎた'] },
      nai: { kanji: '泳がない', kana: 'およがない', rule: '动1「ぐ」换到あ段「が」+ ない。', distractors: ['泳ぎない', '泳ぐない', '泳かない'] },
      volitional: { kanji: '泳ごう', kana: 'およごう', rule: '动1「ぐ」换到お段「ご」+ う。', distractors: ['泳よう', '泳こう', '泳ぎよう'] },
    },
  },
  {
    dict: '買う',
    reading: 'かう',
    meaning: '买',
    cat: 'v1',
    trapNote: '以「う」结尾的动1变あ段时用「わ」，不用「あ」。',
    forms: {
      nai: { kanji: '買わない', kana: 'かわない', rule: '高频陷阱：词尾「う」变あ段必须用「わ」→ 買わない，不说買あない。', distractors: ['買あない', '買うない', '買いない'] },
      te: { kanji: '買って', kana: 'かって', rule: '动1词尾「う・つ・る」发生促音变 → って。', distractors: ['買いて', '買んで', '買えて'] },
      passive: { kanji: '買われる', kana: 'かわれる', rule: '词尾「う」的あ段为「わ」+ れる → 買われる。', distractors: ['買あれる', '買られる', '買える'] },
      causative: { kanji: '買わせる', kana: 'かわせる', rule: '词尾「う」的あ段为「わ」+ せる → 買わせる。', distractors: ['買あせる', '買させる', '買いせる'] },
    },
  },
  {
    dict: '行く',
    reading: 'いく',
    meaning: '去',
    cat: 'v1',
    trapNote: '动1「て形／た形」最重要的特例：促音变 行って／行った。',
    forms: {
      te: { kanji: '行って', kana: 'いって', rule: '必考特例：「行く」虽以「く」结尾，但て形不发生い音变，而是促音变 → 行って（不说行いて）。', distractors: ['行いて', '行きて', '行んで'] },
      ta: { kanji: '行った', kana: 'いった', rule: '必考特例：「行く」的た形是促音变 → 行った（不说行いた）。', distractors: ['行いた', '行きた', '行んだ'] },
      ba: { kanji: '行けば', kana: 'いけば', rule: 'ば形仍遵守常规动1规则：「く」换え段「け」+ ば → 行けば。', distractors: ['行れば', '行ったら', '行きば'] },
      volitional: { kanji: '行こう', kana: 'いこう', rule: '动1「く」换お段「こ」+ う → 行こう。', distractors: ['行よう', '行きよう', '行おう'] },
    },
  },
  {
    dict: '帰る',
    reading: 'かえる',
    meaning: '回去',
    cat: 'v1',
    trapNote: '形似动2（える结尾），实为高频动1例外！对比「変える（动2）」。',
    forms: {
      masu: { kanji: '帰ります', kana: 'かえります', rule: '易错例外：「帰る」是动1而非动2，词尾「る」换い段「り」+ ます → 帰ります（不说帰ます）。', distractors: ['帰ます', '帰えます', '帰れます'] },
      nai: { kanji: '帰らない', kana: 'かえらない', rule: '「帰る」是动1例外，「る」换あ段「ら」+ ない → 帰らない（不说帰ない）。', distractors: ['帰ない', '帰えない', '帰りない'] },
      te: { kanji: '帰って', kana: 'かえって', rule: '「帰る」是动1例外，「る」发生促音变 → 帰って（不说帰て）。', distractors: ['帰て', '帰りて', '帰いて'] },
      potential: { kanji: '帰れる', kana: 'かえれる', rule: '「帰る」是动1，「る」换え段「れ」+ る → 帰れる（动2才加られる）。', distractors: ['帰られる', '帰りれる', '帰える'] },
    },
  },
  {
    dict: '入る',
    reading: 'はいる',
    meaning: '进入',
    cat: 'v1',
    trapNote: '虽是「いる」结尾，但属于动1例外！',
    forms: {
      masu: { kanji: '入ります', kana: 'はいります', rule: '「入る」属于动1例外，「る」换「り」+ ます → 入ります。', distractors: ['入ます', '入れます', '入います'] },
      te: { kanji: '入って', kana: 'はいって', rule: '「入る」属于动1例外，发生促音变 → 入って。', distractors: ['入て', '入りて', '入いて'] },
      nai: { kanji: '入らない', kana: 'はいらない', rule: '「入る」属于动1例外，「る」换あ段「ら」+ ない。', distractors: ['入ない', '入りない', '入れない'] },
    },
  },
  {
    dict: '切る',
    reading: 'きる',
    meaning: '切、剪',
    cat: 'v1',
    trapNote: '同音辨析：「切る（きる）」是动1，「着る（きる，穿）」才是动2！',
    forms: {
      masu: { kanji: '切ります', kana: 'きります', rule: '「切る」是动1例外 → 切ります（注意与动2「着る → 着ます」区分）。', distractors: ['切ます', '切れます', '切います'] },
      te: { kanji: '切って', kana: 'きって', rule: '「切る」是动1例外，促音变 → 切って（「着る」则是「着て」）。', distractors: ['切て', '切りて', '切いて'] },
    },
  },
  {
    dict: '読む',
    reading: 'よむ',
    meaning: '读',
    cat: 'v1',
    forms: {
      te: { kanji: '読んで', kana: 'よんで', rule: '动1词尾「む・ぶ・ぬ」发生拨音变 → んで。', distractors: ['読って', '読みて', '読いて'] },
      ta: { kanji: '読んだ', kana: 'よんだ', rule: '动1词尾「む・ぶ・ぬ」过去式拨音变 → んだ。', distractors: ['読った', '読みた', '読いた'] },
      potential: { kanji: '読める', kana: 'よめる', rule: '动1「む」换え段「め」+ る → 読める。', distractors: ['読まれる', '読られる', '読みれる'] },
      ba: { kanji: '読めば', kana: 'よめば', rule: '动1「む」换え段「め」+ ば → 読めば。', distractors: ['読れば', '読むば', '読みれば'] },
    },
  },
  {
    dict: '話す',
    reading: 'はなす',
    meaning: '说、交谈',
    cat: 'v1',
    forms: {
      te: { kanji: '話して', kana: 'はなして', rule: '动1词尾「す」变「して」→ 話して。', distractors: ['話って', '話いて', '話んで'] },
      nai: { kanji: '話さない', kana: 'はなさない', rule: '动1「す」换あ段「さ」+ ない → 話さない。', distractors: ['話しない', '話すない', '話せない'] },
      potential: { kanji: '話せる', kana: 'はなせる', rule: '动1「す」换え段「せ」+ る → 話せる。', distractors: ['話される', '話られる', '話しれる'] },
      causative: { kanji: '話させる', kana: 'はなさせる', rule: '动1「す」换あ段「さ」+ せる → 話させる。', distractors: ['話しせる', '話せる', '話される'] },
    },
  },
  {
    dict: 'ある',
    reading: 'ある',
    meaning: '有、在（无生命）',
    cat: 'v1',
    trapNote: '「ある」的普通体否定直接是「ない」，绝不说「あらない」！',
    forms: {
      nai: { kanji: 'ない', kana: 'ない', rule: '必记特例：「ある」的ない形直接是「ない」，不存在「あらない」的说法。', distractors: ['あらない', 'ありない', 'あれない'] },
      ta: { kanji: 'あった', kana: 'あった', rule: '「ある」的过去式按常规促音变 → あった。', distractors: ['ありた', 'あた', 'あいた'] },
      ba: { kanji: 'あれば', kana: 'あれば', rule: '「ある」换え段「れ」+ ば → あれば。', distractors: ['あらば', 'あるば', 'ありれば'] },
    },
  },
  {
    dict: '食べる',
    reading: 'たべる',
    meaning: '吃',
    cat: 'v2',
    forms: {
      masu: { kanji: '食べます', kana: 'たべます', rule: '动2一律去掉词尾「る」直接加「ます」（不要误加「り」写成食べります）。', distractors: ['食べります', '食ます', '食べれます'] },
      nai: { kanji: '食べない', kana: 'たべない', rule: '动2去掉「る」+ ない → 食べない。', distractors: ['食べらない', '食べるない', '食べれない'] },
      potential: { kanji: '食べられる', kana: 'たべられる', rule: '正式语法中动2可能形为去「る」+ られる → 食べられる（食べれる是口语省略ら）。', distractors: ['食べれる', '食べえる', '食べらせる'] },
      volitional: { kanji: '食べよう', kana: 'たべよう', rule: '动2意向形为去「る」+ よう → 食べよう。', distractors: ['食べろう', '食べおう', '食べましょう'] },
      causative: { kanji: '食べさせる', kana: 'たべさせる', rule: '动2使役形为去「る」+ させる → 食べさせる。', distractors: ['食べせる', '食べらせる', '食べられる'] },
    },
  },
  {
    dict: '着る',
    reading: 'きる',
    meaning: '穿（上衣）',
    cat: 'v2',
    trapNote: '与动1「切る（きる）」同音不同类：「着る」是标准动2。',
    forms: {
      masu: { kanji: '着ます', kana: 'きます', rule: '「着る」是动2，去掉「る」+ ます → 着ます（动1「切る」才是切ります）。', distractors: ['着ります', '着れます', '着います'] },
      te: { kanji: '着て', kana: 'きて', rule: '「着る」是动2，去掉「る」+ て → 着て（动1「切る」才是切って）。', distractors: ['着って', '着りて', '着いて'] },
      potential: { kanji: '着られる', kana: 'きられる', rule: '动2去「る」+ られる → 着られる。', distractors: ['着れる', '着える', '着らせる'] },
    },
  },
  {
    dict: '起きる',
    reading: 'おきる',
    meaning: '起床',
    cat: 'v2',
    forms: {
      nai: { kanji: '起きない', kana: 'おきない', rule: '「き」在い段 + る，「起きる」是动2，去掉「る」+ ない。', distractors: ['起きらない', '起かない', '起きれない'] },
      ba: { kanji: '起きれば', kana: 'おきれば', rule: '动2去「る」+ れば → 起きれば。', distractors: ['起ければ', '起きば', '起きらば'] },
    },
  },
  {
    dict: 'する',
    reading: 'する',
    meaning: '做',
    cat: 'v3',
    forms: {
      masu: { kanji: 'します', kana: 'します', rule: '动3不规则动词：する → します。', distractors: ['すります', 'しります', 'せます'] },
      nai: { kanji: 'しない', kana: 'しない', rule: '动3不规则动词：する → しない。', distractors: ['すらない', 'するない', 'せない'] },
      potential: { kanji: 'できる', kana: 'できる', rule: '必考不规则变化：「する」的可能形是独立词「できる」！', distractors: ['すれる', 'しられる', 'せられる'] },
      passive: { kanji: 'される', kana: 'される', rule: '动3「する」的被动形为「される」。', distractors: ['しられる', 'すられる', 'させる'] },
      causative: { kanji: 'させる', kana: 'させる', rule: '动3「する」的使役形为「させる」。', distractors: ['しさせる', 'すせる', 'される'] },
    },
  },
  {
    dict: '来る',
    reading: 'くる',
    meaning: '来',
    cat: 'v3',
    trapNote: '汉字都写作「来」，但读音在 き・こ・く 三种音之间切换！',
    forms: {
      masu: { kanji: '来ます', kana: 'きます', rule: '动3「来る（くる）」的ます形读作「きます」（き）。', distractors: ['来ります', 'くます', 'こます'] },
      nai: { kanji: '来ない', kana: 'こない', rule: '高频读音考点：「来ない」读作「こない」（こ），不读「きない／くない」！', distractors: ['きない', 'くない', '来らない'] },
      te: { kanji: '来て', kana: 'きて', rule: '动3「来る」的て形写作「来て」，读作「きて」。', distractors: ['来って', 'くて', 'こて'] },
      potential: { kanji: '来られる', kana: 'こられる', rule: '动3「来る」的可能形与被动形均为「来られる（こられる）」。', distractors: ['きられる', 'くれる', '来れる'] },
      volitional: { kanji: '来よう', kana: 'こよう', rule: '动3「来る」的意向形为「来よう（こよう）」。', distractors: ['きよう', 'くよう', '来ろう'] },
    },
  },
  {
    dict: '高い',
    reading: 'たかい',
    meaning: '高、贵',
    cat: 'adj1',
    forms: {
      adj_nai: { kanji: '高くない', kana: 'たかくない', rule: '形1否定：把词尾「い」变成「くない」→ 高くない。', distractors: ['高いではない', '高いない', '高かない'] },
      adj_ta: { kanji: '高かった', kana: 'たかかった', rule: '形1过去肯定：把词尾「い」变成「かった」（礼貌体也是高かったです，绝不说高いでした）。', distractors: ['高いだった', '高いでした', '高った'] },
      adj_te: { kanji: '高くて', kana: 'たかくて', rule: '形1并列连接：把词尾「い」变成「くて」→ 高くて。', distractors: ['高いで', '高いて', '高かって'] },
    },
  },
  {
    dict: 'いい',
    reading: 'いい',
    meaning: '好',
    cat: 'adj1',
    trapNote: '除原形外，所有变形全部借用「よい」的词干「よ-」！',
    forms: {
      adj_nai: { kanji: 'よくない', kana: 'よくない', rule: '特殊形1：「いい」变形一律改用「よい」词干 → よくない（绝不说いくない）。', distractors: ['いくない', 'いいない', 'いいではない'] },
      adj_ta: { kanji: 'よかった', kana: 'よかった', rule: '特殊形1：「いい」的过去式借用「よい」→ よかった（绝不说いかった）。', distractors: ['いかった', 'いいだった', 'いいでした'] },
      adj_te: { kanji: 'よくて', kana: 'よくて', rule: '特殊形1：「いい」的て形为「よくて」。', distractors: ['いくて', 'いいで', 'いいて'] },
    },
  },
  {
    dict: 'きれい',
    reading: 'きれい',
    meaning: '漂亮、干净',
    cat: 'adj2',
    trapNote: '末尾虽是假名「い」（汉字写作綺麗），但属于形2（な形容词）！',
    forms: {
      adj_nai: { kanji: 'きれいではない', kana: 'きれいではない', alt: ['きれいじゃない'], rule: '高频陷阱：「きれい（綺麗）」是形2而非形1！否定用「きれいではない／きれいじゃない」，绝不说きれいくない。', distractors: ['きれいくない', 'きれくない', 'きれいない'] },
      adj_ta: { kanji: 'きれいだった', kana: 'きれいだった', rule: '「きれい」是形2，过去式直接在词干后加「だった」（礼貌体きれいでした）。', distractors: ['きれいかった', 'きれかった', 'きれいた'] },
      adj_noun: { kanji: 'きれいな町', kana: 'きれいなまち', rule: '「きれい」是形2，修饰名词必须加「な」→ きれいな町。', distractors: ['きれい町', 'きれいの町', 'きれいく町'] },
    },
  },
  {
    dict: '静か',
    reading: 'しずか',
    meaning: '安静',
    cat: 'adj2',
    forms: {
      adj_nai: { kanji: '静かではない', kana: 'しずかではない', alt: ['静かじゃない'], rule: '形2词干不变，否定接「ではない」（口语可缩为じゃない）。', distractors: ['静かくない', '静かない', '静かなではない'] },
      adj_te: { kanji: '静かで', kana: 'しずかで', rule: '形2并列连接用「词干 + で」→ 静かで（如：静かで便利です）。', distractors: ['静かくて', '静かなて', '静かて'] },
      adj_noun: { kanji: '静かな町', kana: 'しずかなまち', rule: '形2修饰名词加「な」→ 静かな町（作谓语结句时则是静かです，不加な）。', distractors: ['静か町', '静かの町', '静かい町'] },
    },
  },
]

const BASIC_FORMS = new Set<FormKey>(['masu', 'nai', 'te', 'ta', 'adj_nai', 'adj_ta', 'adj_te', 'adj_noun'])
const ADVANCED_FORMS = new Set<FormKey>(['potential', 'volitional', 'ba', 'passive', 'causative'])

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function buildQuestionPool(): QuestionItem[] {
  const list: QuestionItem[] = []
  const classifyChoices = Object.values(CATEGORY_LABELS)

  for (const word of WORDS) {
    // 词类辨析题（挑选有代表性或带陷阱的词）
    if (word.trapNote || word.cat === 'v2' || word.cat === 'v3') {
      const correctLabel = CATEGORY_LABELS[word.cat]
      const others = shuffle(classifyChoices.filter((c) => c !== correctLabel)).slice(0, 3)
      list.push({
        id: `${word.dict}:classify`,
        word,
        formKey: 'classify',
        promptLabel: FORM_LABELS.classify,
        answer: correctLabel,
        readingAnswer: correctLabel,
        accepted: new Set([correctLabel]),
        options: shuffle([correctLabel, ...others]),
        explanation: word.trapNote
          ? `${word.dict}（${word.reading}）属于${correctLabel}。${word.trapNote}`
          : `${word.dict}（${word.reading}）属于${correctLabel}。`,
      })
    }

    for (const [key, spec] of Object.entries(word.forms) as [FormKey, NonNullable<WordEntry['forms'][FormKey]>][]) {
      // 对「来る」的读音考点题，选项同时展示假名或聚焦易错形式
      const useKanaDisplay = word.dict === '来る' && (key === 'nai' || key === 'potential' || key === 'volitional')
      const displayAnswer = useKanaDisplay ? `${spec.kanji}（${spec.kana}）` : spec.kanji
      const rawDistractors = spec.distractors.slice(0, 3)
      const accepted = new Set<string>([
        spec.kanji,
        spec.kana,
        displayAnswer,
        ...(spec.alt ?? []),
      ])
      list.push({
        id: `${word.dict}:${key}`,
        word,
        formKey: key,
        promptLabel: FORM_LABELS[key],
        answer: spec.kanji,
        readingAnswer: spec.kana,
        accepted,
        options: shuffle([displayAnswer, ...rawDistractors]),
        explanation: spec.rule,
      })
    }
  }
  return list
}

const ALL_QUESTIONS = buildQuestionPool()

const mode = ref<'choice' | 'input'>('choice')
const categoryFilter = ref<'all' | 'v1' | 'v2' | 'v3' | 'adj'>('all')
const formFilter = ref<'all' | 'basic' | 'advanced' | 'classify'>('all')
const mistakeOnly = ref(false)
const mistakes = ref<string[]>([])

const currentQ = ref<QuestionItem | null>(null)
const selectedOption = ref('')
const typedAnswer = ref('')
const answered = ref(false)
const isCorrect = ref(false)
const totalAnswered = ref(0)
const totalCorrect = ref(0)
const streak = ref(0)
const answerInput = ref<HTMLInputElement | null>(null)

const accuracyText = computed(() =>
  totalAnswered.value === 0 ? '—' : `${Math.round((totalCorrect.value / totalAnswered.value) * 100)}%`,
)

const filteredPool = computed(() => {
  return ALL_QUESTIONS.filter((q) => {
    if (mistakeOnly.value && mistakes.value.length > 0) {
      return mistakes.value.includes(q.id)
    }
    if (categoryFilter.value === 'adj') {
      if (q.word.cat !== 'adj1' && q.word.cat !== 'adj2') return false
    } else if (categoryFilter.value !== 'all' && q.word.cat !== categoryFilter.value) {
      return false
    }

    if (formFilter.value === 'classify') return q.formKey === 'classify'
    if (formFilter.value === 'basic') return BASIC_FORMS.has(q.formKey)
    if (formFilter.value === 'advanced') return ADVANCED_FORMS.has(q.formKey)
    if (mode.value === 'input' && q.formKey === 'classify') return false
    return true
  })
})

function switchMode(next: 'choice' | 'input') {
  if (mode.value === next) return
  mode.value = next
  if (next === 'input' && formFilter.value === 'classify') {
    formFilter.value = 'all'
  }
  nextQuestion()
}

function toggleMistakeOnly() {
  mistakeOnly.value = !mistakeOnly.value
  nextQuestion()
}

function nextQuestion() {
  let pool = filteredPool.value
  if (!pool.length) {
    mistakeOnly.value = false
    categoryFilter.value = 'all'
    formFilter.value = 'all'
    pool = filteredPool.value
  }
  if (!pool.length) return

  const candidates = pool.length > 1 && currentQ.value
    ? pool.filter((item) => item.id !== currentQ.value!.id)
    : pool
  const picked = candidates[Math.floor(Math.random() * candidates.length)]
  currentQ.value = {
    ...picked,
    options: shuffle(picked.options),
  }
  selectedOption.value = ''
  typedAnswer.value = ''
  answered.value = false
  isCorrect.value = false

  if (mode.value === 'input' && picked.formKey !== 'classify') {
    void nextTick(() => answerInput.value?.focus())
  }
}

function recordResult(q: QuestionItem, ok: boolean) {
  answered.value = true
  isCorrect.value = ok
  totalAnswered.value += 1
  if (ok) {
    totalCorrect.value += 1
    streak.value += 1
    mistakes.value = mistakes.value.filter((id) => id !== q.id)
    if (mistakeOnly.value && mistakes.value.length === 0) {
      mistakeOnly.value = false
    }
  } else {
    streak.value = 0
    if (!mistakes.value.includes(q.id)) {
      mistakes.value.push(q.id)
    }
  }
}

function isOptionRight(q: QuestionItem, opt: string): boolean {
  return q.accepted.has(opt)
}

function submitChoice(opt: string) {
  if (!currentQ.value || answered.value) return
  selectedOption.value = opt
  recordResult(currentQ.value, isOptionRight(currentQ.value, opt))
}

function onInputSubmit() {
  if (!currentQ.value) return
  if (answered.value) {
    nextQuestion()
    return
  }
  const normalized = typedAnswer.value.trim().replace(/\s+/g, '')
  if (!normalized) return
  recordResult(currentQ.value, currentQ.value.accepted.has(normalized))
}

function choiceClass(opt: string) {
  if (!answered.value || !currentQ.value) return ''
  if (isOptionRight(currentQ.value, opt)) return 'is-right'
  if (selectedOption.value === opt) return 'is-wrong'
  return 'is-dimmed'
}

onMounted(() => {
  nextQuestion()
})
</script>

<style scoped>
.conj-trainer {
  margin: 24px 0 32px;
  padding: 22px 24px;
  border-radius: 18px;
  border: 1px solid color-mix(in srgb, var(--sakura-pink) 45%, var(--vp-c-divider));
  background: linear-gradient(
    145deg,
    color-mix(in srgb, var(--sakura-light) 45%, var(--vp-c-bg-elv)),
    var(--vp-c-bg-elv)
  );
  box-shadow: var(--site-shadow-sm);
}

.trainer-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.trainer-title-wrap h3 {
  margin: 0 !important;
  font-size: 18px !important;
  border: 0 !important;
  padding: 0 !important;
  color: var(--vp-c-text-1);
}

.trainer-sub {
  margin: 4px 0 0 !important;
  font-size: 13px;
  color: var(--vp-c-text-3);
}

.trainer-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.stat-badge {
  font-size: 12px;
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-2);
}

.stat-badge strong {
  color: var(--accent-color);
  font-family: var(--vp-font-family-mono);
}

.trainer-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding-bottom: 16px;
  margin-bottom: 18px;
  border-bottom: 1px dashed var(--vp-c-divider);
}

.toolbar-group {
  display: inline-flex;
  padding: 3px;
  border-radius: 12px;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
}

.mode-btn {
  padding: 5px 12px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--vp-c-text-2);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.mode-btn.active {
  background: var(--accent-solid);
  color: #fff;
}

.toolbar-filters {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.filter-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: var(--vp-c-text-2);
}

.filter-label select {
  padding: 5px 10px;
  border-radius: 10px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  font-size: 12.5px;
}

.mistake-toggle {
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid var(--sakura-pink);
  background: var(--sakura-light);
  color: var(--accent-color);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
}

.mistake-toggle.active {
  background: var(--accent-solid);
  border-color: var(--accent-solid);
  color: #fff;
}

.question-card {
  padding: 18px 20px;
  border-radius: 14px;
  background: var(--vp-c-bg);
  border: 1px solid var(--vp-c-divider);
}

.question-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.cat-pill,
.target-pill {
  font-size: 12.5px;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
}

.cat-pill.hidden {
  color: var(--vp-c-text-3);
  font-style: italic;
}

.target-pill {
  background: var(--sakura-light);
  color: var(--accent-color);
}

.word-showcase {
  display: flex;
  align-items: baseline;
  gap: 8px;
  flex-wrap: wrap;
  margin: 6px 0 18px;
}

.word-kanji {
  font-size: 28px;
  font-weight: 800;
  color: var(--vp-c-text-1);
  letter-spacing: 0.02em;
}

.word-reading {
  font-size: 15px;
  color: var(--vp-c-text-2);
}

.choices-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.choice-btn {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 14px;
  border-radius: 12px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text-1);
  font-size: 15px;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.18s, background-color 0.18s, transform 0.18s;
}

.choice-btn:hover:not(:disabled) {
  border-color: var(--sakura-deep);
  background: var(--sakura-light);
  transform: translateY(-1px);
}

.choice-btn:disabled {
  cursor: default;
}

.choice-index {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
}

.choice-btn.is-right {
  border-color: #10b981;
  background: rgba(16, 185, 129, 0.12);
}

.choice-btn.is-right .choice-index {
  background: #10b981;
  color: #fff;
}

.choice-btn.is-wrong {
  border-color: #ef4444;
  background: rgba(239, 68, 68, 0.1);
}

.choice-btn.is-wrong .choice-index {
  background: #ef4444;
  color: #fff;
}

.choice-btn.is-dimmed {
  opacity: 0.55;
}

.input-row {
  display: flex;
  gap: 10px;
}

.spell-input {
  flex: 1;
  min-width: 0;
  padding: 10px 14px;
  border-radius: 12px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text-1);
  font-size: 15px;
  outline: none;
}

.spell-input:focus {
  border-color: var(--sakura-deep);
}

.primary-btn {
  flex-shrink: 0;
  padding: 9px 18px;
  border: 0;
  border-radius: 11px;
  background: var(--accent-solid);
  color: #fff;
  font-size: 13.5px;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.2s;
}

.primary-btn:hover {
  background: var(--accent-solid-hover);
}

.feedback-box {
  margin-top: 16px;
  padding: 14px 16px;
  border-radius: 12px;
  border-left: 4px solid var(--sakura-deep);
  background: var(--vp-c-bg-soft);
}

.feedback-box.is-correct {
  border-left-color: #10b981;
}

.feedback-box.is-wrong {
  border-left-color: #ef4444;
}

.feedback-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 14px;
}

.correct-answer {
  font-size: 13.5px;
  color: var(--vp-c-text-2);
}

.feedback-rule {
  margin: 8px 0 0 !important;
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--vp-c-text-2);
}

.feedback-actions {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 640px) {
  .conj-trainer {
    padding: 16px;
  }
  .choices-grid {
    grid-template-columns: 1fr;
  }
  .input-row {
    flex-direction: column;
  }
}
</style>
