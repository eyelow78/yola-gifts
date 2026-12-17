import datetime
import html
import json
import os
import re
import sys
from pathlib import Path

from google import genai

REPO_ROOT = Path(__file__).resolve().parent.parent
LEADS_FILE = REPO_ROOT / "leads.json"
BASE_URL = "https://eyelow78.github.io/yola-gifts"
SKIP_DIRS = {".git", ".github", "scripts"}


def load_existing():
    data = json.loads(LEADS_FILE.read_text(encoding="utf-8"))
    existing_slugs = {
        p.name for p in REPO_ROOT.iterdir() if p.is_dir() and p.name not in SKIP_DIRS
    }
    for lead in data.get("leads", []):
        if lead.get("id"):
            existing_slugs.add(lead["id"])
    known_names = list(data.get("known_names", []))
    for lead in data.get("leads", []):
        if lead.get("name") and lead["name"] not in known_names:
            known_names.append(lead["name"])
    return data, existing_slugs, known_names


def extract_json(text: str) -> dict:
    cleaned = text.strip()
    fence = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", cleaned, re.DOTALL)
    if fence:
        cleaned = fence.group(1)
    else:
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start != -1 and end != -1:
            cleaned = cleaned[start : end + 1]
    return json.loads(cleaned)


def slugify(raw: str) -> str:
    s = re.sub(r"[^a-z0-9-]+", "-", raw.lower()).strip("-")
    s = re.sub(r"-{2,}", "-", s)
    return s or f"venue-{datetime.datetime.now(datetime.timezone.utc).strftime('%m%d%H%M')}"


def normalize_phone(raw: str) -> str:
    digits = re.sub(r"\D+", "", raw or "")
    if len(digits) == 11 and digits.startswith("8"):
        digits = "7" + digits[1:]
    elif len(digits) == 10:
        digits = "7" + digits
    return digits


