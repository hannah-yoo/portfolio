# Airtable · Google Sheet 콘텐츠 관리 가이드

사이트는 빌드할 때 **작품(projects)의 영문·한국어 글·사진·순서·분류는 모두 Airtable `collections`**에서, **CV·소개(`intro`)·작품 다국어 번역(`project-lang`, cn/hk/tw/jp)은 Google Sheet**에서 읽는다. 브라우저는 Airtable이나 Google Sheet에 직접 연결하지 않는다.

## Google Sheet 데이터베이스 (`cv` · `intro` · `project-lang`)

- 스프레드시트 ID: `1rVz650MRdZYBrJ2hRc6OZKyToFWlKnPh-RhWhufHxus` (계정 `svnnynightsw@gmail.com`)
- 주소: https://docs.google.com/spreadsheets/d/1rVz650MRdZYBrJ2hRc6OZKyToFWlKnPh-RhWhufHxus/edit
- 공유: 링크가 있는 모든 사용자에게 보기 권한(파일 검색 노출은 끔). 빌드가 인증 없이 CSV로 읽으므로 이 공유 설정을 끄면 시트 동기화가 실패하고 저장소에 이미 들어 있는 `src/data/airtable-cv.json`·`airtable-collections.json` 값을 그대로 유지한다.
- 탭: `cv`, `intro`, `project-lang` (작품의 영문·한국어 글·사진·순서·분류는 시트가 아니라 Airtable `collections`에서 관리한다)
- 지원 언어 코드: `cn`(간체 중국어) · `hk`(홍콩 광동어·번체) · `tw`(대만 번체) · `jp`(일본어)
- 빌드는 gviz CSV를 `headers=1`로 읽는다. 첫 행을 헤더로 고정하는 옵션이 없으면 gviz가 cv 탭의 첫 데이터 몇 줄을 열 제목에 합쳐 버리는 경우가 있어서다.

### `cv` 탭 — CV 항목

| 열 | 내용 |
| --- | --- |
| `project name` / `project ko` / `project cn` / `project hk` / `project tw` / `project jp` | 활동명 (영문·한국어·간체 중국어·홍콩 번체·대만 번체·일본어) |
| `category` | `Education`, `Professional Experience`, `Exhibition` 등. About 페이지에서 학력·업무경험·전시·기타 섹션으로 묶인다 |
| `project term` | 연도 또는 기간 |
| `organization` / `organization ko` / `organization cn` / `organization hk` / `organization tw` / `organization jp` | 기관·회사·학교 |
| `description` / `description ko` / `description cn` / `description hk` / `description tw` / `description jp` | 상세 설명 |

### `intro` 탭 — 소개와 분야 설명

한 행이 `key`로 구분된다: `about`(프로필 소개·추가 소개), `design`, `fine-arts`, `photography-video`.

| 열 | 내용 |
| --- | --- |
| `key` | `about`, `design`, `fine-arts`, `photography-video` |
| `title` / `title ko` / `title cn` / `title hk` / `title tw` / `title jp` | 메뉴·분야 제목. `about` 행의 제목은 상단 메뉴의 About 이름이 된다 |
| `description` / `description ko` / `description cn` / `description hk` / `description tw` / `description jp` | `about` 행은 프로필 소개, 나머지 행은 분야 설명 |
| `postscript` / `postscript ko` / `postscript cn` / `postscript hk` / `postscript tw` / `postscript jp` | `about` 행의 추가 소개 문구 |

### `project-lang` 탭 — 작품 번역 (cn · hk · tw · jp)

작품의 영문·한국어 글, 사진, 분류, 순서는 Airtable `collections`가 유일한 원본이다. 제목·클라이언트·매체·태그·설명·개인 작업 문구의 번역만 `project-lang` 탭에 `slug`를 키로 두고 관리한다.

