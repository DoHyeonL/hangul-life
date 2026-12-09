# 모우한 (모두의 한글! 우리의 한글!)

이주배경 주민과 학생을 위한 생활 낱말 한글 쓰기·단어 익히기 웹앱이에요. 태블릿 화면 기준이에요.

- 배포 주소: https://hangul-life.vercel.app

## 실행

```bash
npm install
npm run dev                  # 개발 서버 http://localhost:3000
npm run build && npm start   # 배포용
```

Node.js 20 이상이 필요해요.

## 화면

| 화면 | 주소 | 내용 |
|---|---|---|
| 홈 | `/` | 공책 종이 제목(모우한 · 슬로건 · 설명) + 장소 8개(4×2). 장소 그림 둘레에 여러 나라 말 이름 |
| 카테고리 | `/topics/[id]` | 큰 그림 + 활동 두 개(한글 바르게 쓰기 / 단어 맞추기 게임) + 나올 낱말 목록(10줄까지 보이고 아래는 흐리게) |
| 한글 바르게 쓰기 | `/write/[id]` | 5분 동안 설명을 보고 낱말을 획순대로 따라 쓰기. 점수에 따라 난이도가 올라가요 |
| 단어 맞추기 게임 | `/shoot/[id]` | 5분 동안 설명에 맞는 낱말을 쏘아 맞히기. 새 문제의 정답은 2초 안에 떨어져요 |

`[id]`는 `food`, `work`, `hobby`, `school`, `hospital`, `office`, `transport`, `home` 중 하나예요. 다른 값은 404예요.
예전 장소 목록 주소 `/topics`는 홈으로 넘어가요.

## 폴더

| 위치 | 내용 |
|---|---|
| `src/app` | 주소별 페이지 (모두 빌드 때 미리 만들어지는 정적 페이지) |
| `src/components/HomeView.tsx` | 홈: 배경(하늘·동네), 제목, 장소 목록 배치 |
| `src/components/HomeTitle.tsx` | 홈 제목 (공책 종이, 손글씨 글꼴 Single Day) |
| `src/components/TopicGrid.tsx` | 홈의 장소 카드 8개 (그림 + 테이프 + 메모지) |
| `src/components/TopicLangs.tsx` | 장소 카드 둘레의 외국어 이름 (어느 카드에 어느 언어를 둘지) |
| `src/components/CategoryView.tsx` | 카테고리 화면 |
| `src/components/WriteGame.tsx`, `TraceBoard.tsx` | 한글 바르게 쓰기 게임, 글자 따라 쓰기 칸(캔버스) |
| `src/components/WordShooter.tsx` | 단어 맞추기 게임(캔버스) |
| `src/data/word-list.ts` | 카테고리별 낱말과 설명 `[낱말, 설명]` |
| `src/data/topics.ts` | 카테고리 이름·장소·색 |
| `src/data/topic-langs.ts` | 카테고리 이름 외국어 번역 (기획안 20개 언어) |
| `src/lib/hangul.ts` | 획순 엔진: 자모 획 데이터를 음절 모양에 맞게 자동 배치 |
| `src/lib/grading.ts` | 채점: 점을 순서대로 지나는지, 선 밖으로 나가는지 (기준 숫자는 파일 맨 위) |
| `src/lib/audio.ts` | 효과음 (Web Audio로 직접 만들어요) |
| `assets/originals` | 그림 원본 PNG (사이트에 올라가지 않아요) |
| `next.config.ts` | 보안 헤더, 주소 넘기기 설정 |

## 자주 하는 일

- **낱말 추가·수정**: `src/data/word-list.ts`에 `["낱말", "설명"]` 한 줄. 난이도는 글자 모양으로 자동으로 정해져요.
- **외국어 이름 고치기**: `src/data/topic-langs.ts`. 카드마다 어느 언어를 보여줄지는 `src/components/TopicLangs.tsx`의 `SPREAD`.
- **낱말 검사**: `npm run check:words` (카테고리별 단계 개수, 설명 안에 다른 낱말이 들어갔는지)
- **채점 검사**: `npm test` (모든 글자를 끝까지 따라 쓸 수 있는지, 틀린 쓰기를 잡아내는지)
- **그림 바꾸기**: `assets/originals`에 같은 이름의 PNG를 넣고 `npm run images` → `public/img`에 webp로 줄여서 만들어요.
- **전체 점검**: `npm run lint && npx tsc --noEmit && npm test && npm run build` (GitHub에 올리면 같은 점검이 자동으로 돌아요: `.github/workflows/ci.yml`)

## 번역 검수

카테고리 외국어 이름 중 `생활 · 음식점`은 기획안 번역표 그대로예요. 나머지는 AI 번역 초안이라 정식 서비스 전에 원어민 검수가 필요해요.
특히 크메르어, 라오어, 싱할라어, 미얀마어, 몽골어는 꼭 확인받아 주세요.

## 보안

- 로그인·서버 저장·외부 요청이 없는 정적 사이트예요. 브라우저에는 효과음 켜짐/꺼짐 값 하나만 저장해요.
- `next.config.ts`에서 보안 헤더를 붙여요: CSP(이 사이트 파일만 허용, 액자 넣기 금지), X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, COOP/CORP, HSTS(배포).
- 쓰지 않는 Next.js 이미지 변환 기능은 꺼 두었어요(`images.unoptimized`).
- Vercel에서 미리보기 배포 보호(Deployment Protection)와 사용량 한도(Spend Management)를 켜 두는 것을 권장해요.

## 그림·글꼴 출처 (모두 상업적 사용 가능)

| 자료 | 라이선스 |
|---|---|
| 홈·카테고리 그림 | 직접 생성 (ChatGPT) |
| 게임 비행기·레이저: Kenney Space Shooter Redux | CC0 |
| 글꼴: Pretendard | SIL OFL 1.1 |
| 글꼴: Jua, Noto Sans KR, Single Day | SIL OFL 1.1 |
| 아이콘: Lucide | ISC |
