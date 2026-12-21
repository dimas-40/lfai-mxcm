const marks = document.querySelectorAll('#symbol [aria-controls]')
for (const button of marks) {
  button.onclick = () => {
    for (const tab of marks) {
      tab.setAttribute('aria-pressed', String(tab === button))
      document.getElementById(tab.getAttribute('aria-controls')).hidden = tab !== button
    }
  }
}

const topics = {
  shop: '시장명과 점포명, 대표 메뉴를 알려주세요.',
  sales: '판매 채널이나 행사명, 장소, 일정과 희망 상품을 알려주세요.',
  project: '지자체 또는 상인회 이름, 시장과 참여 점포 규모를 알려주세요.',
  factory: '생산할 수 있는 식품 유형과 설비, 최소 생산 수량을 알려주세요.',
  delivery: '배송 권역과 집하 시간, 냉장·냉동 운송 가능 여부를 알려주세요.',
  ir: '소속과 관심 사업, 미팅을 희망하는 시기를 알려주세요.',
  career: '관심 있는 직무와 궁금한 점을 알려주세요.'
}
const inquiry = document.getElementById('inquiry')
function updateInquiry() {
  const subject = inquiry.selectedOptions[0].textContent
  document.getElementById('inquiryHint').textContent = topics[inquiry.value]
  document.getElementById('mailInquiry').href = 'mailto:contact@mxcm.co.kr?subject=' + encodeURIComponent(subject)
}
const requestedTopic = new URLSearchParams(location.search).get('topic')
if (Object.hasOwn(topics, requestedTopic)) inquiry.value = requestedTopic
inquiry.onchange = updateInquiry
updateInquiry()
for (const link of document.querySelectorAll('[data-inquiry]')) {
  link.addEventListener('click', () => {
    if (link.origin !== location.origin) return
    inquiry.value = link.dataset.inquiry
    updateInquiry()
  })
}

const player = document.getElementById('player')
const video = player.querySelector('video')
const fallback = player.querySelector('a')
for (const link of document.querySelectorAll('.reels a')) {
  link.onclick = event => {
    if (!player.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    document.getElementById('playing').textContent = link.querySelector('strong').textContent
    player.showModal()
    video.poster = link.querySelector('img').src
    video.src = link.href
    video.play().catch(() => { /* Native controls remain available. */ })
  }
}
video.onerror = () => {
  if (video.hasAttribute('src')) fallback.textContent = '영상을 불러오지 못했습니다. 공식 사이트에서 열기 ↗'
}
player.querySelector('button').onclick = () => player.close()
player.onclose = () => {
  video.pause()
  video.removeAttribute('src')
  video.load()
  fallback.textContent = '공식 사이트에서 영상 보기 ↗'
}

// Both sites use the same section IDs. Preserve the static, local directory without JS.
const official = document.getElementById('official')
const entries = document.querySelectorAll('.directory a')
function switchSite() {
  for (const entry of entries) {
    entry.href = (official.checked ? 'https://mxcm.co.kr/' : '') + entry.hash
  }
}
official.parentElement.hidden = false
official.onchange = switchSite
window.addEventListener('pageshow', switchSite)
switchSite()
