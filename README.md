# lfai-mxcm

전통시장 커머스(**MXCM / 맥스커머스**) 랜딩 — [`dimas-40.github.io/lfai/`](https://dimas-40.github.io/lfai/) 디자인 언어를
벤치마킹해, 커머스 회사 구조(발굴·기획·생산·판매·배송)로 재구성한 데모 랜딩입니다.

**라이브:** https://dimas-40.github.io/lfai-mxcm/

## 벤치마킹 출처 & 변경점

| 요소 | 원본(lfai) | 이 레포(lfai-mxcm) |
|---|---|---|
| 팔레트 | 종이+헌터그린+골드/민트 | 동일 (종이 `#f7f4ed` · 그린 `#061a13` · 브라스 `#c9a877`) |
| 타이포 | Noto Serif KR + Pretendard + JetBrains Mono | 동일 |
| 히어로 | 음성 AI 내비게이터 | 전통시장 커머스 ("시장의 맛을, 문 앞까지") |
| 섹션 01 | 음성 진단 | **BUSINESS** — 소싱 / 기획·생산 / 라스트마일 |
| 섹션 02 | 구조(노드 그래프) | **CHANNEL** — 4채널 + 약속 박스 |
| 섹션 03 | — | **PROJECT** — 전통시장 활성화 5단계 사다리 |
| 마무리 | 30분 진단 | 입점·제휴 문의 CTA |
| 푸터 | 서버 터미널 트리 | 운영 흐름 터미널 (source→craft→channel→delivery) |

원본의 WebGPU 3D 그래프·음성인식·영상 의존성은 제거하고, **외부 CDN(폰트)만 쓰는 무의존 정적 페이지**로 만들어
GitHub Pages에서 바로 뜨도록 했습니다.

## 구조

```
lfai-mxcm/
├── index.html          # 단일 페이지 랜딩 (CSS 인라인)
├── 404.html
├── assets/
│   └── mark.svg        # 로고 (기와지붕 + 쇼핑카트)
├── site.webmanifest    # PWA 매니페스트
├── robots.txt
├── sitemap.xml
└── .nojekyll           # Jekyll 처리 비활성화
```

## 로컬 미리보기

```bash
cd lfai-mxcm
python3 -m http.server 8080
# http://localhost:8080
```

## 배포 (GitHub Pages)

이 레포의 `main` 브랜치 루트가 그대로 Pages로 서빙됩니다.

1. GitHub 저장소: `dimas-40/lfai-mxcm`
2. Settings → Pages → Source: **Deploy from a branch** → `main` / `/ (root)`
3. 커밋 후 푸시하면 `https://dimas-40.github.io/lfai-mxcm/` 에 반영 (수십 초~수 분)

```bash
git add -A && git commit -m "update landing" && git push
```
