#!/usr/bin/env python3
"""Verify delivery constraints; save a contact sheet for human review."""
import argparse, json, pathlib, subprocess
from fractions import Fraction

p=argparse.ArgumentParser()
p.add_argument('video',type=pathlib.Path)
p.add_argument('--proof',type=pathlib.Path)
p.add_argument('--seconds',type=float)
a=p.parse_args()
def run(*cmd): return subprocess.check_output(cmd,text=True)
def ff(*cmd): return run('ffmpeg','-nostdin','-hide_banner','-v','error','-xerror',*cmd)
m=json.loads(run('ffprobe','-v','error','-show_streams','-show_format','-of','json',str(a.video)))
v=next(s for s in m['streams'] if s['codec_type']=='video')
u=next(s for s in m['streams'] if s['codec_type']=='audio')
dur=float(m['format']['duration'])
checks={
    'vertical_1080p':(v['width'],v['height'])==(1080,1920),
    '30fps':Fraction(v['avg_frame_rate'])==30 and abs(int(v['nb_frames'])/30-dur)<.06,
    'mp4_av': v['codec_name']=='h264' and u['codec_name']=='aac',
    'audio_sync':abs(float(v['duration'])-float(u['duration']))<.07 and abs(float(v['start_time'])-float(u['start_time']))<.07,
    'chat_size':a.video.stat().st_size<20*1024**2,
}
if a.seconds is not None: checks['target_duration']=abs(dur-a.seconds)<.1
ff('-i',str(a.video),'-map','0:v:0','-map','0:a:0','-f','null','-')
if a.proof:
    # Labels give human reviewers the exact clip offsets.
    ff('-y','-i',str(a.video),'-an','-vf',
       "fps=1/3:round=up,scale=180:320,tile=5x4:padding=2:margin=4",
       '-frames:v','1',str(a.proof))
print(json.dumps(dict(seconds=dur,frames=v['nb_frames'],bytes=a.video.stat().st_size,checks=checks),indent=2))
raise SystemExit(0 if all(checks.values()) else 1)
