# Extrai texto vigente de uma página de legislação do Planalto (ignora trechos riscados = revogados).
# Uso: py -I extrair_lei.py <arquivo.htm> <saida.txt>
import sys, re, html

origem, saida = sys.argv[1], sys.argv[2]
bruto = open(origem, "rb").read()
for cod in ("utf-8", "cp1252", "latin-1"):
    try:
        texto = bruto.decode(cod)
        break
    except UnicodeDecodeError:
        continue
# remove trechos revogados (<strike>, <s>, <del>)
texto = re.sub(r"(?is)<(strike|s|del)\b.*?</\1>", " ", texto)
texto = re.sub(r"(?is)<(script|style)\b.*?</\1>", " ", texto)
texto = re.sub(r"(?i)<br\s*/?>|</p>|</div>|</tr>", "\n", texto)
texto = re.sub(r"<[^>]+>", " ", texto)
texto = html.unescape(texto)
texto = re.sub(r"[ \t\r\xa0]+", " ", texto)
texto = re.sub(r"\n\s*\n+", "\n", texto)
open(saida, "w", encoding="utf-8").write(texto)
print(len(texto))
