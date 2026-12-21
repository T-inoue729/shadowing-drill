// 日常会話シャドーイング（オリジナル例文）。t=英文 j=意味 ph=場面 pts=[[注目する語句,音の目安]] e=解説
// 例文の追加：下の DATA に {id,ph,t,j,pts,e} を1行足すだけ。pts の語句は t に出てくる並びのまま書く。
const RULES=[
['連結','語末の子音＋次の語頭の母音がつながる。pick it up → ピキラップ。語の切れ目ではなく、かたまりで聞く・言う。'],
['脱落','語末の t / d / h などが弱く消える。last night → ラスナイ、tell him → テリム。'],
['フラップT','母音にはさまれた t がラ行のような音になる。get it → ゲリット。'],
['弱形・縮約','to / for / of / have などが弱くなる。want to → wanna。内容語を強く、機能語は弱く短く。'],
['同化','d / t のあとに you が来ると「ジュ」「チュ」になる。did you → ディジュ、meet you → ミーチュ。']];
const DATA=[
{id:'a1',ph:'あいさつ',t:"How have you been lately?",j:"最近どうしてた？",pts:[["have you","ハヴュー（v が弱く you へ）"],["been lately","ビンレイトリー（been は弱く「ビン」）"]],e:"been は弱形で「ビン」。How と lately を強めに、間は軽く流す。"},
{id:'a2',ph:'あいさつ',t:"Nice to meet you. I've heard a lot about you.",j:"はじめまして。お噂はかねがね。",pts:[["meet you","ミーチュ（t＋y→チュ）"],["heard a","ハーダ（d と a が連結）"],["lot about","ラッタバウト（t がつながりラ行に）"]],e:"heard a lot about you は一息で「ハーダラッタバウチュー」。"},
{id:'m1',ph:'道案内',t:"Could you tell me how to get to the station?",j:"駅への行き方を教えていただけますか。",pts:[["could you","クジュ（d＋y→ジュ）"],["tell me","テルミー（l と m がつながる）"],["get to","ゲットゥ／ゲル（t が弱まる）"]],e:"Could you と tell me を滑らかに。to は弱く短く。"},
{id:'m2',ph:'道案内',t:"Go straight and turn left at the second corner.",j:"まっすぐ行って、2つ目の角を左です。",pts:[["straight and","ストレイッタン（t が弱く and とつながる）"],["turn left","ターンレフ（left の t が弱い）"],["left at","レフタット（連結）"]],e:"and は弱く「ン」。左の left の末尾 t はほぼ聞こえない。"},
{id:'s1',ph:'買い物',t:"How much is this one?",j:"これはいくらですか。",pts:[["much is","マチィズ（連結）"],["this one","ディスワン（s と w がつながる）"]],e:"How much is は「ハウマッチィズ」と一気に。"},
{id:'s2',ph:'買い物',t:"Do you have this in a larger size?",j:"これの大きいサイズはありますか。",pts:[["do you","ドゥユ→ジュ（d＋y が融合）"],["have this","ハヴディス（v が弱い）"],["in a","イナ（n と a が連結）"]],e:"have this in a は「ハヴディスィナ」のように1つのかたまり。"},
{id:'r1',ph:'レストラン',t:"I'd like to have the chicken, please.",j:"チキンをお願いします。",pts:[["i'd like","アイドライク（d と like がつながる）"],["like to","ライクトゥ（k の破裂を軽く）"],["have the","ハヴザ（v が弱い）"]],e:"I'd like to は「アイドライクトゥ」。to は弱く。"},
{id:'r2',ph:'レストラン',t:"Can I have a glass of water?",j:"お水をいただけますか。",pts:[["can i","キャナイ（n と i が連結）"],["have a","ハヴァ（連結）"],["glass of","グラッサヴ（of は弱く）"]],e:"Can I have a は「キャナイハヴァ」と一息。"},
{id:'r3',ph:'レストラン',t:"Could we get the check, please?",j:"お会計をお願いします。",pts:[["could we","クッドゥウィ（d が弱い）"],["get the","ゲッザ（t が弱まる）"],["check please","チェックプリーズ（k の破裂を軽く）"]],e:"get the の t はほぼ脱落して「ゲッザ」。"},
{id:'p1',ph:'約束・電話',t:"What time do you want to meet?",j:"何時に会いたい？",pts:[["what time","ワッタイム（t が脱落＋連結）"],["do you","ドゥユ→ジュ"],["want to","ワナ（want to → wanna）"]],e:"What time do you want to は「ワッタイムジュワナ」。"},
{id:'p2',ph:'約束・電話',t:"I'm sorry, I can't make it on Friday.",j:"ごめん、金曜は行けないんだ。",pts:[["can't make","キャンメイク（t 脱落）"],["make it","メイキット（連結）"],["it on","イロン（t がラ行に）"]],e:"can't の t は聞こえにくい。長く強い「キャーン」で否定とわかる。"},
{id:'p3',ph:'約束・電話',t:"Let me call you back in ten minutes.",j:"10分後に折り返します。",pts:[["let me","レッミー（t が弱い）"],["call you","コーリュー（連結）"],["back in","バッキン（連結）"]],e:"Let me は「レッミー」、call you back in は一息に。"}
];
