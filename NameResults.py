"""
NameResults.py - NAME Exam Results Bot
Arrow-key navigation + Professional PDF export with color-coded answers
"""

import os, sys, re, ssl, json, time, subprocess, urllib.request, urllib.parse

# Enable ANSI colors + UTF-8 on Windows
if os.name == 'nt':
    os.system('')
    sys.stdout.reconfigure(encoding='utf-8')

# ─── AUTO-INSTALL fpdf2 ───────────────────────────────────────────────────────
try:
    from fpdf import FPDF, XPos, YPos
except ImportError:
    print("Installing fpdf2 for PDF export...")
    subprocess.check_call([sys.executable, '-m', 'pip', 'install', 'fpdf2', '-q'])
    from fpdf import FPDF, XPos, YPos

try:
    import msvcrt
    WINDOWS = True
except ImportError:
    import tty, termios
    WINDOWS = False

# ─── CONFIG ──────────────────────────────────────────────────────────────────
USERNAME   = "9743900114"
PASSWORD   = "SameerPun123"
COMPANY_ID = "1"
BASE_URL   = "https://name.smarten.com.np/api/v1"
# ─────────────────────────────────────────────────────────────────────────────

C = {
    # Base
    'end':    '\033[0m',
    'bold':   '\033[1m',
    'dim':    '\033[2m',
    'italic': '\033[3m',
    # Standard
    'white':  '\033[97m',
    'grey':   '\033[37m',
    'green':  '\033[92m',
    'red':    '\033[91m',
    'yellow': '\033[93m',
    'blue':   '\033[94m',
    'cyan':   '\033[96m',
    # Claude Code orange/amber palette
    'orange':    '\033[38;5;214m',   # Bright orange  (primary accent)
    'amber':     '\033[38;5;220m',   # Amber/gold      (secondary)
    'orange_d':  '\033[38;5;208m',   # Deep orange     (borders/headers)
    'orange_dim':'\033[38;5;172m',   # Muted orange    (dim text)
    'bg_orange': '\033[48;5;130m',   # Orange bg       (selected item)
    'bg_dark':   '\033[48;5;235m',   # Near-black bg   (panels)
    'hdr':       '\033[38;5;222m',   # Warm gold       (banner title)
}

ctx = ssl.create_default_context()
ctx.check_hostname = False
ctx.verify_mode = ssl.CERT_NONE
session_token = None
logged_in_user = "User"

# ═══════════════════════════════════════════════════════════════════════════════
#  TERMINAL UI
# ═══════════════════════════════════════════════════════════════════════════════

def clear():
    os.system('cls' if os.name == 'nt' else 'clear')

def pad(text, width):
    """Pad/truncate text to exact width (handles wide chars gracefully)."""
    text = str(text)
    if len(text) > width:
        return text[:width - 3] + '...'
    return text.ljust(width)

def print_banner():
    clear()
    W = 60
    # Top border
    print(C['orange_d'] + C['bold'] + '  ' + chr(9472) * W + C['end'])
    # Title line
    title  = 'NAME EXAM RESULTS BOT'
    sub    = 'name.smarten.com.np'
    print(C['orange_d'] + '  ' + chr(9474) + C['end'] +
          C['hdr'] + C['bold'] + f'  {title:<40}' + C['end'] +
          C['orange_dim'] + f'{sub:>17}' + C['end'] +
          C['orange_d'] + '  ' + chr(9474) + C['end'])
    # Bottom border
    print(C['orange_d'] + C['bold'] + '  ' + chr(9472) * W + C['end'])
    print()

def get_key():
    """Read a single keypress. Returns 'UP', 'DOWN', 'ENTER', 'Q', 'B', or char."""
    if WINDOWS:
        key = msvcrt.getwch()
        if key in ('\x00', '\xe0'):
            key2 = msvcrt.getwch()
            if key2 == 'H': return 'UP'
            if key2 == 'P': return 'DOWN'
            return 'OTHER'
        if key == '\r': return 'ENTER'
        return key.lower()
    else:
        fd = sys.stdin.fileno()
        old = termios.tcgetattr(fd)
        try:
            tty.setraw(fd)
            key = sys.stdin.read(1)
            if key == '\x1b':
                rest = sys.stdin.read(2)
                if rest == '[A': return 'UP'
                if rest == '[B': return 'DOWN'
            if key in ('\r', '\n'): return 'ENTER'
            return key.lower()
        finally:
            termios.tcsetattr(fd, termios.TCSADRAIN, old)

