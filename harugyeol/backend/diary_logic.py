"""Local, rule-based diary language helpers. No requests leave the server."""
import re
from collections import Counter
from secrets import choice
from typing import Literal, get_args
Emotion = Literal["기쁨", "평온", "지침", "불안", "짜증", "뿌듯함"]
EMOTIONS = get_args(Emotion)
TAG_RESPONSES = {
    "기쁨": (
        "오늘의 기쁨을 알아차리고 적어둔 건 그 순간을 한 번 더 누리는 일이에요.",
        "마음이 환해진 순간을 오늘의 작은 기념으로 남겨도 좋아요.",
        "기쁜 일은 크지 않아도 충분히 소중해요. 오늘의 여운을 천천히 누려보세요.",
    ),
    "평온": (
        "잔잔했던 마음도 잊지 않고 돌아볼 만큼 소중한 하루의 일부예요.",
        "무언가 더 채우지 않아도 괜찮은 순간을 그대로 간직해 보세요.",
        "평온했던 장면 하나를 기억해 두면 다시 쉬어갈 때 떠올리기 좋을 거예요.",
    ),
    "지침": (
        "오늘을 지나온 것만으로도 수고했어요. 아직 남은 일은 잠시 내려놓아도 괜찮아요.",
        "쉼에 이유가 필요한 건 아니에요. 오늘은 여유를 조금 되찾는 데 마음을 써도 좋아요.",
        "힘이 다한 날엔 더 해내기보다 잠깐 멈추는 것도 나를 돌보는 일이에요.",
    ),
    "불안": (
        "마음을 다 정리하지 않아도 괜찮아요. 지금 당장 할 수 있는 작은 일 하나면 충분해요.",
        "오늘 못 찾은 답은 내일로 미뤄도 괜찮아요. 잠깐 숨을 고르는 데서 시작해 보세요.",
        "걱정이 있어도 오늘의 모든 순간이 걱정으로만 채워지는 건 아니에요. 이 한 줄에서 잠시 쉬어가요.",
    ),
    "짜증": (
        "마음이 불편했던 이유를 지금 당장 설명할 필요는 없어요. 먼저 내 편에 서 주세요.",
        "불편함을 알아차린 것만으로도 의미 있어요. 오늘은 그 마음을 다그치지 않아도 돼요.",
        "마음이 복잡한 장면은 잠시 멀리 두고, 나에게 편한 작은 일부터 해도 좋아요.",
    ),
    "뿌듯함": (
        "결과뿐 아니라 그곳까지 가느라 들인 수고도 알아주세요. 오늘은 스스로에게 칭찬해도 좋아요.",
        "해낸 일을 '별거 아니야'라고 넘기지 않아도 돼요. 오늘의 노력은 있는 그대로 값져요.",
        "오늘의 성취를 한 줄로 남겼으니, 다음에 용기가 필요한 날 다시 꺼내볼 수 있겠어요.",
    ),
}
CUES = (
    ("기쁨", re.compile(r"기쁘|기뻤|즐겁|즐거웠|행복|웃음|웃었|신났|설렜|설레"), "글에서 마음이 밝아진 순간의 흔적이 보여요."),
    ("평온", re.compile(r"평온|평화|차분|편안|여유|잔잔|고요"), "글 속에서 한숨 돌릴 수 있었던 순간이 느껴져요."),
    ("지침", re.compile(r"지쳤|지친|피곤|힘들|고단|버거|녹초|잠들"), "힘이 들었던 순간을 이렇게 말로 남기는 데에도 애를 썼겠어요."),
    ("불안", re.compile(r"불안|걱정|초조|두렵|두려|긴장|겁났|조마조마"), "마음에 걸리는 일을 밖으로 꺼내어 적어두었네요."),
    ("짜증", re.compile(r"짜증|화가|화났|억울|답답|속상|신경질"), "마음에 남은 불편함을 모른 척하지 않고 적었네요."),
    ("뿌듯함", re.compile(r"뿌듯|해냈|성공|완성|자랑스럽|끝냈|달성"), "해낸 일의 여운이 글에서 느껴져요."),
)
NEGATION = re.compile(r"^(?:지(?:는|도)?\s*않|하지\s*못|하지\s*않|은\s*(?:아니|없)|이\s*(?:아니|없))")
def make_comment(text: str, emotion: Emotion, recent: list[str], previous: str | None) -> tuple[str, str]:
    # An expressed feeling can differ from what the writer chose, so reflect both gently.
    cue = next(
        ((label, phrase) for label, pattern, phrase in CUES
         if any(not NEGATION.match(text[match.end():]) for match in pattern.finditer(text))),
        None,
    )
    if cue:
        label, opening = cue if cue[0] == emotion else ("mixed", "글 속 마음과 골라둔 감정이 달라도 괜찮아요. 하루에는 여러 마음이 함께 있을 수 있어요.")
        lead = (f"cue-{label}", opening)
    elif len(text) <= 24:
        lead = ("short", "짧은 한 줄에도 오늘의 마음이 담겨 있어요.")
    elif len(text) >= 100:
        lead = ("long", "오늘을 찬찬히 들여다보고 여러 순간을 남겨주었네요.")
    else:
        lead = ("ordinary", "하루를 돌아보고 지금의 마음에 이름을 붙였네요.")
    if recent.count(emotion) >= 2:
        ending = ("repeat", "최근에 자주 만난 감정이네요. 그 마음이 찾아오는 순간을 천천히 살펴봐도 좋아요.")
    elif sum(tag in {"지침", "불안", "짜증"} for tag in recent) >= 3:
        ending = ("heavy", "마음이 무거운 날이 이어졌다면 오늘은 나를 조금 더 느슨하게 대해주세요.")
    else:
        ending = ("plain", "")
    variants = []
    for i, response in enumerate(TAG_RESPONSES[emotion]):
        # Keep it short: include one context sentence plus the selected tag response.
        for context in (lead, ending) if ending[1] else (lead,):
            key, extra = context
            comment = f"{extra} {response}"
            if comment != previous:
                variants.append((comment, f"{emotion}:{i}:{key}"))
    return choice(variants)
