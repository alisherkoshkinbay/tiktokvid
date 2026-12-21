import sys
from PIL import Image, ImageDraw, ImageFont
out=sys.argv[1]
B='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
E='/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf'
W,H=1080,1920
im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im)
f=ImageFont.truetype(B,74);txt='Starter House '
tw=d.textlength(txt,font=f)
em=Image.new('RGBA',(160,160),(0,0,0,0));ImageDraw.Draw(em).text((0,0),'\U0001F3E0',font=ImageFont.truetype(E,109),embedded_color=True)
em=em.crop(em.getbbox()).resize((80,80),Image.LANCZOS)
tot=tw+80;x0=(W-tot)/2;y0=230
d.rounded_rectangle((x0-40,y0-28,x0+tot+40,y0+110),radius=40,fill=(255,255,255,245),outline=(20,20,20,255),width=5)
d.text((x0,y0),txt,font=f,fill=(15,15,15,255));im.alpha_composite(em,(int(x0+tw),y0+4))
im.save(out+'/title.png')
def dims(name,x0,x1,y0,y1):
    im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im);f=ImageFont.truetype(B,92)
    lab=lambda x,y,s:d.text((x,y),s,font=f,fill='white',anchor='mm',stroke_width=7,stroke_fill='black')
    ty=y0-55; d.line((x0,ty,x1,ty),fill='white',width=8)
    for x in (x0,x1): d.line((x,ty-22,x,ty+22),fill='white',width=8)
    lab((x0+x1)/2,ty-58,'7')
    lx=x0-55; d.line((lx,y0,lx,y1),fill='white',width=8)
    for y in (y0,y1): d.line((lx-22,y,lx+22,y),fill='white',width=8)
    lab(lx,(y0+y1)/2,'10')
    im.save(out+'/'+name)
dims('dimsA.png',168,1040,248,1488)
dims('dimsB.png',152,1072,200,1520)
im=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im)
d.text((W/2,330),'? / 10',font=ImageFont.truetype(B,190),fill=(120,235,255),anchor='mm',stroke_width=12,stroke_fill=(10,20,40))
im.save(out+'/end.png')
