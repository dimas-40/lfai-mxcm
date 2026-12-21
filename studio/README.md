# 맥스커머스 디지털 장터 · 대시보드

[야시장 무대](https://dimas-40.github.io/lfai-mxcm/)에서 배우를 누르면 인사한다. 왼쪽과 오른쪽으로 끌면 보는 방향을 바꿀 수 있다. 안내 듣기는 소개와 장보기 대사를 재생하고, 댄스 공연은 축하 멘트와 음악에 맞춰 살사 동작을 재생한다. 재생과 정지, 크게 보기를 지원한다.

## 화면 연결

| 입구 | 동작 |
| --- | --- |
| [홈](../index.html) | 쇼룸의 달리기 입장, 상품 안내, 오늘의 메뉴, 빠른 이동 |
| [상품 바로 열기](https://dimas-40.github.io/lfai-mxcm/?sku=MANDU-06) | 메뉴 상세에서 찜과 담기 |
| [장터 게임](../parcel/) | 상자 열기, 두 봉 담기, 판매처와 출연자 고르기 |
| [광고 스튜디오](https://dimas-40.github.io/lfai-mxcm/parcel/?start=studio) | 개봉과 포장을 건너뛰고 광고 선택부터 시작 |
| [회사 소개](../company.html#intro) | 3D 투어, 식품 전시, CI, 제휴 문의, 브랜드 필름과 상품 관계도 |
| [업무 포털](../portal/) | 가상 상품과 주문을 사용하는 업무 실습 |

상품과 포장 단위는 게임과 홈에서 함께 읽는다. 같은 탭에서 메뉴 수량과 찜, 수령 방식과 광고 종류를 세션 저장소로 전달한다. 저장이 차단되면 페이지 안에서만 유지된다. 실제 주문, 결제와 출고는 발생하지 않는다. 직원용 업무 시스템과 분리된 공개 체험판이다.

## 렌더링과 접근성

- [배우 연결](../parcel/showroom.js)은 같은 출처의 LFAI 쇼룸을 불러와 박씨 원본 얼굴 `parksy_face_v1/makeup/mk28_line`, 정장 001, 전신 애니메이션을 사용한다. 임시 오류에는 한 번 더 시도한다. 쇼룸의 얼굴 레이어와 안경, 형틀을 확인하고 별도 마스크를 적용하지 않는다. 쇼룸에 연결할 수 없는 환경에서는 같은 배우를 렌더링한 대기 화면과 음성 안내를 사용한다.
- [조명](lights.js)은 WebGPU 입자로 원근, 포인터 반응과 공연 효과를 계산한다. 시장 배경은 고정된 무대 이미지다. 배우와 배경은 서로 다른 레이어다. 상자와 장터를 직접 돌려 보려면 장터 게임으로 들어간다.
- 자동 소리는 없다. [배우 연출](actor.js)은 첫 터치 후 필요한 합성 음원만 디코딩하고 재생 시각과 대사에 맞춰 입 모양을 추정한다. 스크롤로 화면을 벗어나거나 다른 메뉴를 열면 재생을 멈춘다. 동작 줄이기를 켰거나 데이터 절약을 요청한 기기에서는 배우 자동 로드를 생략한다.
- 배우 원본은 쇼룸에 있다. 이 폴더에는 렌더링한 대기 포즈 `parksy.webp`와 합성 대사 `greet.mp3`, `hello.mp3`, `shop.mp3`만 포함한다. 원본 음성이나 학습 가중치는 포함하지 않는다.

## 무대 아트 제작 기록

내장 이미지 생성 도구로 무대와 메뉴 그림을 만들고 배포용 WebP로 인코딩했다. 아래는 최종 생성 프롬프트다.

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