STOPWORDS = set("""
오늘 어제 내일 지금 하루 요즘 최근 매일 항상 아까 방금 아직 나중 오전 오후 아침에
저녁에 나는 나도 내가 나를 나의 내게 저는 저도 제가 저를 제게 우리 우리가 우리는 너를 당신
정말 진짜 너무 아주 많이 조금 약간 특히 역시 꽤 참 그냥 겨우 간신히 그리 바로 꽤나 무척
그리고 그래서 하지만 그러나 그런데 그래도 또한 또는 결국 즉 다시 먼저 계속 자꾸 어쩌면
무엇 몇몇 어떤 아무 아무런 누구 아무도 어디 아무것 정도 대로 만큼 여기 저기 거기 그곳
그것 이것 저것 이거 그거 저거 이렇게 그렇게 어떻게 이만큼 그만큼 이런 그런 저런 그때
때문 때문이라 때문인지 때문이다 하면서 하려고 하고 하고도 했다 하다 했음 했던 한다 하는 하고서
하며 하면 하니 할까 했지만 해서 해도 했는데 하고는 이다 이었다 인데 이었는데
있다 있는 있었다 있었던 있을 없었다 없다 없는 없었던 없다는 같다 같았다 같아 같아서 같은 된다
되었다 되는 되어 됐다 됐던 아니다 아닌 진짜로 가끔 여러 모두 전부 함께 같이 대한 동안 하나
무언가 뭔가 어떡해 위해 통해 직후 이전 이후 이후에 물론 서로 한번 번쯤 하루종일 느낌이랄까
것은 것이 것을 걸까 수가 수를 수는 했고 했으면 싶다 싶었다 싶은 있었다고 때마다
and the for with but that this was were from had have has not are you your our out all
""".split())
PARTICLES = tuple(sorted(set("""
에게서 한테서 으로부터 으로서는 으로서 로서는 에서부터 까지는 에게는 에서는 에서도
만으로 까지도 에게도 한테도 으로도 으로는 에까지 로부터 로서 에서 에게 한테 으로 처럼 마저
조차 부터 까지 밖에 보다 마다 라도 이랑 하고 나마 만은 만도 이나 에는 에도 로는 로도
은 는 이 가 을 를 에 만 와 과 의 도 께 로 랑
""".split()), key=lambda word: (-len(word), word)))
# A small guard for common bare words ending in a particle, without claiming full morphology.
BARE_WORDS = set("""
과자 과일 감자 동화 사과 과제 과거 과외 과목 영화 휴가 시간 여행 습관 회사 도서관 감정
꿈꾸는 아무거나 바다 의자 피자 어깨 소개 미래 교과 구두 가위 도로 전기 이사 나이 이야기
나무 종이 놀이 소리 어린이 아이 고양이 강아지 나비 오리 가족 따위 교사 근로 간호사
우리 모두 동네 내일 비가 눈이 기차 부산 도쿄 제주 제주도 섬마을 마을 가을 파도 기도
보라 라디오 엘리베이터 디자이너 요리 주말 학교 친구 점심 산책 업무 커피 사람 오늘
""".split())
WORD_PATTERN = re.compile(r"[가-힣]+|[a-zA-Z][a-zA-Z0-9]*")
def keyword_counts(text: str) -> Counter[str]:
    words: Counter[str] = Counter()
    for token in WORD_PATTERN.findall(text.casefold()):
        if len(token) < 2 or token in STOPWORDS or token in PARTICLES:
            continue
        if "가" <= token[0] <= "힣" and token not in BARE_WORDS:
            stems = [token[:-len(suffix)] for suffix in PARTICLES
                     if len(token) >= len(suffix) + 2 and token.endswith(suffix)]
            if stems:
                # 고양이랑 → 고양이 + 랑, not the longer suffix 이랑.
                token = next((stem for stem in stems if stem in BARE_WORDS or stem in STOPWORDS), stems[0])
        if token not in STOPWORDS:
            words[token] += 1
    return words
def summarize(text: str) -> str:
    compact = " ".join(text.split())
    if len(compact) <= 56:
        return compact
    inline = re.split(r"(?<=[.!?。！？])\s+|[,，]\s*|[。！？]", compact, maxsplit=1)[0]
    if 12 <= len(inline) <= 56:
        return inline + "…"
    clipped = compact[:56]
    boundary = clipped.rfind(" ")
    return (clipped[:boundary] if boundary >= 42 else clipped).rstrip(" ,，;:") + "…"