def select_menu(title, options, subtitle='', hint=''):
    """
    Arrow-key navigable menu (Claude Code style).
    Returns selected index.
    """
    current = 0
    while True:
        print_banner()

        if subtitle:
            print(C['orange_dim'] + '  ' + subtitle + C['end'])
            print()

        # Section title
        print(C['amber'] + C['bold'] + '  ' + title + C['end'])
        print(C['orange_d'] + '  ' + chr(9472) * 54 + C['end'])
        print()

        for i, opt in enumerate(options):
            if i == current:
                # Selected: orange bullet + bold white text
                print(
                    C['orange'] + C['bold'] + '  ' + chr(9654) + ' ' + C['end'] +
                    C['bold'] + C['white'] + f'{pad(opt, 54)}' + C['end']
                )
            else:
                # Unselected: dim, indented
                print(C['dim'] + '    ' + pad(opt, 54) + C['end'])

        print()
        print(C['orange_dim'] + '  ' +
              chr(9650) + chr(9660) + ' move   ' +
              chr(9166) + ' select' +
              ('   q quit' if any('Quit' in o or 'QUIT' in o for o in options) else '') +
              C['end'])

        if hint:
            print(C['dim'] + '  ' + hint + C['end'])

        key = get_key()
        if key == 'UP':
            current = (current - 1) % len(options)
        elif key == 'DOWN':
            current = (current + 1) % len(options)
        elif key == 'ENTER':
            return current

def loading_bar(label, steps=20, delay=0.025):
    """Animated orange loading bar."""
    print(C['orange_dim'] + '  ' + label + C['end'])
    for i in range(steps + 1):
        filled = chr(9608) * i
        empty  = chr(9617) * (steps - i)
        pct    = int(i / steps * 100)
        bar    = C['orange'] + filled + C['orange_dim'] + empty + C['end']
        print(f'  [{bar}] {C["amber"]}{pct:3d}%{C["end"]}', end='\r')
        if i < steps:
            time.sleep(delay)
    print(f'  [{C["orange"]+chr(9608)*steps+C["end"]}] {C["green"]}{C["bold"]}100%  Done{C["end"]}        ')
    print()

def score_card(attempt):
    u   = attempt.get('user_score', 0)
    t   = attempt.get('total_score', 200)
    c   = attempt.get('correct', 0)
    w   = attempt.get('incorrect', 0)
    sk  = attempt.get('skipped', 0)
    rk  = attempt.get('rank')
    ts  = attempt.get('total_students')
    pct = (u / t * 100) if t > 0 else 0
    dt  = attempt.get('end_datetime', '')[:10]

    W = 40
    # Header
    print(C['orange_d'] + C['bold'] + '  ' + chr(9484) + chr(9472) * W + chr(9488) + C['end'])
    print(C['orange_d'] + '  ' + chr(9474) + C['end'] +
          C['amber'] + C['bold'] + f'  SCORE SUMMARY{" " * (W - 15)}' + C['end'] +
          C['orange_d'] + chr(9474) + C['end'])
    print(C['orange_d'] + C['bold'] + '  ' + chr(9500) + chr(9472) * W + chr(9508) + C['end'])

    def row(label, val, color=''):
        content = f'  {label:<10}{color}{C["bold"]}{val}{C["end"]}'
        pad_len = W - len(f'  {label:<10}{val}') - 1
        print(C['orange_d'] + '  ' + chr(9474) + C['end'] +
              content + ' ' * max(pad_len, 1) +
              C['orange_d'] + chr(9474) + C['end'])

    row('Date',    dt,                            C['dim'])
    row('Score',   f'{u:.0f} / {t:.0f}  ({pct:.1f}%)', C['white'])
    row('Correct', str(c),                        C['green'])
    row('Wrong',   str(w),                        C['red'])
    row('Skipped', str(sk),                       C['yellow'])
    if rk:
        row('Rank',    f'{rk} / {ts}',            C['orange'])

    print(C['orange_d'] + C['bold'] + '  ' + chr(9492) + chr(9472) * W + chr(9496) + C['end'])
    print()

