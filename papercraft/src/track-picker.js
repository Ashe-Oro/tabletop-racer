import { paperTracks } from './tracks.js';

function trackURL(id) {
  const url = new URL(location.href);
  url.searchParams.set('track', id);
  return url;
}

export function mobileTrackPicker(current) {
  const label = document.createElement('label');
  label.className = 'track-choice';
  label.append('Track');
  const select = document.createElement('select');
  for (const { id, name } of paperTracks) {
    select.add(new Option(name, id, id === current.id, id === current.id));
  }
  select.addEventListener('change', () => location.assign(trackURL(select.value)));
  window.addEventListener('pageshow', () => { select.value = current.id; });
  label.append(select);
  return label;
}

export function desktopTrackPicker(current, canvas) {
  const picker = document.createElement('div');
  picker.className = 'track-choice';
  const button = document.createElement('button');
  button.type = 'button';
  const name = document.createElement('strong');
  name.textContent = current.name;
  button.append('Track', name);

  const list = document.createElement('nav');
  list.id = 'track-list';
  list.popover = 'auto';
  list.setAttribute('aria-label', 'Choose track');
  button.popoverTargetElement = list;
  for (const { id, name } of paperTracks) {
    const link = document.createElement('a');
    link.href = trackURL(id);
    link.textContent = name;
    if (id === current.id) {
      link.setAttribute('aria-current', 'page');
      link.autofocus = true;
      link.addEventListener('click', event => {
        event.preventDefault();
        list.hidePopover();
      });
    }
    list.append(link);
  }

  // The browser handles Escape, light dismissal and Tab navigation. Let Space
  // activate the button and keep keystrokes in the open picker out of the race.
  button.addEventListener('keydown', event => {
    if (event.code === 'Space' || event.code === 'Enter') event.stopPropagation();
  });
  list.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const links = [...list.children];
    const next = links.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1);
    links[(next + links.length) % links.length].focus();
  });
  picker.addEventListener('focusout', event => {
    if (event.relatedTarget && !picker.contains(event.relatedTarget) && list.matches(':popover-open')) list.hidePopover();
  });
  canvas.tabIndex = -1;
  canvas.setAttribute('aria-label', 'Race track');
  list.addEventListener('toggle', event => {
    if (event.newState === 'closed' && (picker.contains(document.activeElement) || document.activeElement === document.body)) {
      canvas.focus({ preventScroll: true });
    }
  });
  picker.append(button, list);
  return picker;
}
