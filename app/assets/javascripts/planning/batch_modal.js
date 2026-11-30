// Batch planting modal (planning/backend/activity_productions/_batch_modal)
// of the activity production form and of the plots of the scenarios: regular
// batches (number, interval) or irregular batches (nested dates and areas).
import { on } from 'lib/dom';
import { hideModal, showModal } from 'lib/ekylibre_modal';

const MODAL = '#activity_production_batch';
const validated = new WeakSet();

// Plot of a scenario or the activity production form
function containerOf(element) {
    return element.closest('.plot') || element.closest('form') || document;
}

function modalOf(element) {
    return element.closest(MODAL) || containerOf(element).querySelector(MODAL);
}

function isIrregular(modal) {
    const input = modal.querySelector('.irregular-batch input');
    if (!input || input.value === '') return false;
    try {
        return JSON.parse(input.value) === true;
    } catch (_error) {
        return false;
    }
}

function setVisible(element, visible) {
    if (!element) return;
    element.classList.toggle('hidden', !visible);
    element.style.display = visible ? '' : 'none';
}

function isShown(element) {
    return !!(element.offsetWidth || element.offsetHeight || element.getClientRects().length);
}

function checkValidity(modal) {
    let empty;
    if (isIrregular(modal)) {
        empty = [...modal.querySelectorAll('.irregular-batches input')].filter((input) => input.type !== 'hidden' && input.value === '' && isShown(input));
    } else {
        empty = [...modal.querySelectorAll('.regular-batch input')].filter((input) => input.value === '');
    }
    modal.querySelectorAll('.validate').forEach((button) => { button.disabled = empty.length > 0; });
}

// Shows the regular or the irregular part
function renderMode(modal) {
    const irregular = isIrregular(modal);
    setVisible(modal.querySelector('.irregular-batches'), irregular);
    const regular = modal.querySelector('.regular-batch');
    if (regular) {
        regular.querySelectorAll('input, select').forEach((input) => { input.disabled = irregular; });
        regular.style.opacity = irregular ? 0.5 : '';
    }
    modal.querySelectorAll('.advanced-operator').forEach((operator) => {
        operator.innerHTML = `<i class='picto picto-${irregular ? 'minus' : 'plus'}'></i>`;
    });
    checkValidity(modal);
}

function numberBatches(modal) {
    modal.querySelectorAll('.irregular-batches .nested-fields').forEach((fields, index) => {
        const number = fields.querySelector('.batch-number');
        if (number) number.textContent = `${index + 1} :`;
    });
}

function batchPlantingInput(container) {
    return container.querySelector('.batch-planting input[type=checkbox], #activity_production_batch_planting');
}

function editIcons(container) {
    return container.querySelectorAll('.edit_batch_planting');
}

export function openBatchModal(modal) {
    renderMode(modal);
    modal.querySelectorAll('input').forEach((input) => input.setAttribute('last-value', input.value));
    validated.delete(modal);
    showModal(modal);
}

// Puts back the values of the modal when it was shown
function restore(modal) {
    let hasValue = false;
    modal.querySelectorAll('input').forEach((input) => {
        if (!input.hasAttribute('last-value')) return;
        const value = input.getAttribute('last-value');
        input.value = value;
        if (!['', 'false', 'true'].includes(value)) hasValue = true;
    });
    // Irregular batches added since
    modal.querySelectorAll('.irregular-batches .nested-fields').forEach((fields) => {
        const inputs = [...fields.querySelectorAll('input')];
        if (inputs.length && inputs.every((input) => !input.hasAttribute('last-value'))) fields.remove();
    });
    renderMode(modal);
    return hasValue;
}

function bindDocument() {
    // Batch planting checked: the modal is opened
    on(document, 'change', '.batch-planting input[type=checkbox], #activity_production_batch_planting', (event, input) => {
        const container = containerOf(input);
        if (input.checked) {
            editIcons(container).forEach((icon) => setVisible(icon, true));
            const modal = modalOf(input);
            if (modal) openBatchModal(modal);
        } else {
            editIcons(container).forEach((icon) => setVisible(icon, false));
        }
    });

    on(document, 'click', '.edit_batch_planting', (event, icon) => {
        event.preventDefault();
        const modal = modalOf(icon);
        if (modal) openBatchModal(modal);
    });

    on(document, 'click', `${MODAL} #advanced_mode`, (event, link) => {
        event.preventDefault();
        const modal = modalOf(link);
        const input = modal.querySelector('.irregular-batch input');
        if (input) input.value = String(!isIrregular(modal));
        renderMode(modal);
        if (isIrregular(modal) && !modal.querySelector('.irregular-batches .nested-fields')) {
            const add = modal.querySelector('.irregular-batches .add_fields');
            if (add) add.click();
        }
    });

    on(document, 'click', `${MODAL} .validate`, (event, button) => {
        event.preventDefault();
        const modal = modalOf(button);
        validated.add(modal);
        hideModal(modal);
    });

    on(document, 'click', `${MODAL} .close`, (event, button) => {
        event.preventDefault();
        const modal = modalOf(button);
        validated.add(modal);
        const hasValue = restore(modal);
        if (!hasValue) {
            const container = containerOf(modal);
            const checkbox = batchPlantingInput(container);
            if (checkbox) checkbox.checked = false;
            editIcons(container).forEach((icon) => setVisible(icon, false));
        }
        hideModal(modal);
    });

    // Closed with Escape or a click outside: the values are put back
    document.addEventListener('hidden.bs.modal', (event) => {
        const modal = event.target;
        if (!(modal instanceof Element) || !modal.matches(MODAL)) return;
        if (!validated.has(modal)) restore(modal);
        validated.delete(modal);
    });

    on(document, 'keyup click change', `${MODAL} .regular-batch, ${MODAL} .irregular-batches`, (event, part) => {
        checkValidity(modalOf(part));
    });

    on(document, 'cocoon:after-insert cocoon:after-remove', `${MODAL} .irregular-batches, ${MODAL} .irregular-batches *`, (event, part) => {
        const modal = modalOf(part);
        numberBatches(modal);
        checkValidity(modal);
    });

    on(document, 'change', '#activity_production_batch_attributes_number, #activity_production_batch_attributes_day_interval', (event, input) => {
        if (Number(input.value) < 0) input.value = 0;
    });
}

bindDocument();

// Initial state of the modals of the page
export function setUp(modal) {
    renderMode(modal);
    numberBatches(modal);
    const container = containerOf(modal);
    const checkbox = batchPlantingInput(container);
    if (checkbox && !checkbox.checked) editIcons(container).forEach((icon) => setVisible(icon, false));
    // Errors inside: the modal is opened
    if (modal.querySelector('.invalid-feedback, .error')) openBatchModal(modal);
}
