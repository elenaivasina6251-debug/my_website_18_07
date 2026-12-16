(() => {
  const dialog = document.getElementById('accounting-contact');
  const form = document.getElementById('accounting-contact-form');
  const status = document.getElementById('accounting-contact-status');
  let opener;
  let pending = false;
  let previousOverflow = '';
  const goal = name => {
    try { window.trackMetrikaGoal?.(name); } catch (_) { /* Analytics must not block a request. */ }
  };
  document.querySelectorAll('[data-accounting-contact]').forEach(button => {
    button.addEventListener('click', () => {
      opener = button;
      previousOverflow = document.body.style.overflow;
      status.textContent = '';
      status.className = 'form-status';
      dialog.showModal();
      document.body.style.overflow = 'hidden';
    });
  });
  dialog.querySelector('[data-contact-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    document.body.style.overflow = previousOverflow;
    opener?.focus();
  });
  form.addEventListener('change', event => {
    if (event.target.name !== 'method') return;
    const name = { Telegram: 'contact_method_telegram', MAX: 'contact_method_max' }[event.target.value];
    if (name) goal(name);
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending || !form.reportValidity()) return;
    pending = true;
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    submit.textContent = 'Отправка…';
    status.className = 'form-status';
    status.textContent = 'Отправляем заявку…';
    const fields = new FormData(form);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          name: String(fields.get('name')).trim(),
          phone: String(fields.get('phone')).trim(),
          method: fields.get('method'),
          question: 'Бухгалтерское сопровождение. ' + String(fields.get('question') || '').trim(),
          privacyConsent: fields.get('privacyConsent') === 'on',
          newsletter: false
        })
      });
      if (!response.ok) throw new Error('Request failed');
      form.reset();
      status.classList.add('is-success');
      status.textContent = 'Заявка отправлена. Елена свяжется с вами в рабочее время: пн–пт 09:00–18:00 по Москве.';
      goal('contact_form_sent');
    } catch (_) {
      status.classList.add('is-error');
      status.textContent = 'Не удалось подтвердить отправку. Позвоните Елене: +7 964 160-58-85. Если заявка уже дошла, повторять её не нужно.';
    } finally {
      clearTimeout(timer);
      pending = false;
      submit.disabled = false;
      submit.textContent = 'Отправить заявку';
      status.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  });
})();
