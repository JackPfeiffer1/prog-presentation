/* GitHub Pages serves static files. Keep the two original form flows usable
   within a rehearsal tab while preserving the original page markup. */
(() => {
  const storageKey = 'ml-walkthrough.forms.v1';
  const page = location.pathname.split('/').pop();
  function getState() {
    try {
      const data = JSON.parse(sessionStorage.getItem(storageKey) || '{}');
      return {guests: [], votes: {helpful: 0, unhelpful: 0}, ...data};
    } catch {
      return {guests: [], votes: {helpful: 0, unhelpful: 0}};
    }
  }
  function save(state) {
    try { sessionStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* Private mode. */ }
  }
  const form = document.querySelector('footer form');
  if (form) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const values = Object.fromEntries(new FormData(form));
      const state = getState();
      if (page === 'neural.html') {
        state.reasons = [];
        if (!values.nickname) state.reasons.push('Missing nickname');
        if (!values.country) state.reasons.push('Missing country');
        if (!values.greeting || values.greeting.length < 5) state.reasons.push('Greeting text less than 5 characters');
        if (state.reasons.length) {
          save(state);
          location.assign('guestError.html');
          return;
        }
        const label = values.nickname + ', from ' + values.country;
        const prior = state.guests.find(row => row[0] === label);
        if (prior) prior[1] = values.greeting;
        else state.guests.push([label, values.greeting]);
        state.lastGuest = values;
        save(state);
        location.assign('thanks.html');
      } else {
        const helpfulness = values.helpful === 'helpful' ? 'helpful' : 'unhelpful';
        state.votes[helpfulness]++;
        state.lastVote = {helpfulness, comments: values.comments || ''};
        save(state);
        location.assign('vote.html');
      }
    });
  }
  const state = getState();
  if (page === 'thanks.html' && state.lastGuest) {
    const {nickname, country, greeting} = state.lastGuest;
    const paragraphs = document.querySelectorAll('main section p');
    paragraphs[0].textContent = 'You will not be forgotten, ' + nickname + ', from ' + country;
    paragraphs[1].textContent = ' Your greeting is: ' + greeting;
  } else if (page === 'vote.html' && state.lastVote) {
    const {helpfulness, comments} = state.lastVote;
    document.querySelector('main p').textContent = 'You voted that this page was ' + helpfulness + '. And here are your comments : ' + comments;
  } else if (page === 'votes.html') {
    const totals = document.querySelectorAll('main li');
    for (const [i, key] of ['helpful', 'unhelpful'].entries()) {
      totals[i].textContent = key + ' : ' + state.votes[key];
    }
  } else if (page === 'guestbook.html') {
    for (const [label, greeting] of state.guests) {
      const item = document.createElement('li');
      const strong = document.createElement('strong');
      strong.textContent = label + ':';
      item.append(strong, ' ' + greeting);
      document.querySelector('main ul').append(item);
    }
  } else if (page === 'guestError.html') {
    for (const reason of state.reasons || []) {
      const item = document.createElement('li');
      item.textContent = reason;
      document.querySelector('main ol').append(item);
    }
  }
})();
