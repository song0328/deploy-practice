# deploy-practice

## ⚠️ 정리할 때 절대 지우지 마세요

이 저장소는 **수업에서 실제로 쓰는 웹페이지**가 올라가 있는 곳입니다.
GitHub에 파일을 올리면 Vercel이 자동으로 배포하기 때문에, **여기서 폴더나 파일을 지우면 그 주소가 바로 사라집니다.**
학생들이 패들렛에서 누르는 링크도 함께 끊깁니다.

| 지우면 안 되는 것 | 주소 | 용도 |
|---|---|---|
| `api/` (안의 `_lib`, `_private` 포함) | | 입장 코드 확인 + **게임 파일이 들어 있는 곳** |
| `api/_private/ai-ethics-city/` | https://deploy-practice-wine.vercel.app/ai-ethics-city/ | AI 윤리 놀이도시 — 석전중 3학년 3교시(2026-10-14), 패들렛 링크 |
| `api/_private/playcity/` | https://deploy-practice-wine.vercel.app/playcity/ | 스마트 놀이도시 |
| `api/_private/playcity-standalone/` | https://deploy-practice-wine.vercel.app/playcity-standalone.html | 스마트 놀이도시 한 파일 버전 |
| `jangnal/` | https://deploy-practice-wine.vercel.app/jangnal/ | 청도 장날 놀이도시 — 청도교육지원청 창업교실 4차시 장사 게임 (입장 코드 없이 열림) |
| `enk-market/` | https://deploy-practice-wine.vercel.app/enk-market/ | ENK 창업마켓시티 — 수업 코드로 입장 (게임 파일은 api/_private/enk-market/, 코드는 /class-admin 에서 발급) |
| `api/_private/esg-company/` | https://deploy-practice-wine.vercel.app/esg-company/ | 20년 회사 (ESG, ML 제철) — 4명 한 팀·태블릿 1대, 수업 코드로 입장 (원본은 `song0328/eco-city-games`의 `games/esg-company/`, 코드는 /class-admin 에서 「20년 회사 (ESG)」를 골라 발급) |
| `api/_private/light-island/` | https://deploy-practice-wine.vercel.app/light-island/ | 불 켜는 섬 (등대 축제) — 2~6팀, 앞에서 진행하거나 태블릿 1대로 돌아가며, 수업 코드로 입장 (코드는 /class-admin 에서 「불 켜는 섬 (전기)」를 골라 발급) |
| `vercel.json` | | 주소 연결(rewrites)과 배포 설정 |

나머지(`index.html`)도 확실하지 않으면 그대로 두세요.

### 이것도 하지 마세요

- 폴더나 파일 **이름 바꾸기** — 주소가 바뀌어서 기존 링크가 끊깁니다
- 저장소 **이름 바꾸기 · 삭제**
- Vercel의 `deploy-practice` 프로젝트 **삭제** 또는 GitHub **연결 해제**

---

## 입장 코드 방식 (수업 코드)

놀이도시는 **수업 코드를 입력해야 열립니다.** 주소는 예전과 같습니다.

- 학생이 `/ai-ethics-city/` 나 `/playcity/` 를 열면 코드 입력 화면이 먼저 뜹니다.
- 코드는 **정해 둔 수업 날짜(한국 시간) 하루 동안만** 쓸 수 있습니다.
- 한 번 입장한 기기는 그날 자정까지 다시 입력하지 않아도 됩니다.
- 입장하면 첫 장면에 **따숨교육 저작권 안내 화면**이 크게 뜨고, 화면을 누르거나 Enter를 누르면 사라지며 시작합니다. (같은 탭에서는 다시 안 뜸. 문구는 `api/_private/_ui/splash.html`)
- 게임 파일은 `api/_private/` 안에 있어서 주소로 바로 받아 갈 수 없고, 입장 확인을 통과해야만 내려갑니다.

### 코드 발급 (송 전용)

1. **`/class-admin`** 에 들어가 관리자 비밀번호로 로그인
2. 반 이름 · 담당 강사(선택) · 수업 날짜 · 예상 인원(선택) · 쓸 수 있는 놀이도시를 고르고 **코드 발급**
3. 나온 큰 코드를 칠판이나 화면에 띄워 학생에게 안내 (`크게 보기` 버튼으로 다시 열 수 있음)
4. 수업 중 문제가 생기면 목록에서 **중지** → 이미 들어온 학생도 새로고침하면 막힘 (`다시 켜기`로 되돌림)

코드는 `ABC-DEF` 처럼 6글자이고, 헷갈리는 글자(0·O·1·I·L)는 쓰지 않습니다.
관리 화면에는 코드별로 **들어온 기기 수**와 **살펴볼 것**(예상 인원 초과, 틀린 입력이 몰림)이 표시됩니다.
접속 주소(IP)는 저장하지 않고, 같은 곳인지만 구분하는 짧은 지문만 씁니다.

### 처음 한 번 해야 하는 설정 (Vercel)

