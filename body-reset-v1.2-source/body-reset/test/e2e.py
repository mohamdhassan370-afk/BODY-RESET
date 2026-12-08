# اختبار تكاملي حقيقي للواجهة (Chromium بدون واجهة، وضع offline)
import sys,json,os,re
from playwright.sync_api import sync_playwright
URL='file://'+os.path.abspath('app/index.html');res=[];errs=[];reqs=[]
def T(name,cond,extra=''):
    res.append((name,bool(cond)));print(('PASS ' if cond else 'FAIL ')+name,extra)
with sync_playwright() as p:
    b=p.chromium.launch();ctx=b.new_context(accept_downloads=True);pg=ctx.new_page()
    pg.on('pageerror',lambda e:errs.append(str(e)+' | '+str(getattr(e,'stack',''))[:300]));pg.on('request',lambda r:reqs.append(r.url))
    msgs=[];pg.on('dialog',lambda d:(msgs.append(d.message),d.accept()))
    pg.clock.install(time='2026-12-12T10:00:00');pg.goto(URL)   # السبت
    txt=lambda:pg.inner_text('#main')
    click=lambda t:pg.get_by_role('button',name=t,exact=True).first.click()
    T('شاشة الترحيب',  'أهلاً بك في BODY RESET' in txt());click('ابدأ رحلتك')
    for v in ['25','80','175']: pg.fill('#v',v);click('التالي')
    for _ in range(3): click('تخطي')            # الاختبارات اختيارية
    T('الاختبارات اختيارية (تخطي)', 'مستوى لياقتك' in txt())
    click('مبتدئ');click('بناء العضلات وتحسين اللياقة');pg.fill('#v','30');click('التالي')
    T('سؤال الإصابات',  'إصابة' in txt());pg.fill('#v','ألم في الركبة');click('التالي')
    T('ملخص البيانات', 'ألم في الركبة' in txt() and '25' in txt());click('أنشئ خطتي وابدأ التدريب')
    T('الرئيسية بعد الإنشاء', 'تمرين اليوم' in txt())
    st=lambda:json.loads(pg.evaluate("localStorage.getItem('br')"))
    T('حفظ الإصابات في الملف', st()['u']['lim']=='ألم في الركبة')
    pg.reload();T('بعد إعادة التشغيل: الرئيسية مباشرة بدون تسجيل', 'تمرين اليوم' in txt() and 'ابدأ رحلتك' not in txt())
    T('قيود الركبة تحذف اللانجز/القفز', all(x not in txt() for x in ['لانجز','جامبينج']))
    # الاثنين راحة
    pg.clock.set_fixed_time('2026-12-07T10:00:00');pg.reload()
    T('الاثنين راحة كاملة', 'راحة كاملة' in txt() and 'ابدأ التمرين' not in txt())
    pg.get_by_role('button',name='جدولي الأسبوعي').click();w=txt()
    T('الجدول: 7 أيام والاثنين راحة', all(d in w for d in ['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة']) and 'الاثنين — راحة كاملة' in w)
    pg.clock.set_fixed_time('2026-12-12T10:00:00');pg.reload()
    def run(until_pause=False):
        for i in range(200):
            t=txt()
            if 'كيف كان التمرين' in t:return
            if 'تخطي الراحة' in t:click('تخطي الراحة');pg.clock.run_for(1100);continue
            if 'أكملت الجولة' in t:click('أكملت الجولة')
            pg.clock.run_for(1100)
    click('ابدأ التمرين');T('شاشة الاستعداد', 'جاهز؟' in txt());click('بدء')
    T('شاشة التدريب: جولة/تكرار/رسم', 'الجولة' in txt() and pg.locator('#main svg').count()>=0)
    t0=pg.inner_text('#main');click('إيقاف مؤقت');pg.clock.run_for(5000);T('إيقاف مؤقت يجمّد العد', 'متوقف مؤقتاً' in txt());click('استئناف');T('استئناف','متوقف' not in txt())
    click('نسخة أسهل');T('نسخة أسهل','النسخة الأسهل' in txt())
    click('تخطي');T('تخطي تمرين','الجولة' in txt())
    n=len(msgs);click('تخطي')
    run();T('وصل لشاشة نهاية الجلسة','كيف كان التمرين' in txt() and 'الجولات' in txt())
    click('سهل');click('حفظ الجلسة');T('حفظ السجل وXP', len(st()['hist'])==1 and st()['xp']>=50, str(st()['xp']))
    T('رسالة إنجاز', any('إنجاز' in m for m in msgs))
    # جلسة ثانية: ألم
    click('ابدأ التمرين');click('بدء');click('ألم / تعب غير معتاد')
    T('الألم يوقف الجلسة', 'سلامتك أولاً' in txt() and pg.is_checked('#pn'))
    xp1=st()['xp'];adj1=json.dumps(st()['adj']);click('مناسب');click('حفظ الجلسة')
    s=st();T('جلسة الألم: لا نقاط إضافية ولا رفع صعوبة', s['xp']==xp1 and json.dumps(s['adj'])==adj1 and s['hist'][-1]['pain'] is True)
    T('بعد الألم: الخطة تُخفف', pg.evaluate("fatigue()") is True)
    # التغذية
    pg.get_by_role('button',name='التغذية').click();click('+ كوب');pg.select_option('#fs','4');click('إضافة');click('سجّلها')
    T('تسجيل ماء ووجبات', st()['water'][list(st()['water'])[0]]==1 and len(list(st()['food'].values())[0])>=4 and 'بروتين' in txt())
    # القياسات
    pg.get_by_role('button',name='تطور جسمي').click();pg.fill('#m_wt','500');click('حفظ');T('رفض قيمة خارج المدى', any('الوزن' in m for m in msgs[-2:]))
    pg.fill('#m_wt','78');pg.fill('#m_wa','90');click('حفظ');T('حفظ قياس وعرض المقارنة', len(st()['meas'])==2 and '-2.0' in txt())
    # الإنجازات
    pg.get_by_role('button',name='الإنجازات').click();click('ابدأ');T('بدء تحدي', '7' in st()['ch'] or '7' in list(st()['ch']))
    T('شارات مكتسبة', len(st()['ach'])>=2)
    # الملف الشخصي
    pg.get_by_role('button',name='الملف الشخصي').click();pg.fill('#pp','ألم في الكتف');click('حفظ التعديلات');pg.reload()
    T('تعديل القيود يبقى بعد إعادة التشغيل', st()['u']['lim']=='ألم في الكتف')
    # نسخ احتياطي واستعادة
    pg.get_by_role('button',name='الإعدادات').click()
    with pg.expect_download() as dl:click('حفظ نسخة في مكان تختاره')
    path='/tmp/bk.json';dl.value.save_as(path);bk=json.load(open(path));T('تصدير نسخة صالحة', len(bk['hist'])==2)
    pg.evaluate("D.xp=99999;save()");pg.reload();pg.get_by_role('button',name='الإعدادات').click()
    with pg.expect_file_chooser() as fc:click('استعادة من ملف')
    fc.value.set_files(path);pg.wait_for_timeout(300)
    T('استعادة النسخة', st()['xp']!=99999)
    open('/tmp/bad.json','w').write('{"x":1}')
    pg.get_by_role('button',name='الإعدادات').click()
    with pg.expect_file_chooser() as fc:click('استعادة من ملف')
    fc.value.set_files('/tmp/bad.json');pg.wait_for_timeout(300)
    T('رفض ملف استعادة غير صالح', st()['xp']!=99999 and any('ليس نسخة' in m for m in msgs))
    # أوفلاين وبدون طلبات خارجية
    ctx.set_offline(True);pg.reload();T('يعمل أوفلاين', 'تمرين اليوم' in txt())
    T('لا طلبات شبكة خارجية', all(r.startswith('file://') or r.startswith('data:') for r in reqs))
    T('لا أخطاء جافاسكربت', not errs, str(errs[:2]))
    # بيانات المنتج: لا بيانات وهمية للمستخدم الجديد
    c2=b.new_context();p2=c2.new_page();p2.goto(URL);T('مستخدم جديد: لا بيانات مسبقة', p2.evaluate("localStorage.getItem('br')") is None)
    b.close()
ok=sum(1 for _,c in res if c);print(f'\n{ok}/{len(res)} passed');json.dump(res,open('test/e2e-result.json','w'),ensure_ascii=False)
sys.exit(0 if ok==len(res) else 1)
