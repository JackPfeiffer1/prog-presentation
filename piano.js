// Short phrases performed with samples from Alexander Holm's recorded Yamaha C5.
const recordings = [[57,'a3'],[60,'c4'],[63,'ds4'],[66,'fs4'],[69,'a4'],[72,'c5']];
// Each event is [pitch (MIDI), onset in seconds, sustain in seconds, relative velocity].
const score = new Map([
  ['1/0', [[57,.06,.60,.56],[62,.27,.56,.60],[66,.53,.63,.63],[69,.89,.82,.58]]],
  ['4/0', [[62,.02,.65,.55]]],
  ['4/1', [[62,0,.33,.58],[66,.17,.48,.66]]],
  ['4/4', [[62,0,.29,.53],[66,.16,.27,.57],[69,.33,.29,.63],[74,.57,.62,.65]]],
  ['5/4', [[71,0,.30,.52],[69,.18,.33,.59],[66,.42,.65,.64]]],
  ['6/1', [[64,.18,.26,.52],[66,.40,.24,.49],[69,.69,.57,.64]]],
  ['7/0', [[57,0,.6,.48],[62,.27,.63,.53]]],
  ['8/2', [[62,.10,.42,.47],[69,.32,.55,.56],[66,.61,.60,.51]]],
  ['10/2', [[66,.05,.18,.52],[65,.22,.28,.48]]],
  ['12/0', [[62,0,.65,.49],[66,.27,.72,.47]]],
  ['13/2', [[69,.10,.36,.51],[74,.34,.65,.59]]],
  // A brisk reply on “production”, then two soft footfalls and a low note when the cat sits.
  ['13/3', [[69,.16,.27,.60],[67,.32,.25,.55],[64,.53,.35,.54],
    [62,2.23,.25,.39],[64,3.08,.28,.43],[57,4.94,.85,.56]]],
]);

export function makePiano(){
  let context, ready, muted=false, sequence=0;
  // Original XP Error.wav from the Windows sound archive at lelegofrog.github.io.
  const crash=new Audio();
  const buffers=new Map(), voices=new Set();
  try{muted=localStorage.getItem('piano-muted')==='yes'}catch{}
  function unlock(){
    try{
      if(!context){
        context=new AudioContext();
        ready=Promise.allSettled(recordings.map(async ([pitch,file])=>{
          const response=await fetch('assets/media/piano-'+file+'.mp3');
          if(response.ok)buffers.set(pitch,await context.decodeAudioData(await response.arrayBuffer()));
        }));
      }
      if(context.state==='suspended')context.resume().catch(()=>{});
    }catch{}
  }
  function hush(){
    sequence++;
    if(!crash.paused){crash.pause();crash.currentTime=0}
    if(!context)return;
    const now=context.currentTime;
    for(const {source,amp} of voices){
      amp.gain.cancelScheduledValues(now);
      amp.gain.setTargetAtTime(0,now,.018);
      source.stop(now+.08);
    }
  }
  function perform(events){
    hush();
    if(muted||!context||!events)return;
    const token=sequence,time=performance.now();
    ready.then(()=>{
      if(sequence!==token||muted||context.state!=='running'||!buffers.size||performance.now()-time>700)return;
      const start=context.currentTime+.025;
      for(const [pitch,offset,length,velocity] of events){
        const nearest=[...buffers.keys()].reduce((a,b)=>Math.abs(pitch-b)<Math.abs(pitch-a)?b:a);
        const source=context.createBufferSource(),amp=context.createGain();
        const attack=start+offset,release=attack+length;
        source.buffer=buffers.get(nearest);source.playbackRate.value=2**((pitch-nearest)/12);
        amp.gain.setValueAtTime(0,context.currentTime);
        amp.gain.setValueAtTime(velocity*.49,attack);
        amp.gain.setValueAtTime(velocity*.49,release);
        amp.gain.exponentialRampToValueAtTime(.0001,release+.65);
        source.connect(amp).connect(context.destination);
        const voice={source,amp};voices.add(voice);
        source.onended=()=>{voices.delete(voice);source.disconnect();amp.disconnect()};
        source.start(attack);source.stop(release+.68);
      }
    });
  }
  function toggle(){
    muted=!muted;
    try{localStorage.setItem('piano-muted',muted?'yes':'no')}catch{}
    if(muted)hush();else{unlock();perform([[62,0,.28,.55],[69,.22,.46,.55]])}
  }
  return {unlock,toggle,hush,get muted(){return muted},cue(slide,beat){if(slide===11 && beat===2 && !crash.src)crash.src='assets/media/windows-xp-error.wav';
      if(slide===11 && beat===3){
        hush();
        if(muted)return;
        if(!crash.src)crash.src='assets/media/windows-xp-error.wav';
        crash.currentTime=0;crash.play().catch(()=>{});
      }else perform(score.get(slide+'/'+beat))}};
}
