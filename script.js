document.addEventListener('DOMContentLoaded', () => {
    const overlay = document.getElementById('modalOverlay');
    const openBtn = document.getElementById('openFormBtn');
    const closeBtn = document.getElementById('closeFormBtn');
    const form = document.getElementById('feedbackForm');
    const submitBtn = document.getElementById('submitBtn');
    const messageBox = document.getElementById('formMessage');

    // URL вашего эндпоинта Formcarry (ЗАМЕНИТЕ НА СВОЙ)
    const FORM_ENDPOINT = 'https://formcarry.com/s/YOUR_FORM_ID';

    // Поля формы
    const fields = ['fullName', 'email', 'phone', 'organization', 'message', 'consent'];

    // --- 1. Управление модальным окном и History API ---

    function openModal() {
        overlay.classList.add('active');
        overlay.setAttribute('aria-hidden', 'false');
        // Добавляем запись в историю, чтобы "Назад" закрыл форму
        history.pushState({ modal: 'open' }, '', '#feedback');
    }

    function closeModal() {
        overlay.classList.remove('active');
        overlay.setAttribute('aria-hidden', 'true');
        // Очищаем сообщения при закрытии
        hideMessage();
        // Если URL все еще содержит #feedback, заменяем его на чистый
        if (window.location.hash === '#feedback') {
            history.replaceState(null, '', window.location.pathname + window.location.search);
        }
    }

    // Обработчик кнопки "Назад"
    window.addEventListener('popstate', (event) => {
        if (overlay.classList.contains('active')) {
            closeModal();
        }
    });

    openBtn.addEventListener('click', openModal);
    closeBtn.addEventListener('click', closeModal);

    // Закрытие по клику на оверлей (вне контента)
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
            // Вместо прямого закрытия, имитируем "Назад" для корректной истории
            history.back();
        }
    });

    // Если страница загружена с хэшем #feedback, сразу открываем (опционально)
    if (window.location.hash === '#feedback') {
        // Заменяем состояние, чтобы не было дубля
        history.replaceState({ modal: 'open' }, '', '#feedback');
        overlay.classList.add('active');
        overlay.setAttribute('aria-hidden', 'false');
    }

    // --- 2. Сохранение и восстановление данных (LocalStorage) ---

    function saveToLocalStorage() {
        const data = {};
        fields.forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                data[id] = el.type === 'checkbox' ? el.checked : el.value;
            }
        });
        localStorage.setItem('feedbackFormDraft', JSON.stringify(data));
    }

    function loadFromLocalStorage() {
        const saved = localStorage.getItem('feedbackFormDraft');
        if (!saved) return;
        try {
            const data = JSON.parse(saved);
            fields.forEach(id => {
                const el = document.getElementById(id);
                if (el && data[id] !== undefined) {
                    if (el.type === 'checkbox') {
                        el.checked = data[id];
                    } else {
                        el.value = data[id];
                    }
                }
            });
        } catch (e) {
            console.error('Ошибка восстановления данных', e);
        }
    }

    // Восстанавливаем при загрузке страницы
    loadFromLocalStorage();

    // Сохраняем при изменении любого поля
    form.addEventListener('input', saveToLocalStorage);
    form.addEventListener('change', saveToLocalStorage);

    // --- 3. Отправка формы через fetch ---

    function showMessage(text, type) {
        messageBox.textContent = text;
        messageBox.className = 'message-box ' + type;
    }

    function hideMessage() {
        messageBox.textContent = '';
        messageBox.className = 'message-box';
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault(); // Без перезагрузки

        // Блокируем кнопку на время отправки
        submitBtn.disabled = true;
        submitBtn.textContent = 'Отправка...';
        hideMessage();

        // Собираем данные
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());
        // Checkbox не попадает в FormData если не отмечен, добавим принудительно
        data.consent = document.getElementById('consent').checked;

        try {
            const response = await fetch(FORM_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok && result.code === 200) {
                // Успех
                showMessage('Спасибо! Ваше сообщение отправлено.', 'success');
                // Очищаем форму и LocalStorage
                form.reset();
                localStorage.removeItem('feedbackFormDraft');
            } else {
                // Ошибка от сервера
                showMessage(result.message || 'Ошибка отправки. Попробуйте позже.', 'error');
            }
        } catch (error) {
            // Сетевая ошибка
            console.error('Fetch error:', error);
            showMessage('Ошибка сети. Проверьте подключение и попробуйте снова.', 'error');
        } finally {
            // Разблокируем кнопку
            submitBtn.disabled = false;
            submitBtn.textContent = 'Отправить';
        }
    });
});