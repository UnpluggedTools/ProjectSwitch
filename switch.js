(() => {
  const environmentLabel = env => ({local:'Localhost', staging:'Staging', live:'Live'})[env];
  function activeProject(data) {
    const admin = new URL(data.admin, location.origin);
    const saved = data.items.find(p => new URL(p.url).href === admin.href);
    if (saved) return saved;

    const hostname = admin.hostname.replace(/^www\./, '');
    const local = /^(localhost|127\.0\.0\.1|\[::1\])$|\.(localhost|test|local)$/.test(hostname);
    const staging = /^(staging|stage|preview|dev)[.-]/.test(hostname);
    const env = local ? 'local' : staging ? 'staging' : 'live';
    const folder = data.root.split('/').filter(Boolean).pop();
    const domain = hostname.replace(/^(staging|stage|preview|dev)[.-]/, '');
    const key = folder || domain.split('.')[0];
    const compact = s => s.toLowerCase().replace(/[\s._-]/g, '');
    const names = data.items.map(p => p.label.replace(/\s+(localhost|local|live|staging)$/i, ''));
    const match = names.find(name => compact(name) === compact(key));
    const pretty = key.replace(/[-_]+/g, ' ').replace(/([A-Z])([A-Z][a-z])/g, '$1 $2');
    const label = match || (folder ? pretty : hostname);
    return {label,env};
  }

  function start() {
    for (const field of document.querySelectorAll('input.ps-hex')) {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:10px';
      const picker = document.createElement('input');
      picker.type = 'color';
      picker.setAttribute('aria-label', 'Pick '+field.name.replace('Color','')+' color');
      picker.style.cssText = 'flex:none;width:48px;height:40px;padding:2px;cursor:pointer';
      field.style.cssText = 'flex:1;min-width:0;font-family:monospace';
      field.before(row);
      row.append(picker, field);
      const sync = () => {
        const hex = field.value.replace(/^#/, '');
        const valid = /^[0-9a-f]{6}$/i.test(hex);
        field.setCustomValidity(valid ? '' : 'Enter a HEX color such as #32b497.');
        if (valid) picker.value = '#'+hex;
      };
      field.addEventListener('input', sync);
      field.addEventListener('change', () => {
        sync();
        if (!field.validity.customError) field.value = picker.value;
      });
      picker.oninput = () => {
        field.value = picker.value;
        field.dispatchEvent(new Event('input',{bubbles:true}));
      };
      picker.onchange = () => field.dispatchEvent(new Event('change',{bubbles:true}));
      sync();
    }
    const data = window.ProcessWire?.config?.ProjectSwitch || window.config?.ProjectSwitch;
    const host = document.querySelector('#pw-masthead .uk-navbar-right, #masthead #topnav') || document.querySelector('#pw-masthead');
    if (!host || !data || document.querySelector('#ps-trigger')) return;
    const make = (tag, text, cls) => {
      const el = document.createElement(tag);
      if (text) el.textContent = text;
      if (cls) el.className = cls;
      return el;
    };
    const dot = env => {
      const el = make('i', '', 'ps-dot '+env);
      if (data.colors?.[env]) el.style.backgroundColor = data.colors[env];
      return el;
    };
    const current = activeProject(data);
    const button = make('button', '', 'ps-btn');
    button.type = 'button';
    button.id = 'ps-trigger';
    button.setAttribute('aria-controls','ps-panel');
    button.setAttribute('aria-expanded','false');
    button.title = current.label + ' · ' + environmentLabel(current.env) + ' · ' + location.host;
    const arrow = document.createElementNS('http://www.w3.org/2000/svg','svg');
    arrow.setAttribute('aria-hidden','true');
    arrow.setAttribute('width','14');
    arrow.setAttribute('height','14');
    arrow.setAttribute('viewBox','0 0 16 16');
    arrow.innerHTML = '<path d="M3 5.5 8 10.5 13 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
    button.append(dot(current.env), make('span',current.label),arrow);
    if (host.tagName === 'UL') {
      const li = make('li');
      li.append(button);
      host.prepend(li);
    } else host.prepend(button);
    const panel = make('div');
    panel.id = 'ps-panel';
    panel.hidden = true;
    document.body.append(panel);
    panel.append(make('strong','Switch project'));
    for (const p of data.items) {
      const row = make('a');
      row.href = p.url;
      row.title = p.url;
      row.rel = 'noopener noreferrer';
      if (p === current) row.setAttribute('aria-current','page');
      row.append(dot(p.env),make('span',p.label),make('small',environmentLabel(p.env)));
      row.onclick = () => close();
      panel.append(row);
    }
    const manage = make('button','Manage projects');
    manage.type = 'button';
    panel.append(manage);
    function close() {
      panel.hidden = true;
      button.setAttribute('aria-expanded','false');
    }
    button.onclick = () => {
      if (!panel.hidden) return close();
      const rect = button.getBoundingClientRect();
      panel.style.top = rect.bottom + 5 + 'px';
      panel.style.right = Math.max(8,Math.min(innerWidth-300,innerWidth-rect.right))+'px';
      panel.hidden = false;
      button.setAttribute('aria-expanded','true');
      panel.querySelector('a,button').focus();
    };
    document.addEventListener('click', e => {
      if (!button.contains(e.target) && !panel.contains(e.target)) close();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !panel.hidden) {close();button.focus();}
    });
    panel.addEventListener('focusout', e => { if (e.relatedTarget && !panel.contains(e.relatedTarget) && e.relatedTarget !== button) close(); });
    window.addEventListener('resize',close);
    window.addEventListener('scroll',close);
    manage.onclick = () => {
      close();
      const dialog = make('dialog');
      dialog.id = 'ps-editor';
      dialog.setAttribute('aria-label','Manage projects');
      const form = make('form');
      form.method = 'post';
      form.action = data.admin;
      const label = make('label','Name | Admin URL | Localhost, Staging or Live');
      label.htmlFor = 'ps-list';
      const box = make('textarea');
      box.id = 'ps-list';
      box.name = 'projectSwitchList';
      box.spellcheck = false;
      box.value = data.list.replace(/\|([ \t]*)local([ \t]*)$/gim, '|$1Localhost$2');
      box.placeholder = 'My project | '+data.current+' | Localhost';
      const cancel = make('button','Cancel');
      cancel.type = 'button';
      cancel.onclick = () => dialog.close();
      const save = make('button','Save projects');
      save.type = 'submit';
      form.append(make('h2','Manage projects'),make('p',data.shared?'Shared list · Changes apply to all connected sites.':'This site only · One project per line.'),make('p','Only destinations are required. Add this site to override its automatic name and color.'), label, box, cancel, save);
      for (const [name,value] of Object.entries({projectSwitchSave:'1',projectSwitchRevision:data.revision,[data.token]:data.value})) {
        const input = make('input');
        Object.assign(input,{type:'hidden',name,value});
        form.append(input);
      }
      dialog.append(form);
      document.body.append(dialog);
      dialog.onclose = () => {dialog.remove();button.focus();};
      dialog.showModal();
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start);
  else start();
})();
