"""Browser smoke tests against local files. Install Playwright + Chromium first."""
import io
import wave
import sys
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


def test_show(page, gpu):
    loc = page.locator
    loc('#talk [data-show]').click()
    expect(loc('#showMode')).to_contain_text('WebGPU' if gpu else 'WebGL 2', timeout=18000)
    loc('[data-actor="dumpling"]').click()
    expect(loc('[data-actor="dumpling"]')).to_have_attribute('aria-pressed', 'true')
    for index in (1, 2, 3):
        loc(f'[data-cue="{index}"]').click()
        loc('#seekShow').evaluate("""input => {
            input.value = Number(input.max) * .74
            input.dispatchEvent(new Event('input'))
        }""")
        expect(loc('#showInfo')).to_contain_text(f'{index+1} / 4')
    expect(loc('#showDish')).to_be_visible()
    loc('#showDish').click()
    expect(loc('#theater')).to_be_hidden()
    expect(loc('#picks button').nth(1)).to_have_attribute('aria-pressed', 'true')
    loc('#talk [data-show]').click()
    expect(loc('#showDish')).to_be_hidden()
    wav = io.BytesIO()
    with wave.open(wav, 'wb') as stream:
        stream.setparams((1, 2, 8000, 0, 'NONE', 'none'))
        stream.writeframes(bytes(32000))
    for slot in ('taste', 'sing'):
        loc('#mix').click()
        loc(f'[data-track="{slot}"]').set_input_files(
            {'name':'test.wav','mimeType':'audio/wav','buffer':wav.getvalue()})
        expect(loc('#tracks')).to_be_hidden()
        expect(loc('#showMode')).to_contain_text('내 기기 음원')
    loc('#theater [data-close]').click()
    expect(loc('#theater')).to_be_hidden()
    # HTMLDialogElement emits close asynchronously after the dialog becomes hidden.
    page.wait_for_function("Array.from(document.querySelectorAll('[data-track]')).every(i => !i.files.length)")
    print('PASS render, cast, scenes, local dubbing, song, close', flush=True)


def run(browser, prefix, width, height, *, gpu=True, blocked=False):
    base = 'https://market.test' + prefix
    site = ROOT if prefix != '/' else ROOT / 'dist/site'
    errors = []
    page = browser.new_page(viewport={'width': width, 'height': height},
                            reduced_motion='reduce', has_touch=width <= 500, locale='ko-KR')
    page.set_default_timeout(12000)
    page.on('pageerror', lambda exc: errors.append(str(exc)))

    def serve(route):
        url = urlsplit(route.request.url)
        path = url.path.removeprefix(prefix)
        file = (site / path).resolve()
        if file.is_dir():
            file = file / 'index.html'
        if (url.netloc != 'market.test' or not url.path.startswith(prefix)
                or not file.is_relative_to(site) or not file.is_file()
                or route.request.method != 'GET'):
            errors.append(route.request.url)
            return route.abort()
        if blocked and path == 'ui/packing.js':
            return route.fulfill(content_type='text/html', body='<p>Missing file</p>')
        route.fulfill(path=file)

    page.route('**/*', serve)
    if not gpu:
        page.add_init_script("Object.defineProperty(navigator,'gpu',{value:undefined})")
    page.goto(base + 'gpu-check.html')
    loc = page.locator
    if blocked or not gpu:
        expect(loc('li').nth(1 if blocked else 2)).to_have_attribute('data-state', '실패')
        if blocked:
            assert not errors, errors
            print('PASS wrong MIME detected')
            page.close()
            return
    else:
        expect(loc('li[data-state=통과]')).to_have_count(4, timeout=24000)
        expect(loc('#result')).to_have_text('쌀떡볶이 3팩 · 손만두 2봉 · 소고기국 4팩')
    loc('a.btn').click()
    if gpu:
        expect(loc('#scene.ready[data-compute=passed]')).to_have_count(1, timeout=16000)
        expect(loc('[data-engine]')).to_have_text('WebGPU 3D')
        loc('[data-light]').click()
        expect(loc('#business.night')).to_be_visible()
        loc('[data-zoom]').first.click()
        loc('[data-reset]').click()
        loc('[data-light]').click()
    else:
        expect(loc('[data-engine]')).not_to_have_text('WebGPU 3D')
    if '--stage-only' in sys.argv:
        test_show(page, gpu)
        assert not errors, errors
        page.close()
        return
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    expect(loc('#stamps i')).to_have_count(5)

    def act(code):
        item = loc(f'#talk [data-action="{code}"]')
        if width <= 500:
            item.tap()
        else:
            item.click()

    act('resume')
    for menu in range(3):
        if menu:
            act('replay')
        act(menu)
        act(0)
        expect(loc('#score')).to_have_text('1 / 5')
        expect(loc('#talk .wrong')).to_be_visible()
        act(1)
        act(0)
        act(menu)
        act(1)
        expect(loc('#score')).to_have_text('5 / 5')
        expect(loc('#stamps .earned')).to_have_count(5)
        expect(loc('#talk h2')).to_contain_text('배송 완료')
    loc('.tabs [href="#serving"]').click()
    expect(loc('#serving')).to_be_visible()
    loc('#dishes button').first.click()
    expect(loc('#dish')).to_be_visible()
    loc('#toServing').click()
    expect(loc('#dishName')).to_have_text('시장 쌀떡볶이')
    loc('.tabs [href="#business"]').click()
    expect(loc('#business')).to_be_visible()
    loc('.tabs [data-onto]').click()
    expect(loc('#ledger')).to_be_visible()
    loc('#ledger .close').click()
    expect(loc('#ledger')).to_be_hidden()
    loc('#burger').click()
    loc('#nav [href="#contact"]').click()
    loc('#offer').click()
    expect(loc('#proposal')).to_be_visible()
    expect(loc('#consent')).to_be_hidden()
    page.keyboard.press('Escape')
    loc('.tabs [href="#business"]').click()
    expect(loc('#score')).to_have_text('5 / 5')
    test_show(page, gpu)
    assert not errors, errors
    print('PASS', prefix, width, height, loc('[data-engine]').text_content(), '3 menus and navigation')
    page.close()


if __name__ == '__main__':
    with sync_playwright() as p:
        # Software adapter flags are for isolated tests only.
        browser = p.chromium.launch(
            executable_path=next((arg for arg in sys.argv[1:] if not arg.startswith('--')),None),
            args=['--enable-gpu', '--enable-unsafe-webgpu', '--use-vulkan=swiftshader',
                  '--use-angle=vulkan', '--enable-unsafe-swiftshader',
                  '--enable-features=Vulkan', '--disable-vulkan-surface'])
        run(browser, '/', 1280, 800)
        run(browser, '/lfai-mxcm/', 390, 844)
        run(browser, '/', 360, 640, gpu=False)
        run(browser, '/', 844, 390, blocked=True)
        browser.close()