def render_html(v: dict) -> str:
    esc = html.escape
    theme = v.get("theme") or {}
    bg = theme.get("bg", "#0B1218")
    surface = theme.get("surface", "#131E29")
    accent = theme.get("accent", "#E0A86B")
    accent_dark = theme.get("accentDark", "#B67C3E")
    text_color = theme.get("text", "#F5F2EC")
    muted = theme.get("muted", "#98A4AE")
    btn_text = theme.get("btnText", "#0B1218")

    tiers = v["tiers"][:3]
    default_idx = 1 if len(tiers) > 1 else 0
    default_tier = tiers[default_idx]

    tier_buttons = []
    for idx, t in enumerate(tiers):
        active_cls = " active" if idx == default_idx else ""
        tag_html = f'<span class="tier-tag">{esc(t["tag"])}</span>' if t.get("tag") else ""
        feats = "".join(f"<li>{esc(f)}</li>" for f in (t.get("features") or [])[:4])
        tier_buttons.append(
            f"""        <button type="button" class="tier{active_cls}" data-name="{esc(t['name'])}" data-price="{esc(t['price'])}">
          <div class="tier-head">
            <div>
              <div class="tier-name">{esc(t['name'])}</div>
              {tag_html}
            </div>
            <div class="tier-price">{esc(t['price'])}</div>
          </div>
          <p class="tier-desc">{esc(t.get('desc', ''))}</p>
          <ul class="tier-list">{feats}</ul>
        </button>"""
        )

    tiers_html = "\n\n".join(tier_buttons)
    venue_name = v["name"]
    phone_digits = v["phone"]
    vk_url = v.get("vk", "")
    cta_note = (
        "Откроется чат в WhatsApp · можно уточнить номинал"
        if phone_digits
        else "Откроется страница заведения ВКонтакте · можно уточнить номинал"
    )

    return f"""<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Подарочный сертификат — {esc(venue_name)} | Йошкар-Ола</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {{
      --bg: {esc(bg)};
      --surface: {esc(surface)};
      --accent: {esc(accent)};
      --accent-dark: {esc(accent_dark)};
      --text: {esc(text_color)};
      --muted: {esc(muted)};
      --btn-text: {esc(btn_text)};
      --line: rgba(255, 255, 255, 0.12);
    }}
    * {{ box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }}
    body {{
      font-family: "Manrope", -apple-system, BlinkMacSystemFont, sans-serif;
      background: #06090D;
      color: var(--text);
      line-height: 1.5;
      min-height: 100vh;
    }}
    .app {{
      max-width: 480px;
      margin: 0 auto;
      background: var(--bg);
      min-height: 100vh;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);
      padding-bottom: 114px;
      position: relative;
      overflow-x: hidden;
    }}
    .hero {{
      padding: 30px 22px 24px;
      text-align: center;
      background:
        radial-gradient(circle at 85% 12%, color-mix(in srgb, var(--accent) 24%, transparent), transparent 48%),
        radial-gradient(circle at 12% 88%, color-mix(in srgb, var(--accent-dark) 22%, transparent), transparent 52%),
        var(--bg);
      border-bottom: 1px solid var(--line);
    }}
    .kicker {{
      font-size: 11px;
      letter-spacing: 2.2px;
      text-transform: uppercase;
      color: var(--accent);
      font-weight: 700;
    }}
    h1 {{
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: 35px;
      font-weight: 700;
      line-height: 1.06;
      margin: 8px 0 10px;
    }}
    .hero-sub {{
      font-size: 13px;
      color: var(--muted);
      max-width: 345px;
      margin: 0 auto;
    }}
    .section {{ padding: 20px 18px 0; }}
    .section-label {{
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 1.8px;
      color: var(--muted);
      font-weight: 700;
      margin-bottom: 10px;
    }}
    .cert-card {{
      position: relative;
      border-radius: 22px;
      padding: 22px 20px 20px;
      color: #FFFFFF;
      background:
        radial-gradient(circle at 88% 16%, color-mix(in srgb, var(--accent) 38%, transparent), transparent 52%),
        linear-gradient(135deg, var(--surface) 0%, var(--accent-dark) 100%);
      border: 1px solid rgba(255, 255, 255, 0.2);
      box-shadow: 0 16px 36px rgba(0, 0, 0, 0.35);
      overflow: hidden;
    }}
    .cert-card::before {{
      content: "";
      position: absolute;
      inset: 10px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 14px;
      pointer-events: none;
    }}
    .cert-top {{
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 18px;
      font-size: 10px;
      letter-spacing: 1.8px;
      text-transform: uppercase;
      opacity: 0.9;
    }}
    .cert-badge {{
      padding: 4px 9px;
      border-radius: 99px;
      background: rgba(255, 255, 255, 0.16);
      font-weight: 600;
    }}
    .cert-title {{
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: 29px;
      font-weight: 700;
      line-height: 1.08;
      margin-bottom: 4px;
    }}
    .cert-sub {{ font-size: 12px; opacity: 0.82; margin-bottom: 18px; }}
    .cert-bottom {{
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 10px;
      padding-top: 12px;
      border-top: 1px dashed rgba(255, 255, 255, 0.3);
    }}
    .cert-selected {{ font-size: 13px; font-weight: 600; }}
    .cert-who {{ font-size: 11px; opacity: 0.82; margin-top: 3px; }}
    .cert-price {{
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: 30px;
      font-weight: 700;
      line-height: 1;
      white-space: nowrap;
      color: #FFF4DF;
    }}
    .tiers {{ display: flex; flex-direction: column; gap: 10px; }}
    .tier {{
      width: 100%;
      text-align: left;
      background: var(--surface);
      border: 1.5px solid var(--line);
      border-radius: 18px;
      padding: 15px 16px;
      cursor: pointer;
      font-family: inherit;
      color: var(--text);
      transition: all 0.18s ease;
    }}
    .tier.active {{
      border-color: var(--accent);
      box-shadow: 0 10px 26px rgba(0, 0, 0, 0.25);
    }}
    .tier-head {{
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
      margin-bottom: 6px;
    }}
    .tier-name {{
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: 23px;
      font-weight: 700;
      line-height: 1.12;
    }}
    .tier-tag {{
      display: inline-block;
      margin-top: 4px;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      padding: 3px 8px;
      border-radius: 99px;
      background: color-mix(in srgb, var(--accent) 18%, transparent);
      color: var(--accent);
    }}
    .tier-price {{
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: 25px;
      font-weight: 700;
      color: var(--accent);
      white-space: nowrap;
    }}
    .tier-desc {{ font-size: 12.5px; color: var(--muted); margin-bottom: 9px; }}
    .tier-list {{ list-style: none; display: flex; flex-wrap: wrap; gap: 6px; }}
    .tier-list li {{
      font-size: 11px;
      background: rgba(255, 255, 255, 0.08);
      padding: 4px 9px;
      border-radius: 8px;
    }}
    .box {{
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 18px;
      padding: 15px;
    }}
    .fmt-grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px; }}
    .fmt-btn {{
      border: 1.5px solid var(--line);
      background: var(--bg);
      color: var(--muted);
      border-radius: 12px;
      padding: 10px 8px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
    }}
    .fmt-btn.active {{
      background: color-mix(in srgb, var(--accent) 18%, transparent);
      color: var(--text);
      border-color: var(--accent);
    }}
    .input {{
      width: 100%;
      padding: 12px 13px;
      border-radius: 12px;
      border: 1.5px solid var(--line);
      background: var(--bg);
      font-size: 13px;
      color: var(--text);
      font-family: inherit;
      outline: none;
    }}
    .input:focus {{ border-color: var(--accent); }}
    .footer-card {{
      margin: 20px 18px 0;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 18px;
      padding: 16px;
      font-size: 12.5px;
      color: var(--muted);
    }}
    .footer-card strong {{ color: var(--text); }}
    .steps {{
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      text-align: center;
      padding-bottom: 12px;
      margin-bottom: 12px;
      border-bottom: 1px solid var(--line);
    }}
    .steps b {{
      display: block;
      font-family: "Cormorant Garamond", Georgia, serif;
      font-size: 23px;
      color: var(--accent);
      line-height: 1;
      margin-bottom: 4px;
    }}
    .steps span {{ font-size: 11px; color: var(--text); }}
    .sticky {{
      position: fixed;
      bottom: 0;
      left: 50%;
      transform: translateX(-50%);
      width: 100%;
      max-width: 480px;
      background: color-mix(in srgb, var(--bg) 94%, transparent);
      backdrop-filter: blur(12px);
      border-top: 1px solid var(--line);
      padding: 12px 18px 16px;
      z-index: 20;
    }}
    .cta {{
      display: block;
      width: 100%;
      text-align: center;
      text-decoration: none;
      background: linear-gradient(135deg, var(--accent) 0%, var(--accent-dark) 100%);
      color: var(--btn-text);
      font-size: 14px;
      font-weight: 800;
      padding: 15px 16px;
      border-radius: 14px;
    }}
    .cta-note {{ text-align: center; font-size: 11px; color: var(--muted); margin-top: 6px; }}
  </style>
</head>
<body>
  <div class="app">
    <header class="hero">
      <div class="kicker">{esc(venue_name)} · Йошкар-Ола</div>
      <h1>{esc(theme.get('headline', 'Подарите яркие эмоции'))}</h1>
      <p class="hero-sub">{esc(theme.get('subheadline', 'Именной подарочный сертификат — оформим за 5 минут в электронном или бумажном виде'))}</p>
    </header>

    <section class="section">
      <div class="section-label">Предпросмотр сертификата</div>
      <div class="cert-card">
        <div class="cert-top">
          <span>{esc(venue_name)}</span>
          <span class="cert-badge">Подарок 2027</span>
        </div>
        <div class="cert-title">Подарочный сертификат</div>
        <div class="cert-sub">{esc(v.get('niche', ''))}</div>
        <div class="cert-bottom">
          <div>
            <div class="cert-selected" id="previewName">{esc(default_tier['name'])}</div>
            <div class="cert-who" id="previewWho">Электронный сертификат в мессенджер</div>
          </div>
          <div class="cert-price" id="previewPrice">{esc(default_tier['price'])}</div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-label">Выберите вариант подарка</div>
      <div class="tiers" id="tiers">
{tiers_html}
      </div>
    </section>

    <section class="section">
      <div class="section-label">Формат и подпись</div>
      <div class="box">
        <div class="fmt-grid">
          <button type="button" class="fmt-btn active" data-fmt="Электронный сертификат в мессенджер">Электронный PDF</button>
          <button type="button" class="fmt-btn" data-fmt="Бумажный сертификат в фирменном конверте">В конверте</button>
        </div>
        <input id="recipient" class="input" type="text" placeholder="Для кого подарок? (например: для близкого человека)" />
      </div>
    </section>

    <footer class="footer-card">
      <div class="steps">
        <div><b>01</b><span>Выбираете тариф</span></div>
        <div><b>02</b><span>Оформляем за 5 мин</span></div>
        <div><b>03</b><span>Удобная запись</span></div>
      </div>
      <div><strong>{esc(venue_name)}</strong></div>
      <div style="margin-top:4px;">{esc(v.get('address', 'г. Йошкар-Ола'))} · {esc(v.get('phoneLabel', ''))}</div>
    </footer>
  </div>

  <div class="sticky">
    <a id="cta" class="cta" href="#" target="_blank">Оформить сертификат — {esc(default_tier['price'])}</a>
    <div class="cta-note">{esc(cta_note)}</div>
  </div>

  <script>
    const phone = {json.dumps(phone_digits)};
    const vkUrl = {json.dumps(vk_url)};
    const venueName = {json.dumps(venue_name, ensure_ascii=False)};
    let selectedName = {json.dumps(default_tier['name'], ensure_ascii=False)};
    let selectedPrice = {json.dumps(default_tier['price'], ensure_ascii=False)};
    let selectedFormat = "Электронный сертификат в мессенджер";

    const previewName = document.getElementById("previewName");
    const previewPrice = document.getElementById("previewPrice");
    const previewWho = document.getElementById("previewWho");
    const recipient = document.getElementById("recipient");
    const cta = document.getElementById("cta");

    function update() {{
      const who = recipient.value.trim();
      previewName.textContent = selectedName;
      previewPrice.textContent = selectedPrice;
      previewWho.textContent = who ? `Для: ${{who}} · ${{selectedFormat}}` : selectedFormat;
      cta.textContent = `Оформить сертификат — ${{selectedPrice}}`;
      const msg = `Здравствуйте! Хочу оформить подарочный сертификат в ${{venueName}}:\\n• Вариант: ${{selectedName}} (${{selectedPrice}})\\n• Формат: ${{selectedFormat}}${{who ? `\\n• Кому: ${{who}}` : ""}}`;
      cta.href = phone ? `https://wa.me/${{phone}}?text=${{encodeURIComponent(msg)}}` : (vkUrl || "#");
    }}

    document.querySelectorAll(".tier").forEach(btn => {{
      btn.addEventListener("click", () => {{
        document.querySelectorAll(".tier").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        selectedName = btn.dataset.name;
        selectedPrice = btn.dataset.price;
        update();
      }});
    }});

    document.querySelectorAll(".fmt-btn").forEach(btn => {{
      btn.addEventListener("click", () => {{
        document.querySelectorAll(".fmt-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        selectedFormat = btn.dataset.fmt;
        update();
      }});
    }});

    recipient.addEventListener("input", update);
    update();
  </script>
</body>
</html>
"""


