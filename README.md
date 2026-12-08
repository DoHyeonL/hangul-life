# 한글살이

다문화 이주 가족을 위한 생활 낱말 한글 쓰기 연습 웹앱이에요. 태블릿 세로 화면, 한국어 전용이에요.

## 실행

```bash
npm install
npm run dev                  # 개발 서버 http://localhost:3000
npm run build && npm start   # 배포용
```

## 화면

| 화면 | 주소 | 내용 |
|---|---|---|
| 홈 | `/` | 제목(따라 써지는 애니메이션) + 시작하기 |
| 카테고리 목록 | `/topics` | 생활 카테고리 8개 |
| 카테고리 | `/topics/[id]` | 큰 그림 + 쓰기 게임 / 슈팅 게임 + 나올 낱말 목록 |
| 쓰기 게임 | `/write/[id]` | 5분 동안 설명을 보고 낱말을 획순대로 따라 쓰기, 점수에 따라 난이도가 올라가요 |
| 슈팅 게임 | `/shoot/[id]` | 5분 동안 설명에 맞는 낱말을 쏘아 맞히기 |

## 폴더

| 위치 | 내용 |
|---|---|
| `src/data/word-list.ts` | 카테고리별 낱말과 설명 `[낱말, 설명]` |
| `src/data/topics.ts` | 카테고리 이름·장소·색 |
| `src/lib/hangul.ts` | 획순 엔진: 자모 획 데이터를 음절 모양에 맞게 자동 배치 |
| `src/lib/grading.ts` | 채점: 점을 순서대로 지나는지, 선 밖으로 나가는지 (기준 숫자는 파일 맨 위) |
| `src/lib/audio.ts` | 효과음 (Web Audio로 직접 만들어요) |
| `assets/originals` | 그림 원본 PNG (사이트에 올라가지 않아요) |

## 자주 하는 일

- **낱말 추가·수정**: `src/data/word-list.ts`에 `["낱말", "설명"]` 한 줄. 난이도는 글자 모양으로 자동으로 정해져요.
- **낱말 검사**: `npm run check:words` (카테고리별 단계 개수, 설명 안에 다른 낱말이 들어갔는지)
- **채점 검사**: `npm test` (모든 글자를 끝까지 따라 쓸 수 있는지, 틀린 쓰기를 잡아내는지)
- **그림 바꾸기**: `assets/originals`에 같은 이름의 PNG를 넣고 `npm run images` → `public/img`에 webp로 줄여서 만들어요.

## 그림·글꼴 출처 (모두 상업적 사용 가능)

| 자료 | 라이선스 |
|---|---|
| 홈·카테고리 그림 | 직접 생성 (ChatGPT) |
| 게임 비행기·레이저: Kenney Space Shooter Redux | CC0 |
| 글꼴: Pretendard | SIL OFL 1.1 |
| 글꼴: Jua, Noto Sans KR | SIL OFL 1.1 |
| 아이콘: Lucide | ISC |
