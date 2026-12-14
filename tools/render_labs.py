#!/usr/bin/env python3
"""Render the five silent experiment films directly from the browser labs.

Prerequisites: Python 3.10+, Playwright (Python) with Chromium and FFmpeg
with libx264. Install with pip install playwright && playwright install chromium.

    python tools/render_labs.py                          # all five films
    python tools/render_labs.py code --browser /path/to/chromium
    python tools/render_labs.py --frames /tmp/lessons   # stills only

Each film_*.json contains six seven-second shots. "params" are the same
options as the browser URL. "start" and "end" give the simulation clock in
seconds, independent of playback time. Optional "to" values interpolate
numeric parameters, rounding to integers only for keys listed in "ints".
Vertical bars in captions delineate emphasized phrases. Both the MP4's
open captions and the alternative WebVTT file use the same text.

The virtual page serves local assets using Playwright route fulfillment.
No HTTP server or external data source is used. Frames are lossless PNGs
in a temporary directory until the size-checked H.264 encode is complete.
"""
import argparse
import base64
import concurrent.futures
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import time
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

TOOLS = Path(__file__).resolve().parent
SITE = TOOLS.parent / "site"
LABS = SITE / "labs"
NAMES = {
    "collapse": "Gravitational collapse",
    "entanglement": "Entanglement geometry",
    "reconstruction": "Bulk reconstruction",
    "code": "Quantum error correction",
    "information": "Black hole information",
}
FPS, SHOT, MAX_BYTES = 24, 7, 4_900_000

PAGE = """<!doctype html><html lang="en"><meta charset="utf-8">
<link rel="stylesheet" href="/studio.css">
<link rel="stylesheet" href="/labs/shell.css">
<style>body{margin:0;overflow:hidden;background:#071019}
#stage{display:block;width:1280px;height:720px}</style>
<canvas id="stage" width="1280" height="720"></canvas>
<div hidden id="holder"></div></html>"""