def main():
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        print("ERROR: GEMINI_API_KEY is not set", file=sys.stderr)
        sys.exit(1)

    data, existing_slugs, known_names = load_existing()

    prompt = f"""Ты ищешь 1 РЕАЛЬНОЕ локальное заведение в г. Йошкар-Ола (Россия) для предложения мобильной страницы подарочных сертификатов.

СТРОГО ЗАПРЕЩЕНО выбирать любое из этих уже существующих заведений (и их филиалы):
{json.dumps(known_names, ensure_ascii=False)}

Также запрещены уже занятые slug: {sorted(existing_slugs)}

Используй Google Search, чтобы найти 1 новое реальное заведение в Йошкар-Оле с высоким спросом на подарочные сертификаты (фотостудия, квест, массаж/СПА, баня/сауна, детейлинг, барбершоп, салон красоты/маникюр/косметология, студия растяжки/йоги/танцев, конный клуб, тир, картинг, цветочная мастерская, творческая студия, кофейня/кондитерская и т.д.).
Обязательно найди его реальные контакты: адрес в Йошкар-Оле, телефон и ссылку на группу VK (если есть).

Верни ТОЛЬКО валидный JSON (без пояснений вокруг) строго в таком формате:
{{
  "id": "korotkiy-latin-slug",
  "name": "Название заведения",
  "niche": "Короткое описание ниши (3-6 слов)",
  "address": "Адрес в Йошкар-Оле",
  "phone": "79XXXXXXXXX",
  "phoneLabel": "+7 (9XX) XXX-XX-XX",
  "vk": "https://vk.com/...",
  "theme": {{
    "bg": "#0D131A",
    "surface": "#15202B",
    "accent": "#E5B567",
    "accentDark": "#9A6B2F",
    "text": "#F4F1EA",
    "muted": "#9AA6B2",
    "btnText": "#0D131A",
    "headline": "Короткий цепляющий заголовок подарка (3-5 слов)",
    "subheadline": "Подзаголовок 1 предложение с упоминанием главной фишки заведения"
  }},
  "tiers": [
    {{
      "name": "Тариф 1",
      "tag": "",
      "price": "2 000 ₽",
      "desc": "Короткое описание 1 предложение",
      "features": ["Фишка 1", "Фишка 2", "Фишка 3"]
    }},
    {{
      "name": "Тариф 2",
      "tag": "Хит подарков",
      "price": "3 500 ₽",
      "desc": "Короткое описание 1 предложение",
      "features": ["Фишка 1", "Фишка 2", "Фишка 3"]
    }},
    {{
      "name": "Тариф 3",
      "tag": "Максимум впечатлений",
      "price": "5 000 ₽",
      "desc": "Короткое описание 1 предложение",
      "features": ["Фишка 1", "Фишка 2", "Фишка 3"]
    }}
  ],
  "msg": "Живое личное 1-е сообщение владельцу на русском (как от человека, без официоза), с упоминанием реальной фишки заведения, предложением посмотреть бесплатный черновик по ссылке https://eyelow78.github.io/yola-gifts/<id>/ и докрутить за 2 дня под их прайс.",
  "followup": "Короткий дожим через 2 дня на русском со ссылкой https://eyelow78.github.io/yola-gifts/<id>/"
}}
Важно: выбери тёмную благородную палитру (bg/surface тёмные, text светлый, accent яркий контрастный под нишу), и обязательно подставь точный выбранный id в ссылки внутри msg и followup."""

    client = genai.Client(api_key=api_key)
    models_to_try = [
        "gemini-3.5-flash-lite",
        "gemini-3.1-flash-lite",
        "gemini-4-hydrogen",
    ]
    interaction = None
    last_err = None
    for model_name in models_to_try:
        try:
            print(f"Trying model: {model_name}")
            interaction = client.interactions.create(
                model=model_name,
                input=prompt,
                tools=[{"type": "google_search"}],
            )
            print(f"Model succeeded: {model_name}")
            break
        except Exception as e:
            print(f"Model {model_name} failed: {e}", file=sys.stderr)
            last_err = e

    if interaction is None:
        raise RuntimeError(f"All models failed. Last error: {last_err}")

    raw_text = interaction.output_text
    if not raw_text:
        raise RuntimeError("Empty response from Gemini API")

    venue = extract_json(raw_text)
    slug = slugify(venue.get("id", ""))
    if slug in existing_slugs:
        slug = f"{slug}-{datetime.datetime.now(datetime.timezone.utc).strftime('%H%M')}"
    venue["id"] = slug
    venue["phone"] = normalize_phone(venue.get("phone", ""))
    demo_url = f"{BASE_URL}/{slug}/"

    # Ensure demo URL is accurately referenced in messages
    venue["msg"] = venue.get("msg", "").replace("<id>", slug)
    venue["followup"] = venue.get("followup", "").replace("<id>", slug)
    if demo_url not in venue["msg"]:
        venue["msg"] = f"{venue['msg']}\n\nЧерновик: {demo_url}"
    if demo_url not in venue["followup"]:
        venue["followup"] = f"{venue['followup']} ({demo_url})"

    # Write prototype HTML
    out_dir = REPO_ROOT / slug
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "index.html").write_text(render_html(venue), encoding="utf-8")

    # Update leads.json
    lead_record = {
        "id": slug,
        "wave": 4,
        "name": venue["name"],
        "niche": venue.get("niche", ""),
        "address": venue.get("address", "Йошкар-Ола"),
        "phone": venue["phone"],
        "phoneLabel": venue.get("phoneLabel") or venue["phone"],
        "vk": venue.get("vk", ""),
        "demo": demo_url,
        "defaultStatus": "new",
        "msg": venue["msg"],
        "followup": venue["followup"],
        "addedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }
    data.setdefault("leads", []).append(lead_record)
    if venue["name"] not in data.setdefault("known_names", []):
        data["known_names"].append(venue["name"])
    LEADS_FILE.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    print(f"SUCCESS: Added {venue['name']} ({slug}) -> {demo_url}")


if __name__ == "__main__":
    main()