# ═══════════════════════════════════════════════════════════════════════════════
#  AUTH & API
# ═══════════════════════════════════════════════════════════════════════════════

def login():
    global session_token, logged_in_user
    body = urllib.parse.urlencode({"username": USERNAME, "password": PASSWORD}).encode()
    req = urllib.request.Request(
        BASE_URL + "/auth/login", data=body,
        headers={"Content-Type": "application/x-www-form-urlencoded",
                 "User-Agent": "Dart/3.3 (dart:io)", "Accept": "application/json",
                 "X-Company-Id": COMPANY_ID},
        method="POST"
    )
    try:
        resp = urllib.request.urlopen(req, timeout=15, context=ctx)
        data = json.loads(resp.read().decode())
        session_token = data["data"]["token"]
        logged_in_user = data["data"]["user"]["name"]
        return True
    except Exception as e:
        print(C['red'] + f"  Login failed: {e}" + C['end'])
        return False

def api(method, path, payload=None):
    url = BASE_URL + path
    body = json.dumps(payload).encode() if payload else None
    headers = {
        "Content-Type": "application/json", "User-Agent": "Dart/3.3 (dart:io)",
        "Accept": "application/json", "X-Company-Id": COMPANY_ID,
        "Authorization": f"Bearer {session_token}"
    }
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        resp = urllib.request.urlopen(req, timeout=30, context=ctx)
        return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        if e.code == 401:
            login()
            return api(method, path, payload)
        return e.code, e.read().decode("utf-8", "ignore")
    except Exception as e:
        return 0, str(e)

def strip_html(text):
    if not text:
        return ""
    text = re.sub(r'<[^>]+>', '', str(text))
    for e, c in [("&lt;","<"), ("&gt;",">"), ("&amp;","&"), ("&nbsp;"," "),
                 ("&#39;","'"), ("&quot;",'"'), ("&#10;","\n"), ("&#8203;","")]:
        text = text.replace(e, c)
    return re.sub(r'[ \t]+', ' ', text).strip()

# ═══════════════════════════════════════════════════════════════════════════════
#  DATA LAYER
# ═══════════════════════════════════════════════════════════════════════════════

def fetch_exams():
    code, r = api("GET", "/paid-tests")
    return r.get("data", []) if code == 200 else []

def fetch_attempts(survey_id):
    code, r = api("GET", "/user-test-history", {"survey_id": survey_id})
    if code != 200 or not r.get("data"):
        return []
    return [a for entry in r["data"] for a in entry.get("attempts_no", [])]

def fetch_attempt_data(attempt_id):
    _, qdata = api("GET", "/retake-test-data", {"input_id": attempt_id})
    _, adata = api("GET", "/test-answers",      {"input_id": attempt_id})
    questions    = qdata.get("data", {}).get("questions", []) if isinstance(qdata, dict) else []
    answers_raw  = []
    score_info   = {}
    if isinstance(adata, dict) and adata.get("data"):
        answers_raw = adata["data"][0].get("answers", [])
        score_info  = adata["data"][0]
    return questions, answers_raw, score_info

def build_qa(questions, answers_raw, score_info):
    if len(answers_raw) < len(questions):
        answers_raw += [{}] * (len(questions) - len(answers_raw))

    result = []
    for i, (q, a) in enumerate(zip(questions, answers_raw), 1):
        q_text   = strip_html(q.get("name", ""))
        options  = q.get("options", [])
        feedback = strip_html(q.get("answer_feedback", ""))
        correct_opt = None
        user_chosen = None

        for opt in options:
            if opt.get("is_correct"):
                correct_opt = strip_html(opt.get("name", ""))

        if a:
            if a.get("skipped"):
                user_chosen = None
            elif a.get("user_answer") and isinstance(a["user_answer"], str):
                user_chosen = strip_html(a["user_answer"])
            else:
                for aopt in a.get("answer_options", []):
                    if aopt.get("user_answer") or aopt.get("is_user_answer"):
                        user_chosen = strip_html(aopt.get("name", ""))
            feedback = strip_html(a.get("answer_feedback", feedback))

        if user_chosen is None:
            status = "Skipped"
        elif user_chosen == correct_opt:
            status = "Correct"
        else:
            status = "Incorrect"

        result.append({
            "number":       i,
            "question":     q_text,
            "options":      [{"text": strip_html(o.get("name", "")),
                              "is_correct": bool(o.get("is_correct"))} for o in options],
            "correct_answer": correct_opt,
            "user_answer":    user_chosen,
            "status":         status,
            "feedback":       feedback,
        })
    return result

