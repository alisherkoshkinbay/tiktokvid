import sys
from PIL import Image, ImageDraw, ImageFont
out=sys.argv[1]
B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
E='/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf'
W,H=1080,1920
im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im)
f=ImageFont.truetype(B,80);txt='Starter House '
tw=d.textlength(txt,font=f)
em=Image.new('RGBA',(160,160),(0,0,0,0));ImageDraw.Draw(em).text((0,0),'\U0001F3E0',font=ImageFont.truetype(E,109),embedded_color=True)
em=em.crop(em.getbbox()).resize((86,86),Image.LANCZOS)
tot=tw+86;x0=(W-tot)/2;y0=520
d.rounded_rectangle((x0-44,y0-30,x0+tot+44,y0+118),radius=44,fill=(255,255,255,245))
d.text((x0,y0),txt,font=f,fill=(15,15,15,255));im.alpha_composite(em,(int(x0+tw),y0+4))
im.save(out+'/title.png')
def big(name,s,size,y,col):
    im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im)
    d.text((W/2,y),s,font=ImageFont.truetype(B,size),fill=col,anchor='mm',stroke_width=size//16,stroke_fill=(10,20,40))
    im.save(out+'/'+name)
big('dims.png','10 × 7',150,590,'white')
big('end.png','? / 10',200,560,(120,235,255))
