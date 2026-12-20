# Builds the resume as a Word doc (Calibri, Jake's-resume layout). Site copy (no phone):
#   python3 _resume-source/build.py out.docx && soffice --headless --convert-to pdf out.docx  -> assets/resume.pdf
# Application copy: pass the phone number as a second argument.
import re, sys
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_TAB_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

PHONE = sys.argv[2] if len(sys.argv) > 2 else None
out = sys.argv[1]
d = Document()
sec = d.sections[0]
sec.page_width, sec.page_height = Inches(8.5), Inches(11)
sec.left_margin = Inches(0.5); sec.right_margin = Inches(0.48)
sec.top_margin = Inches(0.3); sec.bottom_margin = Inches(0.3)
RIGHT = sec.page_width - sec.left_margin - sec.right_margin

st = d.styles['Normal']; st.font.name = 'Calibri'; st.font.size = Pt(11.04)
st.element.rPr.rFonts.set(qn('w:eastAsia'), 'Calibri')
pf = st.paragraph_format; pf.space_before = Pt(0); pf.space_after = Pt(0); pf.line_spacing = 1.0

def runs(p, text, bold=False, size=None):
    for i, part in enumerate(re.split(r'\*\*', text)):
        if not part: continue
        r = p.add_run(part); r.bold = bold or (i % 2 == 1)
        if size: r.font.size = Pt(size)
    return p