| 할 일 | 방법 |
|---|---|
| ① 관리자 비밀번호 | 프로젝트 → Settings → Environment Variables → `ADMIN_PASSWORD` = (8자 이상, 길게). Production·Preview·Development 모두 체크 |
| ② 코드 저장소 | 프로젝트 → Storage → Create Database → **Upstash (Redis)** 무료 → 프로젝트에 연결. `KV_REST_API_URL`·`KV_REST_API_TOKEN` 이 자동으로 들어옵니다 |
| ③ (선택) 서명 키 | `SESSION_SECRET` 을 따로 넣으면 입장 쿠키 서명에 그 값을 씁니다. 안 넣으면 `ADMIN_PASSWORD` 에서 만듭니다 |

설정이 끝나기 전에는 놀이도시가 "아직 준비 중이에요" 화면으로 닫혀 있습니다. **환경변수를 바꾸면 Redeploy가 필요합니다.**
`ADMIN_PASSWORD` 를 바꾸면 이미 입장한 학생·로그인한 관리자도 모두 다시 입력해야 합니다.

### 게임 파일을 고칠 때

예전과 같이 **지우지 말고 같은 이름으로 덮어씁니다.** 위치만 바뀌었습니다.

- AI 윤리 놀이도시 → `api/_private/ai-ethics-city/index.html`
- 스마트 놀이도시 → `api/_private/playcity/` (여러 파일), 한 파일 버전은 `api/_private/playcity-standalone/index.html`
- 20년 회사 → `api/_private/esg-company/` (여러 파일: `index.html`·`css/`·`js/`·`story/*.mjs`·`fonts/`·`vendor/`). 원본 `games/esg-company/`에서 같은 이름으로 복사 (`tests/`·`tools/`·`mockups/`·`story/check-ch1.mjs`는 안 올림)
- 불 켜는 섬 → `api/_private/light-island/index.html` (한 파일). 원본은 `song0328/creator-lab`의 `밤마다-불-켜는-섬/등대축제판/dist/새판-선생님.html`
- GitHub에서 해당 폴더로 들어가 Add file → Upload files → 같은 이름으로 올리고 Commit
- `api/_private/_ui/` 는 코드 입력 화면(`gate.html`), 관리 화면(`admin.html`), 따숨교육 안내 화면(`splash.html`)입니다. 안내 화면은 게임 파일을 고치지 않고 내보낼 때 끼워 넣습니다.

### 알아 둘 점

- 예전에 오프라인 캐시(서비스워커)로 저장된 기기는, 인터넷에 한 번 연결되면 캐시가 자동으로 지워집니다. 이제 **입장할 때는 인터넷이 필요**합니다. 입장한 뒤에는 새로고침하지 않는 한 끊겨도 계속 돌아갑니다.
- 이 저장소가 **공개(public)** 이면 누구나 GitHub에서 게임 파일을 볼 수 있어 입장 코드의 효과가 줄어듭니다. 저장소를 **비공개(private)** 로 바꾸면 해결됩니다. (Vercel 무료 플랜도 개인 계정의 비공개 저장소를 배포할 수 있습니다.)
- 한 파일 버전을 내려받아 저장해 간 사람은 코드 없이도 열 수 있습니다. 이건 기술적으로 막을 수 없습니다.
- 시험 서버처럼 쓰는 `PLAYCITY_STORE=memory` 는 컴퓨터에서 시험할 때만 동작하고 Vercel에서는 무시됩니다.

---

## 청도 장날 놀이도시 · 온라인판 (팀 태블릿 참가)

기존 `jangnal/`(선생님 노트북 한 대로 진행)은 그대로 두고, 팀마다 태블릿으로 참가하는 판을 따로 올렸습니다.

| 파일·폴더 | 주소 | 용도 |
|---|---|---|
| `jangnal-online/index.html` | https://deploy-practice-wine.vercel.app/jangnal-online/ | **선생님 화면** (TV·프로젝터). "방 만들기"를 누르면 4자리 방 코드가 나옴 |
| `jangnal-online/team/index.html` | https://deploy-practice-wine.vercel.app/jangnal-online/team/ | **팀 태블릿 화면**. 방 코드 + 팀 선택으로 입장 (패들렛에는 이 주소 하나만) |
| `api/jangnal.js` | `/api/jangnal` | 방 상태·입찰·가게 준비를 주고받는 서버 (놀이도시 수업 코드와 같은 Upstash Redis 사용, 방은 12시간 뒤 자동 삭제) |

진행 순서: 선생님이 방 만들기 → 팀들이 태블릿으로 입장(반마다 방 하나, 여러 반 동시 가능) → 장터 열기 → 회의 → 집터 **비밀 입찰**(팀이 금액을 써내고 선생님이 개봉) → 가게 준비(팀이 태블릿에서 비밀 제출) → 장 열기 → 결산(팀 태블릿에 우리 장부) → 사흘 뒤 시상식.
입장하지 않은 팀 자리는 컴퓨터가 맡습니다. 태블릿을 새로고침해도 같은 팀으로 이어집니다.

---

## 착한전력 주식회사 · ESG 10억 챌린지 (`goodpower/`)

- 주소: https://deploy-practice-wine.vercel.app/goodpower/
- 모둠당 기기 한 대, 2~4명이 돌아가며 하는 3D 부루마블형 보드게임. 서버 없음(한 파일).
- 판 32칸·뉴스카드 16장·행동카드 19장(몸 미션·강사 소통·퀴즈)은 `index.html` 맨 앞 `DATA`에 있음 → 문구·금액 수정은 여기서.