# ═══════════════════════════════════════════════════════════════════════════════
#  PDF GENERATION
# ═══════════════════════════════════════════════════════════════════════════════

def find_font(bold=False):
    paths = (
        ['C:/Windows/Fonts/arialbd.ttf',  'C:/Windows/Fonts/calibrib.ttf',
         'C:/Windows/Fonts/verdanab.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']
        if bold else
        ['C:/Windows/Fonts/arial.ttf',    'C:/Windows/Fonts/calibri.ttf',
         'C:/Windows/Fonts/verdana.ttf',  '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf']
    )
    return next((p for p in paths if os.path.exists(p)), None)

# Color palette
CLR = {
    'correct':    {'bg': (220, 247, 228), 'txt': (20, 110, 50),  'badge': (34, 170, 85)},
    'incorrect':  {'bg': (255, 220, 220), 'txt': (170, 20, 20),  'badge': (220, 50, 50)},
    'skipped':    {'bg': (255, 248, 215), 'txt': (140, 100, 0),  'badge': (230, 160, 0)},
    'user_wrong': {'bg': (255, 200, 200), 'txt': (160, 0, 0)},
    'correct_ans':{'bg': (200, 240, 215), 'txt': (20, 120, 60)},
    'neutral':    {'bg': (248, 248, 250), 'txt': (60, 60, 70)},
    'feedback':   {'bg': (240, 244, 255), 'txt': (40, 50, 120)},
    'dark_hdr':   (22, 30, 60),
    'mid_grey':   (140, 140, 150),
    'light_line': (220, 220, 228),
}

