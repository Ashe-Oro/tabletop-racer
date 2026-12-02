import { paperTracks } from './tracks.js';

export function trackPicker(current) {
  const label = document.createElement('label');
  label.className = 'track-choice';
  label.append('Track');
  const select = document.createElement('select');
  for (const { id, name } of paperTracks) {
    select.add(new Option(name, id, id === current.id, id === current.id));
  }
  select.addEventListener('change', () => {
    const url = new URL(location.href);
    url.searchParams.set('track', select.value);
    location.assign(url);
  });
  window.addEventListener('pageshow', () => { select.value = current.id; });
  label.append(select);
  return label;
}
