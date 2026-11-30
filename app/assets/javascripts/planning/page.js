// Page set up of the planning modules: the callback runs on each page load
// (Turbo visits included) with the matching elements not set up yet. The
// elements rendered by Vue are marked (data-planning-mounted): their
// templates are already compiled.
const done = new WeakSet();

export function eachNew(selector, callback) {
    document.querySelectorAll(selector).forEach((element) => {
        if (done.has(element) || element.closest('[data-planning-mounted]')) return;
        done.add(element);
        try {
            callback(element);
        } catch (error) {
            console.error(error);
        }
    });
}

export function onEachPage(callback) {
    const run = () => {
        try {
            callback();
        } catch (error) {
            console.error(error);
        }
    };
    document.addEventListener('turbo:load', run);
    if (document.readyState !== 'loading') run();
}

// Shows the HTML in the content of the modal and the modal itself
export function fillModal(modal, html) {
    const content = modal.querySelector('.modal-content');
    content.innerHTML = html;
    return content;
}
