const asset=file=>new URL('./assets/cat/'+file,import.meta.url).href;

export function makeFinaleFilm(host) {
  const frame=document.createElement('div');
  frame.className='finale-film';
  frame.setAttribute('aria-hidden','true');
  const poster=document.createElement('img');
  poster.src=asset('verdict.jpg'); poster.alt='';
  const film=document.createElement('video');
  film.preload='auto';film.muted=true;film.defaultMuted=true;film.playsInline=true;
  film.disablePictureInPicture=true;film.disableRemotePlayback=true;
  film.src=asset('verdict.mp4');
  film.setAttribute('aria-label','The real cat settling onto the laptop and looking up.');
  const credit=document.createElement('a');
  credit.className='finale-cat-credit';
  credit.target='_blank';credit.rel='noopener noreferrer';credit.hidden=true;
  host.append(frame,credit);frame.append(poster,film);
  let showing=false, entrance=null, entering=false;
  function filmedReaction(){
    if(showing)return;
    showing=true;entering=false;showCredit(true);frame.classList.add('is-visible');frame.setAttribute('aria-hidden','false');
    film.play().catch(()=>{if(showing)film.classList.remove('has-frame');});
  }
  function showEntrance(){
    if(entering||showing)return;
    entering=true;
    if(!entrance){
      entrance=document.createElement('video');entrance.className='finale-entrance';entrance.muted=true;entrance.defaultMuted=true;entrance.playsInline=true;
      entrance.disablePictureInPicture=true;entrance.setAttribute('aria-label','A tuxedo cat walks onto the keyboard, presses the keys with its paws, and sits.');
      entrance.addEventListener('playing',()=>{if(entering){entrance.classList.add('has-frame');showCredit(false);}});
      entrance.addEventListener('ended',()=>{if(entering)filmedReaction();});
      entrance.addEventListener('error',()=>{if(entering)filmedReaction();});
      entrance.src=asset('entrance.mp4');host.append(entrance);
    }
    if(entrance.readyState>=1)entrance.currentTime=0;
    entrance.play().catch(()=>{if(entering)filmedReaction();});
  }
  function showCredit(forFilm) {
    credit.hidden=false;
    credit.textContent=forFilm?'Johon Lee / Pexels':'Tuxedo Cat · vinish.dev · CC BY 4.0';
    credit.href=forFilm?'https://www.pexels.com/video/calm-cat-resting-on-laptop-keyboard-35609097/':'https://vinish.dev/free-3d-models/cats';
  }
  function visibleFrame(){if(showing)film.classList.add('has-frame');}
  film.addEventListener('playing',visibleFrame);
  function clear(){
    showing=false;entering=false;film.pause();
    if(entrance){entrance.pause();entrance.classList.remove('has-frame');if(entrance.readyState>=1)entrance.currentTime=0;}
    frame.classList.remove('is-visible');frame.setAttribute('aria-hidden','true');
    film.classList.remove('has-frame');
    if(film.readyState>=1)film.currentTime=0;
    credit.hidden=true;
  }
  return {
    modelCredit(){if(!showing&&credit.hidden)showCredit(false);},
    show:filmedReaction,
    showEntrance,
    clear,
    dispose(){clear();film.removeEventListener('playing',visibleFrame);film.removeAttribute('src');film.load();if(entrance){entrance.removeAttribute('src');entrance.load();entrance.remove();}frame.remove();credit.remove();},
  };
}

export function mountKeyboardPlayback(host) {
  const still = document.createElement('img');
  still.alt = 'A close-up of the custom keyboard.';
  still.style.cssText = 'display:block;width:100%;height:100%;object-fit:cover;user-select:none';
  host.append(still);
  const film = makeFinaleFilm(host);
  let timer = 0;
  function setBeat(n) {
    clearTimeout(timer);
    film.clear();
    const beat = Math.max(0, Math.min(3, Math.round(n)));
    still.src = new URL('./assets/keyboard/view-' + beat + '.jpg', import.meta.url);
    if (beat === 3) timer = setTimeout(film.showEntrance, 80);
  }
  setBeat(0);
  return {setBeat, ready: Promise.resolve(), dispose() {clearTimeout(timer); film.dispose(); still.remove();}};
}
