// ✏️ 여기만 수정하면 사이트 내용이 바뀌어요.

export const SITE = {
  artistName: "여진",
  siteTitle: "YEOJIN'S CHRISTMAS TREE", // 메인 화면 큰 제목
  // 배경음악: 노래 파일(mp3)을 다른 파일들과 같은 곳(폴더 없이)에 bgm.mp3 이름으로 올려요. (10MB 이하 권장)
  // 파일이 없으면 소리 없이 동작하고, 있으면 반복 재생돼요.
  bgm: { src: "bgm.mp3", volume: 0.2 },
  // 음원 카드 (이모지, 제목, 음원 사이트 주소) — 실제 링크로 바꿔주세요
  musicCards: [
    { emoji: "🎄", title: "My Christmas", url: "https://youtu.be/4wraH8bni7g" },
    { emoji: "🎁", title: "11/11", url: "https://youtu.be/n7bzx-BKszA" },
  ],
  // 편지를 쓸 때마다 이 중 하나가 랜덤으로 보여요.
  // 손글씨 사진(PNG)은 파일명으로 적어요. 사진 파일은 다른 파일들과 같은 곳(저장소 맨 위)에 올려요.
  // 글자 메시지를 섞어 써도 돼요 (줄바꿈은 \n).
  randomMessages: ["m1.PNG", "m2.PNG", "m3.PNG", "m4.PNG", "m5.PNG"],

  // 편지지 = 트리에 달리는 장식 (일러스트는 app.js의 ICONS)
  papers: [
    { id: "snow", name: "눈꽃" },
    { id: "gift", name: "선물" },
    { id: "ribbon", name: "리본" },
    { id: "sock", name: "양말" },
  ],

  maxNickname: 20,
  maxContent: 1000,
};

// 🌐 화면 문구 (한국어 / 영어). 줄바꿈은 \n 이에요.
export const TEXT = {
  ko: {
    sub: "BOO 여러분의 편지로\n트리를 채워주세요",
    write: "✉️ 편지 쓰러 가기",
    sent: "💌 편지를 이미 보냈어요",
    review: "🎁 여진이의 메시지 다시 보기",
    listen: "음원 감상하기 ↗",
    writeTitle: "To. 여진",
    nick: "닉네임",
    nickPh: "여진이가 불러줄 이름",
    paperPick: "편지지 선택",
    paper_snow: "눈꽃", paper_gift: "선물", paper_ribbon: "리본", paper_sock: "양말",
    content: "편지 내용",
    contentPh: "마음을 자유롭게 적어주세요",
    submit: "트리에 편지 달기 🎄",
    sending: "보내는 중...",
    needBoth: "닉네임과 편지 내용을 모두 적어주세요.",
    fail: "편지를 보내지 못했어요. 잠시 후 다시 시도해주세요.",
    doneTitle: "소중한 편지가 여진이에게\n전달되었어요!",
    doneSub: "BOO의 마음이 하나씩 모여\n여진이의 트리를 채우고 있어요 🎄",
    who: "여진이의 한마디",
    skip: "긁지 않고 바로 열기",
    viewTree: "트리 보러 가기",
    scratch: "✨ 손가락으로 긁어보세요 ✨",
  },
  en: {
    sub: "BOO, please fill the tree\nwith your letters",
    write: "✉️ Write a letter",
    sent: "💌 Letter already sent",
    review: "🎁 Read Yeojin's message again",
    listen: "Listen now ↗",
    writeTitle: "To. Yeojin",
    nick: "Nickname",
    nickPh: "The name Yeojin will call you",
    paperPick: "Choose a paper",
    paper_snow: "Snowflake", paper_gift: "Gift", paper_ribbon: "Ribbon", paper_sock: "Sock",
    content: "Your letter",
    contentPh: "Write whatever is on your heart",
    submit: "Hang your letter on the tree 🎄",
    sending: "Sending...",
    needBoth: "Please fill in both your nickname and your letter.",
    fail: "Couldn't send your letter. Please try again in a moment.",
    doneTitle: "Your precious letter has been\ndelivered to Yeojin!",
    doneSub: "BOO's hearts are gathering\nto fill Yeojin's tree 🎄",
    who: "A word from Yeojin",
    skip: "Reveal without scratching",
    viewTree: "Go see the tree",
    scratch: "✨ Scratch with your finger ✨",
  },
};

// 🔥 Firebase 콘솔 > 프로젝트 설정 > 내 앱(웹)에서 복사한 값을 붙여넣으세요.
// apiKey가 YOUR_ 로 시작하면 '데모 모드'(이 브라우저에만 저장)로 동작해요.
export const firebaseConfig = {
  apiKey: "AIzaSyD86eCiH9937ZCtjvQ8n0GqexfDZ3EE4SQ",
  authDomain: "yeojin-christmas.firebaseapp.com",
  projectId: "yeojin-christmas",
};
