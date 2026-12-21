import sys
from PIL import Image, ImageDraw, ImageFont
out=sys.argv[1]
B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
E='/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf'
W,H=1080,1920
# title label
im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im)
f=ImageFont.truetype(B,74);txt='Starter House '
tw=d.textlength(txt,font=f)
em=Image.new('RGBA',(160,160),(0,0,0,0));ImageDraw.Draw(em).text((0,0),'\U0001F3E0',font=ImageFont.truetype(E,109),embedded_color=True)
em=em.crop(em.getbbox()).resize((80,80),Image.LANCZOS)
tot=tw+80;x0=(W-tot)/2;y0=230
d.rounded_rectangle((x0-40,y0-28,x0+tot+40,y0+110),radius=40,fill=(255,255,255,240))
d.text((x0,y0),txt,font=f,fill=(15,15,15,255));im.alpha_composite(em,(int(x0+tw),y0+4))
im.save(out+'/title.png')
# dims
im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im)
f=ImageFont.truetype(B,96)
def lab(x,y,s):
    d.text((x,y),s,font=f,fill='white',anchor='mm',stroke_width=7,stroke_fill='black')
d.line((60,140,920,140),fill='white',width=8);d.line((60,115,60,165),fill='white',width=8);d.line((920,115,920,165),fill='white',width=8)
lab(490,120,'7')
d.line((1005,220,1005,1480),fill='white',width=8);d.line((980,220,1030,220),fill='white',width=8);d.line((980,1480,1030,1480),fill='white',width=8)
lab(1005,850,'10')
im.save(out+'/dims.png')
# end rating
im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im)
f=ImageFont.truetype(B,190)
d.text((W/2,330),'? / 10',font=f,fill=(120,235,255),anchor='mm',stroke_width=12,stroke_fill=(10,20,40))
im.save(out+'/end.png')
