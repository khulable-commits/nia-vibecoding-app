import deskArt from './desk-still-life.svg'

export default function JournalHero() {
  return <section className="journal-hero" aria-labelledby="welcome-title">
    <div className="hero-copy">
      <p className="hero-eyebrow"><span /> MY DAILY JOURNAL</p>
      <h1 id="welcome-title">오늘, 마음의 결을 남겨요.</h1>
      <p className="hero-description">하루의 작은 순간과 그 안에 담긴 마음을 기록해 보세요.</p>
    </div>
    <img className="desk-art" src={deskArt} alt="따뜻한 찻잔과 잎사귀가 놓인 책상 위, 펼쳐진 일기장과 만년필" />
    <span className="art-caption" aria-hidden="true">Fig. 01 &nbsp; A quiet moment</span>
  </section>
}