BOOT = r"""
async ({slug,name,shots,seconds,fps}) => {
  const lab = await import('/labs/'+slug+'.js');
  const output = document.querySelector('#stage');
  const ctx = output.getContext('2d',{alpha:false,willReadFrequently:true});
  const holder = document.querySelector('#holder');
  const teal='#79edd5',amber='#ffbf84',ink='#f3f5f8',muted='#a7bacb',night='#071019';
  await Promise.all(['23px Inter','700 23px Inter','23px Lora','23px Mono','23px LMM'].map(
    spec=>document.fonts.load(spec)));
  await document.fonts.ready;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>{const q=clamp(x);return q*q*(3-2*q)};
  const bars=shots.length, width=900, height=455, scale=1.1;
  const background=document.createElement('canvas');
  background.width=1280; background.height=720;
  const bg=background.getContext('2d');
  bg.fillStyle=night; bg.fillRect(0,0,1280,720);
  // A fixed undithered wash keeps the PNG capture compact and avoids
  // introducing temporal grain into an otherwise static background.
  const wash=bg.createImageData(1280,720);
  for(let y=0;y<720;y++)for(let x=0;x<1280;x++){
    const k=4*(y*1280+x);
    const amount=1-smooth(Math.hypot(x-607,(y-315)*1.46)/720);
    wash.data[k]=7+10*amount;
    wash.data[k+1]=16+25*amount;
    wash.data[k+2]=25+37*amount;
    wash.data[k+3]=255;
  }
  bg.putImageData(wash,0,0);
  bg.fillStyle='#304557';bg.fillRect(60,584,1160,1);
  // A subtle fixed constellation. No texture is applied to the plots.
  for(let x=28;x<1280;x+=31)for(let y=96;y<565;y+=31){
    const d=Math.min(x,1280-x);
    if(d>131)continue;
    bg.fillStyle='#a9e8ff2b';
    bg.beginPath();bg.arc(x,y,1.04,0,Math.PI*2);bg.fill();
  }
  function text(str,x,y,color,font,align='left'){
    ctx.fillStyle=color;ctx.font=font;ctx.textBaseline='middle';ctx.textAlign=align;ctx.fillText(str,x,y);
  }
  function caption(row,y){
    const chunks=row.split('|');
    let size=30,total,advances;
    do{
      ctx.font=size+'px Inter';
      advances=chunks.map(s=>ctx.measureText(s).width);
      total=advances.reduce((a,b)=>a+b,0);
      if(total<=1160)break;
      size--;
    }while(size>=25);
    if(size<25) throw Error('Caption too wide: '+row);
    let x=(1280-total)/2;
    for(const [i,s] of chunks.entries()){
      text(s,x,y,i%2?teal:ink,ctx.font);x+=advances[i];
    }
  }
  let instance=null,key='',canvas,c;
  function build(params) {
    const query=new URLSearchParams(params);
    if (instance && key===query.toString())return;
    key=query.toString();
    canvas=document.createElement('canvas');
    canvas.width=Math.round(width*scale);canvas.height=Math.ceil(height*scale);
    const controls=document.createElement('div'),readout=document.createElement('div');
    holder.replaceChildren(canvas,controls,readout);
    c=canvas.getContext('2d',{willReadFrequently:true});
    instance=lab.default({canvas,controls,readout,params:query,update(){},invalidate(){}});
  }
  window.frameToPNG = frame => {
    const time=frame/fps, scene=Math.min(shots.length-1,Math.floor(time/seconds));
    const shot=shots[scene], local=time-scene*seconds;
    const ratio=local/seconds, blend=smooth((local-.5)/(seconds-1));
    const params={...shot.params};
    for(const [k,target] of Object.entries(shot.to||{})){
      const value=params[k]+(target-params[k])*blend;
      params[k]=shot.ints?.includes(k)?Math.round(value):value;
    }
    build(params);
    c.save();
    c.setTransform(scale,0,0,scale,0,0);
    c.clearRect(0,0,width,height+1);
    instance.draw(c,width,height,shot.start+(shot.end-shot.start)*ratio);
    c.restore();
    ctx.drawImage(background,0,0);
    const transition=Math.min(scene?smooth(local/.27):1,
      scene<bars-1?smooth((seconds-local)/.27):1);
    ctx.globalAlpha=.7+.3*transition;
    ctx.drawImage(canvas,Math.round((1280-canvas.width)/2),74);
    ctx.globalAlpha=1;
    text(name.toUpperCase(),1080,42,muted,'18px Mono','right');
    ctx.fillStyle='#38546a';ctx.fillRect(1106,30,1,24);
    text('0'+(scene+1)+' / 0'+bars,1219,42,amber,'18px Mono','right');
    ctx.globalAlpha=transition;
    const titleFace='Lora, Inter';
    let fs=39;
    do{ctx.font=fs+'px '+titleFace;if(ctx.measureText(shot.title).width<729)break;fs--}while(fs>30);
    text(shot.title,60,42+6*(1-transition),ink,ctx.font);
    caption(shot.lines[0],627);caption(shot.lines[1],668);
    ctx.globalAlpha=1;
    const span=1165/bars;
    for(let i=0;i<bars;i++){
      ctx.fillStyle='#263e50';ctx.fillRect(60+span*i,698,span-5,3);
      ctx.fillStyle=teal;ctx.fillRect(60+span*i,698,(span-5)*clamp(scene+ratio-i),3);
    }
    return output.toDataURL('image/png').split(',')[1];
  };
}
"""


def source(slug):
    shots = json.loads((TOOLS / f"film_{slug}.json").read_text(encoding="utf-8"))
    if len(shots) != 6:
        raise ValueError(f"{slug} needs six scenes")
    for shot in shots:
        if len(shot["lines"]) != 2 or any(s.count("|") % 2 for s in shot["lines"]):
            raise ValueError(f"Expected two caption lines with paired markers in {shot}")
        for key in shot.get("to", {}):
            if not isinstance(shot["params"][key], (int, float)):
                raise ValueError(f"{key} has no numeric starting value")
    return shots


def subtitles(shots):
    def clock(n):
        return f"00:{n//60:02d}:{n%60:02d}.000"
    result = ["WEBVTT", ""]
    for i, shot in enumerate(shots):
        result.append(f"{clock(i*SHOT)} --> {clock((i+1)*SHOT)}")
        result.extend(line.replace("|", "") for line in shot["lines"])
        result.append("")
    return "\n".join(result)+"\n"