class ExamPDF(FPDF):
    def __init__(self, exam_name, score_info, filter_type, student_name):
        super().__init__()
        self.exam_name    = exam_name
        self.score_info   = score_info
        self.filter_type  = filter_type
        self.student_name = student_name
        self.set_auto_page_break(auto=True, margin=22)
        self.set_margins(18, 18, 18)
        reg  = find_font(bold=False)
        bold = find_font(bold=True)
        if reg:
            self.add_font('Main', '',  reg)
        if bold:
            self.add_font('Main', 'B', bold)
        self.mf = 'Main' if reg else 'Helvetica'

    # ── Header/Footer ─────────────────────────────────────────────────────────
    def header(self):
        if self.page_no() == 1:
            return
        self.set_font(self.mf, 'B', 8)
        self.set_text_color(*CLR['mid_grey'])
        self.cell(0, 6, f"NAME EXAM RESULTS  \u2022  {self.exam_name[:60]}",
                  new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.set_draw_color(*CLR['light_line'])
        self.line(18, self.get_y(), 192, self.get_y())
        self.ln(3)

    def footer(self):
        self.set_y(-14)
        self.set_draw_color(*CLR['light_line'])
        self.line(18, self.get_y(), 192, self.get_y())
        self.set_font(self.mf, '', 8)
        self.set_text_color(*CLR['mid_grey'])
        self.cell(0, 8, f'Page {self.page_no()}', align='C')

    # ── Cover Page ────────────────────────────────────────────────────────────
    def cover_page(self):
        self.add_page()

        # Dark header banner
        self.set_fill_color(*CLR['dark_hdr'])
        self.rect(0, 0, 210, 65, 'F')

        self.set_y(10)
        self.set_font(self.mf, 'B', 22)
        self.set_text_color(255, 255, 255)
        self.cell(0, 12, "NAME EXAM RESULTS", align='C', new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        self.set_font(self.mf, '', 11)
        self.set_text_color(160, 195, 255)
        exam_display = self.exam_name if len(self.exam_name) <= 60 else self.exam_name[:57] + "..."
        self.cell(0, 8, exam_display, align='C', new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        self.set_font(self.mf, '', 9)
        filter_labels = {'ALL': 'All Questions', 'CORRECT': 'Correct Answers Only', 'INCORRECT': 'Wrong Answers Only'}
        self.set_text_color(120, 160, 220)
        self.cell(0, 7,
                  f"Student: {self.student_name}   \u2022   Export: {filter_labels.get(self.filter_type, self.filter_type)}",
                  align='C', new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        # Score summary card
        s   = self.score_info
        u   = s.get('user_score', 0)
        t   = s.get('total_score', 200)
        c   = s.get('correct', 0)
        w   = s.get('incorrect', 0)
        sk  = s.get('skipped', 0)
        rk  = s.get('rank')
        ts  = s.get('total_students')
        pct = (u / t * 100) if t > 0 else 0

        card_y = 75
        self.set_fill_color(248, 250, 255)
        self.set_draw_color(210, 220, 240)
        self.rect(18, card_y, 174, 52, 'FD')

        # Big score text
        self.set_xy(18, card_y + 7)
        self.set_font(self.mf, 'B', 32)
        self.set_text_color(*CLR['dark_hdr'])
        self.cell(174, 14, f"{u:.0f} / {t:.0f}", align='C', new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        self.set_xy(18, card_y + 22)
        self.set_font(self.mf, '', 10)
        self.set_text_color(*CLR['mid_grey'])
        self.cell(174, 7, f"Score  \u2022  {pct:.1f}% Achieved", align='C', new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        if rk:
            self.set_xy(18, card_y + 30)
            self.set_font(self.mf, 'B', 10)
            self.set_text_color(60, 100, 200)
            self.cell(174, 7, f"Rank:  {rk} out of {ts} students", align='C', new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        # Stat boxes
        box_y = card_y + 40
        stats = [
            ('CORRECT',   str(c),  CLR['correct']['badge']),
            ('INCORRECT', str(w),  CLR['incorrect']['badge']),
            ('SKIPPED',   str(sk), CLR['skipped']['badge']),
        ]
        box_w, gap = 52, 5
        x0 = 18 + (174 - 3 * box_w - 2 * gap) // 2
        for idx, (lbl, val, clr) in enumerate(stats):
            bx = x0 + idx * (box_w + gap)
            self.set_fill_color(*clr)
            self.rect(bx, box_y, box_w, 22, 'F')
            self.set_xy(bx, box_y + 2)
            self.set_font(self.mf, 'B', 16)
            self.set_text_color(255, 255, 255)
            self.cell(box_w, 10, val, align='C', new_x=XPos.RIGHT, new_y=YPos.NEXT)
            self.set_xy(bx, box_y + 13)
            self.set_font(self.mf, '', 7)
            self.cell(box_w, 6, lbl, align='C')

        # Color legend
        legend_y = card_y + 70
        self.set_xy(18, legend_y)
        self.set_font(self.mf, 'B', 10)
        self.set_text_color(*CLR['dark_hdr'])
        self.cell(0, 7, "How to Read This Report:", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.ln(1)

        legends = [
            (CLR['correct_ans']['bg'],  "Green  = Correct Answer"),
            (CLR['user_wrong']['bg'],   "Red    = Your Wrong Answer"),
            (CLR['skipped']['bg'],      "Yellow = Skipped (correct shown)"),
            (CLR['neutral']['bg'],      "Grey   = Other Options"),
        ]
        for bg, lbl in legends:
            lx = self.get_x()
            ly = self.get_y()
            self.set_fill_color(*bg)
            self.set_draw_color(*CLR['light_line'])
            self.rect(lx, ly, 8, 5.5, 'FD')
            self.set_xy(lx + 11, ly)
            self.set_font(self.mf, '', 9)
            self.set_text_color(50, 50, 60)
            self.cell(80, 5.5, lbl, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            self.ln(1)

    # ── Single Question ───────────────────────────────────────────────────────
    def add_question(self, qa):
        status = qa['status']
        badge_clr = CLR[status.lower()]['badge']

        if self.get_y() > 245:
            self.add_page()

        y0 = self.get_y()

        # Left accent bar
        self.set_fill_color(*badge_clr)
        self.rect(18, y0, 3, 7, 'F')

        # Q number
        self.set_xy(23, y0)
        self.set_font(self.mf, 'B', 10)
        self.set_text_color(*CLR['dark_hdr'])
        self.cell(12, 7, f"Q{qa['number']}.")

        # Status badge (top-right)
        badge_labels = {'Correct': 'CORRECT', 'Incorrect': 'INCORRECT', 'Skipped': 'SKIPPED'}
        self.set_fill_color(*badge_clr)
        self.set_text_color(255, 255, 255)
        self.set_font(self.mf, 'B', 7)
        badge_w = 24
        self.set_xy(192 - badge_w - 18 + 18, y0)
        self.cell(badge_w, 6, badge_labels[status], fill=True, align='C')

        # Question text
        self.set_xy(35, y0)
        self.set_font(self.mf, '', 10)
        self.set_text_color(25, 25, 45)
        self.multi_cell(142, 5.5, qa['question'], new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.ln(2)

        # Options
        letters = 'ABCD'
        for j, opt in enumerate(qa['options'][:4]):
            opt_text   = opt['text']
            is_correct = opt['is_correct']
            is_user    = (opt_text == qa['user_answer']) if qa['user_answer'] else False

            if is_correct and is_user:
                bg, fg, tag = CLR['correct_ans']['bg'], CLR['correct_ans']['txt'], ' [Your Answer - Correct]'
            elif is_correct:
                bg, fg = CLR['correct_ans']['bg'], CLR['correct_ans']['txt']
                tag = ' [Correct Answer]' if status == 'Skipped' else ' [Correct Answer]'
            elif is_user:
                bg, fg, tag = CLR['user_wrong']['bg'], CLR['user_wrong']['txt'], ' [Your Answer - Wrong]'
            else:
                bg, fg, tag = CLR['neutral']['bg'], CLR['neutral']['txt'], ''

            self.set_x(26)
            opt_y = self.get_y()

            # Letter cell
            self.set_fill_color(*bg)
            self.set_text_color(*fg)
            self.set_font(self.mf, 'B', 9)
            self.cell(7, 6.5, letters[j], fill=True, align='C')

            # Option text
            self.set_font(self.mf, 'B' if (is_correct or is_user) else '', 9)
            self.set_fill_color(*bg)
            self.set_text_color(*fg)
            self.multi_cell(147, 6.5, f" {opt_text}{tag}", fill=True,
                            new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            self.ln(0.8)

        # Explanation / Feedback
        if qa['feedback']:
            self.ln(1)
            self.set_x(26)
            self.set_fill_color(*CLR['feedback']['bg'])
            self.set_draw_color(190, 200, 240)
            fy = self.get_y()
            self.set_font(self.mf, 'B', 8)
            self.set_text_color(*CLR['feedback']['txt'])
            self.cell(154, 6, "  Explanation", fill=True, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            self.set_x(26)
            self.set_font(self.mf, '', 8.5)
            self.multi_cell(154, 5.2, "  " + qa['feedback'], fill=True,
                            new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        self.ln(4)
        self.set_draw_color(*CLR['light_line'])
        self.line(18, self.get_y(), 192, self.get_y())
        self.ln(4)

def generate_pdf(exam_name, attempt_id, score_info, qa_list, filter_type, student_name, output_dir):
    pdf = ExamPDF(exam_name, score_info, filter_type, student_name)
    pdf.cover_page()
    pdf.add_page()
    for qa in qa_list:
        pdf.add_question(qa)
    safe  = re.sub(r'[\\/*?:"<>|]', "_", exam_name)
    fname = f"{safe} - Attempt {attempt_id} - {filter_type}.pdf"
    fpath = os.path.join(output_dir, fname)
    pdf.output(fpath)
    return fpath

# ═══════════════════════════════════════════════════════════════════════════════
#  MAIN APP
# ═══════════════════════════════════════════════════════════════════════════════

def main():
    print_banner()
    print(C['cyan'] + "  Authenticating with NAME server..." + C['end'])
    if not login():
        sys.exit(1)
    loading_bar("Connecting", steps=15, delay=0.03)
    print(C['green'] + C['bold'] + f"  Logged in as: {logged_in_user}" + C['end'])
    time.sleep(0.8)

    extracts_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "Extracts")
    os.makedirs(extracts_dir, exist_ok=True)

    while True:
        # ── EXAM LIST ──────────────────────────────────────────────────────────
        print_banner()
        print(C['cyan'] + "  Fetching your exams..." + C['end'])
        exams = fetch_exams()
        if not exams:
            print(C['red'] + "  No exams found." + C['end'])
            break

        exam_opts = [f"[{e['id']}]  {e['name'][:48]}  ({e.get('questions','?')} Qs)" for e in exams]
        exam_opts.append(chr(10006) + "  Quit")

        choice = select_menu(
            "Select an Exam",
            exam_opts,
            subtitle=f"Logged in as: {logged_in_user}",
            hint="Use arrow keys to navigate, Enter to select"
        )

        if choice >= len(exams):
            break
        selected_exam = exams[choice]

        while True:
            # ── ATTEMPT LIST ───────────────────────────────────────────────────
            print_banner()
            print(C['cyan'] + f"  {selected_exam['name']}" + C['end'])
            print(C['dim'] + "  Fetching your attempts..." + C['end'])
            attempts = fetch_attempts(selected_exam["id"])
            if not attempts:
                print(C['red'] + "  No attempts found." + C['end'])
                time.sleep(1.5)
                break

            a_opts = []
            for a in attempts:
                dt  = a.get("end_datetime", "")[:10]
                u   = a.get('user_score', 0)
                t   = a.get('total_score', 200)
                c   = a.get('correct', 0)
                w   = a.get('incorrect', 0)
                rk  = a.get('rank')
                rk_str = f"  Rank: {rk}" if rk else ""
                a_opts.append(
                    f"Score: {u:.0f}/{t:.0f}  \u2502  Correct:{c}  Wrong:{w}{rk_str}  \u2502  {dt}"
                )
            a_opts.append(chr(8592) + "  Back")

            a_choice = select_menu(
                "Select an Attempt",
                a_opts,
                subtitle=f"Exam: {selected_exam['name'][:50]}",
                hint="Arrow keys to navigate, Enter to select"
            )

            if a_choice >= len(attempts):
                break
            selected_attempt = attempts[a_choice]

            while True:
                # ── EXPORT MENU ────────────────────────────────────────────────
                print_banner()
                score_card(selected_attempt)

                export_opts = [
                    chr(9654) + "  Export ALL Questions to PDF",
                    chr(10003) + "  Export CORRECT Answers Only",
                    chr(10007) + "  Export WRONG Answers Only",
                    chr(8592) + "  Back to Attempts",
                ]

                e_choice = select_menu(
                    "Choose Export Type",
                    export_opts,
                    subtitle=f"Attempt ID: {selected_attempt['id']}",
                    hint="This will generate a formatted PDF in your Extracts folder"
                )

                if e_choice == 3:
                    break

                filter_map = {0: "ALL", 1: "CORRECT", 2: "INCORRECT"}
                filter_type = filter_map[e_choice]

                # ── DOWNLOAD & GENERATE ────────────────────────────────────────
                print_banner()
                print(C['cyan'] + C['bold'] + f"  Generating PDF..." + C['end'])
                print()
                loading_bar("Downloading questions", steps=12, delay=0.04)

                questions, answers_raw, score_info = fetch_attempt_data(selected_attempt["id"])
                if not questions:
                    print(C['red'] + "  Failed to fetch data." + C['end'])
                    time.sleep(1.5)
                    continue

                loading_bar("Processing answers", steps=10, delay=0.03)
                qa_list = build_qa(questions, answers_raw, score_info)

                if filter_type == "CORRECT":
                    qa_list = [q for q in qa_list if q['status'] == 'Correct']
                elif filter_type == "INCORRECT":
                    qa_list = [q for q in qa_list if q['status'] == 'Incorrect']

                if not qa_list:
                    print(C['orange_dim'] + f"\n  No {filter_type.lower()} questions in this attempt!" + C['end'])
                    time.sleep(1.5)
                    continue

                loading_bar("Building PDF", steps=18, delay=0.05)

                try:
                    path = generate_pdf(
                        selected_exam["name"], selected_attempt["id"],
                        selected_attempt, qa_list, filter_type,
                        logged_in_user, extracts_dir
                    )
                    print()
                    print(C['green'] + C['bold'] + f"  PDF saved successfully! ({len(qa_list)} questions)" + C['end'])
                    print(C['blue']  + f"  {path}" + C['end'])
                except Exception as ex:
                    print(C['red'] + f"  PDF error: {ex}" + C['end'])

                print()
                print(C['yellow'] + "  Press any key to continue..." + C['end'])
                get_key()

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        clear()
        print(C['dim'] + "\n  Exiting. Goodbye!\n" + C['end'])
        sys.exit(0)
