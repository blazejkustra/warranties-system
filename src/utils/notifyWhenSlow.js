const SLOW_AFTER_MS = 8000;

export const OFFLINE_MESSAGE = 'Brak połączenia. Zmiana zapisze się po jego powrocie, nie zamykaj tej strony.';

const notifyWhenSlow = (promise, onSlow) => {
    const timer = setTimeout(onSlow, SLOW_AFTER_MS);
    return promise.finally(() => clearTimeout(timer));
};

export default notifyWhenSlow;
