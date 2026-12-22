# 맥스커머스 디지털 장터 · 대시보드

[야시장 무대](https://dimas-40.github.io/lfai-mxcm/)에서 쇼핑 호스트가 상품과 장터를 안내한다. 소리는 직접 재생을 선택할 때 켜진다. 작품에 사용한 음성은 합성 음성이다.

**쇼핑 방송 보기**를 누르면 MC 맥스가 메뉴를 소개한다. 음식 이름을 누르면 방송 중 상품을 바꿀 수 있다. 배우가 이동 중일 때는 손으로 위치를 옮길 수 있다. 장터에서 스크롤하면 가까운 상품을 소개한다. **브레이크 롱**을 누르면 첫 공연을 시작한다. 옆 화살표로 살사·풋워크·점프 트위스트·찰스턴·발레를 고른다.

## v58 쇼핑 방송 재생 · 2026-12-22 KST

- 기존 합성 목소리로 만두피·국밥 등 잘리거나 늘어진 대사를 다시 만들었다. [방송 대본](lines.js) 17개의 음량과 쉼표 및 문장 사이 간격을 편집했다. 첫인사와 만두 설명, 수량 안내, 구매처 안내는 총 약 18초다. 원본 녹음과 학습 모델은 배포하지 않는다.
- 첫인사를 미리 내려받고, 사용자가 방송을 켜면 [재생 모듈](air-track.js)이 네 대사를 동시에 요청한다. 첫 대사가 준비되는 대로 재생하고 뒤의 음성은 오디오 시계에 맞춰 예약한다. 다운로드가 발화보다 오래 걸리면 대기할 수 있다. 읽지 못한 대사는 자막으로 안내한다.
- 3D 준비 중에는 기존 배우 사진과 자막이 나온다. 배우가 준비되면 재생 중인 대사의 현재 시점에 입 모양을 맞춘다. 메뉴 교체와 방송 종료 시에는 남은 예약을 취소한다. 절약 모드에서는 사전 음성 요청을 건너뛴다.
- 검증은 Node 22에서 `node --test tools/*.test.mjs`로 실행한다. 첫 대사 뒤에 화면 갱신이 지연되는 경우, 늦게 도착한 파일, 메뉴 교체, 음원 오류를 포함한다. 브라우저에서는 새 탭에서 방송을 켜고 첫 음성, 배우 전환, 손만두·떡볶이·소고기국 전환과 정지를 확인한다.

## 작가와 연출 · 2026-12-22

1. [대본 선택](director.js)은 이 탭의 최근 관심 상품, 모형을 돌린 횟수, 담은 품목과 판매처 복귀 여부를 사용한다. 방문자별 서버 기록이나 외부 AI 호출은 없다. 손님이 고른 메뉴가 자동 추천보다 우선한다.
2. 만두만 담으면 떡볶이를, 떡볶이만 담으면 만두를 추천한다. 둘 다 있으면 조합을 소개하고, 같은 상품을 다시 보거나 직접 돌리면 포장과 조리 안내로 전환한다. 만두 수량을 이야기할 때 혼밥 추천을 고르면 소고기국으로, 둘이 먹을 때를 고르면 쌀떡볶이로 넘어간다. 결제 여부는 확인할 수 없다.
3. [방송 연출](broadcast.js)은 인사와 상반신, 음식 확대, 배우와 한 접시, 구매처 안내의 네 장면을 순서대로 구성한다. 상품별 [신규 대사 17개](lines.js)와 같은 이름의 합성 음성 파일을 맞춘다. 제작자가 대사와 행동을 미리 정하고 브라우저가 상황에 맞춰 선택한다.
4. [공연 목록](repertoire.js)은 쇼룸 동작을 재생한다. 기본 공연은 브레이크 롱 37.5초다. 쇼룸에서 동작을 불러온 뒤 [음악](score.js)과 진행 표시를 시작한다. 준비 중에도 정지하거나 다른 공연으로 바꿀 수 있다.
5. [3D 상품](../ui/objects.js)은 로컬 ComfyUI에서 만두 주름, 소스, 쌀떡의 굴곡, 소고기 결, 그릇 유약과 접촉 그림자를 조정했다. 여섯 모형의 합계는 1,975,368바이트다. 재료와 색상은 제작용 시안이다.

저장소 루트에서 `node --test tools/*.test.mjs`로 대본·음원·동작과 판매처 연결을 점검한다. 실제 사람과 음식의 표현, 실기기 프레임과 음성 싱크는 무대에서 따로 검토한다.

## 화면 연결

| 입구 | 동작 |
| --- | --- |
| [홈](../index.html) | 쇼룸의 달리기 입장, 상품 안내, 오늘의 메뉴, 빠른 이동 |
| [상품 바로 열기](https://dimas-40.github.io/lfai-mxcm/?sku=MANDU-06) | 메뉴 상세에서 찜과 담기 |
| [장터 게임](../parcel/) | 상자 열기, 두 봉 담기, 판매처와 출연자 고르기 |
| [광고 스튜디오](https://dimas-40.github.io/lfai-mxcm/parcel/?start=studio) | 개봉과 포장을 건너뛰고 광고 선택부터 시작 |
| [회사 소개](../company.html#intro) | 3D 투어, 식품 전시, CI, 제휴 문의, 브랜드 필름과 상품 관계도 |

상품과 포장 단위는 게임과 홈에서 함께 읽는다. 같은 탭에서 메뉴 수량과 찜 상태를 같은 탭에만 저장한다. 수령 방식은 광고에서만 선택한다. 저장이 차단되면 페이지 안에서만 유지된다. 실제 주문, 결제와 출고는 발생하지 않는다. 직원용 업무 시스템과 분리된 공개 체험판이다.

## 쇼핑 호스트와 상품 모형

- [무대 연결](../parcel/showroom.js)은 같은 출처의 LFAI 쇼룸에서 MC 맥스 얼굴 `parksy_face_v1/makeup/mk28_line`, 안경 2, HEAD03, 정장 001과 CUT-12R 전신을 확인한다. 별도 마스크를 적용하지 않는다. 연결이 실패해도 장보기와 음성 안내는 계속 쓸 수 있다.
- [배우 이동](follow.js)은 스크롤 중에는 달리기, 멈춘 뒤에는 상품 안내를 요청한다. 포인터를 잠시 두거나 모형을 돌리면 해당 메뉴를 소개한다. 모바일에서는 가격과 담기 버튼 사이에 선다. 브라우저가 `moveBefore`를 지원하면 상세창에도 같은 쇼룸을 옮긴다. 미지원 환경에서는 상세창이 열린 동안 배우를 숨긴다.
- [음성 연출](actor.js)은 사용자가 안내를 켠 뒤 MC 맥스 합성 음성을 재생한다. 스크롤과 상품 선택에 맞춘 음성 11개를 추가했다. 한글 모음과 음량을 이용해 입 모양을 근사한다. 대사와 자막만 배포하며 학습 가중치와 원본 음성은 포함하지 않는다.
- [야시장](district.js)은 시장 모형과 카메라를, [조명](lights.js)은 공연 효과를 담당한다. [음식과 빠른 이동](../ui/objects.js)은 로컬 ComfyUI에서 만든 여섯 가지 3D 모형을 그린다. 그릇과 음식은 정점 색상과 조명으로 표현한다. WebGPU, WebGL 2 순으로 시도하고, 둘 다 불가능할 때 음식과 이동 메뉴는 CPU로 그린다.
- [로고](../ui/brand3d.js)는 헤더와 광고 엔딩에서 같은 GLB를 렌더링한다. 드래그, 방향키와 클릭으로 회전할 수 있다. 동작 줄이기 모드에서는 자동 회전을 멈춘다.
- 고객용 메뉴, 빠른 이동, 장바구니와 주문 완료 화면에 직원용 링크를 두지 않는다. 이 설정에는 인증이나 접근 차단 기능이 없다.

## 이전 버전의 무대 이미지 제작 기록

아래는 과거 시안의 제작 기록이다. 현재 첫 화면에서는 이 배경과 상품 그림을 사용하지 않는다.

### studio/market-night.webp

```text
Use case: stylized-concept
Asset type: widescreen 16:9 landscape environment artwork, immersive digital set for a real-time 3D Korean market game. Full bleed artwork only.
Primary request: Create an enchanting, richly detailed night food market in Seoul for an exquisite high-end animated feature. The actual human presenter will be added in the game later. No people or characters at all. Eye level looking down a festive, empty, slightly curving market alley at blue hour, 35mm lens. Luscious, dimensional CGI with lovingly crafted materials, sophisticated chiaroscuro. An intimate world with vivid, modern cinematic color grading, dark, moody shadows and radiant layers of warm light.
Composition: Mostly deep shadow on the left 33 percent where we will place copy. The market is most visible on the right two-thirds. Near the center-right, the path continues into the distance leading to a glowing amber traditional Korean pavilion gate framed against a deep sapphire twilight sky and distant layered pine mountains, an elegant silhouette of N Seoul Tower far away. Keep the path in the foreground CLEAR for a standing presenter. Beautiful distinct swooping tiled hanok eaves and timber market stalls to either side of the path, saffron and crimson scalloped awnings, strings of glowing persimmon orange and red silk lanterns overhead arcing into the distance with amber pin lights, welcoming steam from stacks of bamboo dumpling baskets and an abundant right-hand stall selling golden street food, a few lush tree silhouettes. A subtle reflection of amber lights on the just-rained-on dark cobblestones. Wonderful foreground framing with a gorgeous large cluster of glowing folded ribbed red paper lanterns at the top right. Main detail near middle height, safe to crop to a wider format. Warm amber window lights against midnight indigo and ink blue. Inviting, premium 3D environment concept art, beautifully art-directed, authentic Korea, natural scale.
Avoid: NO text, no glyphs, no signs with words or symbols, no writing on lanterns, no branding, no logos, no UI or interface, no borders, no watermark, no people, no lettering, no cars, no flat cartoon, no oversaturation, no neon.
```

### studio/destinations.webp

```text
Use case: stylized-concept
Asset type: ONE square game asset atlas with four different beautifully sculpted premium isometric miniature models. A 2x2 grid with exactly four equal square cells. All four models are SEPARATE, each one entirely inside its own quadrant with a margin all around. Center the subjects at (25%,25%), (75%,25%), (25%,75%), (75%,75%). No borders or divider lines. Continuous featureless very dark ink black background (#07080c), identical black in all quadrants. Game menu art. No text anywhere.
Top left quadrant: a tiny ornate traditional Korean hanok street market on a floating pavement base, swooping tiled roof, red awnings, amber paper lanterns, spectacular warm windows and tiny colorful food baskets and a maple tree. Deep orange glows.
Top right quadrant: a stunning stylized purple cinema clapperboard with a black and lavender white striped open top, a violet 3D glowing play triangle on the front of the board, silver movie film reel and a curl of filmstrip beside it. Beautiful violet edge glow.
Bottom left quadrant: an exquisite festive emerald teal and forest green cuboid gift parcel with fine gold trim, fitted lid, knotted rich persimmon red satin ribbon around it, elegant red sculpted bow on top with a golden Korean decorative knot medallion, small teal silk pouch charm. Rich teal rim lighting.
Bottom right quadrant: a playful miniature logistics warehouse with a blue standing seam roof and bright windows, miniature blue and cream delivery truck in front of the warehouse, two cardboard packages. Cool electric blue rim lighting.
Style: jewel-like richly detailed high-end CGI board game miniatures, soft rounded bevels handmade details, strong warm key lights with colored rim lights and glints, beautiful physically based materials on the four models, each model angled in three-quarter isometric view, subjects each nearly fill its quadrant but nothing cut off. Keep generous pitch black margins between ALL subjects, all four similarly sized. No pedestals except the actual building footprints. No text, no lettering, no logos, no typography, no symbols except the play triangle, no interface, no people, no labels, no watermarks, no grid lines.
```

## MC 맥스 공개 무대 · 2026-12-22

- [배우 터치 입력](lens.js)과 [화면 위치](follow.js)를 분리했다. 배우 위에서 좌우로 끌면 회전한다. 위아래로 끌거나 길게 눌러 옮긴다. 두 손을 벌리면 먼저 전신이 들어가는 렌더링 영역을 키우고, 화면 한계에 닿으면 얼굴을 기준으로 카메라가 가까워진다. 두 번 탭하면 연출 시점으로 돌아온다. 마우스 휠과 방향키, 더하기와 빼기, 숫자 0도 지원한다.
- [공연표](repertoire.js)는 댄스 9개, 기획 공연 4개, 제스처 13개로 구성했다. 스크롤에는 8개 동작을 섞어 한 번씩 배정한다. 안내, 수동 조작, 방송과 무대 정지를 우선한다. 기기에서 동작 줄이기를 선택하면 자동 공연을 생략한다.
- [말풍선](dialogue.js)은 배우의 현재 위치와 화면 폭을 읽는다. 얼굴 옆에 여유가 없을 때는 하단으로 옮긴다. 첫 인사는 기존 음성 모델로 다시 합성했다. 예전 광고 초대장의 내부 식별자는 유지한다.
- [시장](../ui/village.js)은 직접 작성한 기와 상가, 음식 진열대, 냉장 배송차, 한글 간판으로 구성했다. 세부 질감은 [공통 셰이더](../ui/surface.js)에서 계산한다. 간판은 나눔고딕 Bold 윤곽을 사용했다. [서체 고지](../ui/lettering-OFL.txt)를 포함한다. 외부 생성 모델의 결과물은 사용하지 않았다.
- [회사 안내](../company.html#intro)의 설명은 [마크다운](../ui/records.js)으로 복사한다. [기업 개요](../company.html#profile) 표는 HTML과 탭 구분 텍스트를 함께 복사한다. 텍스트만 받는 앱에서는 [엑셀 파일](../ui/sheets.js)을 내려받아 셀 서식을 유지한다.
- 회귀 검사는 저장소에서 `node --test tools/*.test.mjs`로 실행한다. Chrome의 모바일 화면에서 입력, 배우 크기, 카메라 회전, 회전 유지, 원위치를 확인했다. 실물 휴대전화의 조작감과 모바일 GPU 성능은 별도 확인이 필요하다.

## 2026-12-22 · MC 맥스 내레이션 지연

S25의 이전 배포본에서 제스처 요청 시작부터 이어지는 MP3 응답 완료까지 첫 세 장면에 각각 약 708, 709, 848ms가 걸렸다. 이 수치는 요청을 기준으로 한 시간이다. 귀에 들리는 무음 길이와는 다르다. 특정 장면의 음성만 나오는 경우에는 무대 준비 여부도 따로 확인한다.

- [음성 재생](actor.js)은 첫인사의 파일을 미리 받고, 재생 중에 다음 대사 버퍼와 입 모양을 준비한다. 동작을 기다린 뒤 음성을 요청하던 순서를 없앴다. 최초 입장 시에는 무대 준비를 최대 7초 기다리고 이후 음성·자막을 진행한다. 데이터 절약 모드에서는 자동 사전 다운로드를 생략한다.
- [제스처](repertoire.js)는 무대별로 같은 File을 다시 쓴다. [무대 엔진](https://github.com/dimas-40/lfai-webgl/commit/b930f6e)은 맞춤 동작을 File 단위로 보관하며, 다음 동작을 준비하는 동안 현재 동작과 확대 배율을 유지한다. 선택을 바꾸거나 정지한 뒤 도착한 이전 요청은 재생하지 않는다.
- [음성 간격](../parcel/pauses.js)은 짧은 모노 대사에서 긴 무음만 줄인다. 첫인사 파일 가운데 1.27초의 공백은 0.42초가 된다. 원본 MP3는 유지하며 입 모양과 대사 중간의 동작은 재생 버퍼 시간을 따른다.
- [검사](../tools/narration.test.mjs)는 중복 요청, 재시도, 취소 뒤 늦게 완료된 동작, 무음 단축과 원본 보존을 검증한다. Chrome WebGPU의 별도 동작 시험에서 서로 다른 두 동작을 네 번 전환할 때 맞춤 작업은 2회였다. 이 값은 단말 성능 보증치가 아니다.

추가 실험에서 소프트웨어 WebGPU가 다음 프레임을 그리지 못할 때 소리는 진행해도 입과 강조 동작 시각이 수 초간 갱신되지 않는 현상을 확인했다. 홈과 선물 포장 화면 모두 [음성 재생 시간](../parcel/speech-clock.js)을 화면 갱신과 별도로 읽는다. 정지와 대사 종료 때 타이머를 해제한다. 이 조치는 느린 기기에서 건너뛴 화면 자체를 복원하지는 않는다.

## 2026-12-22 · 시장의 재질과 MC 맥스 말풍선

쇼핑 방송, [시장 투어](../company.html#business), [상자 속 장터](../parcel/)에서 같은 시장을 사용한다. 투어에서는 원근 카메라로 바꾸고 화면에서 누른 지점을 같은 투영의 광선으로 판정한다. 시장 모형의 접히는 구조는 선물 상자에 유지했다.

- [시장 모델](../ui/village.js)에 점포의 창틀과 가판대, 화물차 차체와 바퀴를 추가했다. [시장 셰이더](../ui/surface.js)는 노면과 금속, 유리, 간판에 서로 다른 반사와 빛을 적용한다. 반사는 셰이더로 근사한다.
- ImageGen으로 만든 [재질과 환경 지도 7종](../assets/street/)은 가상의 시장과 상품을 표현한다. 실제 입점업체의 사진이 아니다. WebGPU와 WebGL 2에서 입체 표면과 환경 조명에 사용하며 회전, 확대, 선택은 기존 3D 장면에서 처리한다. [카메라 모델](objects/studio.mesh)은 저장소 루트에서 `node tools/build-studio.mjs`로 다시 만든다.
- [위치 계산](bubble-layout.js)은 대사 길이별 줄바꿈 크기, 배우와 메뉴, 상품 화면의 영역을 비교한다. 말풍선 꼬리까지 12 CSS 픽셀 여유를 둔다. [배치 코드](dialogue.js)는 자리가 부족할 때 상품이나 링크 앞에 대사 한 줄을 위한 공간을 만들고 대사가 끝나면 원위치로 돌린다. 말풍선은 터치와 드래그를 가로채지 않는다.
- `node --test tools/*.test.mjs`로 위치 계산, 메시 선택 번호, 음성과 쇼핑 흐름을 확인한다. 별도 Chrome에서 소프트웨어 WebGPU와 WebGL 2로 투어 선택, 야경, 확대, 음식 회전, 선물 상자 열기를 점검했다. 레이아웃 시험은 실제 DOM에 시험 대사를 넣어 제어 영역과 교차하는지 확인한다. 실제 단말의 프레임 속도와 발열은 측정하지 않았다.

## 2026-12-22 · MC 맥스의 한국어 발음과 상품 소개 v63

손만두 방송의 첫인사는 얼굴을 보여 준다. 다음 장면은 접시와 배우의 화면상 위치를 비교한 뒤 해당 방향으로 손을 내민다. 시선은 접시 쪽을 먼저 보고 카메라로 돌아온다. 말풍선은 얼굴 아래로 옮겼다. 동작 줄이기 설정에서는 얼굴 확대와 자동 시선 이동을 생략한다. 음성 준비와 화면 연출은 별개로 진행한다.

- 기존 음원 17개를 16kHz 모노로 디코딩하고 ‘MC’를 ‘엠씨’로 정규화했다. 한국어 어절과 발음 사전을 맞춘 뒤 [Montreal Forced Aligner의 한국어 음향 모델](https://github.com/MontrealCorpusTools/mfa-models/blob/main/acoustic/korean/mfa/v3.0.0/README.md)로 대본과 음원의 시각을 정렬했다. [시간표](phone-times.js)는 10ms 단위의 구간 822개다. 음원을 바꾸면 대사 키별로 다시 정렬한 MFA JSON을 준비하고 저장소 루트에서 `python3 tools/pack-performance.py <폴더>`를 실행한다. 그대로인 음원은 해시로 대조한다.
- [Rhubarb의 입 모양 예시](https://github.com/DanielSWolf/rhubarb-lip-sync/blob/master/README.adoc)와 [TalkingHead의 시선 연출](https://github.com/met4citizen/TalkingHead/blob/main/README.md)을 참고했다. [자체 표정 계산](performance-line.js)은 F02 얼굴의 입술 변위를 사용한다. 턱과 입술을 따로 움직여 양순음에서 닫고 다음 모음을 준비한다. 입, 볼, 눈썹 등 20개 표정 채널을 초당 60회 기준으로 계산한다. 실제 화면 속도는 기기에 따라 다르다. 정렬표가 없거나 재생 길이 차이가 0.38초를 넘으면 기존 방식으로 재생한다.
- [손동작 변환기](../tools/mirror-offer.py)는 [기존 상품 제시 동작](https://dimas-40.github.io/lfai-webgl/stage/showroom/performance/offer.glb?v=28)의 좌우 관절 회전을 기본 자세에서 서로 변환한다. NumPy와 SciPy 환경에서 `python3 tools/mirror-offer.py offer.glb studio/offer-left.glb`로 만든다. 원본 얼굴, 안경, 음색과 공개 공연 목록은 유지한다.
- 412×915 화면의 Chromium WebGPU에서 손만두 네 장면의 표정 적용과 종료 후 시선 해제를 확인했다. 양순음 시작 10ms 후 가장 가까운 표정 표본에서 입술 중앙의 예상 간격이 1.2mm 미만인 지점은 기존 11/79곳, 새 버전 79/79곳이었다. 같은 시간표를 입력과 검사에 쓰므로 이 결과로 정렬 정확도나 사람이 느끼는 자연스러움을 평가할 수 없다. 실제 발화 영상과 비교하고 저사양 단말에서 화면 지연을 측정하는 것이 다음 단계다.
- Node 22에서 `node --test tools/*.test.mjs`로 음원 일치, 발음, 동작 취소, 자막 대체와 쇼핑 동작을 확인한다. 공개 합성 대사와 가상 메뉴만 사용했다.

## 2026-12-22 · MC 맥스의 한식 방송 세트와 표정 v64

[쇼핑 방송 보기](https://dimas-40.github.io/lfai-mxcm/?v=set64)에서 기존 MC 맥스와 예시 상품을 확인한다. 얼굴, 안경, 음원, 판매처 연결은 v63을 유지한다.

### 제작과 적용

- [ComfyUI Z-Image Turbo](https://docs.comfy.org/zh/tutorials/image/z-image/z-image-turbo)로 사람이 없는 한옥과 주방을 각각 한 장 만들었다. 주방 선반이 배우 머리와 겹쳐 [한옥 세트](https://github.com/dimas-40/lfai-mxcm/blob/00893a63cf76b5410328e8e25e2c68d34ddc69cb/studio/culinary.webp)를 선택했다. [생성 그래프](https://github.com/dimas-40/lfai-mxcm/blob/00893a63cf76b5410328e8e25e2c68d34ddc69cb/tools/hanok-set.json)의 입력은 영문 공간 묘사다. 인물 사진과 음원은 업로드하지 않았다. 원본 1536×1024에서 FFmpeg libwebp 품질 88, 압축 단계 6으로 변환했다. 방송에 들어갈 때 90,280바이트짜리 배경 한 장을 낮은 우선순위로 요청한다.
- [방송 세트와 조명](culinary.js)은 원래 쇼룸의 5개 광원 색과 구성을 확인하고 얼굴과 정장에 들어오는 빛을 조절한다. 세트는 2D 배경이며 MC와 상품은 계속 실시간 3D로 움직인다. 발밑 그림자는 화면에서 근사한다. 알려진 쇼룸 구성이 아니면 기본 광원을 유지한다. 종료하면 원래 광원과 시장을 복원한다. 데이터 절약 또는 배경 실패 시 기존 시장을 유지한다.
- [대화 애니메이션 연구](https://www.cs.cmu.edu/~dyadic-conversation/supp/Yang2020.pdf#page=8)의 음성 강세와 눈 깜빡임 연계를 참고했다. 자체 규칙은 기존 합성 음원 17개의 음높이와 음량에서 강세 54곳을 고른다. 눈썹이 먼저 올라가고 볼이 이어서 움직인다. 눈은 발화 중간의 짧은 쉼이나 강세 직후에 감았다 뜬다. 이전에는 각 대사의 64% 시점에 고정했다. 실제 사람의 동작을 추적한 결과와 구분한다.
- [시각표](expression-times.js)는 음원 정렬 후 Python과 NumPy, praat-parselmouth, FFmpeg를 설치한 환경에서 `python3 tools/score-expressions.py`로 재생성한다. 입력 음원의 해시를 먼저 검사한다. 브라우저는 시각표를 읽는다. 데이터 전송과 서버 추론 없이 표정을 재생한다.
- 상품을 가리키는 손도 자막 배치에서 보호한다. 결제 안내 도중 두 손으로 입을 덮는 동작을 가벼운 목례로 바꿨다.

### 확인 범위

Node 22에서 `node --test tools/*.test.mjs`로 38건을 검사했다. Chromium WebGPU에서 1366×868과 412×915 크기로 손만두 네 장면을 재생하고 종료 뒤 광원·시선 복원을 확인했다. 배경 요청을 차단한 동작 줄이기 환경에서 세 상품을 전환하고 닫았다. v63의 양순음 79개에 대한 모델 내부 검사를 유지했다. 다음 확인 대상은 저사양 실제 휴대전화의 첫 표시와 장시간 재생, 독립 시청자의 표정 선호도다.

## 2026-12-22 · 단일 3D 카메라로 통합한 MC 맥스 방송 v65

[품질 개선 계획과 채점 기준](QUALITY-100.md) · [공개 방송](https://dimas-40.github.io/lfai-mxcm/?v=room65)

- [한옥 모델](hanok.js)은 목재 기둥·보, 격자, 금속 문양, 바닥 타일, 도자기와 조명을 삼각형 67,088개로 구성한다. [방송 장면](pavilion.js)은 동일한 쇼룸의 카메라, 깊이 버퍼와 광원으로 배우와 상품, 진열대를 함께 그린다. v64의 고정 배경 및 로딩용 인물 사진은 방송 페이지에서 해제했다. 이번 단계에는 ComfyUI 호출이 없다.
- ‘쇼핑 방송 보기’에서 ‘3D 시점’을 누르면 좌우와 정면을 전환한다. 무대 빈 곳을 드래그하면 카메라, 접시를 드래그하면 음식, 배우를 드래그하면 인물의 각도가 바뀐다. 가격·대사와 구매 버튼은 HTML로 유지한다.
- 배우와의 접촉 그림자는 공통 쇼룸의 관절 투영을 사용한다. 진열대 아래 음영은 바닥 정점에서 계산한다. 방송 종료 시 원래 조명과 배우 프레임을 복구한다. 상태를 보존한 프레임 이동을 지원하지 않는 브라우저는 기존 실시간 3D 시장과 별도 3D 상품·배우를 사용한다.
- Node 22에서 공통 쇼룸의 three.core.js 사본을 THREE_CORE 환경 변수에 절대 경로로 지정하고 `node --test tools/*.test.mjs`로 검사한다. 선택적인 실제 세트 메시 검사를 포함해 40건을 통과했다. Chromium WebGPU에서 카메라 전환과 상품 회전, 세 메뉴 교체, 광원과 프레임 복귀를 확인했다. 저사양 실기기와 독립 시청자 평가는 남아 있다.

## 2026-12-22 · MC 맥스 방송 v66

[방송에서 확인](https://dimas-40.github.io/lfai-mxcm/?v=table66) · [품질 확인표](QUALITY-100.md) · [이전 버전](https://github.com/dimas-40/lfai-mxcm/tree/7ca52e57341c08e948929d9c53c76d0b3e8da055)

- v65에서는 카메라를 향해 그릇 전체가 기울었고, 삼각형 방향과 맞지 않는 법선 때문에 만두피가 검게 보였다. [식탁](counter.js)에 수평으로 그릇을 놓고 [음식 재질](dish.js)을 나누어 표면 법선을 다시 계산했다. 기존 배우와 세 메뉴의 원본을 그대로 쓴다.
- 쇼핑 방송에서 ‘음식 확대’를 누르면 공통 3D 카메라가 식탁 위로 이동한다. 좌우로 드래그하면 그릇이 돌아가고 위아래로 움직이면 내려다보는 각도가 변한다. 확대를 켜고 상품을 바꿀 때 시점이 초기화되던 문제를 수정했다. ‘배우 보기’를 누르면 진행자에게 돌아간다.
- Node 22와 쇼룸 Three.js로 43건을 통과했다. Chromium 모바일 크기에서 확대를 유지한 채 손만두, 쌀떡볶이, 소고기국, 손만두를 차례로 선택하고 방송을 종료해 조명과 배우 위치의 복귀를 확인했다. 세 메뉴의 기하 검사는 화면비 3종과 각도 37개를 사용한다.
- 기존 점수는 철회했다. 실제 단말의 시작 시간, 입술 동기 오차, 손과 의상 관통은 추가 측정 대상이다. 사용자 선호도와 상용 제품 대비 품질은 미평가다.