def respond(route):
    parsed = urlsplit(route.request.url)
    if parsed.hostname != "lesson.test":
        route.abort()
        return
    if parsed.path == "/":
        route.fulfill(status=200, content_type="text/html; charset=utf-8", body=PAGE)
        return
    filename = (SITE / parsed.path.lstrip("/")).resolve()
    if filename.is_relative_to(SITE) and filename.is_file():
        route.fulfill(path=str(filename))
    else:
        route.fulfill(status=404, body="Missing local resource")


def capture(slug, shots, root, options):
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=options.browser, headless=True)
        try:
            page = browser.new_page(viewport={"width":1280,"height":720})
            page.route("**/*", respond)
            page.goto("https://lesson.test/")
            page.evaluate(BOOT, dict(slug=slug, name=NAMES[slug], shots=shots, seconds=SHOT, fps=FPS))
            for i in range(len(shots)):
                indices = [round(FPS * SHOT * .51)] if options.frames else range(FPS * SHOT)
                for j in indices:
                    number = i * SHOT * FPS + j
                    image = base64.b64decode(page.evaluate("n => frameToPNG(n)", number))
                    basename = f"{slug}-{i+1}.png" if options.frames else f"{number:04d}.png"
                    (root / basename).write_bytes(image)
                if not options.frames:
                    print(f"{slug}   shot {i+1} / {len(shots)}", flush=True)
        finally:
            browser.close()


def encode(slug, shots, folder):
    target = folder / f"{slug}.mp4"
    # A bounded quality retry keeps every movie small enough to host
    # individually. Every pass starts with the original lossless frames.
    for crf in (20, 22, 24, 26, 28):
        cmd = ["ffmpeg", "-v", "error", "-nostdin", "-y",
               "-framerate", str(FPS), "-threads", "1", "-i", str(folder / "%04d.png"),
               "-an", "-vf", "scale=out_color_matrix=bt709,format=yuv420p", "-c:v", "libx264",
               "-threads", "3", "-preset", "medium", "-crf", str(crf),
               "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
               "-g", str(FPS * 3), "-movflags", "+faststart",
               "-metadata", "title="+NAMES[slug], str(target)]
        subprocess.run(cmd, check=True)
        if target.stat().st_size < MAX_BYTES:
            break
    else:
        raise ValueError(f"{slug} exceeds {MAX_BYTES} bytes")
    info = json.loads(subprocess.check_output(
        ["ffprobe", "-v", "error", "-of", "json", "-show_streams", str(target)]))
    stream, = info["streams"]
    if (stream["codec_name"], stream["width"], stream["height"], int(stream["nb_frames"])) != (
            "h264", 1280, 720, len(shots)*SHOT*FPS):
        raise ValueError("Unexpected encoded stream")
    # Publish locally only after verification. Keep scratch frames outside
    # the static site, including during a parallel build.
    dest = LABS / target.name
    copy = LABS / f".{slug}.pending"
    shutil.copyfile(target, copy)
    copy.replace(dest)
    dest.with_suffix(".vtt").write_text(subtitles(shots), encoding="utf-8")
    return f"{slug}   CRF {crf}   {dest.stat().st_size:,} bytes"


def render(slug, options):
    start = time.monotonic()
    shots = source(slug)
    if options.frames:
        options.frames.mkdir(exist_ok=True, parents=True)
        capture(slug, shots, options.frames, options)
        print(f"{slug}   review stills ready", flush=True)
        return
    with tempfile.TemporaryDirectory(prefix=f"{slug}-frames-") as tmp:
        folder = Path(tmp)
        capture(slug, shots, folder, options)
        result = encode(slug, shots, folder)
        print(f"{result}   rendered in {time.monotonic()-start:.1f} s", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("labs", nargs="*", metavar="LAB", help="one or more of "+", ".join(NAMES))
    parser.add_argument("--browser", help="Optional absolute path to Chrome or Chromium")
    parser.add_argument("--frames", type=Path, help="Only write one PNG per scene to this directory")
    parser.add_argument("--jobs", type=int, default=2, help="Concurrent browser sessions")
    options = parser.parse_args()
    slugs = list(dict.fromkeys(options.labs)) or list(NAMES)
    if any(slug not in NAMES for slug in slugs) or options.jobs < 1:
        parser.error("Invalid experiment or job count")
    with concurrent.futures.ThreadPoolExecutor(max_workers=options.jobs) as pool:
        list(pool.map(lambda slug:render(slug,options), slugs))
