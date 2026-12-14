(() => {
  const cfg = window.GREETING_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const validScenarios = ['instruction', 'video', 'corporate'];
  const scenarioKey = validScenarios.includes(cfg.scenario) ? cfg.scenario : 'instruction';
  const scenario = cfg[scenarioKey] || cfg.instruction || {};
  const city = cfg.city || cfg.timeZone || 'Москва';
  const zone = cfg.timeZone || 'Europe/Moscow';
  const target = cfg.targetDate || '2027-01-01T00:00:00';
  const name = cfg.recipient || 'друг';
  let targetMs;

  function zonedWallTimeToUtc(input, timeZone) {
    const m = String(input).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
    if (!m) throw new Error('targetDate должен быть в формате YYYY-MM-DDTHH:mm:ss');
    const desired = {year:+m[1],month:+m[2],day:+m[3],hour:+m[4],minute:+m[5],second:+(m[6]||0)};
    const asUtc = Date.UTC(desired.year, desired.month-1, desired.day, desired.hour, desired.minute, desired.second);
    const fmt = new Intl.DateTimeFormat('en-GB', {timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
    let guess = asUtc;
    for (let i=0;i<4;i++) {
      const parts = Object.fromEntries(fmt.formatToParts(new Date(guess)).filter(p=>p.type!=='literal').map(p=>[p.type,+p.value]));
      const represented = Date.UTC(parts.year, parts.month-1, parts.day, parts.hour, parts.minute, parts.second);
      const delta = asUtc - represented;
      guess += delta;
      if (delta === 0) break;
    }
    return guess;
  }

  try { targetMs = zonedWallTimeToUtc(target, zone); }
  catch (e) { console.error(e); targetMs = Date.parse('2027-01-01T00:00:00Z'); }

  $('recipient-label').textContent = name.toLocaleUpperCase('ru-RU');
  $('button-label').textContent = cfg.buttonLabel || 'Открыть мой подарок';
  $('target-note').textContent = new Intl.DateTimeFormat('ru-RU', {timeZone:zone,day:'numeric',month:'long',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(targetMs)) + ' · ' + city;
  $('gift-eyebrow').textContent = scenario.eyebrow || '';
  $('gift-title').textContent = scenario.title || 'С Новым годом!';
  $('gift-message').textContent = scenario.message || '';
  $('modal-signature').textContent = cfg.signature || '';
  if (scenario.videoUrl) {
    $('gift-video').src = scenario.videoUrl;
    $('video-wrap').hidden = false;
  }
  document.title = `Новогоднее чудо для ${name}`;

  const button = $('gift-button');
  const intro = $('intro-copy');
  const hint = $('unlock-note');
  let unlocked = false;
  function renderCountdown() {
    const now = Date.now();
    const left = Math.max(0, targetMs - now);
    const days = Math.floor(left / 86400000);
    const hours = Math.floor((left % 86400000) / 3600000);
    const minutes = Math.floor((left % 3600000) / 60000);
    const seconds = Math.floor((left % 60000) / 1000);
    $('days').textContent = String(days).padStart(3,'0');
    $('hours').textContent = String(hours).padStart(2,'0');
    $('minutes').textContent = String(minutes).padStart(2,'0');
    $('seconds').textContent = String(seconds).padStart(2,'0');
    if (!unlocked && now >= targetMs) {
      unlocked = true;
      button.disabled = false;
      $('button-label').textContent = cfg.buttonLabel || 'Открыть мой подарок';
      $('countdown-heading').textContent = 'С НОВЫМ ГОДОМ!';
      intro.textContent = 'Настал тот самый момент. Пусть новый год будет полон света, смелых мечтаний и счастливых совпадений.';
      hint.textContent = 'Твоё новогоднее чудо уже здесь';
      document.body.classList.add('is-unlocked');
    }
  }
  renderCountdown();
  window.setInterval(renderCountdown, 250);

  const modal = $('gift-modal');
  function openModal() { if (!unlocked) return; modal.classList.add('open'); modal.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; $('close-modal').focus(); }
  function closeModal() { modal.classList.remove('open'); modal.setAttribute('aria-hidden','true'); document.body.style.overflow=''; $('gift-video').pause(); button.focus(); }
  button.addEventListener('click', openModal);
  $('close-modal').addEventListener('click', closeModal);
  $('done-button').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal.classList.contains('open')) closeModal(); });
})();
