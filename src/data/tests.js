// 4つの深層心理テストテーマ（全24問・全16タイプ）
// 各選択肢にはタイプ別スコア (scores) と5軸パラメータ (axes: logic, instinct, guard, desire, empathy) を付与
// ※テーマ間・テーマ内での回答の重複を排し、各問で選択肢のタイプ配置も分散させています

export const AXIS_META = [
  { key: 'logic', label: '冷静・理性', short: '理性' },
  { key: 'instinct', label: '直感・衝動', short: '衝動' },
  { key: 'guard', label: '防衛・仮面', short: '防衛' },
  { key: 'desire', label: '渇望・執着', short: '渇望' },
  { key: 'empathy', label: '共鳴・感受', short: '感受' },
];

export const PSYCH_TESTS = [
  // =========================================================================
  // テーマ 1: 仮面と本性スキャン（表と裏の顔）
  // =========================================================================
  {
    id: 'mask',
    code: 'SCAN-01',
    title: '仮面と本性スキャン',
    subtitle: 'あなたが隠している「裏の顔」をあばく',
    category: '表と裏の二面性',
    duration: '約2分',
    questionCount: 6,
    dangerLevel: 4,
    accent: '#00f0ff',
    secondary: '#a855f7',
    icon: '🎭',
    description:
      '普段、周囲に見せている優しい笑顔や落ち着いた態度の奥に、本当のあなたはどんな感情を隠しているのか。6つの選択から「表の仮面」と「裏の本性」のギャップを解析します。',
    questions: [
      {
        id: 'mask-q1',
        prompt: '深夜2時、誰もいない部屋に「1枚の古びた鏡」が置いてある。覗き込んだとき、そこに映っていたのは？',
        hesitationInsight: '鏡の質問でわずかに手が止まりましたね。自分の「見られたくない部分」を一瞬意識したサインです。',
        options: [
          {
            label: '無理に口角を上げて、作り笑いを保っている自分',
            scores: { perfectionist: 3, chameleon: 1 },
            axes: { guard: 25, empathy: 18, logic: 14, desire: 12, instinct: 5 },
          },
          {
            label: 'いつもより冷たく、感情を映さない目をした自分',
            scores: { observer: 3, perfectionist: 1 },
            axes: { logic: 22, guard: 24, instinct: 6, desire: 8, empathy: 6 },
          },
          {
            label: '輪郭がゆらぎ、見る角度によって別人に変わる影',
            scores: { chameleon: 3, perfectionist: 1 },
            axes: { empathy: 22, guard: 20, instinct: 12, desire: 14, logic: 8 },
          },
          {
            label: '何かを企むように、静かにニヤリと笑う自分',
            scores: { rebel: 3, observer: 1 },
            axes: { instinct: 24, desire: 22, logic: 10, guard: 12, empathy: 5 },
          },
        ],
      },
      {
        id: 'mask-q2',
        prompt: '親しい人から「あなたって本当に優しいよね」と褒められた瞬間、心の中で最初に浮かぶ本音は？',
        hesitationInsight: '他人の評価に対する反応で迷いが出ました。周囲の期待と自分の本心の間にズレを抱えている証拠です。',
        options: [
          {
            label: '「本当の中身を知ったら、きっと引かれるだろうな」',
            scores: { rebel: 3, observer: 1 },
            axes: { instinct: 22, guard: 18, desire: 20, logic: 10, empathy: 8 },
          },
          {
            label: '「嬉しい反面、相手に合わせて演じてるだけかも」',
            scores: { chameleon: 3, rebel: 1 },
            axes: { empathy: 24, desire: 18, guard: 16, instinct: 10, logic: 10 },
          },
          {
            label: '「そう見えるように波風を立てていないだけなんだけどな」',
            scores: { observer: 3, chameleon: 1 },
            axes: { logic: 24, guard: 22, empathy: 8, instinct: 8, desire: 10 },
          },
          {
            label: '「そのイメージを壊さないように、ちゃんとしなきゃ」',
            scores: { perfectionist: 3 },
            axes: { guard: 22, empathy: 20, desire: 16, logic: 14, instinct: 4 },
          },
        ],
      },
      {
        id: 'mask-q3',
        prompt: 'グループでの会話中、明らかに場違いな発言で空気が凍った。あなたがとっさに取る行動は？',
        hesitationInsight: '対人ストレスの場面で慎重になりましたね。空気を読む力が高いぶん、心の消耗も激しいタイプです。',
        options: [
          {
            label: '一歩引いて「人間観察」として内心おもしろがる',
            scores: { observer: 3 },
            axes: { logic: 25, guard: 18, instinct: 12, empathy: 6, desire: 10 },
          },
          {
            label: 'あえて少し毒のあるツッコミを入れて笑いに変える',
            scores: { rebel: 3 },
            axes: { instinct: 25, desire: 16, logic: 12, guard: 10, empathy: 12 },
          },
          {
            label: 'さりげなく話題を切り替え、何事もなかったように整える',
            scores: { perfectionist: 3, chameleon: 1 },
            axes: { empathy: 22, logic: 18, guard: 20, desire: 8, instinct: 6 },
          },
          {
            label: '周囲の表情に合わせて、曖昧な苦笑いでやり過ごす',
            scores: { chameleon: 3, perfectionist: 1 },
            axes: { empathy: 25, guard: 22, desire: 12, logic: 8, instinct: 6 },
          },
        ],
      },
      {
        id: 'mask-q4',
        prompt: 'もし1日だけ「誰からも絶対に咎められない透明人間」になれるとしたら、一番やってみたいのは？',
        hesitationInsight: '禁断の仮定で思考が止まりました。理性で抑え込んでいる小さな願望が、心の奥でうずいています。',
        options: [
          {
            label: '嫌いな相手や理不尽なルールに、小さなイタズラを仕掛ける',
            scores: { rebel: 3 },
            axes: { instinct: 25, desire: 24, guard: 10, logic: 8, empathy: 6 },
          },
          {
            label: '自分がいない場で、周囲がどんな本音を話しているか確かめる',
            scores: { chameleon: 3, perfectionist: 1 },
            axes: { desire: 22, guard: 20, empathy: 18, logic: 12, instinct: 10 },
          },
          {
            label: '普段は立ち入れない裏舞台や秘密の仕組みを静かに覗く',
            scores: { observer: 3, rebel: 1 },
            axes: { logic: 22, instinct: 18, guard: 14, desire: 14, empathy: 8 },
          },
          {
            label: '誰の視線も評価もない状態で、素の表情のまま街を歩く',
            scores: { perfectionist: 3, observer: 1 },
            axes: { guard: 24, empathy: 16, logic: 16, instinct: 10, desire: 10 },
          },
        ],
      },
      {
        id: 'mask-q5',
        prompt: '初対面が多い集まりから帰宅し、玄関のドアを閉めた瞬間。最初に漏れる感覚は？',
        hesitationInsight: '人前と一人の境界線で迷いが見えました。あなたが日常でどれだけ無意識に「役割」を着込んでいるかが表れています。',
        options: [
          {
            label: '「さっきの自分の発言、変じゃなかったかな」と反省会が始まる',
            scores: { perfectionist: 3 },
            axes: { empathy: 22, guard: 20, desire: 14, logic: 16, instinct: 4 },
          },
          {
            label: '「あの人は裏がありそうだな」と出会った人の印象を採点する',
            scores: { observer: 3, perfectionist: 1 },
            axes: { logic: 24, guard: 22, desire: 8, instinct: 8, empathy: 10 },
          },
          {
            label: '「どの相手にも愛想よく振る舞えて、どっと力が抜けた」',
            scores: { chameleon: 3 },
            axes: { empathy: 24, desire: 20, guard: 18, instinct: 10, logic: 8 },
          },
          {
            label: '「建前ばかりの会話だったな、もっと刺激的な話がしたい」',
            scores: { rebel: 3, observer: 1 },
            axes: { instinct: 24, guard: 16, desire: 18, logic: 10, empathy: 8 },
          },
        ],
      },
      {
        id: 'mask-q6',
        prompt: 'あなたの心の奥にある「鍵のかかった小箱」。無理やりこじ開けたら、中に入っていたのは？',
        hesitationInsight: '最後の象徴テストで深く考え込みましたね。自覚している以上に、あなたはその感情を大切にしまい込んでいます。',
        options: [
          {
            label: '相手によって色が移ろう、薄いガラス細工の仮面',
            scores: { chameleon: 3 },
            axes: { empathy: 24, guard: 22, desire: 16, instinct: 12, logic: 10 },
          },
          {
            label: 'まだ消えていない、赤くくすぶる小さな残り火',
            scores: { rebel: 3 },
            axes: { instinct: 25, desire: 24, empathy: 12, guard: 10, logic: 8 },
          },
          {
            label: '誰にも見せたことのない、氷のように透き通った結晶',
            scores: { observer: 3 },
            axes: { logic: 24, guard: 24, instinct: 8, desire: 10, empathy: 8 },
          },
          {
            label: 'びっしりと書き込まれた「こうあるべき」というメモの束',
            scores: { perfectionist: 3 },
            axes: { logic: 20, guard: 22, desire: 18, empathy: 14, instinct: 4 },
          },
        ],
      },
    ],
    results: {
      observer: {
        code: 'MASK-01',
        title: '静かなる深層観測者',
        subtitle: 'THE SILENT OBSERVER',
        accent: '#00f0ff',
        frontFace: '落ち着いていて頼れる、感情に振り回されない大人な人',
        backFace: '周囲を一歩引いた席から冷徹に採点し、誰にも本心を預けない孤独な戦略家',
        coreReveal:
          'あなたは会話の最中も、どこかで「もう一人の自分」が天井からその場を俯瞰しています。人の嘘や下心に驚くほど早く気づきますが、わざわざ指摘して波風を立てることはしません。「まあ、人間ってそういうもの」と心の中で静かに線を引き、傷つく前に距離を保つ高度な防衛本能の持ち主です。',
        truths: [
          '本当に信用している人は、片手で数えられるほどもいない',
          '「冷たい人だと思われたくない」ので、適度に共感する演技がうまい',
          '実は誰よりも「言葉にしなくても理解してくれるたった一人」を密かに探している',
        ],
        hiddenDesire: '武装をすべて解いても、利用されず裏切られない絶対的な安全地帯。',
        shadowHabit: '相手の本性を見抜いた瞬間、笑顔のまま心の中で「関係終了」のボタンを押す。',
        compatibleType: '言葉の裏表がなく、不器用でも真っ直ぐにぶつかってくる人',
        dangerType: '感情で人をコントロールしようとする、押し付けがましい善意の持ち主',
        secretAdvice: 'たまには計算を止めて、少し不格好な本音をこぼしても世界は崩れません。あなたの隙こそが、本当の信頼を呼び込みます。',
      },
      perfectionist: {
        code: 'MASK-02',
        title: '微笑む完璧主義者',
        subtitle: 'THE SMILING PERFECTIONIST',
        accent: '#a855f7',
        frontFace: '気配り上手で誠実、いつでも笑顔を絶やさない「いい人」',
        backFace: '失敗や拒絶を極度に恐れ、誰にも弱音を見せられない張り詰めたガラス細工',
        coreReveal:
          'あなたは「ちゃんとしている自分」でいることで、ようやく自分の価値を保っています。周囲からは「しっかり者」「優しい人」と慕われますが、その裏側では常に頭の中で反省会を開き、「今の言い方まずかったかな」と自分を責め続けています。本当は、誰よりも「もう頑張らなくていいよ」と抱きしめてほしいのに、頼み方が分からないのです。',
        truths: [
          '弱音を吐くくらいなら、完璧な笑顔を保ったまま一人で耐え切ってしまう',
          '他人には甘いのに、自分の小さなミスだけはいつまでも許せない',
          '一人になった瞬間、糸が切れたように急に動けなくなる夜がある',
        ],
        hiddenDesire: '何の役にも立たない「ただの弱い自分」のままでも愛されたいという渇望。',
        shadowHabit: '頼まれごとを断れず引き受けたあと、帰り道でどっと自己嫌悪に沈む。',
        compatibleType: '結果ではなく、あなたの見えない努力や小さな疲れに気づいてくれる人',
        dangerType: 'あなたの優しさに甘えて「やってくれて当たり前」と依存してくる人',
        secretAdvice: '60点の自分で立ち止まる練習をしてみてください。少しわがままを言ったくらいで離れる縁なら、最初から守る必要はありません。',
      },
      rebel: {
        code: 'MASK-03',
        title: '仮面の下の静かな反逆者',
        subtitle: 'THE VELVET REBEL',
        accent: '#ff2e88',
        frontFace: '常識的で協調性もあり、ノリよく場を合わせられる人',
        backFace: '退屈なルールや偽善を心底嫌い、すべてをひっくり返したい衝動を秘めた野心家',
        coreReveal:
          'あなたは普段、社会というゲームのルールを器用にこなしています。しかし心の奥底では、建前だけの会話や「みんなと同じ」という同調圧力に強い息苦しさを感じています。表面上はにこやかに頷きながら、頭の中では「全部ぶち壊したら面白いのに」という危険な火花が時折散っています。その秘めた毒こそが、あなたのカリスマ性の源です。',
        truths: [
          '「普通はこうする」と言われた瞬間、逆に逆らいたくなる',
          '自分の本気を出したら今の環境には収まらない、という密かな自負がある',
          '退屈が最大の敵。少しスリルや刺激のある人間関係に惹かれやすい',
        ],
        hiddenDesire: '誰の目も気にせず、自分のルールと美意識だけで世界を塗り替えたい衝動。',
        shadowHabit: '心の中で辛辣なツッコミを入れながら、表情だけは完璧に無害を装う。',
        compatibleType: 'あなたの毒気や尖った視点を「面白い！」と面白がってくれる共犯者タイプ',
        dangerType: '正論や世間体ばかりを振りかざし、型にはめようとしてくる管理者タイプ',
        secretAdvice: '心の奥の「違和感」や「怒り」は、あなたが本当に進みたい方向を示すコンパスです。抑え込まず、創作や挑戦の燃料に変えてください。',
      },
      chameleon: {
        code: 'MASK-04',
        title: '千の顔を持つ共感カメレオン',
        subtitle: 'THE MIRROR CHAMELEON',
        accent: '#38bdf8',
        frontFace: 'どんな人とも自然に打ち解けられる、柔らかくて魅力的なムードメーカー',
        backFace: '相手の望む自分を演じ続けるうちに「本当の自分」を見失いかけている繊細な迷子',
        coreReveal:
          'あなたは相手の声のトーン、視線のわずかな揺れ、沈黙の重さから「相手が求めている正解」を瞬時に読み取る天才です。だからこそ誰といても上手くやれますが、複数の知人が一堂に会すると「どの自分を出せばいいのか」フリーズしてしまうことも。人に嫌われることへの恐怖が、あなたに無数の仮面を作らせています。',
        truths: [
          '相手によって喋り方やテンションが無意識にガラッと変わる',
          '楽しかったはずの集まりのあと、なぜかひどい虚無感に襲われることがある',
          '「本当のあなたはどうしたいの？」と真正面から聞かれるのが一番苦手',
        ],
        hiddenDesire: '誰の色にも染まらず、ありのままの輪郭を保ったまま受け入れられること。',
        shadowHabit: '自分の意見を言う前に、まず相手の顔色から「安全な答え」を探してしまう。',
        compatibleType: 'あなたのペースを急かさず、沈黙すら心地よく共有してくれる落ち着いた人',
        dangerType: '気分屋で感情の起伏が激しく、周囲を振り回すエネルギーバンパイア',
        secretAdvice: 'まずは1日1回、「本当はこっちが好き」という小さな好みを誰にも合わせずに選んでみてください。それが本当の自分を取り戻す第一歩です。',
      },
    },
  },

  // =========================================================================
  // テーマ 2: 禁断の欲求スキャン
  // =========================================================================
  {
    id: 'desire',
    code: 'SCAN-02',
    title: '禁断の欲求スキャン',
    subtitle: '理性の奥でうずく「本当の渇望」をあばく',
    category: '隠された本能・欲求',
    duration: '約2分',
    questionCount: 6,
    dangerLevel: 5,
    accent: '#ff2e88',
    secondary: '#f59e0b',
    icon: '🔥',
    description:
      '承認、支配、逃避、独占——。口に出すのは少し恥ずかしいけれど、あなたの行動を無意識に突き動かしている「一番強い欲求」の正体を暴き出します。',
    questions: [
      {
        id: 'desire-q1',
        prompt: '暗闇の中に4つの扉がある。どれか一つだけ開けるとしたら、あなたの指が自然に伸びるのは？',
        hesitationInsight: '最初の直感で少し迷いましたね。「本当に欲しいもの」を選ぶことに小さな罪悪感があるのかもしれません。',
        options: [
          {
            label: '潮風と静寂だけが漂い、誰の足音もしない硝子の扉',
            scores: { escapist: 3 },
            axes: { guard: 22, instinct: 18, empathy: 18, logic: 12, desire: 14 },
          },
          {
            label: '眩しいスポットライトと歓声が漏れる、黄金の扉',
            scores: { spotlight: 3 },
            axes: { desire: 25, instinct: 18, empathy: 14, logic: 10, guard: 12 },
          },
          {
            label: '温かい鼓動が聞こえ、たった一人だけが待つ深紅の扉',
            scores: { devotion: 3 },
            axes: { empathy: 24, desire: 25, instinct: 18, guard: 12, logic: 6 },
          },
          {
            label: '重い鎖が巻かれ、すべての鍵を自分が握っている鉄の扉',
            scores: { sovereign: 3 },
            axes: { logic: 22, desire: 24, guard: 20, instinct: 14, empathy: 4 },
          },
        ],
      },
      {
        id: 'desire-q2',
        prompt: 'SNSや日常の中で、ふと他人の姿を見て「胸がチクッとする瞬間」に一番近いのは？',
        hesitationInsight: '嫉妬のトリガーで手が止まりました。人が最も嫉妬する対象こそ、自分が一番渇望しているものです。',
        options: [
          {
            label: '自分の提案や段取りを飛ばされ、勝手に話を進められたとき',
            scores: { sovereign: 3 },
            axes: { logic: 24, desire: 22, guard: 18, instinct: 14, empathy: 6 },
          },
          {
            label: '大切な人が、自分以外の誰かと心から楽しそうに笑っているとき',
            scores: { devotion: 3 },
            axes: { desire: 25, empathy: 22, instinct: 18, guard: 14, logic: 6 },
          },
          {
            label: '自分より実力がなさそうな人が、大勢から称賛されているとき',
            scores: { spotlight: 3, sovereign: 1 },
            axes: { desire: 25, logic: 14, instinct: 18, guard: 14, empathy: 10 },
          },
          {
            label: '場所や肩書きに縛られず、軽やかに海外や旅先を渡り歩く人を見たとき',
            scores: { escapist: 3 },
            axes: { instinct: 22, desire: 20, guard: 18, empathy: 14, logic: 10 },
          },
        ],
      },
      {
        id: 'desire-q3',
        prompt: 'もし魔法の契約で「たった一つだけ禁断の能力」を手に入れられるなら、どれを選ぶ？',
        hesitationInsight: '願望の優先順位で迷いが出ました。頭で考える「正しい願い」と、心が叫ぶ願いが違っているようです。',
        options: [
          {
            label: '一度会った人の記憶から、自分の存在が一生消えなくなる魅力',
            scores: { spotlight: 3 },
            axes: { desire: 25, instinct: 20, empathy: 12, guard: 10, logic: 12 },
          },
          {
            label: 'たった一人の心の中だけを完全に覗き、決して離れさせない絆',
            scores: { devotion: 3 },
            axes: { empathy: 25, desire: 25, guard: 14, instinct: 16, logic: 6 },
          },
          {
            label: '望んだ瞬間に、誰にも追跡されない異世界へ移動できる鍵',
            scores: { escapist: 3 },
            axes: { guard: 22, instinct: 22, desire: 18, empathy: 14, logic: 10 },
          },
          {
            label: 'これから起きる不測の事態を、すべて事前に書き換えられる力',
            scores: { sovereign: 3 },
            axes: { logic: 24, desire: 24, guard: 20, instinct: 12, empathy: 4 },
          },
        ],
      },
      {
        id: 'desire-q4',
        prompt: '真夜中のオークションで「買えるはずのないチケット」が並んでいる。全財産をはたいても欲しいのは？',
        hesitationInsight: '無防備な欲求の選択でためらいがありました。誰にも言えない密かなご褒美がそこにあります。',
        options: [
          {
            label: '愛する人と世界から隔絶されて過ごす、二人きりの永久スイート券',
            scores: { devotion: 3 },
            axes: { empathy: 24, desire: 25, instinct: 20, guard: 10, logic: 4 },
          },
          {
            label: 'ゲームの盤面を裏側から操れる、非公開の特等席パス',
            scores: { sovereign: 3 },
            axes: { logic: 25, guard: 20, desire: 18, instinct: 8, empathy: 8 },
          },
          {
            label: '名前も経歴も白紙のパスポートと、行き先未定の片道切符',
            scores: { escapist: 3 },
            axes: { instinct: 24, guard: 20, desire: 18, empathy: 14, logic: 8 },
          },
          {
            label: 'かつて自分を軽く見た人々の前で、圧倒的な喝采を浴びる舞台券',
            scores: { spotlight: 3, sovereign: 1 },
            axes: { desire: 24, instinct: 20, logic: 14, guard: 14, empathy: 10 },
          },
        ],
      },
      {
        id: 'desire-q5',
        prompt: 'あなたが「これだけは絶対に手放したくない」と執着している聖域は？',
        hesitationInsight: '守りたいものの選択で時間がかかりましたね。それがあなたの心の「一番柔らかい急所」です。',
        options: [
          {
            label: '誰にも代替できない「自分だけの特別さ」と誇り',
            scores: { spotlight: 3 },
            axes: { desire: 24, guard: 18, logic: 14, instinct: 16, empathy: 10 },
          },
          {
            label: '誰の指図も受けず、好きなときにどこへでも行ける身軽さ',
            scores: { escapist: 3 },
            axes: { guard: 24, instinct: 20, logic: 14, desire: 16, empathy: 10 },
          },
          {
            label: '状況を自分の手で握り、先を見通せる揺るぎない主導権',
            scores: { sovereign: 3 },
            axes: { logic: 24, guard: 24, desire: 20, instinct: 10, empathy: 6 },
          },
          {
            label: '「何があっても味方」と信じられる、唯一無二の特別な関係',
            scores: { devotion: 3 },
            axes: { empathy: 25, desire: 24, instinct: 16, guard: 14, logic: 6 },
          },
        ],
      },
      {
        id: 'desire-q6',
        prompt: '最後に直感で選んでください。今のあなたに一番効きそうな「禁断のエリクサー」は？',
        hesitationInsight: '最後の直感選択に迷いが出ました。理性が「それは危険だ」とブレーキをかけた瞬間です。',
        options: [
          {
            label: '【掌握】— すべての不確実性を消し去り、秩序をもたらす一滴',
            scores: { sovereign: 3 },
            axes: { logic: 24, guard: 22, desire: 22, instinct: 10, empathy: 6 },
          },
          {
            label: '【独占】— 求める相手の視線を永遠に独り占めする一滴',
            scores: { devotion: 3 },
            axes: { desire: 25, empathy: 24, instinct: 20, guard: 12, logic: 4 },
          },
          {
            label: '【喝采】— 歩くだけで人々の羨望を集め続ける一滴',
            scores: { spotlight: 3 },
            axes: { desire: 25, instinct: 20, empathy: 12, guard: 10, logic: 12 },
          },
          {
            label: '【無重力】— あらゆる義務やしがらみの重力を断つ一滴',
            scores: { escapist: 3 },
            axes: { guard: 24, instinct: 22, desire: 18, empathy: 14, logic: 8 },
          },
        ],
      },
    ],
    results: {
      spotlight: {
        code: 'DESIRE-01',
        title: '渇望する孤高のスター',
        subtitle: 'THE HIDDEN STAR',
        accent: '#f59e0b',
        frontFace: '謙虚で控えめ、「目立ちたくない」と笑うバランス感覚のある人',
        backFace: '誰よりも「特別な存在として認められたい」と強く願う、燃えるような承認欲求の持ち主',
        coreReveal:
          'あなたは普段、承認欲求をむき出しにするのをダサいと感じ、クールに振る舞っています。けれど本音では「その他大勢」で終わることに耐えられません。「自分の価値をちゃんと見てほしい」「代わりが利かない唯一の存在になりたい」という熱い渇望が、あなたの努力と美意識を突き動かしています。',
        truths: [
          '褒められたとき「そんなことないよ」と言いつつ、心の中ではその言葉を何度も反芻している',
          '自分より注目を浴びる人を見ると、悔しさと同時に燃え上がる闘争心を感じる',
          '実は「センスいいね」「あなたにしかできない」が一番効くキラーワード',
        ],
        hiddenDesire: '誰にも真似できない才能や魅力で、圧倒的な称賛と尊敬を浴びること。',
        shadowHabit: '努力している姿を見せるのが恥ずかしく、裏でこっそり完璧に仕上げようとする。',
        compatibleType: 'あなたの小さなこだわりやセンスを具体的に言語化して褒めてくれる人',
        dangerType: '手柄を横取りしたり、あなたの成果を軽く見積もったりする鈍感な人',
        secretAdvice: '「認められたい」は恥ずかしい欲求ではなく、自分を磨く最強のエネルギーです。隠さず堂々と表現の場に立ってください。',
      },
      sovereign: {
        code: 'DESIRE-02',
        title: '静寂の盤面支配者',
        subtitle: 'THE SHADOW SOVEREIGN',
        accent: '#a855f7',
        frontFace: '段取り上手で頼もしい、危機管理能力の高いスマートな人',
        backFace: '想定外や無力感を極端に嫌い、すべてを自分の掌の上でコントロールしたい完璧な支配欲',
        coreReveal:
          'あなたの心の奥にある最大の欲求は「主導権」です。誰かに振り回されたり、先の見えない状況に置かれたりすると、表面上は冷静でも内心は強烈なストレスを感じています。人を支配したいというより、「自分がすべて把握していれば絶対に傷つかない」という深い防衛心から、無意識に盤面を整え続けているのです。',
        truths: [
          'サプライズや急な予定変更は、実はあまり得意ではない',
          '他人に任せるより、自分でやった方が早くて確実だと思っている',
          '「予測できない相手」に対して強い警戒心、あるいは奇妙な執着を抱きやすい',
        ],
        hiddenDesire: '裏切りも失敗も起きない、完全に制御された美しい秩序を手に入れること。',
        shadowHabit: '会話の展開をあらかじめ頭の中で3パターン以上シミュレーションしている。',
        compatibleType: '約束や時間を守り、あなたの判断を尊重しつつ対等に議論できる人',
        dangerType: '気分で発言をコロコロ変え、計画を平気でぶち壊すルーズな人',
        secretAdvice: 'すべてを握りしめていると、手の中はどんどん重くなります。あえて「予測不能な偶然」を1つだけ楽しむ余白を作ってみてください。',
      },
      escapist: {
        code: 'DESIRE-03',
        title: '透明な逃避行の夢想家',
        subtitle: 'THE MIDNIGHT ESCAPIST',
        accent: '#38bdf8',
        frontFace: '日常をきちんとこなし、周囲の期待にも応える穏やかな現実主義者',
        backFace: '心の奥でいつでも「すべてをリセットして消えたい」と願う、究極の自由への渇望者',
        coreReveal:
          'あなたは今いる場所の責任や人間関係を丁寧にこなしていますが、心の奥底には常に「非常口」の地図を持っています。「このまま遠くの知らない街へ行って、誰にも知られず暮らしたい」という甘い逃避衝動がふとした瞬間に顔を出します。それは弱さではなく、あなたが他人の感情や社会のノイズを人一倍敏感に吸い込んでしまうからです。',
        truths: [
          '行き先を決めずに夜行列車や飛行機へ飛び乗る妄想に、妙な癒やしを感じる',
          '人間関係が深くなりすぎると、嬉しい反面「逃げ場がなくなる」怖さを感じる',
          '深夜の散歩、雨音、知らない駅——「日常の境界が溶ける瞬間」が大好き',
        ],
        hiddenDesire: '誰の期待も背負わず、名前も肩書きも脱ぎ捨てて呼吸できる完全な自由。',
        shadowHabit: '限界まで我慢したあと、ある日突然ぷつんと人間関係や環境を切りたくなる。',
        compatibleType: 'ベタベタせず、お互いの「一人の時間」を心から尊重できる人',
        dangerType: '「なんで連絡くれないの？」と行動を逐一把握しようとする束縛タイプ',
        secretAdvice: '完全に蒸発しなくても、週に数時間「誰の役も演じない聖域」を予定表に確保するだけで、心は驚くほど軽くなります。',
      },
      devotion: {
        code: 'DESIRE-04',
        title: '深紅の独占愛シーカー',
        subtitle: 'THE CRIMSON DEVOTEE',
        accent: '#ff2e88',
        frontFace: 'さっぱりしていて自立した、クールにも見える大人な人',
        backFace: 'たった一人の「絶対的な味方」と魂ごと結びつきたい、激しく深い愛着と独占欲',
        coreReveal:
          'あなたは浅く広い付き合いには実はほとんど興味がありません。心の奥底で渇望しているのは、「どんな汚い本音を見せても絶対に離れない、たった一人の共犯者」です。普段は重いと思われたくなくて平気なフリをしていますが、心を許した相手に対しては、他の誰にも渡したくないほど強く深い愛着を秘めています。',
        truths: [
          '「みんなに優しい人」より「自分にだけ特別な顔を見せてくれる人」に落ちる',
          '大切な人の些細な態度の変化を、誰よりも早く察知して一喜一憂してしまう',
          '本当に愛した相手には、自分のすべてを差し出せるほどの情熱がある',
        ],
        hiddenDesire: '「あなたがいれば他に何もいらない」と言い合える、揺るぎない唯一の繋がり。',
        shadowHabit: '寂しいときほど素直に言えず、逆にそっけない態度で相手の反応を試してしまう。',
        compatibleType: '言葉と行動で「あなたが一番大切だ」と真っ直ぐに示してくれる誠実な人',
        dangerType: '誰にでも思わせぶりな態度を取り、距離感を曖昧にする八方美人タイプ',
        secretAdvice: 'あなたの深い愛情は、重荷ではなく最大の才能です。試す代わりに「寂しい」「嬉しい」を素直に一言だけ伝えてみてください。',
      },
    },
  },

  // =========================================================================
  // テーマ 3: 恋愛の深層・沼スキャン
  // =========================================================================
  {
    id: 'love',
    code: 'SCAN-03',
    title: '恋愛の深層・沼スキャン',
    subtitle: '無意識に惹かれる「弱点」と恋のパターンをあばく',
    category: '恋愛心理・執着ポイント',
    duration: '約2分',
    questionCount: 6,
    dangerLevel: 4,
    accent: '#c084fc',
    secondary: '#ff2e88',
    icon: '🥀',
    description:
      'なぜいつも同じタイプの相手に心を揺さぶられるのか？あなたが恋に落ちる無意識のトリガー、心の防御壁が崩れる瞬間、そして密かな弱点をスキャンします。',
    questions: [
      {
        id: 'love-q1',
        prompt: '気になる相手からの返信が丸一日途絶えた。スマホを見ながら、一番先に動く行動は？',
        hesitationInsight: '連絡の空白に対する反応で迷いが出ました。恋において「不安の処理の仕方」にあなたの本質が出ます。',
        options: [
          {
            label: 'モヤモヤを抑えきれず、トーク画面やオンライン状態を何度も見返す',
            scores: { flame: 3 },
            axes: { instinct: 25, desire: 25, empathy: 18, guard: 8, logic: 4 },
          },
          {
            label: '「次に返ってきたら少し時間を空けて返そう」と間合いを測る',
            scores: { strategist: 3 },
            axes: { logic: 24, desire: 18, guard: 18, instinct: 14, empathy: 10 },
          },
          {
            label: '自分の送った文面を読み返し、「重かったかな」と気を揉む',
            scores: { fragile: 3, strategist: 1 },
            axes: { empathy: 22, desire: 20, guard: 18, logic: 12, instinct: 10 },
          },
          {
            label: '通知をミュートして他の用事に没頭し、期待しない姿勢を作る',
            scores: { icewall: 3 },
            axes: { guard: 25, logic: 22, instinct: 10, desire: 12, empathy: 8 },
          },
        ],
      },
      {
        id: 'love-q2',
        prompt: 'どんな瞬間に「あ、この人には敵わない…好きかもしれない」と心が落ちる？',
        hesitationInsight: '恋に落ちるトリガーで手が止まりましたね。あなたが一番抗えない「沼の入り口」がそこです。',
        options: [
          {
            label: '自分が隠していた疲れや本音を、さらっと見抜かれた瞬間',
            scores: { icewall: 3, fragile: 1 },
            axes: { guard: 22, empathy: 22, desire: 18, logic: 14, instinct: 12 },
          },
          {
            label: '普段クールな相手が、自分にだけ見せた無防備な笑顔や弱音',
            scores: { flame: 3, strategist: 1 },
            axes: { desire: 24, instinct: 20, empathy: 20, logic: 10, guard: 10 },
          },
          {
            label: '「どんなあなたでも大丈夫だよ」と無条件に肯定してくれたとき',
            scores: { fragile: 3 },
            axes: { empathy: 25, desire: 22, guard: 16, instinct: 14, logic: 8 },
          },
          {
            label: '何を考えているのか掴めず、少しミステリアスで追いたくなるとき',
            scores: { strategist: 3, flame: 1 },
            axes: { instinct: 22, desire: 22, logic: 18, guard: 12, empathy: 10 },
          },
        ],
      },
      {
        id: 'love-q3',
        prompt: '雨の夜、好きな人と二人きりで傘をさしている。理想の空気感は？',
        hesitationInsight: '親密さの距離感で迷いましたね。近づきたい気持ちと、見透かされる怖さが交錯しています。',
        options: [
          {
            label: '少しからかい合いながら、相手の表情を引き出す軽妙な会話',
            scores: { strategist: 3 },
            axes: { logic: 22, instinct: 18, desire: 18, guard: 14, empathy: 14 },
          },
          {
            label: '他愛もない話をしながら、安心感で心がほどけていく時間',
            scores: { fragile: 3 },
            axes: { empathy: 25, desire: 18, guard: 16, logic: 12, instinct: 10 },
          },
          {
            label: '言葉は少なくていい。肩が触れそうで触れない静かな余白',
            scores: { icewall: 3 },
            axes: { guard: 22, logic: 18, empathy: 18, instinct: 12, desire: 14 },
          },
          {
            label: 'ぐっと引き寄せられて、時間が止まるようなドラマチックな瞬間',
            scores: { flame: 3 },
            axes: { instinct: 25, desire: 25, empathy: 18, guard: 8, logic: 6 },
          },
        ],
      },
      {
        id: 'love-q4',
        prompt: '恋人に「絶対に知られたくない」と思っている自分の秘密の素顔は？',
        hesitationInsight: '恋愛上の弱点で少し考え込みました。そこを突かれると、あなたの心の鎧は一気に剥がれます。',
        options: [
          {
            label: '好きになるほど照れが勝って、素直に甘える言葉が出ない不器用さ',
            scores: { icewall: 3 },
            axes: { guard: 25, logic: 20, empathy: 14, desire: 14, instinct: 8 },
          },
          {
            label: '実はものすごく嫉妬深く、相手の些細な言動に心が燃え上がること',
            scores: { flame: 3, icewall: 1 },
            axes: { desire: 25, instinct: 22, guard: 16, empathy: 14, logic: 8 },
          },
          {
            label: '恋の主導権を手放したくなくて、つい相手の反応を試してしまう癖',
            scores: { strategist: 3 },
            axes: { logic: 25, guard: 20, desire: 18, instinct: 12, empathy: 8 },
          },
          {
            label: '相手の好みに合わせすぎて、自分の希望を言えなくなってしまうこと',
            scores: { fragile: 3 },
            axes: { empathy: 25, guard: 20, desire: 18, logic: 10, instinct: 8 },
          },
        ],
      },
      {
        id: 'love-q5',
        prompt: '恋の熱量がすれ違い始めたと感じたとき、あなたが最後にとる行動は？',
        hesitationInsight: 'すれ違いの予感というテーマで反応が鈍りました。過去の小さな傷がまだ記憶の奥に残っています。',
        options: [
          {
            label: '相手の気持ちの揺れを観察し、流れを逆転させる次の一手を打つ',
            scores: { strategist: 3 },
            axes: { logic: 24, desire: 20, guard: 18, instinct: 14, empathy: 10 },
          },
          {
            label: '傷が深くなる前に、こちらから潔く幕を引いて綺麗に終わらせる',
            scores: { icewall: 3, strategist: 1 },
            axes: { guard: 25, logic: 22, desire: 10, instinct: 10, empathy: 10 },
          },
          {
            label: '相手の負担にならないよう、自分の寂しさを隠して笑顔で待つ',
            scores: { fragile: 3 },
            axes: { empathy: 24, desire: 22, guard: 16, instinct: 12, logic: 8 },
          },
          {
            label: '曖昧なままには耐えられず、真正面から本音をぶつけて確かめる',
            scores: { flame: 3 },
            axes: { instinct: 24, desire: 24, empathy: 16, logic: 12, guard: 8 },
          },
        ],
      },
      {
        id: 'love-q6',
        prompt: 'あなたにとって「愛」を一言でたとえるなら、最も近いイメージは？',
        hesitationInsight: '愛の定義で迷いが出ました。理想と現実のはざまで、あなたなりの答えをずっと探しています。',
        options: [
          {
            label: '嵐の夜でも迷わず帰ってこられる、あたたかい灯台',
            scores: { fragile: 3 },
            axes: { empathy: 25, desire: 20, guard: 16, logic: 12, instinct: 10 },
          },
          {
            label: '理性を焼き尽くすほど、激しく美しい炎',
            scores: { flame: 3 },
            axes: { instinct: 25, desire: 25, empathy: 18, guard: 8, logic: 6 },
          },
          {
            label: '知性とスリルが交錯する、終わらないチェスゲーム',
            scores: { strategist: 3 },
            axes: { logic: 24, instinct: 18, desire: 20, guard: 16, empathy: 10 },
          },
          {
            label: '氷の城の鍵を、たった一人にだけそっと預けること',
            scores: { icewall: 3 },
            axes: { guard: 24, logic: 18, desire: 18, empathy: 16, instinct: 10 },
          },
        ],
      },
    ],
    results: {
      icewall: {
        code: 'LOVE-01',
        title: '難攻不落の氷壁ロマンチスト',
        subtitle: 'THE FROST ROMANTIC',
        accent: '#00f0ff',
        frontFace: '恋に依存しないクールな自立タイプ、追われても簡単になびかない人',
        backFace: '一度心を許したら誰よりも一途で重いくらいに愛してしまうからこそ、壁を厚くしている繊細さ',
        coreReveal:
          'あなたが恋愛で慎重なのは、恋に興味がないからではありません。むしろ逆です。「本気で好きになったら、自分が壊れるほど相手に傾いてしまう」ことを無意識に知っているからこそ、入り口の鍵を厳重にロックしているのです。あなたの壁を笑って飛び越え、嘘のない目で見つめてくる相手が現れたとき、氷は一気に溶け落ちます。',
        truths: [
          '「好き」と言うより先に、相手が本気かどうかを長い時間かけてテストしてしまう',
          'そっけない態度を取っているときほど、実は相手のことで頭がいっぱい',
          '一度信頼を裏切られると、未練があっても二度と元の温度には戻せない',
        ],
        hiddenDesire: '警戒心を全部捨てて、子どものように無防備に甘えられる恋。',
        shadowHabit: '相手が近づきすぎると、無意識に一歩下がって反応を確かめてしまう。',
        compatibleType: 'あなたの沈黙や照れを「拒絶」と勘違いせず、根気強く温め続けてくれる人',
        dangerType: '最初は情熱的にアプローチしておきながら、手に入れた途端に冷める飽き性タイプ',
        secretAdvice: '「好き」を100%確信してから動くのではなく、30%の好意を小さく伝えるだけで、恋の難易度は劇的に下がります。',
      },
      strategist: {
        code: 'LOVE-02',
        title: '恋の心理戦マスター',
        subtitle: 'THE VELVET STRATEGIST',
        accent: '#a855f7',
        frontFace: '余裕があって魅力的、相手の心を掴むのがうまい大人の恋愛体質',
        backFace: '主導権を握っていないと不安で、素直に「負ける恋」ができない不器用な完璧主義',
        coreReveal:
          'あなたは恋愛でも相手の言葉の裏やタイミングを鮮やかに読み解きます。「こう言えば喜ぶ」「ここで引けば追ってくる」が感覚的に分かってしまうため、恋の序盤は圧倒的に有利です。しかしその反面、計算がまったく通じない「純粋すぎる相手」や「自分以上に読めないミステリアスな相手」に出会うと、一気に沼にハマってしまう危うさがあります。',
        truths: [
          '自分が相手を好きになりすぎた瞬間、「負けた気がする」と少し焦る',
          'LINEの返信タイミングや文章の温度感を、無意識に計算している',
          '本当は駆け引きなしで笑い合える関係に、心のどこかで憧れている',
        ],
        hiddenDesire: '自分の計算を全部見抜いたうえで「それでも好きだよ」と笑い飛ばしてくれる相手。',
        shadowHabit: '本命の相手ほど余裕のあるフリをしてしまい、気持ちが伝わりにくくなる。',
        compatibleType: 'あなたの駆け引きに動じず、どっしりと受け止めてくれる器の大きい人',
        dangerType: 'わざと嫉妬を煽ってあなたを沼らせようとする、同族の策士タイプ',
        secretAdvice: '恋愛は勝ち負けではありません。たまには計算を放棄して「会いたい」と素直に言った方が、相手はあなたに深く落ちます。',
      },
      flame: {
        code: 'LOVE-03',
        title: '理性を燃やす情熱の渦',
        subtitle: 'THE CRIMSON FLAME',
        accent: '#ff2e88',
        frontFace: '普段は明るく常識的、恋愛も楽しんでいるように見える華やかな人',
        backFace: '一度スイッチが入ると世界がその人一色になる、激しく純粋な没入型ロマンチスト',
        coreReveal:
          'あなたの恋は「ぬるま湯」では続きません。心が震える瞬間、言葉にならない引力、少しのスリル——そういう圧倒的な熱量に魂が反応します。好きになった相手には惜しみなく愛情を注ぎ、世界を美しく彩る才能がありますが、相手の温度が少しでも下がると、不安と情熱が混ざり合って心が嵐のように揺れ動くことも。',
        truths: [
          '「ちょうどいい妥協の恋」より、傷ついても本気で燃える恋を選んでしまう',
          '好きな人の些細な一言で天国にも地獄にも行けるほど、感受性が豊か',
          '実は誰よりも一途で、本命以外の異性には驚くほど興味が湧かない',
        ],
        hiddenDesire: '同じ熱量でまっすぐにぶつかり合い、お互いを唯一無二に思える情熱的な愛。',
        shadowHabit: '不安になったとき、頭で考える前に衝動的なメッセージや行動を取ってしまう。',
        compatibleType: '感情表現が豊かで、あなたの情熱を真っ向から喜んで受け止めてくれる人',
        dangerType: '気持ちが読めない回避型や、曖昧な関係のまま引き伸ばす優柔不断な人',
        secretAdvice: 'あなたの情熱は相手を照らす最高の光です。ただし恋に100%を注ぎ切らず、自分の世界を20%残しておくと愛は長く輝きます。',
      },
      fragile: {
        code: 'LOVE-04',
        title: '尽くしすぎる硝子の共鳴者',
        subtitle: 'THE GLASS RESONATOR',
        accent: '#38bdf8',
        frontFace: '優しくて気遣い上手、一緒にいると最高に癒やされる理想のパートナー',
        backFace: '見捨てられる恐怖から自分の本音を飲み込み続け、限界で突然心が折れてしまう献身家',
        coreReveal:
          'あなたは恋をすると、相手の喜びが自分の喜びになるほど深く寄り添います。相手の好みに合わせ、機嫌を察し、小さな変化に気づいて支える姿はまるで天使のよう。けれど心の奥には「私が尽くさなければ愛されないかもしれない」という静かな恐れが潜んでいます。我慢のコップが溢れる前に、あなたの心を守る境界線が必要です。',
        truths: [
          '「何でもいいよ」と相手を優先し続けて、自分の本当の希望が言えなくなる',
          '恋人のトーンが少しでも低いと、理由を聞けないまま胸が締めつけられる',
          '尽くしすぎた恋が終わったあと、「もう次は自分を大事にする」と誓うのにまた繰り返す',
        ],
        hiddenDesire: '頑張らなくても、尽くさなくても、「そこにいるだけで愛おしい」と言われる安心感。',
        shadowHabit: '本当は悲しかったことを飲み込んで、笑顔で「気にしてないよ」と言ってしまう。',
        compatibleType: 'あなたの優しさに甘えず、「君はどうしたい？」と毎回丁寧に聞いてくれる人',
        dangerType: '最初は甘い言葉で近づき、次第にあなたの自己肯定感を削ってくるモラハラ気質',
        secretAdvice: '愛される条件は「都合のいい人」でいることではありません。小さな「NO」を言えたとき、本当にあなたを大切にする人だけが残ります。',
      },
    },
  },

  // =========================================================================
  // テーマ 4: 心の限界サインスキャン
  // =========================================================================
  {
    id: 'stress',
    code: 'SCAN-04',
    title: '心の限界サインスキャン',
    subtitle: '無意識に発している「静かなSOS」と防衛反応をあばく',
    category: 'メンタル防衛・ストレス構造',
    duration: '約2分',
    questionCount: 6,
    dangerLevel: 3,
    accent: '#10b981',
    secondary: '#00f0ff',
    icon: '⚡',
    description:
      '「まだ大丈夫」と笑っているうちに、心は密かにサインを出しているもの。あなたがストレスを受けたときに無意識に起動する防衛システムと、本当の回復法を解析します。',
    questions: [
      {
        id: 'stress-q1',
        prompt: 'ひどく疲れた日の帰り道。ふと目に入った風景で、一番心が吸い寄せられるのは？',
        hesitationInsight: '疲労時の無意識イメージで手が止まりましたね。今まさに心が求めている回復の形がそこに表れています。',
        options: [
          {
            label: '高速道路を猛スピードで走り抜ける車の赤いテールランプ',
            scores: { overdrive: 3 },
            axes: { instinct: 22, desire: 20, logic: 18, guard: 14, empathy: 8 },
          },
          {
            label: '深夜まで明かりが灯る、温かい湯気の立つ小さなお店',
            scores: { absorber: 3 },
            axes: { empathy: 24, desire: 18, guard: 16, logic: 10, instinct: 12 },
          },
          {
            label: '高層ビルの上から見下ろす、整然とした幾何学の夜景',
            scores: { rationalizer: 3 },
            axes: { logic: 25, guard: 20, instinct: 10, desire: 14, empathy: 8 },
          },
          {
            label: '月明かりだけが落ちる、音のない真っ暗な湖面',
            scores: { shutdown: 3 },
            axes: { guard: 24, logic: 18, empathy: 14, instinct: 10, desire: 10 },
          },
        ],
      },
      {
        id: 'stress-q2',
        prompt: 'キャパオーバーが近づいているとき、あなたの心や体に一番最初に出やすい「密かなサイン」は？',
        hesitationInsight: '自分の限界サインを思い出すのに少し時間がかかりました。普段から疲れに気づく前に無理を重ねがちです。',
        options: [
          {
            label: '普段なら流せる些細な一言やニュースで、急に目が潤んでしまう',
            scores: { absorber: 3 },
            axes: { empathy: 25, guard: 18, desire: 16, instinct: 14, logic: 6 },
          },
          {
            label: '味覚や感情が薄くなり、好きなことにも「別にいいや」と感じる',
            scores: { shutdown: 3 },
            axes: { guard: 25, logic: 18, empathy: 12, instinct: 10, desire: 8 },
          },
          {
            label: '原因や改善策を脳内で並べ始め、夜になっても思考が止まらない',
            scores: { rationalizer: 3 },
            axes: { logic: 25, guard: 20, desire: 14, instinct: 8, empathy: 10 },
          },
          {
            label: '休めばいいのに、逆に予定やタスクを詰め込んで動き続けてしまう',
            scores: { overdrive: 3 },
            axes: { instinct: 22, desire: 22, logic: 16, guard: 16, empathy: 8 },
          },
        ],
      },
      {
        id: 'stress-q3',
        prompt: '理不尽な叱責や心ない言葉をぶつけられた直後、心の中で自動起動する防衛反応は？',
        hesitationInsight: '理不尽に対する防衛でためらいがありましたね。怒りをそのまま出せず、内側で処理する癖がついています。',
        options: [
          {
            label: '相手の主張の矛盾点を冷静に拾い集め、頭の中で反論を組み立てる',
            scores: { rationalizer: 3 },
            axes: { logic: 25, guard: 18, instinct: 12, desire: 16, empathy: 6 },
          },
          {
            label: '湧き上がる悔しさをそのまま燃料にして、普段以上の勢いで作業に打ち込む',
            scores: { overdrive: 3 },
            axes: { instinct: 24, desire: 24, logic: 14, guard: 14, empathy: 8 },
          },
          {
            label: '耳の奥に膜が張ったように、相手の声を遠い雑音として遮断する',
            scores: { shutdown: 3 },
            axes: { guard: 25, logic: 20, empathy: 8, instinct: 10, desire: 10 },
          },
          {
            label: '相手のイライラを全身で浴びてしまい、胸が苦しくなって縮こまる',
            scores: { absorber: 3 },
            axes: { empathy: 24, guard: 20, desire: 14, logic: 12, instinct: 8 },
          },
        ],
      },
      {
        id: 'stress-q4',
        prompt: '予定が白紙の休日を迎えた朝。心の奥で一番しっくりくる過ごし方は？',
        hesitationInsight: '休息の捉え方で迷いが出ました。心から休むことに、無意識の罪悪感を抱えているかもしれません。',
        options: [
          {
            label: '何もしないと「時間を浪費している」と焦り、気づけば用事を入れてしまう',
            scores: { overdrive: 3 },
            axes: { desire: 22, instinct: 20, logic: 18, guard: 16, empathy: 8 },
          },
          {
            label: '光も音も絞った部屋で、誰とも会話せずひたすら横になって回復する',
            scores: { shutdown: 3 },
            axes: { guard: 24, instinct: 14, logic: 14, empathy: 12, desire: 10 },
          },
          {
            label: 'ほっとする反面、誰かとの穏やかなやり取りがないと少し心細くなる',
            scores: { absorber: 3 },
            axes: { empathy: 24, desire: 20, guard: 14, instinct: 12, logic: 8 },
          },
          {
            label: '散らかったメモや課題をノートに書き出し、頭の中をスッキリ整理する',
            scores: { rationalizer: 3 },
            axes: { logic: 24, guard: 18, desire: 14, instinct: 10, empathy: 10 },
          },
        ],
      },
      {
        id: 'stress-q5',
        prompt: 'もし今のあなたの心を「精密機械のコンディション」に例えるなら、どれに近い？',
        hesitationInsight: '現在地の自己評価で手が止まりました。本当は思っている以上に、心は静かに消耗しています。',
        options: [
          {
            label: 'バックグラウンドで大量のタブが開きっぱなしで、メモリが逼迫している',
            scores: { rationalizer: 3 },
            axes: { logic: 25, guard: 20, desire: 14, instinct: 10, empathy: 10 },
          },
          {
            label: '周囲のノイズまで全部拾ってしまうほど、受信感度が上がりすぎている',
            scores: { absorber: 3 },
            axes: { empathy: 25, guard: 18, desire: 16, instinct: 12, logic: 8 },
          },
          {
            label: '省電力スリープモード常時オン。最低限の出力で淡々と動いている',
            scores: { shutdown: 3 },
            axes: { guard: 24, logic: 18, empathy: 12, instinct: 8, desire: 10 },
          },
          {
            label: '発熱しながらフル回転中。一度止めたら再起動できなくなりそうで怖い',
            scores: { overdrive: 3 },
            axes: { instinct: 24, desire: 22, guard: 16, logic: 14, empathy: 8 },
          },
        ],
      },
      {
        id: 'stress-q6',
        prompt: '今のあなたが「一番かけてほしい言葉」を一つだけ選ぶなら？',
        hesitationInsight: '最後に必要な言葉で迷いが出ましたね。その言葉こそ、今夜あなたが自分自身にかけてあげるべき処方箋です。',
        options: [
          {
            label: '「ずっとよく踏ん張ってきたね。ここでは甘えていいんだよ」',
            scores: { absorber: 3 },
            axes: { empathy: 25, desire: 22, guard: 14, instinct: 14, logic: 6 },
          },
          {
            label: '「全部に結論を出さなくていい。分からないまま眠っても大丈夫」',
            scores: { rationalizer: 3 },
            axes: { logic: 24, guard: 18, empathy: 16, instinct: 12, desire: 10 },
          },
          {
            label: '「立ち止まっても、あなたの価値は1ミリも減らないよ」',
            scores: { overdrive: 3 },
            axes: { desire: 22, guard: 18, logic: 16, instinct: 16, empathy: 14 },
          },
          {
            label: '「今日は返事も笑顔もお休み。静かな場所でただ息をしていていいよ」',
            scores: { shutdown: 3 },
            axes: { guard: 24, empathy: 18, logic: 12, instinct: 12, desire: 12 },
          },
        ],
      },
    ],
    results: {
      shutdown: {
        code: 'SOS-01',
        title: '静音シャットダウン防衛型',
        subtitle: 'SILENT SHUTDOWN',
        accent: '#00f0ff',
        frontFace: 'ストレスに強そうで、どんなときも淡々と安定している人',
        backFace: '限界を超える前に感情のブレーカーを落として「無感覚」になることで自分を守る繊細な構造',
        coreReveal:
          'あなたは苦しいときに泣き叫んだり暴れたりせず、静かに「心の電源を落とす」ことでダメージをやり過ごします。周囲からは「落ち着いている」「タフだ」と誤解されがちですが、実は「何も感じない」「連絡を返す気力がゼロ」になったときこそが最大の危険信号。心が必死にあなたを守ってスリープモードに入っているサインです。',
        truths: [
          '本当にしんどいときほど、誰にも相談せず一人ですべてを抱えて黙り込む',
          '心身の疲労が蓄積しても、自分自身の感覚が麻痺して限界に気づきにくい',
          '外部からの刺激（音・光・SNS・人の会話）を遮断するだけで回復速度が劇的に上がる',
        ],
        hiddenDesire: '何の刺激も要求も飛んでこない、静かで真っ暗な完全休養。',
        shadowHabit: '限界に近づくと、好きだった趣味や音楽にすら急に無関心になる。',
        compatibleType: '詮索せず、隣で静かに温かいお茶を置いてくれるような穏やかな人',
        dangerType: '「元気出して！」「もっと話して！」と善意でぐいぐい踏み込んでくる人',
        secretAdvice: '感情が薄くなってきたら「スマホ断ち＋1時間早く寝る」を最優先に。言葉にする必要はありません、まず感覚を休ませてください。',
      },
      absorber: {
        code: 'SOS-02',
        title: '感情スポンジ共鳴型',
        subtitle: 'EMPATHY SPONGE',
        accent: '#10b981',
        frontFace: '優しくて聞き上手、周囲の人の悩みを自然と引き受けてしまう癒やし手',
        backFace: '他人の不機嫌や悲しみまで自分のものとして吸い込み、心の容量が真っ先にパンクする高感受性',
        coreReveal:
          'あなたの心は高性能なアンテナのように、同じ空間にいる人のイライラや落ち込みを瞬時にキャッチしてしまいます。誰かがため息をついただけで胸が重くなり、気づけば他人の感情のゴミ箱になってしまっていることも。あなたが感じている疲れの半分以上は、実は「あなたのものではなく、誰かから預かってしまった疲れ」です。',
        truths: [
          '人混みや愚痴の多い場にいると、肉体労働をした以上にぐったり疲れる',
          '「相手が傷つかないように」と配慮しすぎて、自分の本音を後回しにしがち',
          '誰かに優しくされた瞬間、張り詰めていた糸が切れて涙が溢れやすい',
        ],
        hiddenDesire: '他人の機嫌を一切気にせず、自分の感情だけをのびのびと味わうこと。',
        shadowHabit: '周囲にピリピリした空気があると、無意識に自分の肩に力を入れて緊張し続ける。',
        compatibleType: '自分の機嫌を自分で取れる、明るくてカラッとした安定感のある人',
        dangerType: '愚痴や不満を延々と吐き出し続ける、依存心の強いネガティブ体質',
        secretAdvice: '誰かの不機嫌を感じたら、心の中で「これは私の荷物じゃない」と3回唱えてみてください。境界線を引くことは冷たさではありません。',
      },
      overdrive: {
        code: 'SOS-03',
        title: '暴走アクセル・オーバードライブ型',
        subtitle: 'HYPER OVERDRIVE',
        accent: '#f59e0b',
        frontFace: 'エネルギッシュで行動力抜群、常に前へ進み続ける頼もしい努力家',
        backFace: '立ち止まると不安や空虚感に飲み込まれそうで、限界でもアクセルを踏み続けてしまう戦士',
        coreReveal:
          'あなたはストレスを感じるほど、休むのではなく「もっと動く」「もっと成果を出す」ことで不安を打ち消そうとします。走り続けている間は強い自分を感じられるため、周囲もあなた自身も疲労に気づきにくいのが最大の罠。しかしエンジンは確実に過熱しており、ある日突然バッテリーがゼロになって動けなくなるリスクを抱えています。',
        truths: [
          '「何もしない休日」に、リラックスするどころか謎の焦りや罪悪感を覚える',
          '予定が空いていると、つい何かタスクや約束で埋めてしまいたくなる',
          '成果を出していない自分には価値がない、という厳しい採点基準が心にある',
        ],
        hiddenDesire: '何の成果も出さず、ただだらけていても許される心からの安心。',
        shadowHabit: '疲れているのに深夜までスマホや作業を手放せず、脳を酷使し続ける。',
        compatibleType: '「今日はもう強制終了！」と笑いながらブレーキをかけてくれる人',
        dangerType: '「もっとできるはず」とあなたの頑張りを際限なく煽り続ける環境や人',
        secretAdvice: '「何もしない時間」をサボりではなく「最高性能を維持するための戦略的メンテナンス」と定義し直してください。',
      },
      rationalizer: {
        code: 'SOS-04',
        title: '思考ループ過熱アナライザー型',
        subtitle: 'OVERHEAT ANALYZER',
        accent: '#a855f7',
        frontFace: '知的で論理的、感情に流されず問題を分析できるクールな頭脳派',
        backFace: '不安を「理解」で消そうとして脳内会議が24時間止まらず、眠りまで浅くなる思考過多タイプ',
        coreReveal:
          'あなたは心が傷ついたとき、「悲しい」「怖い」と感じる前に、すぐさま頭の中で「なぜこうなったのか」「どうすれば防げたのか」と分析を始めます。論理で武装することで感情の痛みを和らげようとする賢い防衛ですが、答えのない人間関係や未来の不安に対して思考が無限ループに入り、脳のメモリを焼き切ってしまいがちです。',
        truths: [
          'ベッドに入ってから、数年前の失敗やもしものシミュレーションが止まらなくなる',
          '感情をそのまま吐き出すのが苦手で、つい「正論」や「分析」に言い換えてしまう',
          '頭はフル回転しているのに、体の疲れや空腹に気づくのが遅れがち',
        ],
        hiddenDesire: '思考のノイズが完全に消え、ただ「今ここ」の心地よさに浸れる静寂。',
        shadowHabit: '解決策が見つかるまで、同じ悩みを頭の中で何十回もリプレイしてしまう。',
        compatibleType: '理屈抜きで「まあ美味しいものでも食べよう！」と体感覚へ戻してくれる人',
        dangerType: '曖昧な発言であなたに深読みさせ続ける、コミュニケーション不足な相手',
        secretAdvice: '考えが止まらない夜は、頭で解決せず「紙に3行だけ書き出して閉じる」か「熱いシャワー・ストレッチ」で体へ意識を下ろしてください。',
      },
    },
  },
];

export function getTestById(id) {
  return PSYCH_TESTS.find((t) => t.id === id) || null;
}
