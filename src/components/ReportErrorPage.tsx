import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle, ArrowRight, Calculator, CalendarDays, Check, CheckCircle2,
  ChevronDown, Home, Lightbulb, Loader2, Mail, MessageSquareText, MonitorCog,
  School, SearchX, Send, ShieldCheck,
} from 'lucide-react';
import { callBackend, isBackendError } from '../lib/api';
import { withBasePath } from '../lib/routes';
import PageTopbar from './PageTopbar';
import mailbox from './report-mailbox.svg';
import './report-error-page.css';

const reportTypes = [
  {
    value: 'school_data', label: '學校與科別資料', icon: School,
    hint: '請提供校名、科別、有誤的內容與資料來源。',
    example: '在「搜尋學校與科別」看到○○高中資訊科招收 40 人，今年的招生簡章第 12 頁寫的是 32 人。',
  },
  {
    value: 'missing_school', label: '學校或科別遺漏', icon: SearchX,
    hint: '請寫下就學區、找不到的學校或科別，以及你在哪裡查到這項資訊。',
    example: '選擇基北區後，找不到○○高工今年新設的多媒體設計科。學校官網的招生公告有列出這個科別。',
  },
  {
    value: 'score_calc', label: '計分與規則', icon: Calculator,
    hint: '請寫下就學區、計分項目、網站顯示的結果和你預期的結果。',
    example: '在○○區的「模擬志願序」裡，第 6 志願顯示 10 分，依照今年簡章的比序表應該是 9 分。',
  },
  {
    value: 'schedule_data', label: '重要日期與時程', icon: CalendarDays,
    hint: '請寫下活動名稱、網站上的日期，以及最新公告的日期或網址。',
    example: '「重要日期」把○○區報名截止日列為 6 月 20 日，招生委員會最新公告已改成 6 月 21 日。',
  },
  {
    value: 'system_bug', label: '功能使用異常', icon: MonitorCog,
    hint: '請描述使用的裝置和瀏覽器、點了哪些按鈕，以及畫面出現的狀況。',
    example: '我用 iPhone 的 Safari 開啟「模擬志願序」，選好學校後按「加入志願」，清單仍顯示 0 筆。',
  },
  {
    value: 'other', label: '其他問題或建議', icon: MessageSquareText,
    hint: '請寫下遇到問題的頁面、當時的情況，或希望增加的功能。',
    example: '在手機上比較學校時，捲到表格下方就看不到校名了。希望可以把校名固定在最上方。',
  },
] as const;

const inappropriateContentPatterns = [/幹/, /靠北/, /靠腰/, /三小/, /白癡/, /智障/, /低能/, /去死/, /王八/, /垃圾/, /賤/, /婊/, /操/, /肏/, /屌/, /雞巴/, /機掰/, /懶叫/, /洨/, /精液/, /陰莖/, /陰道/, /fuck/, /shit/, /bitch/, /asshole/];
const hasInappropriateContent = (value: string) => inappropriateContentPatterns.some((pattern) => pattern.test(value.toLowerCase().replace(/[\s\u200b\u200c\u200d\p{P}\p{S}_]+/gu, '')));

function ReportExample({ example }: { example: string }) {
  return (
    <div className="issue-example">
      <strong><Lightbulb size={18} aria-hidden="true" />回報範例</strong>
      <p>{example}</p>
    </div>
  );
}