def link(p, text, url):
    rid = p.part.relate_to(url, 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink', is_external=True)
    h = OxmlElement('w:hyperlink'); h.set(qn('r:id'), rid)
    r = OxmlElement('w:r'); rpr = OxmlElement('w:rPr'); u = OxmlElement('w:u'); u.set(qn('w:val'), 'single'); rpr.append(u)
    r.append(rpr); t = OxmlElement('w:t'); t.text = text; r.append(t); h.append(r); p._p.append(h)

def heading(text):
    p = d.add_paragraph(); p.paragraph_format.space_before = Pt(6); p.paragraph_format.space_after = Pt(3)
    r = p.add_run(text); r.font.size = Pt(15.96)
    pPr = p._p.get_or_add_pPr(); b = OxmlElement('w:pBdr'); bot = OxmlElement('w:bottom')
    for k, v in (('val', 'single'), ('sz', '4'), ('space', '1'), ('color', '000000')): bot.set(qn('w:' + k), v)
    b.append(bot); pPr.append(b)

def row(left, right, bold_left=True, bold_right=True, space_before=0):
    p = d.add_paragraph(); p.paragraph_format.tab_stops.add_tab_stop(RIGHT, WD_TAB_ALIGNMENT.RIGHT)
    p.paragraph_format.space_before = Pt(space_before)
    runs(p, left, bold=bold_left); p.add_run('\t'); runs(p, right, bold=bold_right)

def bullets(items):
    for i, t in enumerate(items):
        p = d.add_paragraph()
        f = p.paragraph_format; f.left_indent = Pt(9.5); f.first_line_indent = Pt(-9.5)
        f.tab_stops.add_tab_stop(Pt(9.5))
        if i == 0: f.space_before = Pt(2)
        if i == len(items) - 1: f.space_after = Pt(5)
        r = p.add_run('•\t'); r.font.size = Pt(9)
        runs(p, t.replace('**', '\x00').replace('\x00', '**'))

# Header
p = d.add_paragraph(); r = p.add_run('Renaldo Miya'); r.bold = True; r.font.size = Pt(27); r.font.color.rgb = RGBColor(0x32, 0x3E, 0x4F)
p = d.add_paragraph()
first = PHONE if PHONE else 'Waterloo, ON'
r = p.add_run(f'{first} | renaldo.miya@uwaterloo.ca | '); r.font.size = Pt(12)
link(p, 'linkedin.com/in/renaldo-miya', 'https://www.linkedin.com/in/renaldo-miya/')
r = p.add_run(' | '); r.font.size = Pt(12)
link(p, 'renaldomiya.com', 'https://renaldomiya.com/cv')

heading('EDUCATION')
row('University of Waterloo', 'Expected Graduation: April 2029')
d.add_paragraph('BASc, Honours Mechanical Engineering')

heading('WORK EXPERIENCE')
row('Design Engineering Intern', 'September 2026 – December 2026')
row('Amphenol', 'Markham, ON', False, False)
bullets([
 'Designed a two-piece moulded housing for a next-generation hybrid connector that mates both plugs in one push',
 'Verified panel fit at **Z = 4.4 (~6 ppm)** with worst-case, RSS and modified RSS stack-ups across **5** contributors',
 'Simulated the cap’s snap-fit latch in SolidWorks FEA, confirming **2.1%** peak strain (**1.9×** margin to the **4%** limit) and **24 N** retention, cross-checked by hand calcs',
 'Redesigned an RJ45 snap-fit latch to beat a competitor’s retention force, cutting peak root stress **25%**, validated with hand calcs and FEA and released to production',
 'Designed a management-approved IEC 60999-1 contact-resistance fixture as a cheaper alternative to a **$2K** rig',
 'Traced cable failures to bending fatigue at the crimp barrel edge via resistance, pull/flex tests and microscopy, and recommended a longer tapered boot to anchor the jacket',
 'Released GD&T detail and manufacturing drawings for **20+** connector and receptacle part numbers',
])
row('Mechanical Engineering Intern', 'January 2026 – April 2026')
row('TRIUMF | Canada’s national particle accelerator laboratory', 'Vancouver, BC', False, False)
bullets([
 'Owned the design of a wall-mounted aluminum frame for ARIEL’s radioactive-gas pumping manifold, from load and radiation-area requirements to fabrication-ready drawings',
 'Iterated clamp placement in ANSYS FEA, holding peak stress to **49.6 MPa** (**2.2×** under allowable) and sag to **1.13 mm** (**2.2×** under limit), validated by hand calcs',
 'Supported the clamp points on Unistrut posts and a shared leg rail, using **25%** fewer parts than my first design to shorten install time and dose',
 'Released ASME Y14.5 GD&T drawings and managed BOMs and revisions in SolidWorks PDM',
 'Modelled beamline shielding components and revised them through design reviews with senior engineers',
])
row('Mechanical Engineering Intern', 'May 2024 – August 2024')
row('BC Hydro | Site C Clean Energy Project', 'Fort St John, BC', False, False)
bullets([
 'Redlined P&IDs and mechanical layouts against codes, issuing constructability fixes adopted into the build',
 'Verified installations through on-site field inspections, documenting discrepancies for corrective design changes',
])

heading('PROJECTS & DESIGN TEAMS')
p = d.add_paragraph(); p.paragraph_format.tab_stops.add_tab_stop(RIGHT, WD_TAB_ALIGNMENT.RIGHT)
runs(p, '**Force-Feedback Robotic Gripper** | SolidWorks, Arduino Uno (C++), 3D Printing\t**Fall 2026 – Present**')
bullets([
 'Designed a two-finger, force-controlled gripper for FDM printing, with rack-and-pinion parallel jaws opening **80 mm**',
 'Sized a **48-tooth** pinion from servo stall torque for **3.6 N** ideal grip per jaw (**2 N** target) on low-friction steel rods',
 'Wrote a C++ proportional loop that closes on FSR force, not jaw position, targeting **0.5–2 N** on **10–75 mm** objects',
 'Selected FSR 402 sensors, an MG90S servo and Arduino Uno, and designed swappable TPU pads on a PLA frame',
])
row('UW Formula Electric | Mechanical Design & Composites Member', '2025')
bullets([
 'Designed a 3D-printed relay enclosure in SolidWorks, cutting mass **20%** and reaching a flush chassis fit in **3** iterations',
 'Hand-built composite parts (moulded undertray, carbon fibre plating) and machined components on shop equipment',
])

heading('TECHNICAL SKILLS')
for a, b in [('CAD & Modelling', 'SolidWorks, AutoCAD, familiar with CATIA and Siemens NX'),
             ('Analysis & Programming', 'SolidWorks Simulation, ANSYS (Mechanical, Fluent), MATLAB, Python, C++'),
             ('Design & Documentation', 'GD&T (ASME Y14.5), Tolerance Analysis, Snap-Fit Design, DFM/DFA'),
             ('Prototyping & Fabrication', '3D Printing, CNC Machining, Mill, Lathe, Drill Press, Composite Layup, Silicone Moulding')]:
    p = d.add_paragraph(); runs(p, f'**{a}** | {b}')

# keep numbers together: non-breaking spaces inside bold runs
for para in d.paragraphs:
    for r in para.runs:
        if r.bold and any(c.isdigit() for c in r.text): r.text = r.text.replace(' ', '\u00a0')
d.core_properties.title = 'Renaldo Miya – Resume'; d.core_properties.author = 'Renaldo Miya'
d.save(out)