| 열 | 내용 | 사이트 필드 |
| --- | --- | --- |
| `slug` | 작품 slug | `slug` |
| `title (ref)` | 사람이 보기 위한 참고용 영문 제목. 빌드는 읽지 않는다 | (없음) |
| `title cn` / `title hk` / `title tw` / `title jp` | 작품 제목 | `titleCn` / `titleHk` / `titleTw` / `titleJp` |
| `client cn` / `client hk` / `client tw` / `client jp` | 클라이언트·협업 정보 | `teamCn` / `teamHk` / `teamTw` / `teamJp` |
| `medium cn` / `medium hk` / `medium tw` / `medium jp` | 매체. 쉼표로 구분 | `mediumCn` / `mediumHk` / `mediumTw` / `mediumJp` |
| `tags cn` / `tags hk` / `tags tw` / `tags jp` | 태그. 쉼표로 구분, 영문 `tags`와 같은 순서 | `tagsCn` / `tagsHk` / `tagsTw` / `tagsJp` |
| `description cn` / `description hk` / `description tw` / `description jp` | 설명 블록 1 (제목 옆 정보 칸) | `descriptionCn` / `descriptionHk` / `descriptionTw` / `descriptionJp` |
| `middle description cn` / `middle description hk` / `middle description tw` / `middle description jp` | 설명 블록 2 (상세 이미지 가운데) | `middleDescriptionCn` / `middleDescriptionHk` / `middleDescriptionTw` / `middleDescriptionJp` |
| `bottom description cn` / `bottom description hk` / `bottom description tw` / `bottom description jp` | 설명 블록 3 (마지막 이미지 뒤) | `bottomDescriptionCn` / `bottomDescriptionHk` / `bottomDescriptionTw` / `bottomDescriptionJp` |
| `personal work cn` / `personal work hk` / `personal work tw` / `personal work jp` | 개인 작업·졸업작품·협업 표시 | `personalWorkCn` / `personalWorkHk` / `personalWorkTw` / `personalWorkJp` |

- 값이 없는 칸은 사이트에서 영문 값으로 대신 표시된다.
- `project-lang` 탭은 **cn · hk · tw · jp 번역만** 덮어쓴다. Airtable `collections`의 `title`, `title ko`, `description`, `description ko`, `client`, `medium`, `tags`, 사진, `category`, 순서는 절대 건드리지 않는다.
- 시트 `project-lang` 탭을 읽지 못하면(공유 해제·탭 삭제 등) 저장소의 `src/data/project-translations-zh-ja.json`(slug -> `titleCn`/`titleHk`/`titleTw`/`titleJp` … 같은 구조)으로 폴백한다.
- 하위 호환: 예전 열 이름 `zh` / `ja` / `tc`도 읽는다(`zh`→`cn`, `ja`→`jp`, `tc`→`hk`).
- 새 작품을 추가할 때는 Airtable `collections`에 사진과 함께 추가하고, 번역까지 보여 주려면 이 탭에 같은 `slug` 행을 추가한다.

## Airtable 테이블

Airtable Base(`Portfolio_HannahYoo`)에는 `collections`와 `about` 두 테이블이 있다. 예전 `cv`·`intro` 테이블은 삭제했고, CV와 소개 글은 위 Google Sheet의 `cv`·`intro` 탭에서만 관리한다.

`collections`는 테이블 이름이다. 테이블 안 각 행은 작품 한 개다.

## About 테이블: `about`

About 페이지 1열(이름·소개·`Dark` 버튼 아래)에 들어가는 프로필 사진을 관리한다. 레코드는 하나만 두면 된다.

| 필드 | Airtable 유형 | 용도 |
| --- | --- | --- |
| `Name` | 한 줄 텍스트 | 사람이 알아보기 위한 이름 (예: `Hannah Yoo`). 사이트는 읽지 않는다 |
| `Portrait` | 첨부파일 | About 페이지 프로필 사진. 첫 번째 첨부를 사용한다. `Profile photo`, `Photo`, `사진`, `프로필 사진` 같은 이름의 필드도 인식한다 |

