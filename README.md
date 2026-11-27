# 🎄 여진이의 크리스마스 트리

팬이 편지를 남기면 트리에 봉투가 하나씩 달리는 사이트예요. (HTML/CSS/JS + Firebase, 빌드 과정 없음)

## 파일 구성
| 파일 | 역할 |
|---|---|
| `index.html` / `style.css` / `app.js` | 팬 화면 (트리, 편지 작성, 랜덤 메시지, 음원 링크) |
| `admin.html` / `admin.js` | 관리자 페이지 (로그인, 편지 열람, 신고·삭제, 총 편지 수) |
| `config.js` | 이름, 음원 링크, 랜덤 메시지, 편지지, Firebase 설정 |
| `store.js` | 저장 로직 (Firebase 미설정 시 데모 모드) |
| `firestore.rules` | Firebase 보안 규칙 (`letters`·`ornaments`·`stats`) |

## 1. 내용 수정 (`config.js`)
- `musicLinks` → 음원 사이트 주소로 변경
- `randomMessages` → 여진이가 준비한 메시지 5~10개로 교체

## 2. Firebase 설정 (편지를 실제로 모으려면)
1. [Firebase 콘솔](https://console.firebase.google.com) → 프로젝트 추가
2. **Firestore Database** 만들기 (위치: `asia-northeast3` 서울)
3. **Authentication → 로그인 방법**에서 **이메일/비밀번호**와 **익명**을 둘 다 사용 설정하고, 관리자 계정 1개 추가 (익명은 "1기기 1통" 제한에 쓰여요)
4. **프로젝트 설정 → 내 앱 → 웹 앱(`</>`)** 등록 → 나온 `firebaseConfig` 값을 `config.js`에 붙여넣기
5. Firestore에 문서 직접 추가: 컬렉션 `stats` → 문서 ID `counter` → 필드 `count` (number) = `0`
6. **Firestore → 규칙** 탭에 `firestore.rules` 내용을 붙여넣고, `admin@example.com`을 관리자 이메일로 바꾼 뒤 게시
7. **Authentication → 설정 → 승인된 도메인**에 `내아이디.github.io` 추가

> Firebase 웹 설정값(apiKey 등)은 공개돼도 괜찮아요. 보안은 `firestore.rules`가 담당합니다.

## 3. GitHub Pages 배포
저장소 → **Settings → Pages → Branch: `main` / `(root)`** 저장 →
- 팬 페이지: `https://내아이디.github.io/저장소이름/`
- 관리자 페이지: `https://내아이디.github.io/저장소이름/admin.html`

## 데모 모드
`config.js`의 Firebase 값이 `YOUR_...` 그대로면 편지가 이 브라우저(localStorage)에만 저장돼요. 화면 확인용이에요.

## 1기기 1통 제한
브라우저마다 익명 로그인 ID가 생기고, 그 ID가 편지 문서 ID가 돼서 서버(Firestore 규칙)가 두 번째 편지를 막아요.
다만 사이트 데이터를 지우거나 시크릿 창을 쓰면 새 기기로 인식돼요. 웹에서는 이 이상 막을 방법이 없어요.

## 테스트 모드
주소 뒤에 `?test=1`을 붙이면(예: `.../yeojin-tree/?test=1`) 1기기 1통 제한 없이 편지를 계속 보낼 수 있어요.
Firebase 모드에서는 보낼 때마다 새 익명 계정이 만들어져요. 테스트로 쌓인 편지는 관리자 페이지에서 삭제하세요.
공개 전에는 이 주소를 팬들에게 공유하지 마세요.

## 트리와 편지지
- 편지지는 눈꽃·선물·리본·양말 4종이고, 고른 편지지가 그대로 트리 장식이 돼요. (일러스트는 `app.js`의 `ICONS`)
- 한 트리에 10개까지 달리고, 11번째 편지부터는 다음 트리로 넘어가요. 트리 아래 ‹ › 버튼으로 이동해요.
- 팬이 볼 수 있는 공개 데이터는 `ornaments`(편지지 종류, 순번)뿐이에요. 닉네임과 편지 내용은 관리자만 볼 수 있어요.
- 관리자가 편지를 삭제하면 트리 장식도 함께 사라지고, 뒤의 장식이 앞으로 당겨져요. 편지 수(`stats/counter`)도 자동으로 맞춰져요.

## 인트로와 배경음악
- 사이트를 열면 선물상자가 흔들리다 열리면서 원래 화면이 나타나는 인트로가 약 3초 동안 자동으로 재생돼요. (시간은 `app.js`의 `INTRO_MS`와 `style.css`의 인트로 애니메이션)
- 노래 파일을 `bgm.mp3` 이름으로 다른 파일들과 같은 곳(폴더 없이)에 올리면 반복 재생돼요. 파일 이름이나 볼륨은 `config.js`의 `bgm`에서 바꿔요.
- 브라우저는 사용자가 누르기 전에는 소리를 못 내게 막는 경우가 많아서, 막히면 화면을 처음 터치하는 순간 시작돼요.
- 오른쪽 위 🔊/🔇 버튼으로 끄고 켤 수 있고, 다른 앱으로 나가면 멈췄다가 돌아오면 이어서 나와요.

## 폰트
- 본문(한글·영어)은 온글잎 박다현체예요. 폰트 파일 `ownglyph-pdh.woff2`가 `index.html`과 같은 곳에 있어야 해요. (`style.css` 맨 위 `@font-face`)
- 제목·버튼은 Jua, 음원 카드 곡 제목은 Playfair Display, 박다현체가 없는 글자는 Gaegu로 나와요.
- 메인 큰 제목은 `config.js`의 `siteTitle`에서 바꿔요.

## 한국어 / 영어
- 왼쪽 위 KO / EN 버튼으로 바꿔요. 처음 접속하면 폰 언어에 맞춰 열리고, 고른 언어는 기억해요.
- 화면 문구는 `config.js`의 `TEXT`(`ko`, `en`)에서 고쳐요.
- 여진이의 손글씨 메시지 사진은 언어와 상관없이 같은 사진이 나와요.