export default function ReportErrorPage() {
  const [category, setCategory] = useState<(typeof reportTypes)[number]>(reportTypes[0]);
  const [description, setDescription] = useState('');
  const [email, setEmail] = useState('');
  const [showExample, setShowExample] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [invalidField, setInvalidField] = useState<'description' | 'email' | null>(null);
  const descriptionField = useRef<HTMLTextAreaElement>(null);
  const emailField = useRef<HTMLInputElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const blocked = hasInappropriateContent(description);

  useEffect(() => {
    if (submitted) {
      title.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [submitted]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError('');
    if (!description.trim() || blocked) {
      setInvalidField('description');
      descriptionField.current?.focus();
      return;
    }
    if (!emailField.current?.validity.valid) {
      setInvalidField('email');
      emailField.current?.focus();
      return;
    }
    setInvalidField(null);
    setSubmitting(true);
    try {
      const result = await callBackend<{ success: boolean }>({
        action: 'reportError',
        payload: { type: category.value, description: description.trim(), email: email.trim() },
      });
      if (result?.success) setSubmitted(true);
      else setError('無法確認回報是否送達，請稍後再試。');
    } catch (err) {
      setError(isBackendError(err) && err.status === 429
        ? '短時間內送出的回報過多，請稍後再試。'
        : '無法確認回報是否送達。請檢查網路連線，稍後再試。');
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setCategory(reportTypes[0]);
    setDescription('');
    setEmail('');
    setShowExample(false);
    setInvalidField(null);
    setError('');
    setSubmitted(false);
    requestAnimationFrame(() => {
      title.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
  }

  const descriptionError = blocked
    ? (description.includes('操作')
      ? '請改寫「操作」一詞，例如將「無法操作」改成「點選後沒有反應」。'
      : '部分文字無法送出，請換個說法再試。')
    : invalidField === 'description' ? '請描述你遇到的問題。' : '';

  return (
    <main className="issue-page">
      <div className="issue-shell">
        <PageTopbar title="問題回報" />
        <div className="issue-layout">
          <div className="issue-intro">
            <header className="issue-poster">
              <div>
                <h1 ref={title} tabIndex={-1}>{submitted ? '回報已送出' : '問題回報'}</h1>
                <p>{submitted
                  ? '謝謝你幫忙，讓更多人能找到正確的升學資訊。'
                  : <>資料有誤或功能異常？<br />告訴我們問題出在哪裡。</>}</p>
              </div>
              <img src={mailbox} alt="" width="428" height="258" />
            </header>
            {!submitted && <aside aria-live="polite"><ReportExample example={category.example} /></aside>}
          </div>

          {submitted ? (
            <section className="issue-panel issue-receipt" aria-labelledby="receipt-title">
              <span className="issue-success-icon"><CheckCircle2 size={34} aria-hidden="true" /></span>
              <h2 id="receipt-title">已收到你的回報</h2>
              <p>回報類型為「{category.label}」。我們會依照你提供的線索查核。</p>
              <ol>
                <li><strong>確認問題</strong>依照描述找到相關頁面與項目。</li>
                <li><strong>查核內容</strong>比對官方資料，或重現你遇到的狀況。</li>
                <li><strong>必要時聯繫</strong>需要補充細節時，我們會寄信給你。</li>
              </ol>
              <div className="issue-receipt-actions">
                <a className="issue-primary" href={withBasePath('/')}><Home size={18} aria-hidden="true" />回到首頁</a>
                <button type="button" onClick={reset}>再回報一項<ArrowRight size={17} aria-hidden="true" /></button>
              </div>
            </section>
          ) : (
            <form className="issue-panel" onSubmit={handleSubmit} noValidate aria-label="問題回報" aria-busy={submitting}>
              <fieldset disabled={submitting}>
                <legend className="issue-label">問題類型<small>必填</small></legend>
                <div className="issue-options">
                  {reportTypes.map(item => (
                    <label className="issue-choice" key={item.value}>
                      <input
                        type="radio" name="report-type" required value={item.value}
                        checked={category.value === item.value}
                        onChange={() => setCategory(item)}
                      />
                      <span className="issue-choice-body">
                        <span className="issue-icon"><item.icon size={21} aria-hidden="true" /></span>
                        {item.label}
                        <span className="issue-check" aria-hidden="true"><Check size={13} strokeWidth={3.5} /></span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="issue-field">
                <div className="issue-field-heading">
                  <label className="issue-label" htmlFor="report-description">問題描述<small>必填</small></label>
                  <button
                    type="button" className="issue-example-switch" aria-expanded={showExample}
                    aria-controls="issue-example-mobile" onClick={() => setShowExample(!showExample)}
                  >
                    {showExample ? '收起範例' : '查看範例'}<ChevronDown size={16} aria-hidden="true" />
                  </button>
                </div>
                <div id="issue-example-mobile" hidden={!showExample}><ReportExample example={category.example} /></div>
                <p className="issue-hint" id="report-description-hint">{category.hint}</p>
                <div className="issue-textbox" data-invalid={!!descriptionError}>
                  <textarea
                    id="report-description" ref={descriptionField} required readOnly={submitting}
                    rows={4} maxLength={5000} placeholder="請在這裡描述問題…"
                    aria-describedby="report-description-hint report-description-count report-description-error"
                    aria-invalid={!!descriptionError}
                    value={description}
                    onChange={event => {
                      setDescription(event.target.value);
                      if (invalidField === 'description') setInvalidField(null);
                    }}
                  />
                  <span id="report-description-count">{description.length} / 5000</span>
                </div>
                <p className="issue-invalid" id="report-description-error" role="alert">{descriptionError}</p>
              </div>

              <div className="issue-field">
                <label className="issue-label" htmlFor="report-email">聯絡信箱<small>必填</small></label>
                <p className="issue-hint" id="report-email-hint">需要補充資訊時，我們會透過這個信箱聯繫你。</p>
                <div className="issue-mail">
                  <Mail size={19} aria-hidden="true" />
                  <input
                    type="email" id="report-email" ref={emailField} required readOnly={submitting}
                    placeholder="name@example.com" maxLength={320} autoComplete="email"
                    aria-describedby="report-email-hint report-email-error" aria-invalid={invalidField === 'email'}
                    value={email}
                    onChange={event => {
                      setEmail(event.target.value);
                      if (invalidField === 'email') setInvalidField(null);
                    }}
                  />
                </div>
                <p className="issue-invalid" id="report-email-error" role="alert">
                  {invalidField === 'email' && '請填寫有效的電子郵件地址。'}
                </p>
              </div>

              {error && <div className="issue-error" role="alert"><AlertCircle size={18} aria-hidden="true" />{error}</div>}
              <div className="issue-actions">
                <div className="issue-privacy">
                  <ShieldCheck size={18} aria-hidden="true" />
                  <p>請勿填寫准考證號或身分證字號。<a href={withBasePath('/privacy')} target="_blank" rel="noopener noreferrer">隱私權政策<span className="sr-only">（另開分頁）</span></a></p>
                </div>
                <button type="submit" className="issue-primary" disabled={submitting || blocked}>
                  {submitting
                    ? <><Loader2 size={18} className="animate-spin" aria-hidden="true" />傳送中…</>
                    : <><Send size={18} aria-hidden="true" />送出問題回報</>}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
