// Phrases by situation. One line each: phrase | how it sounds | meaning (when it differs from the shared one) | note
// In the phrase, spaces separate the words that get marked. {元気/げんき} lists accepted forms; the first is shown.
// Saved progress uses the line number, so add new lines at the end of a group and never reorder.
import { compile, compilePlain, normalize, bare } from './match.js';
export const SITUATIONS = [
  { id: 'greet', name: 'Greetings', blurb: 'Meeting people and saying goodbye.', mean: ['Hello', 'Good morning', 'How are you?', 'I’m fine, thank you.', 'Nice to meet you.', 'What’s your name?', 'My name is …', 'See you tomorrow.', 'Goodbye'] },
  { id: 'basics', name: 'Getting by', blurb: 'Small words that keep a conversation going.', mean: ['Yes', 'No', 'Please', 'Thank you', 'You’re welcome', 'Excuse me', 'I’m sorry', 'I don’t understand.', 'Please speak more slowly.', 'One more time, please.'] },
  { id: 'food', name: 'Ordering food', blurb: 'From finding a table to paying the bill.', mean: ['A table for two, please.', 'The menu, please.', 'What do you recommend?', 'I’ll have this one, please.', 'Water, please.', 'I don’t eat meat.', 'It’s delicious.', 'The bill, please.'] },
  { id: 'travel', name: 'Getting around', blurb: 'Asking the way, buying a ticket, taking a taxi.', mean: ['Where is the restroom?', 'How much is it?', 'Where is the train station?', 'One ticket, please.', 'What time does it leave?', 'Please take me to this address.', 'I’m lost.', 'Is it far from here?'] },
  { id: 'family', name: 'Family', blurb: 'Talking with and about the people at home.', mean: ['This is my mother.', 'I have two children.', 'Do you have any brothers or sisters?', 'My father is a doctor.', 'My mother cooks well.', 'My grandmother lives in the countryside.', 'Have you eaten?', 'I miss you.', 'I love you.'] },
  { id: 'help', name: 'Emergencies', blurb: 'Short phrases worth knowing before you need them.', mean: ['Help!', 'Please call an ambulance.', 'Please call the police.', 'I need a doctor.', 'It hurts here.', 'I’m allergic to peanuts.', 'I lost my passport.', 'Where is the pharmacy?'] },
];
const RAW = {
  es: {
    greet: `Hola
Buenos días
¿Cómo estás?||How are you? (to a friend)|To someone older or a stranger: ¿Cómo está?
Estoy bien, gracias.
Mucho gusto.
¿Cómo te llamas?||What’s your name? (to a friend)
Me llamo Ana.||My name is Ana.
Hasta mañana.
Adiós`,
    basics: `Sí
No
Por favor
Gracias
De nada
Disculpe.
Lo siento.
No entiendo.
Más despacio, por favor.||More slowly, please.
Otra vez, por favor.`,
    food: `Una mesa para dos, por favor.
La carta, por favor.|||In much of Latin America people ask for el menú.
¿Qué me recomienda?
Quisiera {este/esto}, por favor.
Agua, por favor.
No como carne.
Está muy rico.
La cuenta, por favor.`,
    travel: `¿Dónde está el baño?
¿Cuánto cuesta?
¿Dónde está la estación de tren?
Un {billete/boleto}, por favor.|||Billete is used in Spain. In Mexico and much of Latin America say boleto.
¿A qué hora sale?
Lléveme a esta dirección, por favor.
Estoy {perdido/perdida}.|||A woman says perdida. Both are accepted.
¿Está lejos de aquí?`,
    family: `Te presento a mi madre.||Let me introduce my mother.
Tengo dos hijos.
¿Tienes hermanos?
Mi padre es médico.
Mi madre cocina muy bien.
Mi abuela vive en el campo.
¿Ya has comido?
Te echo de menos.|||Used in Spain. In Latin America people say te extraño.
Te quiero.`,
    help: `¡Ayuda!
Llame a una ambulancia, por favor.
Llame a la policía, por favor.
Necesito un médico.
Me duele aquí.
Soy {alérgico/alérgica} al {cacahuete/cacahuate/maní}.|||A woman says alérgica. Peanut is cacahuate in Mexico and maní in much of South America. All are accepted.
He perdido el pasaporte.
¿Dónde está la farmacia?`,
  },
  zh: {
    greet: `你好|nǐ hǎo
早上 好|zǎoshang hǎo
你 好 吗？|nǐ hǎo ma?
我 很好， 谢谢。|wǒ hěn hǎo, xièxie
很 高兴 认识 你。|hěn gāoxìng rènshi nǐ
你 叫 什么 名字？|nǐ jiào shénme míngzi?
我 叫 {小明/晓明}。|wǒ jiào Xiǎomíng|My name is Xiaoming.
明天 见。|míngtiān jiàn
再见|zàijiàn`,
    basics: `是|shì||Chinese often answers by repeating the verb. 是 means “it is”.
不是|bú shì|No, it isn’t|不 (bù) on its own means “not”.
请|qǐng
谢谢|xièxie
不客气|bú kèqi
请问|qǐngwèn|Excuse me, may I ask …
对不起|duìbuqǐ
我 不懂。|wǒ bù dǒng
请 说 慢 一点。|qǐng shuō màn yìdiǎn
请 再说 一遍。|qǐng zài shuō yí biàn|Please say it one more time.`,
    food: `两位， 谢谢。|liǎng wèi, xièxie|Two people, thank you.
请 给我 菜单。|qǐng gěi wǒ càidān
你 推荐 什么？|nǐ tuījiàn shénme?
我 要 这个。|wǒ yào zhège|I’d like this one.
请 给我 一杯 水。|qǐng gěi wǒ yì bēi shuǐ|A glass of water, please.
我 不吃 肉。|wǒ bù chī ròu
很 好吃。|hěn hǎochī
买单， 谢谢。|mǎidān, xièxie`,
    travel: `洗手间 在 哪里？|xǐshǒujiān zài nǎlǐ?
多少 钱？|duōshao qián?
火车站 在 哪里？|huǒchēzhàn zài nǎlǐ?
我 要 一张 票。|wǒ yào yì zhāng piào|I’d like one ticket.
几点 出发？|jǐ diǎn chūfā?
请 送我 到 这个 地址。|qǐng sòng wǒ dào zhège dìzhǐ
我 迷路 了。|wǒ mílù le
离 这里 远 吗？|lí zhèlǐ yuǎn ma?`,
    family: `这是 我 妈妈。|zhè shì wǒ māma
我 有 两个 孩子。|wǒ yǒu liǎng ge háizi
你 有 兄弟 姐妹 吗？|nǐ yǒu xiōngdì jiěmèi ma?
我 爸爸 是 医生。|wǒ bàba shì yīshēng
我 妈妈 做饭 很 好吃。|wǒ māma zuòfàn hěn hǎochī
我 奶奶 住在 乡下。|wǒ nǎinai zhù zài xiāngxia||奶奶 is your father’s mother. Your mother’s mother is 外婆 (wàipó) or 姥姥 (lǎolao).
你 吃饭 了 吗？|nǐ chīfàn le ma?
我 想 你。|wǒ xiǎng nǐ
我 爱 你。|wǒ ài nǐ`,
    help: `救命！|jiùmìng!
请 叫 救护车。|qǐng jiào jiùhùchē
请 报警。|qǐng bàojǐng
我 需要 看 医生。|wǒ xūyào kàn yīshēng|I need to see a doctor.
这里 疼。|zhèlǐ téng
我 对 花生 过敏。|wǒ duì huāshēng guòmǐn
我的 护照 丢 了。|wǒ de hùzhào diū le
药店 在 哪里？|yàodiàn zài nǎlǐ?`,
  },
  ja: {
    greet: `こんにちは|konnichiwa
おはよう ございます|ohayō gozaimasu
お{元気/げんき} ですか？|ogenki desu ka?
{元気/げんき}です。 ありがとう ございます。|genki desu. arigatō gozaimasu
{はじめまして/初めまして/始めまして}。|hajimemashite
お{名前/なまえ}は {何/なん/なに}ですか？|onamae wa nan desu ka?
{田中/たなか} です。|Tanaka desu|I’m Tanaka.
また {明日/あした}。|mata ashita
さようなら|sayōnara||Quite final. Friends usually say じゃあ、また (jā, mata).`,
    basics: `はい|hai
いいえ|iie
お{願/ねが}い します|onegai shimasu|Please (asking for something)
ありがとう|arigatō
どう いたしまして|dō itashimashite
すみません|sumimasen
ごめんなさい|gomen nasai
わかりません|wakarimasen
ゆっくり {話/はな}して ください|yukkuri hanashite kudasai
もう {一度/いちど} お{願/ねが}い します|mō ichido onegai shimasu`,
    food: `{二人/ふたり} です。|futari desu|There are two of us.
メニューを お{願/ねが}い します。|menyū o onegai shimasu
{おすすめ/お勧め/オススメ}は {何/なん/なに}ですか？|osusume wa nan desu ka?
これを ください。|kore o kudasai
お{水/みず}を ください。|omizu o kudasai
{肉/にく}は {食/た}べません。|niku wa tabemasen
おいしい です。|oishii desu
お{会計/かいけい}を お{願/ねが}い します。|okaikei o onegai shimasu`,
    travel: `トイレは どこですか？|toire wa doko desu ka?
いくら ですか？|ikura desu ka?
{駅/えき}は どこですか？|eki wa doko desu ka?|Where is the station?
{切符/きっぷ}を {一枚/いちまい} ください。|kippu o ichimai kudasai
{何時/なんじ}に {出/で}ますか？|nanji ni demasu ka?
この {住所/じゅうしょ}まで お{願/ねが}い します。|kono jūsho made onegai shimasu|To this address, please.
{道/みち}に {迷/まよ}いました。|michi ni mayoimashita
ここから {遠/とお}い ですか？|koko kara tōi desu ka?`,
    family: `こちらは {母/はは} です。|kochira wa haha desu
{子ども/こども}が {二人/ふたり} います。|kodomo ga futari imasu
{兄弟/きょうだい}は いますか？|kyōdai wa imasu ka?
{父/ちち}は {医者/いしゃ} です。|chichi wa isha desu
{母/はは}は {料理/りょうり}が {上手/じょうず} です。|haha wa ryōri ga jōzu desu
{祖母/そぼ}は {田舎/いなか}に {住/す}んで います。|sobo wa inaka ni sunde imasu
{ご飯/ごはん} {食/た}べた？|gohan tabeta?|Have you eaten? (casual)
{会/あ/逢}いたい です。|aitai desu|I want to see you.|The closest everyday phrase to “I miss you”.
{大好/だいす}き です。|daisuki desu|I love you. / I like you a lot.`,
    help: `{助/たす}けて！|tasukete!
{救急車/きゅうきゅうしゃ}を {呼/よ}んで ください。|kyūkyūsha o yonde kudasai
{警察/けいさつ}を {呼/よ}んで ください。|keisatsu o yonde kudasai
お{医者/いしゃ}さんに {診/み/見}て もらいたい です。|oishasan ni mite moraitai desu|I’d like to be seen by a doctor.
ここが {痛/いた}い です。|koko ga itai desu
ピーナッツ アレルギー です。|pīnattsu arerugī desu|I have a peanut allergy.
パスポートを {なく/無く/失く/亡く}しました。|pasupōto o nakushimashita
{薬局/やっきょく}は どこですか？|yakkyoku wa doko desu ka?`,
  },
  ko: {
    greet: `안녕하세요|annyeonghaseyo
좋은 아침이에요|joeun achimieyo||안녕하세요 is the more usual greeting at any time of day.
잘 지내세요?|jal jinaeseyo?
잘 지내요. 감사합니다.|jal jinaeyo. gamsahamnida
만나서 반가워요.|mannaseo bangawoyo
이름이 뭐예요?|ireumi mwoyeyo?
저는 민수예요.|jeoneun Minsuyeyo|I’m Minsu.
내일 봐요.|naeil bwayo
안녕히 가세요|annyeonghi gaseyo|Goodbye (to someone leaving)|If you are the one leaving, say 안녕히 계세요 (annyeonghi gyeseyo).`,
    basics: `네|ne
아니요|aniyo
부탁해요|butakaeyo|Please (asking a favor)|When asking for a thing, add 주세요 (juseyo) after it.
감사합니다|gamsahamnida
천만에요|cheonmaneyo||A little formal. People often say 아니에요 (anieyo), “it’s nothing”.
실례합니다|sillyehamnida||To call a waiter, say 저기요 (jeogiyo).
죄송합니다|joesonghamnida
이해가 안 돼요.|ihaega an dwaeyo
천천히 말해 주세요.|cheoncheonhi malhae juseyo
다시 한번 말해 주세요.|dasi hanbeon malhae juseyo|Please say it one more time.`,
    food: `두 명이에요.|du myeongieyo|There are two of us.
메뉴판 주세요.|menyupan juseyo
뭐가 맛있어요?|mwoga masisseoyo?|What’s good here?
이거 주세요.|igeo juseyo
물 주세요.|mul juseyo
저는 고기를 안 먹어요.|jeoneun gogireul an meogeoyo
맛있어요.|masisseoyo
계산해 주세요.|gyesanhae juseyo`,
    travel: `화장실이 어디예요?|hwajangsiri eodiyeyo?
얼마예요?|eolmayeyo?
기차역이 어디예요?|gichayeogi eodiyeyo?
표 한 장 주세요.|pyo han jang juseyo
몇 시에 출발해요?|myeot sie chulbalhaeyo?
이 주소로 가 주세요.|i jusoro ga juseyo
길을 잃었어요.|gireul ireosseoyo
여기서 멀어요?|yeogiseo meoreoyo?`,
    family: `저희 어머니세요.|jeohui eomeoniseyo
아이가 둘 있어요.|aiga dul isseoyo
형제자매가 있어요?|hyeongjejamaega isseoyo?
저희 아버지는 의사세요.|jeohui abeojineun uisaseyo
어머니는 요리를 잘하세요.|eomeonineun yorireul jalhaseyo
할머니는 시골에 사세요.|halmeonineun sigore saseyo
밥 먹었어요?|bap meogeosseoyo?
보고 싶어요.|bogo sipeoyo
사랑해요.|saranghaeyo`,
    help: `도와주세요!|dowajuseyo!
구급차를 불러 주세요.|gugeupchareul bulleo juseyo
경찰을 불러 주세요.|gyeongchareul bulleo juseyo
병원에 가야 해요.|byeongwone gaya haeyo|I need to go to a doctor.
여기가 아파요.|yeogiga apayo
땅콩 {알레르기/알러지}가 있어요.|ttangkong allereugiga isseoyo
여권을 잃어버렸어요.|yeogwoneul ireobeoryeosseoyo
약국이 어디예요?|yakgugi eodiyeyo?`,
  },
  vi: {
    greet: `Xin chào
Chào buổi sáng
Bạn có khỏe không?
Tôi khỏe, {cảm/cám} ơn.
Rất vui được gặp bạn.
Bạn tên là gì?
Tôi tên là Lan.||My name is Lan.
Hẹn gặp lại ngày mai.
Tạm biệt`,
    basics: `Vâng|||Common in the north. In the south people say dạ.
Không
Làm ơn
{Cảm/Cám} ơn
Không có gì
Xin lỗi, cho tôi hỏi.||Excuse me, may I ask …
Xin lỗi
Tôi không hiểu.
Làm ơn nói chậm lại.
Làm ơn nói lại lần nữa.||Please say it again.`,
    food: `Cho tôi bàn hai người.
Cho tôi xem thực đơn.||Please show me the menu.
Ở đây có món gì ngon?||What’s good here?
Cho tôi món này.
Cho tôi một ly nước.||A glass of water, please.|In the north a glass is cốc.
Tôi không ăn thịt.
Ngon quá!
Tính tiền giúp tôi.`,
    travel: `Nhà vệ sinh ở đâu?
Cái này bao nhiêu tiền?
Nhà ga ở đâu?
Cho tôi một vé.
Mấy giờ khởi hành?
Cho tôi đến địa chỉ này.
Tôi bị lạc đường.
Chỗ đó có xa không?||Is that place far?`,
    family: `Ba tôi là bác sĩ.||My father is a doctor.|Ba is used in the south and center. In the north, father is bố.
Mẹ tôi nấu ăn ngon.||My mother cooks well.
Anh tôi học ở đại học.||My older brother studies at university.
Chị tôi mua sách mới.||My older sister buys new books.
Em tôi thích chơi đá banh.||My younger sibling likes to play soccer.|In the north, soccer is đá bóng.
Ông tôi ở quê.||My grandfather lives in the countryside.
Bà tôi trồng hoa.||My grandmother grows flowers.
Chú tôi làm kỹ sư.||My uncle is an engineer.|Chú is your father’s younger brother.
Cô tôi dạy tiếng Anh.||My aunt teaches English.|Cô is your father’s sister.
Bác tôi thích cái mới.||My uncle likes new things.|Bác is an aunt or uncle older than your parent.
Đây là mẹ tôi.||This is my mother.
Tôi có hai con.||I have two children.
Bạn có anh chị em không?||Do you have any brothers or sisters?
Bạn ăn cơm chưa?||Have you eaten?
Con nhớ bà.||I miss you, Grandma.|Con is how you refer to yourself when speaking to a parent or grandparent.
Con thương bà.||I love you, Grandma.|Thương is a warm word for love between family, common in the south.`,
    help: `Cứu tôi với!
Làm ơn gọi xe cấp cứu.
Làm ơn gọi cảnh sát.
Tôi cần gặp bác sĩ.||I need to see a doctor.
Tôi bị đau ở đây.
Tôi bị dị ứng {đậu phộng/lạc}.|||In the north, peanut is lạc. Both are accepted.
Tôi bị mất hộ chiếu.
Nhà thuốc ở đâu?`,
  },
  en: {
    greet: `Hello||A greeting for any time of day.
Good morning||Used until about noon.
How are you?||A friendly question. A short answer is expected.
I’m fine, thank you.||The usual polite answer.
Nice to meet you.||For the first time you meet someone.
What’s your name?||Asking someone’s name.
My name is Anna.||Telling someone your name.
See you tomorrow.||When you will meet again the next day.
Goodbye||Friends often just say “Bye”.`,
    basics: `Yes||To agree.
No||To refuse or disagree. “No, thank you” is softer.
Please||Makes a request polite.
Thank you||“Thanks” is less formal.
You’re welcome.||The answer to “thank you”.
Excuse me.||To get attention or to pass someone.
I’m sorry.||To apologize.
I don’t understand.||When something isn’t clear.
Please speak more slowly.||When someone talks too fast.
One more time, please.||To hear something again.`,
    food: `A table for two, please.||When you arrive at a restaurant.
The menu, please.||To see what they serve.
What do you recommend?||To ask for a suggestion.
I’ll have this one, please.||While pointing at the menu.
Water, please.||To ask for water.
I don’t eat meat.||To explain what you eat.
It’s delicious.||To praise the food.
The {check/bill}, please.||To pay. In the UK say “the bill”.`,
    travel: `Where is the restroom?||In the UK, ask for the toilet.
How much is it?||To ask the price.
Where is the train station?||To ask the way.
One ticket, please.||To buy a ticket.
What time does it leave?||About a train, bus or plane.
Please take me to this address.||To a taxi driver, showing the address.
I’m lost.||When you can’t find your way.
Is it far from here?||To decide whether to walk.`,
    family: `This is my mother.||To introduce her.
I have two children.||About your family.
Do you have any brothers or sisters?||A common friendly question.
My father is a doctor.||About someone’s job.
My mother cooks well.||To praise her cooking.
My grandmother lives in the countryside.||About where someone lives.
Have you eaten?||A caring question near mealtime.
I miss you.||To someone who is far away.
I love you.||To family or a partner.`,
    help: `Help!||To get attention fast.
Please call an ambulance.||For a medical emergency.
Please call the police.||For a crime or danger.
I need a doctor.||When you are ill or hurt.
It hurts here.||While pointing to the place.
I’m allergic to peanuts.||Tell this to restaurants and doctors.
I lost my passport.||At a police station or embassy.
Where is the pharmacy?||To buy medicine.`,
  },
};
/** { id, lang, sit, text, tokens, sound, mean, note } */
export const PHRASES = Object.entries(RAW).flatMap(([lang, groups]) => SITUATIONS.flatMap(s => groups[s.id].split('\n').map((line, i) => {
  const [src, sound = '', mean = '', note = ''] = line.split('|'); return { id: `${lang}-${s.id}-${i + 1}`, lang, sit: s.id, ...compile(src, lang), sound, mean: mean || s.mean[i], note };
})));
const BY_ID = new Map(PHRASES.map(p => [p.id, p]));
const BY_TEXT = new Map(PHRASES.map(p => [p.lang + normalize(p.text, p.lang), p]));
export const phraseById = id => BY_ID.get(id);
export const phrasesOf = (lang, sit) => PHRASES.filter(p => p.lang === lang && (!sit || p.sit === sit));
/** Accepted forms of a single word, taken from the phrase it came from when that is known. */
export const acceptFor = (lang, text) => { for (const p of PHRASES) if (p.lang === lang) for (const t of p.tokens) if (bare(t.text) === text) return t.accept; return [text]; };
export const ownId = (lang, text) => `x:${lang}:${text}`;
/** A phrase from a personal or shared list, in the same shape. Known phrases bring their accepted forms along. */
export function own({ t, m = '', r = '' }, lang) {
  const known = BY_TEXT.get(lang + normalize(t, lang)), base = known?.text === t ? { text: t, tokens: known.tokens } : compilePlain(t, lang);
  return { id: ownId(lang, t), lang, sit: 'own', ...base, sound: r, mean: m, note: '', whole: lang === 'ja' && /[\u3040-\u30ff\u4e00-\u9fff]/.test(r) ? [r] : [] };
}
