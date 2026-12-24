# Bilder zu einem Bogen: bogen.py <ziel> <spalten> <bild>…
import subprocess,sys
z,sp,*b=sys.argv[1:];sp=int(sp);w=1920//sp;h=w*9//16;a=['ffmpeg','-v','error','-y']
for x in b:a+=['-i',x]
f=''.join(f'[{i}]scale={w}:{h}[s{i}];' for i in range(len(b)))+''.join(f'[s{i}]' for i in range(len(b)))+f'xstack=inputs={len(b)}:layout='+'|'.join(f'{i%sp*w}_{i//sp*h}' for i in range(len(b)))+':fill=black'
subprocess.run(a+['-filter_complex',f,'-q:v','3',z],check=True)
