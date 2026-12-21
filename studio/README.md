# 맥스커머스 디지털 장터 · 대시보드

[야시장 무대](https://dimas-40.github.io/lfai-mxcm/)에서 배우를 누르면 인사한다. 원하는 곳으로 배우를 끌어 놓을 수 있다. 다음 스크롤부터 다시 상품을 따라간다. 안내 듣기는 소개와 장보기 대사를 재생하고, 댄스 공연은 축하 멘트와 음악에 맞춰 살사 동작을 재생한다. 재생과 정지, 크게 보기를 지원한다.

## 화면 연결

| 입구 | 동작 |
| --- | --- |
| [홈](../index.html) | 쇼룸의 달리기 입장, 상품 안내, 오늘의 메뉴, 빠른 이동 |
| [상품 바로 열기](https://dimas-40.github.io/lfai-mxcm/?sku=MANDU-06) | 메뉴 상세에서 찜과 담기 |
| [장터 게임](../parcel/) | 상자 열기, 두 봉 담기, 판매처와 출연자 고르기 |
| [광고 스튜디오](https://dimas-40.github.io/lfai-mxcm/parcel/?start=studio) | 개봉과 포장을 건너뛰고 광고 선택부터 시작 |
| [회사 소개](../company.html#intro) | 3D 투어, 식품 전시, CI, 제휴 문의, 브랜드 필름과 상품 관계도 |

상품과 포장 단위는 게임과 홈에서 함께 읽는다. 같은 탭에서 메뉴 수량과 찜, 수령 방식과 광고 종류를 세션 저장소로 전달한다. 저장이 차단되면 페이지 안에서만 유지된다. 실제 주문, 결제와 출고는 발생하지 않는다. 직원용 업무 시스템과 분리된 공개 체험판이다.

## 쇼핑 호스트와 상품 모형

- [무대 연결](../parcel/showroom.js)은 같은 출처의 LFAI 쇼룸에서 박씨 얼굴 `parksy_face_v1/makeup/mk28_line`, 안경 2, HEAD03, 정장 001과 CUT-12R 전신을 확인한다. 별도 마스크를 적용하지 않는다. 연결이 실패해도 장보기와 음성 안내는 계속 쓸 수 있다.
- [배우 이동](follow.js)은 스크롤 중에는 달리기, 멈춘 뒤에는 상품 안내를 요청한다. 포인터를 잠시 두거나 모형을 돌리면 해당 메뉴를 소개한다. 모바일에서는 가격과 담기 버튼 사이에 선다. 브라우저가 `moveBefore`를 지원하면 상세창에도 같은 쇼룸을 옮긴다. 미지원 환경에서는 상세창이 열린 동안 배우를 숨긴다.
- [음성 연출](actor.js)은 사용자가 안내를 켠 뒤 박씨 합성 음성을 재생한다. 스크롤과 상품 선택에 맞춘 음성 11개를 추가했다. 한글 모음과 음량을 이용해 입 모양을 근사한다. 대사와 자막만 배포하며 학습 가중치와 원본 음성은 포함하지 않는다.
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
