import { CardIllustration } from './CardIllustration'
import { Icon } from './Icon'
import { summarize } from '../lib/subscriptions'
import './overview.css'

interface Props {
  totals: ReturnType<typeof summarize>
  count: number
}

function Amount({value, unit = '원'}: {value: number; unit?: string}) {
  return <>{Math.round(value).toLocaleString('ko-KR')}<span className="amount-unit">{unit}</span></>
}

export function Overview({totals, count}: Props) {
  const now = new Date()
  const metrics = [
    {label:'월간 환산 지출', value:totals.monthly, icon:'wallet', detail:'모든 구독의 월간 환산 합계', code:'01'},
    {label:'연간 환산 지출', value:totals.annual, icon:'chart', detail:'1년 기준 예상 구독 비용', code:'02'},
    {label:'활성 구독', value:totals.active, icon:'layers', detail:`전체 ${count}개 구독 중`, code:'03', unit:'개'},
    {label:'이번 달 결제 예정', value:totals.upcoming, icon:'calendar', detail:`월말까지 남은 결제 ${totals.chargeCount}건`, code:'04'},
  ]
  return <section id="overview" aria-label="이번 달 구독 현황">
    <div className="hero">
      <div className="hero-content">
        <p className="eyebrow hero-kicker"><i/>MONTHLY OVERVIEW</p>
        <h1>이번 달 총 지출</h1>
        <div className="hero-amount"><Amount value={totals.monthly}/></div>
        <div className="hero-meta"><span className="period-pill">월간 환산</span>
          <span className="meta-rule"/><span><Icon name="calendar" size={13}/>
          {now.getFullYear()}년 {now.getMonth() + 1}월 기준</span>
        </div>
      </div>
      <div className="hero-art"><CardIllustration/></div>
      <span className="figure-label">FIG. 01 <i/> SUBSCRIPTION STACK</span>
      <i className="registration reg-tl"/><i className="registration reg-br"/>
    </div>
    <div className="metrics">
      {metrics.map(m => <article className={'metric metric-' + m.code} key={m.code}>
        <div className="metric-top"><span className="metric-icon"><Icon name={m.icon} size={17}/></span>
          <h2>{m.label}</h2><span className="metric-code">{m.code}</span></div>
        <p className="metric-value"><Amount value={m.value} unit={m.unit}/></p>
        <p className="metric-detail">{m.detail}</p>
      </article>)}
    </div>
  </section>
}
