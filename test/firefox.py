"""Runs the same test pages in a real Firefox. Usage: firefox.py <firefox binary> <geckodriver> <xpi> [page,page]"""
import json, subprocess, sys, time, os
from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.firefox.service import Service
here = os.path.dirname(os.path.abspath(__file__))
srv = subprocess.Popen(['node', '-e', "const {pages}=require('./pages.cjs');const {T}=require('./ads-pages.cjs');console.log(JSON.stringify([Object.keys(pages),Object.fromEntries(Object.entries(T).map(([k,v])=>[k,v[1]]))]))"], cwd=here, stdout=subprocess.PIPE, text=True)
names, ads = json.loads(srv.stdout.readline())
o = Options(); o.binary_location = sys.argv[1]; o.add_argument('-headless')
for k, v in {'network.dns.forceResolve': '127.0.0.1', 'network.proxy.type': 0, 'dom.security.https_first': False, 'dom.min_background_timeout_value': 4, 'dom.timeout.enable_budget_timer_throttling': False}.items(): o.set_preference(k, v)
try: d = webdriver.Firefox(options=o, service=Service(sys.argv[2], service_args=['--allow-system-access'], log_output='/tmp/t/gecko.log'))
except BaseException: srv.kill(); raise
try:
    d.install_addon(sys.argv[3], temporary=True); time.sleep(3)
    print('Firefox', d.capabilities['browserVersion'])
    VIS = """const b=[...document.querySelectorAll('#b,.klaro .cookie-notice,.klaro .cookie-modal,.cc-window,#cc-main .cm,#tarteaucitronAlertBig')].find(b=>{const s=getComputedStyle(b);return b.getBoundingClientRect().height>0&&s.visibility!='hidden'&&s.opacity>.05});
    return {seenFrames:window.seen,clicked:window.clicked,scroll:getComputedStyle(document.body).overflowY,now:!!b,cookie:document.cookie.slice(0,80)}"""
    # one page at a time: background tabs are throttled and would not behave like a page someone reads
    for n in (sys.argv[4].split(',') if len(sys.argv) > 4 else names):
        host = {'siteCss': 'hi-tec.com.pl'}.get(n, n.lower().replace('_', '') + '.test')
        d.get(f'http://{host}:8123/{n}'); time.sleep(25 if n == 'tuyaLate' else 7 if n in ('late', 'loop', 'broken', 'tuyaHuge') else 3.5)
        print(n.ljust(10), json.dumps(d.execute_script(VIS), ensure_ascii=False))
    def ad(n):
        d.get(f'http://a.test:8140/{n}'); time.sleep(3)
        return int(d.execute_script("return document.getElementById('x').getBoundingClientRect().height>0"))
    print('ad spaces off by default, slot visible:', ad('slot'))
    # WebDriver may not open an extension's own page by address, so the popup is opened from Firefox's own side.
    with d.context(d.CONTEXT_CHROME):
        d.execute_script("""const p=WebExtensionPolicy.getByID('cookies-ok@peter-kubin');
          gBrowser.selectedTab=gBrowser.addTab(p.getURL('popup.html'),{triggeringPrincipal:Services.scriptSecurityManager.getSystemPrincipal()})""")
    time.sleep(1); d.switch_to.window(d.window_handles[-1])
    print('popup:', d.find_element('css selector', 'body').text.replace('\n', ' | '))
    d.find_element('id', 'adSpaces').click(); time.sleep(1)
    d.switch_to.window(d.window_handles[0])
    bad = [n for n, want in ads.items() if ad(n) != want]
    print('ad spaces on, wrong:', bad)
finally:
    d.quit(); srv.kill()
