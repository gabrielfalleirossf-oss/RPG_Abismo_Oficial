"""Corrige apenas a classificação de Fome e dos bônus nas páginas 10 e 11.

Uso: python3 scripts/corrigir-compendio-ghoul-v103.py entrada.pdf saida.pdf
O original deve ser preservado; a saída é um novo PDF para conferência.
"""
import sys
from pathlib import Path
from uuid import uuid4
import fitz

source, target = map(Path, sys.argv[1:3])
if source.resolve() == target.resolve():
    raise ValueError('Use caminhos diferentes para a origem e a saída.')
doc = fitz.open(source)
assert len(doc) == 40
assert 'Fome Descontrolada' in doc[9].get_text()
assert 'Uma Kagune' in doc[10].get_text()
background = (10/255, 16/255, 22/255)
white = (232/255, 237/255, 244/255)
muted = (158/255, 171/255, 185/255)
red = (207/255, 48/255, 48/255)
font_dir = Path('/usr/share/fonts/truetype/dejavu')
# Never reuse a previously subsetted resource when correcting an already edited PDF.
font_suffix = uuid4().hex
font_sans, font_bold = 'GhoulSans103'+font_suffix, 'GhoulBold103'+font_suffix
page = doc[9]
page.add_redact_annot(fitz.Rect(67, 286, 532, 313), fill=background)
page.apply_redactions(images=0, graphics=0)
page.insert_font(fontname=font_sans, fontfile=str(font_dir/'DejaVuSans.ttf'))
remaining = page.insert_textbox(fitz.Rect(68.36, 287.55, 529, 315),
    'Quando o Ghoul presencia sangue, perde 5 de Sanidade por turno.',
    fontname=font_sans, fontsize=9.1, color=white)
assert remaining >= 0, 'Texto da Fome não coube.'

page = doc[10]
page.add_redact_annot(fitz.Rect(62, 294, 534, 388), fill=background)
page.apply_redactions(images=0, graphics=0)
page.insert_font(fontname=font_bold, fontfile=str(font_dir/'DejaVuSans-Bold.ttf'))
page.draw_rect(fitz.Rect(62, 294, 534, 388), color=None, fill=background)
page.insert_text((68.36, 304.3), 'BÔNUS DA FORMA BASE',
    fontname=font_bold, fontsize=8.5, color=muted)
page.draw_rect(fitz.Rect(63, 313, 532, 368), color=red,
    fill=(37/255,21/255,26/255), width=0.6)
remaining = page.insert_textbox(fitz.Rect(73.78, 322.58, 522, 361),
    '+2 em Força • +2 em Resistência • +30 de Sanidade máxima\n'
    '+5 em Bloqueio • +7 em Percepção • +3 em Presença',
    fontname=font_bold, fontsize=9.2, lineheight=1.6, color=white)
assert remaining >= 0, 'Bônus da forma base não couberam.'

doc.subset_fonts()
doc.save(target, garbage=4, deflate=True)
doc.close()
updated = fitz.open(target)
fome = updated[9].get_text(sort=True).split('Fome Descontrolada',1)[1].split('Regeneração Natural',1)[0]
assert '+2' not in fome and '+30' not in fome
assert 'presencia sangue' in fome
assert '+30 de Sanidade máxima' in updated[10].get_text()
print(f'PDF corrigido: {len(updated)} páginas; somente páginas 10 e 11 editadas.')