- 빌드할 때 `about` 테이블의 `Portrait` 첨부를 읽어 `src/data/airtable-about.json`에 쓰고, 이어서 다른 첨부 이미지와 같은 방식으로 `public/media/<해시>.webp`로 내려받아 내장한다. 이때 JPEG는 최대 너비 1200px·화질 90 WebP로 변환한다.
- `about` 테이블이 없거나 `Portrait`가 비어 있거나 Airtable에 접속하지 못하면, 빌드는 저장소에 들어 있는 `src/assets/hannah-yoo-portrait.webp`를 그대로 쓴다. 사진을 교체하면 다음 빌드부터 바뀐 사진이 자동으로 올라온다(매시간 예약 빌드 또는 수동 `workflow_dispatch`).
- 테이블 이름을 바꾸려면 `AIRTABLE_ABOUT_TABLE_NAME` 환경 변수를 쓴다.

## 작품 테이블: `collections`

| 필드 | Airtable 유형 | 용도 |
| --- | --- | --- |
| `category` | 단일 선택 | `design`, `fine-arts`, `photography-video`. `TBA` 또는 공란은 사이트에서 숨김 |
| `title` | 한 줄 텍스트 | 영문 제목 |
| `title ko` | 한 줄 텍스트 | 한국어 제목. 비우면 한국어 제목 숨김 |
| `project term` | 한 줄 텍스트 | 연도 또는 작업 기간 |
| `client` | 긴 텍스트 | 고객, 개인 작업 또는 협업 정보 |
| `client ko` | 한 줄 텍스트 | 고객 또는 협업 정보의 한국어 |
| `medium` | 한 줄 텍스트 | 분야나 매체. 쉼표로 구분 |
| `medium ko` | 한 줄 텍스트 | 분야나 매체의 한국어. 쉼표로 구분 |
| `hero image` | 첨부파일 | 카드와 상세 페이지 대표 이미지 |
| `image 2`–`image 10` | 첨부파일 | 상세 페이지 추가 이미지. 번호 순으로 표시 |
| `description` (`top description`도 인식) | 긴 텍스트 | 작품 설명 블록 1. 상세 페이지 제목·정보 칸(오른쪽 위)에 표시 |
| `description ko` | 긴 텍스트 | 작품 설명 블록 1의 한국어 |
| `middle description` | 긴 텍스트 | 작품 설명 블록 2 |
| `bottom description` | 긴 텍스트 | 작품 설명 블록 3 |
| `tags` | 한 줄 텍스트 | 쉼표로 구분한 태그 |

작품 순서는 `collections`의 `Grid view` 행 순서를 따른다. Airtable에서 행을 위아래로 옮기면 사이트 순서도 바뀐다. `order` 필드는 필요 없다. `AIRTABLE_VIEW_ID`가 지정한 Airtable view의 순서를 사용한다. category가 비었거나 `TBA`인 행은 표시하지 않는다.

상세 페이지는 대표 이미지 하나만 위에 표시하고, 추가 이미지는 순서대로 세로로 쌓는다. 각 이미지는 최대 화면 높이의 70%(최대 680px)로 제한한다. 대표 이미지가 GIF면 그것만 재생한다. 갤러리의 GIF는 Airtable 정지 썸네일로 표시한다. 목록 미리보기는 대표 GIF를 계속 재생한다. Markdown 접두사나 `**` 표시는 위치나 레이아웃을 제어하지 않는다.

`medium` 또는 `tags`에 `Web Design`을 넣고 `description`(또는 `top description`)에 전체 웹사이트 주소를 입력하면 목록 카드에 사이트 미리보기가, 상세 페이지에 인터랙티브 사이트가 표시된다. 외부 사이트가 iframe 임베드를 차단하면 새 탭 링크만 사용할 수 있다. 임의의 외부 사이트는 보안상 HTML Canvas 안에서 직접 실행할 수 없으며, iframe은 원본 사이트 코드를 그대로 보여주는 방식이다.

`description`(또는 `top description`)은 제목·정보 칸(오른쪽 위)에, `middle description`은 상세 이미지 가운데, `bottom description`은 마지막 이미지 뒤에 표시한다.

`client`와 `medium`의 한국어 값은 각각 `client ko`, `medium ko`에 입력한다. 사이트는 이 값을 영어 값 아래에 표시한다. 클라이언트 접두어는 표시하지 않는다. 개인 작업, 개인 외주, 협업은 Airtable `client` 필드에 적은 이름이나 설명만 표시한다.

