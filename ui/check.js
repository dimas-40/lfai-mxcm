const steps = document.querySelectorAll('li')
const report = document.querySelector('#report')
const result = document.querySelector('#result')
let device, step = 0, stopped = false
function passed(){
 if(stopped){
  device?.destroy()
  throw Error('점검 시간 초과')
 }
 steps[step++].dataset.state = '통과'
}
async function check(){
 if(!window.isSecureContext) throw Error('유효한 HTTPS 주소로 다시 접속하세요.')
 passed()
 report.textContent = '장터 앱과 컴퓨트 셰이더를 확인하고 있습니다.'
 const [{checkPacking,orders}] = await Promise.all([
  import('./packing.js'),import('./render.js'),import('./village.js'),import('./gpu.js'),
  import('./quest.js'), import('./serving.js'), import('../rail/graph.js')
 ])
 passed()
 if(!navigator.gpu) throw Error('브라우저에서 WebGPU를 사용할 수 없습니다.')
 const adapter = await navigator.gpu.requestAdapter()
 if(!adapter) throw Error('사용 가능한 GPU가 없습니다. 브라우저와 그래픽 가속 설정을 확인하세요.')
 device = await adapter.requestDevice()
 passed()
 const counts = await checkPacking(device)
 passed()
 result.textContent = counts.map((count,i)=>orders[i].name+' '+count+orders[i].pack).join(' · ')
 report.textContent = '컴퓨트 셰이더 통과 · GPU 결과와 기준값 3건이 일치합니다.'
}
let timer
Promise.race([check(),new Promise((_,reject)=>{
 timer = setTimeout(()=>reject(Error('응답이 지연됩니다. 다시 검사하세요.')),20000)
})]).catch(e=>{
 stopped = true
 steps[step].dataset.state = '실패'
 report.textContent = step===1 ? '모듈을 불러오지 못했습니다. 파일 경로, MIME, CSP와 캐시를 확인하세요.' : e.message
}).finally(()=>{
 clearTimeout(timer)
 device?.destroy()
})
