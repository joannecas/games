"""Inline src/*.js into single-file pages: index.html (full window) and inline.html (fixed height, for embedding)."""
import pathlib
d=pathlib.Path(__file__).parent; s=d/'src'
def tags(*names): return ''.join(f'<script>\n{(s/n).read_text()}\n</script>\n' for n in names)
page=(s/'index.html').read_text()
h=page.replace('<!--SCRIPTS-->',tags('birds.js','calls.js','world.js','game.js'))
lite=page.replace('<!--SCRIPTS-->',tags('birds.js','world.js','game.js'))  # no recordings: embeds have a size limit
(d/'index.html').write_text(h)
(d/'inline.html').write_text(lite.replace('html,body{height:100%;margin:0}','html,body{margin:0}body{height:640px}').replace('min(46vh,47vw)','295px').replace('86vh','560px').replace('min(46vh,370px)','300px'))
print(len(h))