목록 카드는 Airtable의 최대 3000px 이미지 변형을 사용한다. 상세 페이지는 원본 이미지를 사용한다. 빌드할 때 Airtable 첨부 URL은 만료되므로, `npm run build`는 Airtable에서 최신 글과 사진을 새로 받은 뒤 모든 첨부 이미지를 `public/media/`에 내려받아 `dist/media/`에 정적 파일로 포함한다. 이때 JPEG 이미지는 화질 88의 WebP로 변환해 저장하고, 이미 WebP이거나 PNG·GIF·SVG인 파일은 그대로 둔다. 사이트는 `BASE_URL`이 반영된 `/portfolio/media/...` 경로로 이미지를 불러온다. `public/media/`는 `.gitignore`로 제외되어 저장소에 커밋되지 않으며 빌드마다 새로 생성된다.

### 카테고리

- `design`: 디자인 작업
- `fine-arts`: 미술, 일러스트, 글 작업
- `photography-video`: 사진, 영상 제작

`medium`과 `medium ko`는 작품 카드와 상세 페이지에 표시한다. 작품 목록 필터는 없다.

## 동기화와 배포

Google Sheet는 링크 공유(보기)만으로 읽으므로 별도 토큰이 필요 없다. 스프레드시트 ID를 바꾸려면 `PORTFOLIO_SHEET_ID` 환경 변수를 쓴다.

Personal Access Token에는 `data.records:read` 권한과 대상 Base 접근 권한이 필요하다. 비밀 토큰을 `VITE_` 변수나 채팅에 넣지 않는다.

프로젝트 루트 `.env`에 다음 값을 둔다.

```env
PORTFOLIO_TOKEN=발급한_토큰
AIRTABLE_BASE_ID=앱_ID
AIRTABLE_TABLE_NAME=collections
AIRTABLE_VIEW_ID=viwraXnT87X1NKzpC
```

로컬에서 `npm run sync`(또는 `npm run build`)를 실행하면 Google Sheet의 `cv`·`intro`·`project-lang` 탭을 먼저 읽고, 이어서 Airtable에서 작품 데이터를 받아 `src/data/airtable-projects.json`, `src/data/airtable-cv.json`, `src/data/airtable-collections.json`을 갱신한다. 이어서 Airtable `about` 테이블의 `Portrait` 첨부를 `src/data/airtable-about.json`에 쓴다. `airtable-projects.json`에는 `project-lang` 탭의 cn·hk·tw·jp 번역이 들어가고, 시트를 읽지 못하면 `src/data/project-translations-zh-ja.json`의 번역을 보조 병합한다. 스크립트는 Airtable 레코드나 시트를 수정하지 않는다.

`PORTFOLIO_TOKEN`이 없는 로컬에서는 Airtable에 접속하지 않고 기존 `airtable-projects.json`의 사진·구조를 그대로 둔 채 cn·hk·tw·jp 번역만 보완 병합한다. GitHub Actions에서는 Airtable 최신 글·사진·순서에 cn·hk·tw·jp 번역을 보완 병합한다. 시트 공유가 풀려 시트를 읽지 못하면 CV·소개는 저장소에 이미 들어 있는 `src/data/airtable-cv.json`·`src/data/airtable-collections.json` 값을 그대로 유지하고, 번역은 `src/data/project-translations-zh-ja.json`을 쓴다. 빌드는 Airtable `collections`만 읽고, 삭제된 `cv`·`intro` 테이블은 호출하지 않는다.

GitHub Actions 배포 workflow도 위 테이블 이름을 사용한다. GitHub 저장소의 Actions secret에 `PORTFOLIO_TOKEN`을 설정한다. 배포는 `main`에 푸시할 때와 매시간 예약(`cron: "15 * * * *"`)으로 자동 실행된다.

Google Sheet(`cv`·`intro`·`project-lang` 탭)나 Airtable `collections`를 고친 뒤 바로 반영하고 싶으면 GitHub Actions에서 `Build and deploy portfolio` workflow를 수동 실행(`workflow_dispatch`)한다. 배포에는 보통 1–2분이 걸린다.
