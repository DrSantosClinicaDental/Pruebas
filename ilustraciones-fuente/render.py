import asyncio, sys, base64, os, subprocess
from playwright.async_api import async_playwright
FPS=30
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for name in sys.argv[1:]:
      pg=await b.new_page(viewport={'width':1080,'height':1920})
      await pg.goto('http://localhost:8790/index.html'); await pg.wait_for_function('window.listo===true',timeout=20000)
      dur=await pg.evaluate(f"cargar('{name}')"); d=f'/home/claude/t/fr-{name}'; os.makedirs(d,exist_ok=True)
      n=int(dur*FPS)
      for i in range(n):
        try:
          u=await pg.evaluate(f"cuadro({i/FPS})"); prev=u
        except Exception as e:
          print('ERROR cuadro',i,str(e)[:120],flush=True); u=prev
        open(f'{d}/{i:05d}.jpg','wb').write(base64.b64decode(u.split(',')[1]))
        if i%150==0: print(name,i,'/',n,flush=True)
      await pg.close()
      subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate',str(FPS),'-i',f'{d}/%05d.jpg','-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',f'/home/claude/t/{name}.mp4'],check=True)
      print('LISTO',name,flush=True)
    await b.close()
asyncio.run(main())
